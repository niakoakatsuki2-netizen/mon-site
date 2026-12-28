-- Comptes et protection des pixels (à exécuter une fois dans Supabase, après supabase-setup.sql).
-- Les mots de passe sont chiffrés avec bcrypt (pgcrypto). Ils ne sont jamais lisibles.

create extension if not exists pgcrypto with schema extensions;

-- Comptes : un nom de compte (unique, sans tenir compte de la casse) et un mot de passe chiffré.
create table if not exists public.accounts (
  id uuid primary key default gen_random_uuid(),
  username text not null check (username ~ '^[A-Za-z0-9_-]{3,24}$'),
  username_lower text generated always as (lower(username)) stored,
  password_hash text not null,
  is_admin boolean not null default false,
  created_at timestamptz not null default now()
);

create unique index if not exists accounts_username_lower_key
  on public.accounts (username_lower);

-- Sessions : un jeton aléatoire par connexion (seul son empreinte sha256 est gardé).
create table if not exists public.sessions (
  token_hash text primary key,
  account_id uuid not null references public.accounts (id) on delete cascade,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '30 days'
);

create index if not exists sessions_account_id_idx on public.sessions (account_id);

-- Aucun accès direct aux tables de comptes depuis le site : tout passe par les fonctions.
alter table public.accounts enable row level security;
alter table public.sessions enable row level security;
revoke all on public.accounts from anon, authenticated;
revoke all on public.sessions from anon, authenticated;

-- Colonne propriétaire sur les pixels (vide pour les anciens pixels).
alter table public.pixels
  add column if not exists account_id uuid references public.accounts (id) on delete set null;

-- Crée une session et renvoie le jeton en clair (usage interne uniquement).
create or replace function public._create_session(p_account_id uuid)
returns text
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_token text;
begin
  delete from public.sessions where expires_at <= now();
  v_token := encode(gen_random_bytes(32), 'hex');
  insert into public.sessions (token_hash, account_id)
  values (encode(digest(v_token, 'sha256'), 'hex'), p_account_id);
  return v_token;
end $$;

revoke all on function public._create_session(uuid) from public;

-- Inscription : nom de compte + mot de passe. Renvoie une session.
create or replace function public.account_signup(p_username text, p_password text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_username text := btrim(coalesce(p_username, ''));
  v_password text := coalesce(p_password, '');
  v_id uuid;
  v_admin boolean;
  v_token text;
begin
  if v_username !~ '^[A-Za-z0-9_-]{3,24}$' then
    return jsonb_build_object('error', 'Le nom de compte doit faire 3 à 24 caractères : lettres, chiffres, _ ou -.');
  end if;
  if char_length(v_password) < 6 then
    return jsonb_build_object('error', 'Le mot de passe doit faire au moins 6 caractères.');
  end if;
  if char_length(v_password) > 72 then
    return jsonb_build_object('error', 'Le mot de passe doit faire au plus 72 caractères.');
  end if;
  if exists (select 1 from public.accounts where username_lower = lower(v_username)) then
    return jsonb_build_object('error', 'Ce nom de compte est déjà pris.');
  end if;

  insert into public.accounts (username, password_hash)
  values (v_username, crypt(v_password, gen_salt('bf', 10)))
  returning id, is_admin into v_id, v_admin;

  v_token := public._create_session(v_id);
  return jsonb_build_object('token', v_token, 'username', v_username, 'account_id', v_id, 'is_admin', v_admin);
exception
  when unique_violation then
    return jsonb_build_object('error', 'Ce nom de compte est déjà pris.');
end $$;

-- Connexion : nom de compte + mot de passe. Renvoie une session.
create or replace function public.account_login(p_username text, p_password text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_account public.accounts%rowtype;
  v_token text;
begin
  select * into v_account
  from public.accounts
  where username_lower = lower(btrim(coalesce(p_username, '')));

  if not found or v_account.password_hash <> crypt(coalesce(p_password, ''), v_account.password_hash) then
    return jsonb_build_object('error', 'Nom de compte ou mot de passe incorrect.');
  end if;

  v_token := public._create_session(v_account.id);
  return jsonb_build_object(
    'token', v_token,
    'username', v_account.username,
    'account_id', v_account.id,
    'is_admin', v_account.is_admin
  );
end $$;

-- Vérifie une session et renvoie les infos du compte.
create or replace function public.account_me(p_token text)
returns jsonb
language sql
stable
security definer
set search_path = public, extensions
as $$
  select coalesce(
    (
      select jsonb_build_object('username', a.username, 'account_id', a.id, 'is_admin', a.is_admin)
      from public.sessions s
      join public.accounts a on a.id = s.account_id
      where s.token_hash = encode(digest(coalesce(p_token, ''), 'sha256'), 'hex')
        and s.expires_at > now()
    ),
    jsonb_build_object('error', 'Session expirée. Reconnecte-toi.')
  );
$$;

-- Déconnexion : supprime la session.
create or replace function public.account_logout(p_token text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  delete from public.sessions
  where token_hash = encode(digest(coalesce(p_token, ''), 'sha256'), 'hex');
  return jsonb_build_object('ok', true);
end $$;

-- Écriture des pixels : seulement pour un compte connecté, et seulement sur ses propres pixels
-- (sauf un administrateur, qui peut tout modifier).
create or replace function public.pixel_upsert(p_token text, p_rows jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_account public.accounts%rowtype;
  v_result jsonb;
begin
  select a.* into v_account
  from public.sessions s
  join public.accounts a on a.id = s.account_id
  where s.token_hash = encode(digest(coalesce(p_token, ''), 'sha256'), 'hex')
    and s.expires_at > now();
  if not found then
    return jsonb_build_object('error', 'Session expirée. Reconnecte-toi.');
  end if;
  if p_rows is null or jsonb_typeof(p_rows) <> 'array' or jsonb_array_length(p_rows) > 2000 then
    return jsonb_build_object('error', 'Données invalides.');
  end if;

  with input as (
    select x, y, color
    from jsonb_to_recordset(p_rows) as r(x integer, y integer, color text)
    where x between -1000000 and 1000000
      and y between -1000000 and 1000000
      and color ~ '^#[0-9a-fA-F]{6}$'
  ), upserted as (
    insert into public.pixels (x, y, color, author, updated_at, account_id)
    select x, y, color, v_account.username, now(), v_account.id from input
    on conflict (x, y) do update
      set color = excluded.color,
          author = excluded.author,
          updated_at = excluded.updated_at,
          account_id = excluded.account_id
      where public.pixels.account_id = v_account.id or v_account.is_admin
    returning x, y
  )
  select jsonb_build_object(
    'saved', (select count(*) from upserted),
    'refused', coalesce((
      select jsonb_agg(jsonb_build_object('x', i.x, 'y', i.y))
      from input i
      where not exists (select 1 from upserted u where u.x = i.x and u.y = i.y)
    ), '[]'::jsonb)
  ) into v_result;

  return v_result;
end $$;

-- Effacement des pixels : seulement les siens (ou tous, pour un administrateur).
create or replace function public.pixel_delete_cells(p_token text, p_cells jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_account public.accounts%rowtype;
  v_result jsonb;
begin
  select a.* into v_account
  from public.sessions s
  join public.accounts a on a.id = s.account_id
  where s.token_hash = encode(digest(coalesce(p_token, ''), 'sha256'), 'hex')
    and s.expires_at > now();
  if not found then
    return jsonb_build_object('error', 'Session expirée. Reconnecte-toi.');
  end if;
  if p_cells is null or jsonb_typeof(p_cells) <> 'array' or jsonb_array_length(p_cells) > 5000 then
    return jsonb_build_object('error', 'Données invalides.');
  end if;

  with input as (
    select distinct x, y
    from jsonb_to_recordset(p_cells) as r(x integer, y integer)
    where x between -1000000 and 1000000
      and y between -1000000 and 1000000
  ), deleted as (
    delete from public.pixels p
    using input i
    where p.x = i.x and p.y = i.y
      and (p.account_id = v_account.id or v_account.is_admin)
    returning p.x, p.y
  )
  select jsonb_build_object(
    'deleted', (select count(*) from deleted),
    'refused', coalesce((
      select jsonb_agg(jsonb_build_object('x', i.x, 'y', i.y))
      from input i
      where not exists (select 1 from deleted d where d.x = i.x and d.y = i.y)
    ), '[]'::jsonb)
  ) into v_result;

  return v_result;
end $$;

-- Sécurité des pixels : lecture publique, aucune écriture directe.
-- Toutes les écritures passent par pixel_upsert / pixel_delete_cells.
alter table public.pixels enable row level security;

drop policy if exists "pixels_insert" on public.pixels;
drop policy if exists "pixels_update" on public.pixels;
drop policy if exists "pixels_delete" on public.pixels;
drop policy if exists "pixels_select" on public.pixels;
create policy "pixels_select" on public.pixels
  for select using (true);

revoke insert, update, delete, truncate on public.pixels from anon, authenticated;
grant select on public.pixels to anon, authenticated;

-- Droits d'appel des fonctions depuis le site.
revoke all on function public.account_signup(text, text) from public;
revoke all on function public.account_login(text, text) from public;
revoke all on function public.account_me(text) from public;
revoke all on function public.account_logout(text) from public;
revoke all on function public.pixel_upsert(text, jsonb) from public;
revoke all on function public.pixel_delete_cells(text, jsonb) from public;

grant execute on function public.account_signup(text, text) to anon, authenticated;
grant execute on function public.account_login(text, text) to anon, authenticated;
grant execute on function public.account_me(text) to anon, authenticated;
grant execute on function public.account_logout(text) to anon, authenticated;
grant execute on function public.pixel_upsert(text, jsonb) to anon, authenticated;
grant execute on function public.pixel_delete_cells(text, jsonb) to anon, authenticated;

-- Dire à l'API (PostgREST) de recharger la liste des fonctions.
notify pgrst, 'reload schema';
