-- À exécuter une seule fois dans Supabase : SQL Editor > New query > Run.

-- Table des pixels : une ligne par case (x, y)
create table if not exists public.pixels (
  x integer not null,
  y integer not null,
  color text not null check (color ~ '^#[0-9a-fA-F]{6}$'),
  author text not null check (char_length(btrim(author)) between 1 and 24),
  updated_at timestamptz not null default now(),
  primary key (x, y)
);

-- Sécurité : lecture publique, écriture limitée aux valeurs valides
alter table public.pixels enable row level security;

drop policy if exists "pixels_select" on public.pixels;
create policy "pixels_select" on public.pixels
  for select using (true);

drop policy if exists "pixels_insert" on public.pixels;
create policy "pixels_insert" on public.pixels
  for insert to anon, authenticated
  with check (
    x between -1000000 and 1000000
    and y between -1000000 and 1000000
    and color ~ '^#[0-9a-fA-F]{6}$'
    and char_length(btrim(author)) between 1 and 24
  );

drop policy if exists "pixels_update" on public.pixels;
create policy "pixels_update" on public.pixels
  for update to anon, authenticated
  using (true)
  with check (
    x between -1000000 and 1000000
    and y between -1000000 and 1000000
    and color ~ '^#[0-9a-fA-F]{6}$'
    and char_length(btrim(author)) between 1 and 24
  );

drop policy if exists "pixels_delete" on public.pixels;
create policy "pixels_delete" on public.pixels
  for delete to anon, authenticated
  using (true);

grant select, insert, update, delete on public.pixels to anon, authenticated;

-- Temps réel : prévenir les autres visiteurs quand un pixel change
do $$
begin
  alter publication supabase_realtime add table public.pixels;
exception
  when duplicate_object then null;
end $$;
