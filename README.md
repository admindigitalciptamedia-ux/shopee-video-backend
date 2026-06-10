# Backend Vercel untuk Pengunduh Video Shopee

Folder ini adalah versi backend yang disiapkan khusus untuk Vercel.

## Upload ke GitHub

1. Buat repository GitHub baru.
2. Upload semua isi folder `vercel-backend`, bukan folder luarnya.
3. Struktur di repository harus seperti ini:

```text
api/
  _shared.js
  analyze.js
  download.js
  health.js
package.json
vercel.json
```

## Deploy di Vercel

1. Login ke Vercel.
2. Pilih **Add New Project**.
3. Pilih repository GitHub yang berisi backend ini.
4. Framework preset: pilih **Other**.
5. Build command: kosongkan.
6. Output directory: kosongkan.
7. Install command: biarkan default.
8. Deploy.

## Environment Variables

Di Vercel, buka **Project Settings** lalu **Environment Variables**.

Tambahkan:

```env
ALLOWED_ORIGINS=https://namabloganda.blogspot.com
REQUEST_TIMEOUT_MS=25000
MAX_DOWNLOAD_BYTES=250000000
DOWNLOAD_TTL_MS=600000
DOWNLOAD_SECRET=isi-dengan-teks-rahasia-panjang
```

Contoh `DOWNLOAD_SECRET`:

```text
shopee-downloader-2026-rahasia-ubah-sendiri
```

Setelah menambah environment variables, redeploy project.

## Tes Backend

Setelah deploy, buka:

```text
https://nama-project.vercel.app/api/health
```

Jika berhasil, responsnya:

```json
{ "ok": true }
```

## Hubungkan ke Blogger

Di file frontend Blogger, cari:

```js
const API_BASE = "https://backend-anda.example.com";
```

Ganti menjadi URL Vercel Anda:

```js
const API_BASE = "https://nama-project.vercel.app";
```

## Catatan

Vercel menjalankan backend sebagai fungsi serverless di folder `api`. Proses membuka halaman Shopee memakai Chromium serverless, jadi kadang perlu paket Vercel berbayar atau pengaturan durasi lebih panjang jika halaman Shopee lambat.
