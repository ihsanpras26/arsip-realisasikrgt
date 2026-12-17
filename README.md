# Arsip & Realisasi Anggaran KRGT

Aplikasi web satu halaman untuk pencatatan arsip belanja dan monitoring realisasi anggaran Kebun Raya Gunung Tidar (KRGT).

## Fitur

- **Arsip Belanja** — tambah, cari, dan kelola data arsip belanja beserta status SPJ.
- **Laporan Realisasi Anggaran** — ringkasan pagu, realisasi, sisa pagu, dan persentase realisasi per kategori belanja (Januari–Desember).
- **Ekspor Excel** — unduh data arsip maupun laporan realisasi dalam format `.xlsx` (SheetJS).
- **Link Tampil Saja** — bagikan tautan mode hanya-baca.
- **Sinkronisasi Cloud (Supabase)** — data tersinkronisasi otomatis antar-perangkat langsung melalui REST API Supabase (`SUPABASE_CONFIG` di `index.html`) dengan fallback `localStorage`.

## Setup Supabase

1. Jalankan skrip SQL di `supabase/schema.sql` melalui **Supabase Dashboard → SQL Editor** pada proyek `oggymvyatcwtlipdlovz`.
2. Koneksi langsung di `index.html` hanya menggunakan **URL + publishable/anon key publik** (tidak menyimpan `secret key` di sisi browser).
3. Endpoint serverless opsional `api/sync.js` tetap tersedia di Vercel jika suatu saat ingin menggunakan mode server-side dengan Environment Variables (`SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY`).

## Menjalankan

Buka `index.html` langsung di browser, atau jalankan server statis sederhana:

```bash
python -m http.server 8000
```

Lalu akses `http://localhost:8000`.

## Teknologi

HTML, Tailwind CSS (CDN), Font Awesome, SheetJS, dan JavaScript vanilla.
