# Rencana revisi: navigasi bab + dua perbaikan di Thanks

Status: **menunggu persetujuan pemilik**. Belum ada kode yang diubah.
Ditulis 2026-12-23 dari riset UI/UX (post @maxinspo, 7 galeri referensi, dan situs live).
Dikerjakan di sesi terpisah, setelah pemilik mengetik **"OKE TERAPKAN"**.

Kalau rencana ini bertentangan dengan `docs/brief.md`, brief yang menang.

## 1. Masalah

| # | Masalah | Bukti |
|---|---|---|
| 1 | Tidak ada jalan pintas ke karya. Daftar bab hanya ada di Contents. Setelah lewat, yang tetap terlihat cuma "Say hi" dan "Sound". | Di situs live, Contents ada 3 layar ke bawah. Work mulai di layar ke-5,2 (desktop 1024×768) dan ke-6,2 (HP 375×812). |
| 2 | Petunjuk "psst… press the sun 7×" menimpa tombol LinkedIn di kartu kontak. | Diukur di 1024×768: saat Thanks pas di atas layar, petunjuk masih 60% terlihat dan berada di dalam area kartu. |
| 3 | Tombol Sound menutupi awal teks footer saat halaman mentok di bawah. | Terlihat di situs live, ukuran desktop. |

Target brief bagian 7: pengunjung buru-buru melihat karya terbaik dalam 30 detik.
**Target revisi ini:** setelah melewati Opening, Work selalu bisa dicapai dengan satu klik di desktop
dan dua ketukan di HP.

## 2. Pendekatan yang dipertimbangkan

| Pilihan | Kelebihan | Kekurangan | Putusan |
|---|---|---|---|
| A. Garis bab di tepi kanan, versi pil di HP | Selalu ada, kecil, cocok dengan cerita "satu hari" | Perlu dua bentuk | **Dipilih** |
| B. Navbar biasa di atas | Paling dikenal orang | Menutup langit, terasa seperti template, berebut tempat dengan "Say hi" | Tidak |
| C. Hanya tombol "See the work" di Opening | Paling sedikit kode | Tidak membantu setelah Opening, tidak menunjukkan posisi | Tidak |

Dibuat sendiri, **tanpa paket baru**. Idenya dari Line Sidebar dan Chapter Rail (React Bits), kodenya tidak disalin.

## 3. Desain

### 3a. Desktop: garis bab

Tampil di layar ≥768 px dengan mouse/trackpad (`md:pointer-fine:`).

```
                                      ┌────┐
                                      │  – │  01
                                      │  – │  02
                                      │  – │  03
                         ( 04  Work ) │ ● –│  04  <- bab aktif, titik matahari
                                      │  – │  05
                                      └────┘
```

- **Tempat:** `fixed`, tepi kanan, tengah vertikal. Lebar sekitar 36 px dan jarak 6 px dari tepi,
  supaya muat di ruang kosong 48 px (`md:px-12`) dan tidak menutupi konten.
- **Isi:** bab 01 Hello, 02 Contents, 03 About, 04 Work, 05 Thanks. Opening tidak masuk.
- **Tampilan:** pil putih yang sama dengan "Say hi" di `main` (`border-white/60 bg-white/80
  backdrop-blur-md shadow-card`), garis warna `ink`. Latar ini menjaga garis tetap terbaca dari pagi sampai senja.
- **Bab aktif:** garis lebih panjang dan pekat, ditambah titik matahari kecil warna `--sun-color`
  dengan garis tepi `ink` tipis (warna mataharinya bisa hampir putih saat siang).
- **Titik matahari** meluncur ke bab baru dengan `transform` + `ease-drift`. Bergerak hanya saat bab
  berganti, bukan tiap frame scroll.
- **Hover atau fokus:** label "04 Work" muncul di kiri garis sebagai pil kecil. Area klik tiap bab
  selebar pil dan setinggi 40 px.
- **Klik:** `scrollTo("#work")` dari `useSmoothScroll()`, sama seperti Contents.

### 3b. HP dan layar sentuh: pil bab

```
 [ Sound off ]                 [ 04 Work  ^ ]
```

- **Tempat:** kanan bawah, sejajar tombol Sound (`right-4 bottom-4`), mudah dijangkau jempol.
- **Isi pil:** nomor dan nama bab aktif. Tinggi minimal 44 px.
- **Ketuk:** daftar lima bab terbuka di atas pil, tiap baris minimal 44 px. Bab aktif ditandai titik matahari.
- **Menutup:** pilih bab, ketuk di luar, atau Esc.
- **Teknik:** `popover="auto"` bawaan browser + `popoverTarget`. Tutup lewat Esc dan ketuk luar
  sudah ditangani browser. Posisi bawaannya (tengah layar) harus ditimpa.

### 3c. Aturan bersama

- **Kapan muncul:** setelah Opening terlewati, ambang sama dengan "Say hi" (`scrollY > innerHeight * 0.7`).
  Opening tetap bersih. Tidak seperti "Say hi", navigasi tetap tampil di Thanks.
- **Saat tersembunyi:** pakai `inert`, supaya tidak bisa difokus keyboard atau dibaca screen reader.
- **Bab aktif:** bab yang melewati garis tengah layar. Pakai `IntersectionObserver` dengan
  `rootMargin: "-50% 0px -50% 0px"`. Tanpa state React per frame.
- **Aksesibilitas:** `<nav aria-label="Jump to a chapter">` (beda dari "Chapters" di Contents),
  daftar `<ol>`, tautan asli `href="#work"`, `aria-current="true"` di bab aktif, fokus terlihat jelas.
- **Reduced motion:** lompat langsung dan titik pindah tanpa animasi. Sudah ditangani `SmoothScroll`
  dan aturan global di `globals.css`.
- **Telur paskah:** beri `data-no-egg` supaya klik di navigasi tidak dihitung sebagai klik matahari.
- **Teks baru** masuk `src/content/copy.ts`. Nomor dan nama bab dari `HOME_CHAPTERS`.
- **Hanya di home.** Halaman proyek sudah punya "Back to the hill" dan "All work".

### 3d. Petunjuk matahari tidak boleh menimpa konten

**Penyebab:** petunjuk hanya mengikuti jam langit (t 0,715–0,792). Ia tidak tahu ada kartu atau judul di tempat itu.
Memindahkannya ke atas matahari saja tidak cukup, karena di sebagian posisi ia akan menimpa judul "Thanks for watching".

**Perbaikan** di `src/effects/SecretEgg.tsx`:
1. Tandai elemen yang tidak boleh tertimpa dengan `data-hint-block`: judul dan kartu kontak di
   `Ending.tsx`, serta kartu proyek dan kartu kosong di `Work.tsx`.
2. Selama petunjuk aktif, bandingkan kotaknya (+12 px jarak) dengan elemen itu.
3. Coba posisi di bawah matahari, lalu di atas. Kalau dua-duanya menimpa, petunjuk memudar.
4. Beri transisi opacity singkat supaya tidak berkedip saat pindah posisi.
5. Ukur kotak elemen hanya saat petunjuk aktif. Di luar rentang itu tidak ada kerja tambahan.

Perkiraan dari pengukuran 1024×768 (Work kosong): petunjuk masih punya ruang di atas matahari sebelum Thanks
penuh di layar. Dengan proyek asli jaraknya berbeda, jadi wajib dicek ulang.

### 3e. Footer tidak tertutup

Di `src/components/home/Ending.tsx`, ganti `pb-8` jadi `pb-20` dan tambah `md:pb-24` di akhir class section.
Ini **sama persis** dengan perbaikan di branch `craft-pass`, supaya tidak bentrok saat digabung.

## 4. File yang disentuh

| File | Perubahan |
|---|---|
| `src/components/home/ChapterRail.tsx` | **Baru.** Garis desktop + pil HP, dengan komentar header singkat |
| `src/app/(site)/page.tsx` | Pasang `<ChapterRail />` setelah `<SayHi />` |
| `src/content/copy.ts` | Label navigasi dan tombol pil |
| `src/effects/SecretEgg.tsx` | Cek tabrakan petunjuk (3d) |
| `src/components/home/Ending.tsx` | `data-hint-block`, jarak bawah (3e) |
| `src/components/home/Work.tsx` | `data-hint-block` |
| `docs/brief.md` | Bagian baru setelah pemilik menerima hasilnya |

Tidak ada perubahan database, /admin, atau paket.

## 5. Langkah kerja

Branch baru dari `main`: `feat/chapter-rail`. Satu commit per langkah.

1. **Footer** (3e).
2. **Petunjuk matahari** (3d).
3. **Garis bab desktop** (3a + 3c).
4. **Pil bab HP** (3b).
5. Cek mandiri: `npm run build`, lalu `npx tsc --noEmit` dan `npm run lint`.
6. Minta izin pemilik sebelum menyalakan dev server, lalu jalankan checklist di bawah.
7. Berhenti untuk ditinjau pemilik. Jangan merge atau push: push ke `main` langsung tayang.

## 6. Checklist uji

Ukuran: 375×812, 768×1024, 1024×768, 1440×900. Data lokal sudah berisi proyek contoh.

- [ ] Opening bersih; navigasi muncul setelah Opening terlewati.
- [ ] Desktop: satu klik ke Work dari bab mana pun. HP: dua ketukan.
- [ ] Bab aktif benar saat scroll pelan, scroll cepat, dan setelah kembali dari halaman proyek.
- [ ] Garis tidak menutupi piringan, kartu About, atau kartu Work di 768 dan 1024 px.
- [ ] Garis dan label terbaca di pagi, siang, golden hour, dan senja.
- [ ] Keyboard: Tab mencapai semua bab, fokus terlihat, Enter melompat. Saat tersembunyi, Tab melewatinya.
- [ ] HP: daftar menutup lewat pilihan, ketuk luar, dan Esc. Pil tidak menabrak tombol Sound.
- [ ] Petunjuk matahari tidak pernah menimpa judul, kartu, atau tombol, dan **masih sempat terlihat** di tiap ukuran.
      Kalau di satu ukuran tidak pernah muncul, laporkan ke pemilik. Jangan menebak posisi baru.
- [ ] Klik matahari 7× dan ketik "polaris" masih berfungsi.
- [ ] Footer terbaca penuh saat mentok di bawah.
- [ ] Reduced motion: lompat langsung, tanpa animasi titik.
- [ ] fps di panel dev tidak turun berarti dibanding sebelum perubahan.

Catatan: panel dev "sky time" juga ada di kanan bawah dan akan menutupi pil HP. Klik "hide" saat menguji;
kalau masih menutupi, uji lewat build production. Pengunjung tidak melihat panel ini.

## 7. Risiko dan hubungan dengan branch lain

- **`craft-pass`:** pil di sana memakai material kaca (`glass-thin`) dan token gerak. Saat digabung,
  ganti gaya pil navigasi ke material itu. Kartu di sana memakai `.glass`, bukan `.frost-card`; `data-hint-block`
  tetap bekerja karena tidak bergantung pada nama class.
- **`try/record-music`:** tombol Sound melebar menjadi judul lagu saat musik main. Di HP 375 px itu bisa menabrak
  pil bab. Kalau musik disimpan, judul lagu perlu dipersingkat di HP.
- **Terlalu ramai:** ini elemen tetap ketiga di layar. Kalau terasa penuh, pilihan pertama adalah menyembunyikan
  garis saat pengunjung diam, bukan menambah efek.

## 8. Di luar rencana ini

- Mengisi proyek, kontak, dan bio asli lewat /admin. **Ini tetap paling mendesak untuk HR**, karena Work di situs live masih kosong.
- Baris "terbuka untuk kerja" di Thanks. Perlu kalimat dan keputusan pemilik.
- Mengubah urutan bab, efek baru, dan navigasi di halaman proyek.

## 9. Cara batal

`git switch main`, lalu `git branch -D feat/chapter-rail`. `main` tidak tersentuh.
