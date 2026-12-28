-- Le tableau des souvenirs : amis, post-its, photos, lettres privées, sons, dessins.
-- À exécuter une fois dans Supabase, après chat-setup.sql.
-- Tout passe par des fonctions SQL : aucun accès direct aux tables.

-- ====================== Amis ======================

create table if not exists public.friend_requests (
  id uuid primary key default gen_random_uuid(),
  requester_id uuid not null references public.accounts (id) on delete cascade,
  addressee_id uuid not null references public.accounts (id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'declined')),
  created_at timestamptz not null default now(),
  responded_at timestamptz,
  check (requester_id <> addressee_id)
);

create index if not exists friend_requests_requester_idx on public.friend_requests (requester_id, status);
create index if not exists friend_requests_addressee_idx on public.friend_requests (addressee_id, status);

alter table public.friend_requests enable row level security;
revoke all on public.friend_requests from anon, authenticated;

-- Rechercher des comptes (pour ajouter des amis).
create or replace function public.friend_search(p_token text, p_query text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_account public.accounts%rowtype;
  v_q text := btrim(coalesce(p_query, ''));
  v_like text;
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
  if char_length(v_q) < 2 then
    return jsonb_build_object('accounts', '[]'::jsonb);
  end if;

  v_like := '%' || replace(replace(replace(lower(v_q), '\', '\\'), '%', '\%'), '_', '\_') || '%';

  select jsonb_build_object('accounts', coalesce(jsonb_agg(jsonb_build_object(
    'account_id', r.id,
    'username', r.username,
    'relation', r.relation,
    'request_id', r.request_id
  ) order by r.username_lower), '[]'::jsonb))
  into v_result
  from (
    select a.id, a.username, a.username_lower,
      case
        when exists (
          select 1 from public.friend_requests f
          where f.status = 'accepted'
            and ((f.requester_id = v_account.id and f.addressee_id = a.id)
              or (f.requester_id = a.id and f.addressee_id = v_account.id))
        ) then 'friend'
        when exists (
          select 1 from public.friend_requests f
          where f.status = 'pending' and f.requester_id = v_account.id and f.addressee_id = a.id
        ) then 'pending_out'
        when exists (
          select 1 from public.friend_requests f
          where f.status = 'pending' and f.requester_id = a.id and f.addressee_id = v_account.id
        ) then 'pending_in'
        else 'none'
      end as relation,
      (
        select f.id from public.friend_requests f
        where f.status = 'pending'
          and ((f.requester_id = v_account.id and f.addressee_id = a.id)
            or (f.requester_id = a.id and f.addressee_id = v_account.id))
        limit 1
      ) as request_id
    from public.accounts a
    where a.id <> v_account.id
      and a.username_lower like v_like escape '\'
    order by a.username_lower
    limit 20
  ) r;

  return v_result;
end $$;

-- Envoyer une demande d'ami (une seule toutes les 5 secondes).
create or replace function public.friend_request(p_token text, p_username text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_account public.accounts%rowtype;
  v_target public.accounts%rowtype;
  v_last timestamptz;
  v_req public.friend_requests%rowtype;
begin
  select a.* into v_account
  from public.sessions s
  join public.accounts a on a.id = s.account_id
  where s.token_hash = encode(digest(coalesce(p_token, ''), 'sha256'), 'hex')
    and s.expires_at > now();
  if not found then
    return jsonb_build_object('error', 'Session expirée. Reconnecte-toi.');
  end if;

  select * into v_target from public.accounts
  where username_lower = lower(btrim(coalesce(p_username, '')));
  if not found then
    return jsonb_build_object('error', 'Ce compte n''existe pas.');
  end if;
  if v_target.id = v_account.id then
    return jsonb_build_object('error', 'Tu ne peux pas t''ajouter toi-même.');
  end if;

  select max(created_at) into v_last from public.friend_requests where requester_id = v_account.id;
  if v_last is not null and now() - v_last < interval '5 seconds' then
    return jsonb_build_object('error', 'Attends 5 secondes avant d''envoyer une autre demande.');
  end if;

  if exists (
    select 1 from public.friend_requests f
    where f.status = 'accepted'
      and ((f.requester_id = v_account.id and f.addressee_id = v_target.id)
        or (f.requester_id = v_target.id and f.addressee_id = v_account.id))
  ) then
    return jsonb_build_object('error', 'Vous êtes déjà amis.');
  end if;
  if exists (
    select 1 from public.friend_requests f
    where f.status = 'pending' and f.requester_id = v_account.id and f.addressee_id = v_target.id
  ) then
    return jsonb_build_object('error', 'Demande déjà envoyée à ' || v_target.username || '.');
  end if;
  if exists (
    select 1 from public.friend_requests f
    where f.status = 'pending' and f.requester_id = v_target.id and f.addressee_id = v_account.id
  ) then
    return jsonb_build_object('error', v_target.username || ' t''a déjà envoyé une demande. Accepte-la dans ta liste d''amis.');
  end if;

  delete from public.friend_requests f
  where f.status = 'declined'
    and ((f.requester_id = v_account.id and f.addressee_id = v_target.id)
      or (f.requester_id = v_target.id and f.addressee_id = v_account.id));

  insert into public.friend_requests (requester_id, addressee_id)
  values (v_account.id, v_target.id)
  returning * into v_req;

  return jsonb_build_object('ok', true, 'request_id', v_req.id);
end $$;

-- Accepter ou refuser une demande d'ami (seulement la personne qui la reçoit).
create or replace function public.friend_respond(p_token text, p_request_id uuid, p_accept boolean)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_account public.accounts%rowtype;
  v_req public.friend_requests%rowtype;
begin
  select a.* into v_account
  from public.sessions s
  join public.accounts a on a.id = s.account_id
  where s.token_hash = encode(digest(coalesce(p_token, ''), 'sha256'), 'hex')
    and s.expires_at > now();
  if not found then
    return jsonb_build_object('error', 'Session expirée. Reconnecte-toi.');
  end if;

  select * into v_req from public.friend_requests
  where id = p_request_id and addressee_id = v_account.id and status = 'pending';
  if not found then
    return jsonb_build_object('error', 'Demande introuvable.');
  end if;

  update public.friend_requests
  set status = case when coalesce(p_accept, false) then 'accepted' else 'declined' end,
      responded_at = now()
  where id = v_req.id;

  return jsonb_build_object('ok', true);
end $$;

-- Liste des amis, des demandes reçues et des demandes envoyées.
create or replace function public.friend_list(p_token text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_account public.accounts%rowtype;
begin
  select a.* into v_account
  from public.sessions s
  join public.accounts a on a.id = s.account_id
  where s.token_hash = encode(digest(coalesce(p_token, ''), 'sha256'), 'hex')
    and s.expires_at > now();
  if not found then
    return jsonb_build_object('error', 'Session expirée. Reconnecte-toi.');
  end if;

  return jsonb_build_object(
    'friends', coalesce((
      select jsonb_agg(jsonb_build_object('account_id', a.id, 'username', a.username) order by a.username_lower)
      from public.friend_requests f
      join public.accounts a
        on a.id = case when f.requester_id = v_account.id then f.addressee_id else f.requester_id end
      where f.status = 'accepted'
        and (f.requester_id = v_account.id or f.addressee_id = v_account.id)
    ), '[]'::jsonb),
    'incoming', coalesce((
      select jsonb_agg(jsonb_build_object(
        'request_id', f.id, 'account_id', a.id, 'username', a.username, 'created_at', f.created_at
      ) order by f.created_at desc)
      from public.friend_requests f
      join public.accounts a on a.id = f.requester_id
      where f.addressee_id = v_account.id and f.status = 'pending'
    ), '[]'::jsonb),
    'outgoing', coalesce((
      select jsonb_agg(jsonb_build_object(
        'request_id', f.id, 'account_id', a.id, 'username', a.username, 'created_at', f.created_at
      ) order by f.created_at desc)
      from public.friend_requests f
      join public.accounts a on a.id = f.addressee_id
      where f.requester_id = v_account.id and f.status = 'pending'
    ), '[]'::jsonb)
  );
end $$;

-- Retirer un ami.
create or replace function public.friend_remove(p_token text, p_account_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_account public.accounts%rowtype;
begin
  select a.* into v_account
  from public.sessions s
  join public.accounts a on a.id = s.account_id
  where s.token_hash = encode(digest(coalesce(p_token, ''), 'sha256'), 'hex')
    and s.expires_at > now();
  if not found then
    return jsonb_build_object('error', 'Session expirée. Reconnecte-toi.');
  end if;

  delete from public.friend_requests f
  where f.status = 'accepted'
    and ((f.requester_id = v_account.id and f.addressee_id = p_account_id)
      or (f.requester_id = p_account_id and f.addressee_id = v_account.id));

  return jsonb_build_object('ok', true);
end $$;

-- ====================== Le tableau des souvenirs ======================

create table if not exists public.board_items (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.accounts (id) on delete cascade,
  owner_name text not null,
  type text not null check (type in ('postit', 'photo', 'letter', 'audio', 'stroke')),
  x double precision not null default 0,
  y double precision not null default 0,
  rotation real not null default 0,
  width real,
  color text,
  body text,
  media_path text,
  duration real,
  points jsonb,
  size real,
  recipient_id uuid references public.accounts (id) on delete cascade,
  recipient_name text,
  opened_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists board_items_created_idx on public.board_items (created_at);
create index if not exists board_items_recipient_idx on public.board_items (recipient_id);

alter table public.board_items enable row level security;
revoke all on public.board_items from anon, authenticated;

-- Lister les souvenirs du tableau. Le texte des lettres n'est jamais renvoyé ici.
create or replace function public.board_list(p_token text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_account_id uuid;
  v_result jsonb;
begin
  select a.id into v_account_id
  from public.sessions s
  join public.accounts a on a.id = s.account_id
  where s.token_hash = encode(digest(coalesce(p_token, ''), 'sha256'), 'hex')
    and s.expires_at > now();

  select jsonb_build_object('items', coalesce(jsonb_agg(jsonb_build_object(
    'id', i.id,
    'owner_id', i.owner_id,
    'owner_name', i.owner_name,
    'type', i.type,
    'x', i.x,
    'y', i.y,
    'rotation', i.rotation,
    'width', i.width,
    'color', i.color,
    'body', case when i.type = 'letter' then null else i.body end,
    'media_path', i.media_path,
    'duration', i.duration,
    'points', i.points,
    'size', i.size,
    'recipient_id', i.recipient_id,
    'recipient_name', i.recipient_name,
    'opened', i.opened_at is not null,
    'is_recipient', (v_account_id is not null and i.recipient_id = v_account_id),
    'is_owner', (v_account_id is not null and i.owner_id = v_account_id),
    'created_at', i.created_at
  ) order by i.created_at), '[]'::jsonb))
  into v_result
  from (
    select * from public.board_items
    order by created_at desc
    limit 2000
  ) i;

  return v_result;
end $$;

-- Ajouter un post-it.
create or replace function public.board_add_postit(
  p_token text, p_x double precision, p_y double precision, p_text text, p_color text, p_rotation real
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_account public.accounts%rowtype;
  v_text text := btrim(replace(coalesce(p_text, ''), E'\r', ''));
  v_color text := coalesce(p_color, '#f7e27a');
  v_rot real := least(45, greatest(-45, coalesce(p_rotation, 0)));
  v_item public.board_items%rowtype;
begin
  select a.* into v_account
  from public.sessions s
  join public.accounts a on a.id = s.account_id
  where s.token_hash = encode(digest(coalesce(p_token, ''), 'sha256'), 'hex')
    and s.expires_at > now();
  if not found then
    return jsonb_build_object('error', 'Session expirée. Reconnecte-toi.');
  end if;
  if p_x is null or p_y is null or abs(p_x) > 1000000 or abs(p_y) > 1000000 then
    return jsonb_build_object('error', 'Position invalide.');
  end if;
  if v_text = '' or char_length(v_text) > 300 or translate(v_text, E'\n', '') ~ '[[:cntrl:]]' then
    return jsonb_build_object('error', 'Le post-it doit faire 1 à 300 caractères.');
  end if;
  if v_color !~ '^#[0-9a-fA-F]{6}$' then
    v_color := '#f7e27a';
  end if;

  insert into public.board_items (owner_id, owner_name, type, x, y, rotation, width, color, body)
  values (v_account.id, v_account.username, 'postit', p_x, p_y, v_rot, 190, v_color, v_text)
  returning * into v_item;

  return jsonb_build_object('item', jsonb_build_object(
    'id', v_item.id, 'owner_id', v_item.owner_id, 'owner_name', v_item.owner_name,
    'type', 'postit', 'x', v_item.x, 'y', v_item.y, 'rotation', v_item.rotation,
    'width', v_item.width, 'color', v_item.color, 'body', v_item.body,
    'is_owner', true, 'is_recipient', false, 'opened', false, 'created_at', v_item.created_at
  ));
end $$;

-- Écrire une lettre à un ami. Seul le destinataire pourra l'ouvrir.
create or replace function public.board_add_letter(
  p_token text, p_x double precision, p_y double precision, p_recipient text, p_text text, p_rotation real
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_account public.accounts%rowtype;
  v_target public.accounts%rowtype;
  v_text text := btrim(replace(coalesce(p_text, ''), E'\r', ''));
  v_rot real := least(45, greatest(-45, coalesce(p_rotation, 0)));
  v_item public.board_items%rowtype;
begin
  select a.* into v_account
  from public.sessions s
  join public.accounts a on a.id = s.account_id
  where s.token_hash = encode(digest(coalesce(p_token, ''), 'sha256'), 'hex')
    and s.expires_at > now();
  if not found then
    return jsonb_build_object('error', 'Session expirée. Reconnecte-toi.');
  end if;
  if p_x is null or p_y is null or abs(p_x) > 1000000 or abs(p_y) > 1000000 then
    return jsonb_build_object('error', 'Position invalide.');
  end if;
  if v_text = '' or char_length(v_text) > 2000 or translate(v_text, E'\n', '') ~ '[[:cntrl:]]' then
    return jsonb_build_object('error', 'La lettre doit faire 1 à 2000 caractères.');
  end if;

  select * into v_target from public.accounts where username_lower = lower(btrim(coalesce(p_recipient, '')));
  if not found then
    return jsonb_build_object('error', 'Choisis un ami à qui envoyer la lettre.');
  end if;
  if not exists (
    select 1 from public.friend_requests f
    where f.status = 'accepted'
      and ((f.requester_id = v_account.id and f.addressee_id = v_target.id)
        or (f.requester_id = v_target.id and f.addressee_id = v_account.id))
  ) then
    return jsonb_build_object('error', 'Tu peux écrire une lettre seulement à un ami.');
  end if;

  insert into public.board_items (
    owner_id, owner_name, type, x, y, rotation, width, body, recipient_id, recipient_name
  )
  values (v_account.id, v_account.username, 'letter', p_x, p_y, v_rot, 190, v_text, v_target.id, v_target.username)
  returning * into v_item;

  return jsonb_build_object('item', jsonb_build_object(
    'id', v_item.id, 'owner_id', v_item.owner_id, 'owner_name', v_item.owner_name,
    'type', 'letter', 'x', v_item.x, 'y', v_item.y, 'rotation', v_item.rotation,
    'width', v_item.width, 'recipient_name', v_item.recipient_name,
    'is_owner', true, 'is_recipient', false, 'opened', false, 'body', null, 'created_at', v_item.created_at
  ));
end $$;

-- Ouvrir une lettre : seulement la personne choisie.
create or replace function public.board_open_letter(p_token text, p_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_account public.accounts%rowtype;
  v_item public.board_items%rowtype;
begin
  select a.* into v_account
  from public.sessions s
  join public.accounts a on a.id = s.account_id
  where s.token_hash = encode(digest(coalesce(p_token, ''), 'sha256'), 'hex')
    and s.expires_at > now();
  if not found then
    return jsonb_build_object('error', 'Session expirée. Reconnecte-toi.');
  end if;

  select * into v_item from public.board_items where id = p_id and type = 'letter';
  if not found then
    return jsonb_build_object('error', 'Cette lettre n''existe plus.');
  end if;
  if v_item.recipient_id is distinct from v_account.id then
    return jsonb_build_object('error', 'Cette lettre est pour quelqu''un d''autre. Seul son destinataire peut l''ouvrir.');
  end if;

  update public.board_items set opened_at = coalesce(opened_at, now()) where id = v_item.id;

  return jsonb_build_object('letter', jsonb_build_object(
    'id', v_item.id,
    'owner_name', v_item.owner_name,
    'recipient_name', v_item.recipient_name,
    'body', v_item.body,
    'created_at', v_item.created_at
  ));
end $$;

-- Ajouter une photo ou un son (déjà envoyé dans le stockage en ligne).
create or replace function public.board_add_media(
  p_token text, p_type text, p_x double precision, p_y double precision,
  p_rotation real, p_width real, p_media_path text, p_duration real
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_account public.accounts%rowtype;
  v_type text := coalesce(p_type, '');
  v_rot real := least(45, greatest(-45, coalesce(p_rotation, 0)));
  v_width real := least(520, greatest(120, coalesce(p_width, 210)));
  v_dur real;
  v_item public.board_items%rowtype;
begin
  select a.* into v_account
  from public.sessions s
  join public.accounts a on a.id = s.account_id
  where s.token_hash = encode(digest(coalesce(p_token, ''), 'sha256'), 'hex')
    and s.expires_at > now();
  if not found then
    return jsonb_build_object('error', 'Session expirée. Reconnecte-toi.');
  end if;
  if v_type not in ('photo', 'audio') then
    return jsonb_build_object('error', 'Type de souvenir invalide.');
  end if;
  if p_x is null or p_y is null or abs(p_x) > 1000000 or abs(p_y) > 1000000 then
    return jsonb_build_object('error', 'Position invalide.');
  end if;
  if coalesce(p_media_path, '') = ''
    or char_length(p_media_path) > 200
    or position('..' in p_media_path) > 0
    or p_media_path !~ '^[0-9a-f-]{36}/[A-Za-z0-9._-]+$'
    or split_part(p_media_path, '/', 1) <> v_account.id::text then
    return jsonb_build_object('error', 'Fichier invalide.');
  end if;
  if v_type = 'audio' then
    v_dur := least(600, greatest(0, coalesce(p_duration, 0)));
  end if;

  insert into public.board_items (
    owner_id, owner_name, type, x, y, rotation, width, media_path, duration
  )
  values (v_account.id, v_account.username, v_type, p_x, p_y, v_rot, v_width, p_media_path, v_dur)
  returning * into v_item;

  return jsonb_build_object('item', jsonb_build_object(
    'id', v_item.id, 'owner_id', v_item.owner_id, 'owner_name', v_item.owner_name,
    'type', v_item.type, 'x', v_item.x, 'y', v_item.y, 'rotation', v_item.rotation,
    'width', v_item.width, 'media_path', v_item.media_path, 'duration', v_item.duration,
    'is_owner', true, 'is_recipient', false, 'opened', false, 'created_at', v_item.created_at
  ));
end $$;

-- Ajouter un trait de crayon lumineux.
create or replace function public.board_add_stroke(p_token text, p_points jsonb, p_size real)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_account public.accounts%rowtype;
  v_size real := least(30, greatest(1, coalesce(p_size, 4)));
  v_bad boolean;
  v_item public.board_items%rowtype;
begin
  select a.* into v_account
  from public.sessions s
  join public.accounts a on a.id = s.account_id
  where s.token_hash = encode(digest(coalesce(p_token, ''), 'sha256'), 'hex')
    and s.expires_at > now();
  if not found then
    return jsonb_build_object('error', 'Session expirée. Reconnecte-toi.');
  end if;
  if p_points is null or jsonb_typeof(p_points) <> 'array'
    or jsonb_array_length(p_points) < 1 or jsonb_array_length(p_points) > 4000 then
    return jsonb_build_object('error', 'Dessin invalide.');
  end if;

  select exists (
    select 1
    from jsonb_array_elements(p_points) e
    where case
      when jsonb_typeof(e) <> 'array' then true
      when jsonb_typeof(e -> 0) <> 'number' or jsonb_typeof(e -> 1) <> 'number' then true
      else abs((e ->> 0)::double precision) > 1000000 or abs((e ->> 1)::double precision) > 1000000
    end
  ) into v_bad;
  if v_bad then
    return jsonb_build_object('error', 'Dessin invalide.');
  end if;

  insert into public.board_items (owner_id, owner_name, type, x, y, rotation, points, size)
  values (v_account.id, v_account.username, 'stroke', 0, 0, 0, p_points, v_size)
  returning * into v_item;

  return jsonb_build_object('item', jsonb_build_object(
    'id', v_item.id, 'owner_id', v_item.owner_id, 'owner_name', v_item.owner_name,
    'type', 'stroke', 'x', 0, 'y', 0, 'rotation', 0, 'points', v_item.points, 'size', v_item.size,
    'is_owner', true, 'is_recipient', false, 'opened', false, 'created_at', v_item.created_at
  ));
end $$;

-- Supprimer un souvenir (son auteur, ou un administrateur).
create or replace function public.board_delete_item(p_token text, p_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_account public.accounts%rowtype;
  v_item public.board_items%rowtype;
begin
  select a.* into v_account
  from public.sessions s
  join public.accounts a on a.id = s.account_id
  where s.token_hash = encode(digest(coalesce(p_token, ''), 'sha256'), 'hex')
    and s.expires_at > now();
  if not found then
    return jsonb_build_object('error', 'Session expirée. Reconnecte-toi.');
  end if;

  select * into v_item from public.board_items where id = p_id;
  if not found then
    return jsonb_build_object('error', 'Ce souvenir n''existe plus.');
  end if;
  if v_item.owner_id <> v_account.id and not v_account.is_admin then
    return jsonb_build_object('error', 'Ce souvenir appartient à quelqu''un d''autre.');
  end if;

  delete from public.board_items where id = v_item.id;
  return jsonb_build_object('ok', true);
end $$;

-- Droits d'appel des fonctions depuis le site.
revoke all on function public.friend_search(text, text) from public;
revoke all on function public.friend_request(text, text) from public;
revoke all on function public.friend_respond(text, uuid, boolean) from public;
revoke all on function public.friend_list(text) from public;
revoke all on function public.friend_remove(text, uuid) from public;
revoke all on function public.board_list(text) from public;
revoke all on function public.board_add_postit(text, double precision, double precision, text, text, real) from public;
revoke all on function public.board_add_letter(text, double precision, double precision, text, text, real) from public;
revoke all on function public.board_open_letter(text, uuid) from public;
revoke all on function public.board_add_media(text, text, double precision, double precision, real, real, text, real) from public;
revoke all on function public.board_add_stroke(text, jsonb, real) from public;
revoke all on function public.board_delete_item(text, uuid) from public;

grant execute on function public.friend_search(text, text) to anon, authenticated;
grant execute on function public.friend_request(text, text) to anon, authenticated;
grant execute on function public.friend_respond(text, uuid, boolean) to anon, authenticated;
grant execute on function public.friend_list(text) to anon, authenticated;
grant execute on function public.friend_remove(text, uuid) to anon, authenticated;
grant execute on function public.board_list(text) to anon, authenticated;
grant execute on function public.board_add_postit(text, double precision, double precision, text, text, real) to anon, authenticated;
grant execute on function public.board_add_letter(text, double precision, double precision, text, text, real) to anon, authenticated;
grant execute on function public.board_open_letter(text, uuid) to anon, authenticated;
grant execute on function public.board_add_media(text, text, double precision, double precision, real, real, text, real) to anon, authenticated;
grant execute on function public.board_add_stroke(text, jsonb, real) to anon, authenticated;
grant execute on function public.board_delete_item(text, uuid) to anon, authenticated;

-- ====================== Stockage des photos et des sons ======================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'souvenirs', 'souvenirs', true, 10485760,
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'audio/webm', 'audio/mpeg', 'audio/mp4', 'audio/ogg', 'audio/wav', 'audio/x-wav', 'audio/aac']
)
on conflict (id) do update
set public = true,
    file_size_limit = 10485760,
    allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'audio/webm', 'audio/mpeg', 'audio/mp4', 'audio/ogg', 'audio/wav', 'audio/x-wav', 'audio/aac'];

drop policy if exists "souvenirs_public_read" on storage.objects;
drop policy if exists "souvenirs_public_insert" on storage.objects;

create policy "souvenirs_public_read" on storage.objects
  for select to anon, authenticated
  using (bucket_id = 'souvenirs');

create policy "souvenirs_public_insert" on storage.objects
  for insert to anon, authenticated
  with check (bucket_id = 'souvenirs');

-- Dire à l'API (PostgREST) de recharger la liste des fonctions.
notify pgrst, 'reload schema';
