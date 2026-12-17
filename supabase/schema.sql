-- Jalankan skrip ini di Supabase Dashboard -> SQL Editor -> New query
-- Proyek: oggymvyatcwtlipdlovz (Kebun Raya Gunung Tidar)
-- Akses tabel dilakukan langsung dari index.html menggunakan publishable/anon key publik.

create table if not exists public.anggarankuy_store (
  key text primary key,
  value text not null,
  updated_at timestamptz not null default now(),
  updated_by text
);

create index if not exists idx_anggarankuy_store_updated_at
  on public.anggarankuy_store (updated_at desc);

grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on table public.anggarankuy_store to anon, authenticated;

alter table public.anggarankuy_store enable row level security;

drop policy if exists "Allow read anggarankuy_store" on public.anggarankuy_store;
create policy "Allow read anggarankuy_store"
  on public.anggarankuy_store
  for select
  to anon, authenticated
  using (true);

drop policy if exists "Allow insert anggarankuy_store" on public.anggarankuy_store;
create policy "Allow insert anggarankuy_store"
  on public.anggarankuy_store
  for insert
  to anon, authenticated
  with check (true);

drop policy if exists "Allow update anggarankuy_store" on public.anggarankuy_store;
create policy "Allow update anggarankuy_store"
  on public.anggarankuy_store
  for update
  to anon, authenticated
  using (true)
  with check (true);

drop policy if exists "Allow delete anggarankuy_store" on public.anggarankuy_store;
create policy "Allow delete anggarankuy_store"
  on public.anggarankuy_store
  for delete
  to anon, authenticated
  using (true);
