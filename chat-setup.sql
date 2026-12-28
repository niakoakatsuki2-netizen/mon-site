-- Discussion anonyme : salons privés (nom + code) et messages anonymes.
-- À exécuter une fois dans Supabase, après accounts-setup.sql.
-- Les codes des salons sont chiffrés avec bcrypt (pgcrypto). Ils ne sont jamais lisibles.
-- Un salon sans activité depuis 7 jours est supprimé avec ses messages.

create table if not exists public.chat_rooms (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  name_lower text generated always as (lower(name)) stored,
  code_hash text not null,
  created_at timestamptz not null default now(),
  last_activity timestamptz not null default now()
);

create unique index if not exists chat_rooms_name_lower_key
  on public.chat_rooms (name_lower);

create table if not exists public.chat_messages (
  id bigserial primary key,
  room_id uuid not null references public.chat_rooms (id) on delete cascade,
  alias text not null,
  body text not null,
  created_at timestamptz not null default now()
);

create index if not exists chat_messages_room_id_idx
  on public.chat_messages (room_id, id);

-- Aucun accès direct aux tables : tout passe par les fonctions.
-- Un compte connecté est nécessaire (même vérification de session que pour les pixels).
alter table public.chat_rooms enable row level security;
alter table public.chat_messages enable row level security;
revoke all on public.chat_rooms from anon, authenticated;
revoke all on public.chat_messages from anon, authenticated;
revoke all on sequence public.chat_messages_id_seq from anon, authenticated;

-- Créer un salon : nom (3 à 24 caractères) + code secret (4 à 32 caractères).
create or replace function public.chat_create_room(p_token text, p_name text, p_code text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_account public.accounts%rowtype;
  v_name text := btrim(coalesce(p_name, ''));
  v_code text := coalesce(p_code, '');
  v_room public.chat_rooms%rowtype;
begin
  select a.* into v_account
  from public.sessions s
  join public.accounts a on a.id = s.account_id
  where s.token_hash = encode(digest(coalesce(p_token, ''), 'sha256'), 'hex')
    and s.expires_at > now();
  if not found then
    return jsonb_build_object('error', 'Session expirée. Reconnecte-toi.');
  end if;
  if char_length(v_name) < 3 or char_length(v_name) > 24 or v_name ~ '[[:cntrl:]]' then
    return jsonb_build_object('error', 'Le nom du salon doit faire 3 à 24 caractères.');
  end if;
  if char_length(v_code) < 4 or char_length(v_code) > 32 or v_code ~ '[[:cntrl:]]' then
    return jsonb_build_object('error', 'Le code du salon doit faire 4 à 32 caractères.');
  end if;

  delete from public.chat_rooms where last_activity < now() - interval '7 days';

  if exists (select 1 from public.chat_rooms where name_lower = lower(v_name)) then
    return jsonb_build_object('error', 'Ce nom de salon est déjà pris. Choisis un autre nom, ou rejoins-le avec son code.');
  end if;

  insert into public.chat_rooms (name, code_hash)
  values (v_name, crypt(v_code, gen_salt('bf', 10)))
  returning * into v_room;

  return jsonb_build_object('room', jsonb_build_object('id', v_room.id, 'name', v_room.name));
exception
  when unique_violation then
    return jsonb_build_object('error', 'Ce nom de salon est déjà pris. Choisis un autre nom, ou rejoins-le avec son code.');
end $$;

-- Rejoindre un salon : nom + code. Même message d'erreur si le nom ou le code est faux.
create or replace function public.chat_join_room(p_token text, p_name text, p_code text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_account public.accounts%rowtype;
  v_name text := btrim(coalesce(p_name, ''));
  v_code text := coalesce(p_code, '');
  v_room public.chat_rooms%rowtype;
begin
  select a.* into v_account
  from public.sessions s
  join public.accounts a on a.id = s.account_id
  where s.token_hash = encode(digest(coalesce(p_token, ''), 'sha256'), 'hex')
    and s.expires_at > now();
  if not found then
    return jsonb_build_object('error', 'Session expirée. Reconnecte-toi.');
  end if;

  delete from public.chat_rooms where last_activity < now() - interval '7 days';

  select * into v_room from public.chat_rooms where name_lower = lower(v_name);
  if not found or v_room.code_hash <> crypt(v_code, v_room.code_hash) then
    return jsonb_build_object('error', 'Nom du salon ou code incorrect.');
  end if;

  update public.chat_rooms set last_activity = now() where id = v_room.id;
  return jsonb_build_object('room', jsonb_build_object('id', v_room.id, 'name', v_room.name));
end $$;

-- Envoyer un message anonyme (surnom + texte, sans le nom du compte).
create or replace function public.chat_send(p_token text, p_room_id uuid, p_alias text, p_body text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_account public.accounts%rowtype;
  v_alias text := btrim(coalesce(p_alias, ''));
  v_body text := btrim(coalesce(p_body, ''));
  v_msg public.chat_messages%rowtype;
begin
  select a.* into v_account
  from public.sessions s
  join public.accounts a on a.id = s.account_id
  where s.token_hash = encode(digest(coalesce(p_token, ''), 'sha256'), 'hex')
    and s.expires_at > now();
  if not found then
    return jsonb_build_object('error', 'Session expirée. Reconnecte-toi.');
  end if;

  if v_alias = '' or char_length(v_alias) > 24 or v_alias ~ '[[:cntrl:]]' then
    v_alias := 'Anonyme';
  end if;
  if v_body = '' or char_length(v_body) > 500 or v_body ~ '[[:cntrl:]]' then
    return jsonb_build_object('error', 'Le message doit faire 1 à 500 caractères.');
  end if;
  if not exists (select 1 from public.chat_rooms where id = p_room_id) then
    return jsonb_build_object('error', 'Ce salon n''existe plus.');
  end if;

  insert into public.chat_messages (room_id, alias, body)
  values (p_room_id, v_alias, v_body)
  returning * into v_msg;
  update public.chat_rooms set last_activity = now() where id = p_room_id;

  return jsonb_build_object('message', jsonb_build_object(
    'id', v_msg.id,
    'alias', v_msg.alias,
    'body', v_msg.body,
    'created_at', v_msg.created_at
  ));
end $$;

-- Lire les nouveaux messages d'un salon (après le dernier numéro connu).
create or replace function public.chat_read(p_token text, p_room_id uuid, p_after bigint default 0)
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
  if not exists (select 1 from public.chat_rooms where id = p_room_id) then
    return jsonb_build_object('error', 'Ce salon n''existe plus.');
  end if;

  select jsonb_build_object(
    'messages',
    coalesce(jsonb_agg(jsonb_build_object(
      'id', m.id,
      'alias', m.alias,
      'body', m.body,
      'created_at', m.created_at
    ) order by m.id), '[]'::jsonb)
  ) into v_result
  from (
    select id, alias, body, created_at
    from public.chat_messages
    where room_id = p_room_id
      and id > greatest(coalesce(p_after, 0), 0)
    order by id asc
    limit 200
  ) m;

  return v_result;
end $$;

-- Droits d'appel des fonctions depuis le site.
revoke all on function public.chat_create_room(text, text, text) from public;
revoke all on function public.chat_join_room(text, text, text) from public;
revoke all on function public.chat_send(text, uuid, text, text) from public;
revoke all on function public.chat_read(text, uuid, bigint) from public;

grant execute on function public.chat_create_room(text, text, text) to anon, authenticated;
grant execute on function public.chat_join_room(text, text, text) to anon, authenticated;
grant execute on function public.chat_send(text, uuid, text, text) to anon, authenticated;
grant execute on function public.chat_read(text, uuid, bigint) to anon, authenticated;

-- Dire à l'API (PostgREST) de recharger la liste des fonctions.
notify pgrst, 'reload schema';
