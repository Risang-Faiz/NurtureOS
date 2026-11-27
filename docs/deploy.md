# Deploy Polaris ke Vercel — langkah demi langkah

Panduan ini untuk pemilik situs. Semua langkah yang butuh akun, password, atau nilai rahasia
**kamu kerjakan sendiri**. Ikuti urutannya; tiap langkah ada tanda "✓ berhasil kalau…".

**Yang dibutuhkan (semua ada paket gratisnya):**
- Akun **GitHub** (tempat menyimpan kode).
- Akun **Vercel** (tempat situs berjalan). Daftar pakai akun GitHub supaya langsung terhubung.
- Database **Neon** dan penyimpanan gambar **Vercel Blob** — keduanya dibuat dari dalam Vercel,
  tidak perlu daftar terpisah.

Waktu: kira-kira 30–45 menit untuk pertama kali.

---

## 1. Siapkan nilai rahasia (di laptop)

Buka terminal di folder proyek, lalu jalankan:

```powershell
npm run hash-password
```

Ketik password yang nanti dipakai untuk masuk ke `/admin` (tidak kelihatan saat diketik).
Hasilnya satu baris `scrypt:...:...` → ini **OWNER_PASSWORD_HASH**.

```powershell
npm run gen-secret
```

Hasilnya `SESSION_SECRET=...` → bagian setelah `=` adalah **SESSION_SECRET**.

Simpan dua nilai itu plus email login kamu (**OWNER_EMAIL**) di tempat aman (password manager).
Jangan pakai nilai dari `.env.local` — itu khusus untuk tes lokal.

✓ berhasil kalau kamu punya 3 nilai: OWNER_EMAIL, OWNER_PASSWORD_HASH, SESSION_SECRET.

> Jangan pernah menaruh nilai-nilai ini di file yang di-commit, di chat, atau di screenshot.

---

## 2. Simpan kode di GitHub

1. Di github.com → **New repository**. Nama bebas (misal `polaris`), pilih **Private**,
   jangan centang "Add a README".
2. GitHub menampilkan alamat repo, misal `https://github.com/NAMAKAMU/polaris.git`.
3. Di terminal folder proyek (ganti alamatnya dengan punyamu):

```powershell
git remote add origin https://github.com/NAMAKAMU/polaris.git
```

```powershell
git push -u origin main
```

Yang **tidak** ikut terkirim (sudah diatur di `.gitignore`): `Design References/`, `.env.local`,
folder `.data/` (database & upload lokal).

✓ berhasil kalau file-file proyek terlihat di halaman repo GitHub.

---

## 3. Buat proyek di Vercel

1. vercel.com → **Add New… → Project** → pilih repo `polaris` → **Import**.
2. Framework terdeteksi otomatis sebagai **Next.js**. Build command & output biarkan default.
3. Buka **Environment Variables**, tambahkan tiga ini (nama persis, nilai tanpa tanda kutip):

| Nama | Nilai |
|---|---|
| `OWNER_EMAIL` | email login kamu |
| `OWNER_PASSWORD_HASH` | baris `scrypt:...` dari langkah 1 |
| `SESSION_SECRET` | nilai dari langkah 1 |

4. Klik **Deploy**. Tunggu sampai selesai (2–4 menit).

✓ berhasil kalau alamat `https://NAMA-PROYEK.vercel.app` membuka bukit dengan isi contoh.
Pada tahap ini `/admin` masih bilang "No database configured" — itu normal.

---

## 4. Sambungkan database (Neon)

1. Di proyek Vercel → tab **Storage** → **Create Database** → pilih **Neon** (Postgres) →
   ikuti langkahnya (region: pilih yang dekat, misal Singapore).
2. Saat ditanya environment, **centang Production saja**. (Kalau Preview ikut dicentang, versi
   uji coba situs bisa mengubah isi situs asli.)
3. Vercel otomatis menambahkan `DATABASE_URL` ke Environment Variables.

### Buat tabel-tabelnya (sekali saja)

Database baru masih kosong; tabelnya dibuat dari laptop:

1. Di Vercel → Storage → database Neon kamu → cari connection string yang **unpooled**
   (biasanya bernama `DATABASE_URL_UNPOOLED`; klik "Show secret" lalu salin). Kalau tidak ada,
   `DATABASE_URL` biasa juga bisa dipakai.
2. Di terminal folder proyek:

```powershell
$env:DATABASE_URL="TEMPEL_CONNECTION_STRING_DI_SINI"
```

```powershell
npm run db:migrate
```

```powershell
Remove-Item Env:DATABASE_URL
```

✓ berhasil kalau `db:migrate` selesai tanpa error merah.

---

## 5. Sambungkan penyimpanan gambar (Vercel Blob)

1. Proyek Vercel → **Storage** → **Create** → **Blob** → buat store → **Connect** ke proyek ini
   (Production).
2. Vercel otomatis menambahkan `BLOB_READ_WRITE_TOKEN`.

---

## 6. Deploy ulang supaya semua setelan terpakai

Proyek Vercel → **Deployments** → deployment teratas → menu **⋯** → **Redeploy**.

✓ berhasil kalau:
- `https://NAMA-PROYEK.vercel.app/login` → login dengan email + password dari langkah 1 → masuk `/admin`.
- `/admin` tidak lagi bilang "No database configured".

---

## 7. Isi situsnya

Database production mulai **kosong**: sampai kamu menyimpan About, situs memakai profil contoh, dan
bagian Work kosong sampai ada proyek yang di-publish.

1. `/admin` → **About**: nama, headline, bio, skill, foto, sosmed, email → Save.
2. `/admin` → **Projects** → tambah proyek, upload cover + galeri, tulis cerita (pakai `## Judul`
   untuk tiap bab), centang **Published** dan **Featured** untuk yang tampil di beranda.
3. `/admin` → **Settings**: halaman rahasia on/off + alamatnya, suara default on/off.

Perubahan muncul di situs pada kunjungan berikutnya (refresh halaman).

Foto besar dari HP otomatis diperkecil ke 2560 px sebelum dikirim (Vercel menolak kiriman di
atas 4,5 MB). GIF tidak diperkecil, jadi maksimal 4 MB.

---

## 8. Domain sendiri (opsional)

1. Proyek Vercel → **Settings → Domains** → tambahkan domainmu, ikuti petunjuk DNS-nya.
2. Tambahkan Environment Variable `SITE_URL` = `https://domainkamu.com`, lalu Redeploy
   (supaya link di gambar share & sitemap memakai domain itu).

---

## Kalau ada masalah

| Gejala | Penyebab biasa | Solusi |
|---|---|---|
| Login selalu gagal | Hash/email salah ketik, ada spasi atau tanda kutip | Cek tiga env login di Vercel, Redeploy. Setelah 5x gagal, tunggu 15 menit |
| Upload gambar error | Blob belum tersambung, atau belum Redeploy | Ulangi langkah 5 dan 6 |
| `/admin` bilang "No database configured" | `DATABASE_URL` belum ada di Production | Ulangi langkah 4, lalu Redeploy |
| Error saat build / halaman error soal tabel | Tabel belum dibuat | Jalankan `npm run db:migrate` (langkah 4) |
| Isi baru belum muncul | Halaman lama masih di cache browser | Refresh keras (Ctrl+Shift+R) |
| Semua orang ter-logout | `SESSION_SECRET` diganti | Normal; login lagi |

---

## Nanti, setiap ada perubahan kode

- Cukup `git push`. Vercel otomatis: (1) memperbarui struktur database production kalau ada file
  baru di folder `drizzle/`, lalu (2) build & deploy versi baru. Tidak perlu `db:migrate` manual lagi.
- Kalau pembaruan database gagal, deploy berhenti dan situs lama tetap jalan. Lihat log di Vercel →
  Deployments → deployment yang gagal (cari baris `[migrate]`).
- Versi uji coba (Preview) tidak menyentuh database.
- `npm run db:migrate` (langkah 4) tetap bisa dipakai manual kalau perlu. Di PowerShell yang
  memblokir skrip, pakai `npm.cmd run db:migrate`.

## Keamanan singkat

- Rahasia hanya di Environment Variables Vercel dan password manager-mu.
- Setiap halaman `/admin` dan setiap tombol simpan memeriksa login di server; orang lain bisa
  melihat situs tapi tidak bisa mengubah isinya.
- Kalau curiga password bocor: buat hash baru (langkah 1), ganti `OWNER_PASSWORD_HASH` dan
  `SESSION_SECRET` di Vercel, Redeploy.
