-- Jalankan skrip ini di Supabase Dashboard -> SQL Editor -> New query
-- Proyek: anggaranku (Kebun Raya Gunung Tidar)
-- Akses tabel dilakukan server-side dari Vercel (/api/sync) menggunakan SUPABASE_SECRET_KEY
-- sehingga RLS aktif tanpa akses langsung anon dari publik.

create table if not exists public.anggarankuy_store (
  key text primary key,
  value text not null,
  updated_at timestamptz not null default now(),
  updated_by text
);

create index if not exists idx_anggarankuy_store_updated_at
  on public.anggarankuy_store (updated_at desc);

alter table public.anggarankuy_store enable row level security;
