-- Pages HTML : publier un fichier .html et l'afficher dans un cadre isolé.
-- À exécuter une fois dans Supabase, après souvenirs-setup.sql.
-- Le code HTML est gardé en base, pas dans le stockage de fichiers.
-- Tout passe par des fonctions SQL : aucun accès direct à la table.

create table if not exists public.html_pages (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.accounts (id) on delete cascade,
  owner_name text not null,
  title text not null,
  code text not null,
  created_at timestamptz not null default now()
);

create index if not exists html_pages_created_idx on public.html_pages (created_at desc);

alter table public.html_pages enable row level security;
revoke all on public.html_pages from anon, authenticated;

-- Liste des pages publiées (sans le code).
create or replace function public.html_list(p_token text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_account_id uuid;
begin
  select a.id into v_account_id
  from public.sessions s
  join public.accounts a on a.id = s.account_id
  where s.token_hash = encode(digest(coalesce(p_token, ''), 'sha256'), 'hex')
    and s.expires_at > now();

  return jsonb_build_object('pages', coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', p.id,
      'owner_id', p.owner_id,
      'owner_name', p.owner_name,
      'title', p.title,
      'created_at', p.created_at,
      'is_owner', (v_account_id is not null and p.owner_id = v_account_id)
    ) order by p.created_at desc)
    from (
      select * from public.html_pages
      order by created_at desc
      limit 200
    ) p
  ), '[]'::jsonb));
end $$;

-- Publier une page HTML (compte obligatoire).
create or replace function public.html_add(p_token text, p_title text, p_code text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_account public.accounts%rowtype;
  v_title text := left(btrim(coalesce(p_title, '')), 60);
  v_code text := coalesce(p_code, '');
  v_page public.html_pages%rowtype;
begin
  select a.* into v_account
  from public.sessions s
  join public.accounts a on a.id = s.account_id
  where s.token_hash = encode(digest(coalesce(p_token, ''), 'sha256'), 'hex')
    and s.expires_at > now();
  if not found then
    return jsonb_build_object('error', 'Session expirée. Reconnecte-toi.');
  end if;

  if v_title = '' then
    v_title := 'Page sans titre';
  end if;
  if translate(v_title, E'\t', ' ') ~ '[[:cntrl:]]' then
    return jsonb_build_object('error', 'Le titre de la page est invalide.');
  end if;
  if v_code = '' or char_length(v_code) > 300000 then
    return jsonb_build_object('error', 'La page doit faire 1 à 300 000 caractères (300 Ko max).');
  end if;

  insert into public.html_pages (owner_id, owner_name, title, code)
  values (v_account.id, v_account.username, v_title, v_code)
  returning * into v_page;

  return jsonb_build_object('page', jsonb_build_object(
    'id', v_page.id,
    'owner_id', v_page.owner_id,
    'owner_name', v_page.owner_name,
    'title', v_page.title,
    'created_at', v_page.created_at,
    'is_owner', true
  ));
end $$;

-- Lire le code d'une page (pour l'afficher dans le cadre).
create or replace function public.html_get(p_token text, p_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_page public.html_pages%rowtype;
begin
  select * into v_page from public.html_pages where id = p_id;
  if not found then
    return jsonb_build_object('error', 'Cette page n''existe plus.');
  end if;

  return jsonb_build_object('page', jsonb_build_object(
    'id', v_page.id,
    'owner_id', v_page.owner_id,
    'owner_name', v_page.owner_name,
    'title', v_page.title,
    'code', v_page.code,
    'created_at', v_page.created_at
  ));
end $$;

-- Supprimer une page (son auteur, ou un administrateur).
create or replace function public.html_delete(p_token text, p_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_account public.accounts%rowtype;
  v_page public.html_pages%rowtype;
begin
  select a.* into v_account
  from public.sessions s
  join public.accounts a on a.id = s.account_id
  where s.token_hash = encode(digest(coalesce(p_token, ''), 'sha256'), 'hex')
    and s.expires_at > now();
  if not found then
    return jsonb_build_object('error', 'Session expirée. Reconnecte-toi.');
  end if;

  select * into v_page from public.html_pages where id = p_id;
  if not found then
    return jsonb_build_object('error', 'Cette page n''existe plus.');
  end if;
  if v_page.owner_id <> v_account.id and not v_account.is_admin then
    return jsonb_build_object('error', 'Cette page appartient à quelqu''un d''autre.');
  end if;

  delete from public.html_pages where id = v_page.id;
  return jsonb_build_object('ok', true);
end $$;

revoke all on function public.html_list(text) from public;
revoke all on function public.html_add(text, text, text) from public;
revoke all on function public.html_get(text, uuid) from public;
revoke all on function public.html_delete(text, uuid) from public;

grant execute on function public.html_list(text) to anon, authenticated;
grant execute on function public.html_add(text, text, text) to anon, authenticated;
grant execute on function public.html_get(text, uuid) to anon, authenticated;
grant execute on function public.html_delete(text, uuid) to anon, authenticated;

notify pgrst, 'reload schema';
