-- Améliorations : réactions sur les souvenirs, changement de mot de passe,
-- compteur de pixels et repères (waypoints) partagés sur la toile.
-- À exécuter une fois dans Supabase (SQL Editor > New query > Run), après
-- creativite-setup.sql.

-- ====================== Réactions sur les souvenirs ======================

create table if not exists public.board_reactions (
  item_id uuid not null references public.board_items (id) on delete cascade,
  account_id uuid not null references public.accounts (id) on delete cascade,
  reaction text not null check (reaction in ('heart', 'thumb')),
  created_at timestamptz not null default now(),
  primary key (item_id, account_id)
);

alter table public.board_reactions enable row level security;
revoke all on public.board_reactions from anon, authenticated;

-- Ajouter, changer ou retirer (p_reaction null) sa réaction sur un souvenir.
create or replace function public.board_react(p_token text, p_id uuid, p_reaction text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_account public.accounts%rowtype;
  v_item public.board_items%rowtype;
  v_r text := nullif(btrim(coalesce(p_reaction, '')), '');
  v_counts jsonb;
  v_mine text;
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
  if v_item.type = 'letter' then
    return jsonb_build_object('error', 'On ne peut pas réagir à une lettre.');
  end if;
  if v_r is not null and v_r not in ('heart', 'thumb') then
    return jsonb_build_object('error', 'Réaction invalide.');
  end if;

  if v_r is null then
    delete from public.board_reactions where item_id = p_id and account_id = v_account.id;
  else
    insert into public.board_reactions (item_id, account_id, reaction)
    values (p_id, v_account.id, v_r)
    on conflict (item_id, account_id) do update
      set reaction = excluded.reaction,
          created_at = now()
      where public.board_reactions.reaction is distinct from excluded.reaction;
  end if;

  select jsonb_build_object(
    'heart', count(*) filter (where reaction = 'heart'),
    'thumb', count(*) filter (where reaction = 'thumb')
  ) into v_counts
  from public.board_reactions
  where item_id = p_id;

  select reaction into v_mine
  from public.board_reactions
  where item_id = p_id and account_id = v_account.id;

  return jsonb_build_object('reactions', v_counts, 'my_reaction', v_mine);
end $$;

-- Nouvelle liste des souvenirs : avec le nombre de réactions et la sienne.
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
    'reactions', jsonb_build_object(
      'heart', (select count(*) from public.board_reactions r where r.item_id = i.id and r.reaction = 'heart'),
      'thumb', (select count(*) from public.board_reactions r where r.item_id = i.id and r.reaction = 'thumb')
    ),
    'my_reaction', (
      select r.reaction from public.board_reactions r
      where r.item_id = i.id and r.account_id = v_account_id
    ),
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

-- ====================== Mot de passe ======================

-- Changer son mot de passe (il faut donner l'ancien).
create or replace function public.account_change_password(
  p_token text, p_old_password text, p_new_password text
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_account public.accounts%rowtype;
  v_new text := coalesce(p_new_password, '');
begin
  select a.* into v_account
  from public.sessions s
  join public.accounts a on a.id = s.account_id
  where s.token_hash = encode(digest(coalesce(p_token, ''), 'sha256'), 'hex')
    and s.expires_at > now();
  if not found then
    return jsonb_build_object('error', 'Session expirée. Reconnecte-toi.');
  end if;
  if v_account.password_hash <> crypt(coalesce(p_old_password, ''), v_account.password_hash) then
    return jsonb_build_object('error', 'Le mot de passe actuel est incorrect.');
  end if;
  if char_length(v_new) < 6 then
    return jsonb_build_object('error', 'Le nouveau mot de passe doit faire au moins 6 caractères.');
  end if;
  if char_length(v_new) > 72 then
    return jsonb_build_object('error', 'Le nouveau mot de passe doit faire au plus 72 caractères.');
  end if;

  update public.accounts
  set password_hash = crypt(v_new, gen_salt('bf', 10))
  where id = v_account.id;

  return jsonb_build_object('ok', true);
end $$;

-- ====================== Compteur de pixels ======================

-- Nombre total de pixels, son nombre à soi, et classement des 10 premiers.
create or replace function public.pixel_stats(p_token text default null)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_account_id uuid;
begin
  if p_token is not null and p_token <> '' then
    select a.id into v_account_id
    from public.sessions s
    join public.accounts a on a.id = s.account_id
    where s.token_hash = encode(digest(p_token, 'sha256'), 'hex')
      and s.expires_at > now();
  end if;

  return jsonb_build_object(
    'total', (select count(*) from public.pixels),
    'mine', case
      when v_account_id is not null then (select count(*) from public.pixels where account_id = v_account_id)
      else 0
    end,
    'top', coalesce((
      select jsonb_agg(jsonb_build_object('username', t.author, 'count', t.n) order by t.n desc, t.author)
      from (
        select author, count(*) as n
        from public.pixels
        where author is not null and btrim(author) <> ''
        group by author
        order by n desc, author
        limit 10
      ) t
    ), '[]'::jsonb)
  );
end $$;

-- ====================== Repères (waypoints) partagés ======================

-- Un repère = une case de la toile (x, y) + un nom. Tous les visiteurs les voient.
create table if not exists public.waypoints (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.accounts (id) on delete cascade,
  owner_name text not null,
  x integer not null check (x between -1000000 and 1000000),
  y integer not null check (y between -1000000 and 1000000),
  label text not null check (char_length(btrim(label)) between 1 and 30),
  created_at timestamptz not null default now()
);

create index if not exists waypoints_created_idx on public.waypoints (created_at);
create index if not exists waypoints_owner_idx on public.waypoints (owner_id);

alter table public.waypoints enable row level security;

drop policy if exists "waypoints_select" on public.waypoints;
create policy "waypoints_select" on public.waypoints
  for select using (true);

revoke insert, update, delete, truncate on public.waypoints from anon, authenticated;
grant select on public.waypoints to anon, authenticated;

-- Poser un repère (compte obligatoire ; 30 repères max par compte ; 2 s entre deux).
create or replace function public.waypoint_add(
  p_token text, p_x integer, p_y integer, p_label text
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_account public.accounts%rowtype;
  v_label text := btrim(replace(coalesce(p_label, ''), E'\r', ' '));
  v_last timestamptz;
  v_wp public.waypoints%rowtype;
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
  if v_label = '' or char_length(v_label) > 30 or v_label ~ E'[\n\t]' then
    return jsonb_build_object('error', 'Le nom du repère doit faire 1 à 30 caractères.');
  end if;
  if (select count(*) from public.waypoints where owner_id = v_account.id) >= 30 then
    return jsonb_build_object('error', 'Tu as déjà 30 repères. Supprime-en un avant d''en poser un autre.');
  end if;
  select max(created_at) into v_last from public.waypoints where owner_id = v_account.id;
  if v_last is not null and now() - v_last < interval '2 seconds' then
    return jsonb_build_object('error', 'Attends 2 secondes avant de poser un autre repère.');
  end if;

  insert into public.waypoints (owner_id, owner_name, x, y, label)
  values (v_account.id, v_account.username, p_x, p_y, v_label)
  returning * into v_wp;

  return jsonb_build_object('waypoint', jsonb_build_object(
    'id', v_wp.id,
    'owner_id', v_wp.owner_id,
    'owner_name', v_wp.owner_name,
    'x', v_wp.x,
    'y', v_wp.y,
    'label', v_wp.label,
    'is_owner', true,
    'created_at', v_wp.created_at
  ));
end $$;

-- Supprimer un repère (son auteur, ou un administrateur).
create or replace function public.waypoint_delete(p_token text, p_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_account public.accounts%rowtype;
  v_wp public.waypoints%rowtype;
begin
  select a.* into v_account
  from public.sessions s
  join public.accounts a on a.id = s.account_id
  where s.token_hash = encode(digest(coalesce(p_token, ''), 'sha256'), 'hex')
    and s.expires_at > now();
  if not found then
    return jsonb_build_object('error', 'Session expirée. Reconnecte-toi.');
  end if;

  select * into v_wp from public.waypoints where id = p_id;
  if not found then
    return jsonb_build_object('error', 'Ce repère n''existe plus.');
  end if;
  if v_wp.owner_id <> v_account.id and not v_account.is_admin then
    return jsonb_build_object('error', 'Ce repère appartient à quelqu''un d''autre.');
  end if;

  delete from public.waypoints where id = v_wp.id;
  return jsonb_build_object('ok', true);
end $$;

-- Temps réel : prévenir les autres visiteurs quand un repère change.
do $$
begin
  alter publication supabase_realtime add table public.waypoints;
exception
  when duplicate_object then null;
end $$;

-- Droits d'appel des fonctions depuis le site.
revoke all on function public.board_react(text, uuid, text) from public;
revoke all on function public.board_list(text) from public;
revoke all on function public.account_change_password(text, text, text) from public;
revoke all on function public.pixel_stats(text) from public;
revoke all on function public.waypoint_add(text, integer, integer, text) from public;
revoke all on function public.waypoint_delete(text, uuid) from public;

grant execute on function public.board_react(text, uuid, text) to anon, authenticated;
grant execute on function public.board_list(text) to anon, authenticated;
grant execute on function public.account_change_password(text, text, text) to anon, authenticated;
grant execute on function public.pixel_stats(text) to anon, authenticated;
grant execute on function public.waypoint_add(text, integer, integer, text) to anon, authenticated;
grant execute on function public.waypoint_delete(text, uuid) to anon, authenticated;

-- Dire à l'API (PostgREST) de recharger la liste des fonctions.
notify pgrst, 'reload schema';
