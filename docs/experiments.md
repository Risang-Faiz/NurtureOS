# Eksperimen: Glisse + trik lula.gg

Status: **percobaan** di branch `try/glisse-lula`. Belum masuk `main`, belum di-push.
Titik aman sebelum eksperimen: tag `before-glisse-lula` (commit `0efaaec`).
`docs/brief.md` sengaja belum diubah; baru diubah kalau pemilik bilang "simpan".

## Saklar

Semua saklar ada di `src/lib/experiments.ts`. Ubah `true` jadi `false` untuk mematikan satu
fitur. Saat `false`, tampilan dan perilakunya persis seperti sebelum eksperimen, karena kode
lama tetap ada sebagai jalur "off".

Semua fitur mengikuti aturan yang sama:
- **Reduced motion:** fitur mati.
- **Layar sentuh:** versi ringan, atau mati.

## Fitur

Tabel ini diisi seiring kerja: hash commit dan dampak fps ditulis setelah tiap fitur selesai.

| Fitur | Saklar | Apa | File | Commit | fps |
|---|---|---|---|---|---|
| A1 | `glassAdmin` | Bar atas /admin plus tombol View site dan Sign out memakai kaca Glisse. Panel besar tidak ikut (lihat catatan). | `src/app/admin/layout.tsx`, `src/app/globals.css` (blok "Experiment glassAdmin") | `5dd2eec` | 180 → 176–178 |
| A2 | `glassPills` | Pil Say hi, Sound, dan Back memakai kaca Glisse | `src/components/GlassPill.tsx`, `src/components/home/SayHi.tsx`, `src/components/SoundToggle.tsx`, `src/components/project/ProjectView.tsx`, `src/app/globals.css` (blok "Experiment glassPills") | `78d8de4` | home About: 124–141 → 110–115 |
| B1 | `signalGlitch` | Getar sinyal ~220 ms: judul (h1/h2) terbelah merah-biru dan scanline tipis berkedip. Muncul saat scroll sangat cepat (> ~6000 px/detik, paling sering 4 detik sekali) dan saat strip awan menutup. | `src/effects/SignalGlitch.tsx`, `src/effects/CloudSliceTransition.tsx`, `src/app/(site)/layout.tsx`, `src/app/globals.css` (blok "Experiment signalGlitch") | `170c8ec` | tidak berubah (hanya aktif 220 ms) |
| B2 | `contentsPeek` | Hover atau fokus satu bab (di daftar maupun alur piringan) membuat langit pelan-pelan ke jam bab itu (~1,4 detik), lalu kembali saat dilepas atau saat scroll menjauh. Maksimal senja. | `src/components/home/Contents.tsx`, `src/engine/world-store.ts` (`setPeek`) | `1d3bc09` | tidak berubah |
| B3 | `nightCrt` | Tiba di halaman malam: layar gelap, titik, garis, lalu terbuka dengan scanline berkedip (~650 ms). Sekali per kunjungan (per tab). | `src/effects/NightCrt.tsx`, `src/effects/night-crt-seen.ts`, `src/app/layout.tsx`, `src/components/night/NightView.tsx`, `src/app/globals.css` (blok "Experiment nightCrt") | `5d042d3` | tidak berubah (CSS saja, 650 ms) |
| B4 | `nightGrid` | Grid wireframe tipis warna cahaya bulan di tanah, dan rumput yang berdiri di garisnya ikut menyala. Hanya muncul saat t > 0,9, sedangkan home berhenti di 0,84. | `src/effects/Meadow.tsx` | `9a9bc47` | /night: 157–158 → 159–162 (sama) |

**fps awal** (Chrome, dev server, panel Browser terlihat):
- Home bagian About: sekitar 120–130 fps, kualitas q2.
- /admin: 180 fps (batas refresh layar).

## Catatan Bagian A

### Paket
- **Paket `glisse` 1.0.2:** lisensi MIT, ditambahkan di `package.json`. Ini satu-satunya paket baru.

### A1 (/admin)
- **Gaya Glisse di /admin:** CSS-nya di-import di `src/app/admin/layout.tsx`, jadi kaca sudah rapi sejak paint pertama.
- **Mode terang dikunci:** `data-theme="light"` dipasang di `.admin-root`, supaya kaca tidak berubah gelap saat OS memakai mode gelap.
- **Panel besar (`glass-sheet`) tidak diganti.** Glisse hanya memberi frost pada kaca di atas 80.000 px², dan panel itu jauh lebih besar. Hasilnya sama dengan kaca kita sekarang, jadi kaca lama tetap dipakai di sana.

### A2 (pil publik)
- **Cara muncul:** halaman tetap tampil dengan pil lama lebih dulu. Paket Glisse baru diambil setelah halaman siap, lalu pil berganti jadi kaca. Paket ini tidak masuk bundel awal home, sehingga paint pertama tidak tertunda.
- **Reduced motion:** pil lama tetap dipakai.
- **Layar sentuh:** kaca tampil tanpa efek tekan (`interactive` mati).
- **Safari/Firefox:** Glisse hanya membengkokkan latar di Chrome/Edge. Di Safari/Firefox kaca cuma frost, mirip pil lama. Ini belum dites di Safari asli.
- **fps:** di laptop pemilik (layar 120 Hz+), fps turun sekitar 10%, kurang lebih +1 ms per frame. Masih jauh di atas 60 fps, jadi saklar dibiarkan menyala.

## Catatan Bagian B

- **Gaya Y2K lula.gg tidak dipakai.** Yang diambil hanya tekniknya: dua `drop-shadow` merah/biru, scanline `repeating-linear-gradient`, efek nyala TV (titik, garis, terbuka), dan kedip opacity.
- **Filter SVG lengkung layar tidak dipakai**, karena berat.
- **B1:**
  - Tidak ada filter yang menyala terus.
  - Filter hanya aktif selama `<html data-signal>` terpasang (~220 ms).
  - Tidak muncul di layar sentuh atau dengan reduced motion.
- **B2:**
  - Memakai saluran baru `worldStore.setPeek`. Saat saklar mati, saluran ini tidak pernah dipanggil, jadi waktu langit persis seperti dulu.
  - Drag piringan tetap bekerja, dan memutar hari mulai dari jam yang sedang diintip.
  - Tidak aktif di layar sentuh atau dengan reduced motion.
- **B3:**
  - Saat pertama kali ke /night lewat navigasi di dalam situs, efek TV muncul di atas strip awan.
  - Saat halaman di-reload, script kecil di `<head>` (layout utama) menyembunyikannya sebelum paint pertama kalau sudah pernah dilihat. Karena itu `<html>` diberi `suppressHydrationWarning`, hanya selama saklar ini menyala.
  - Tanda "sudah dilihat" baru disimpan setelah animasinya selesai.
- **B4:** di /night bukitnya hanya strip tipis di bawah layar, jadi grid-nya sangat halus. Lebih jelas kalau bukitnya lebih besar, misalnya dengan slider waktu dev di t = 1.

## Cara batal, buang, atau simpan

- **Batal semua:**
  1. `git switch main`
  2. `git branch -D try/glisse-lula`
  3. Opsional: `npm install` supaya `glisse` hilang dari `node_modules`.

  `main` tidak pernah disentuh.
- **Buang satu fitur:**
  - Cara cepat: set saklarnya ke `false`.
  - Cara permanen: `git revert <hash commit fitur itu>` di branch ini.
- **Simpan semua:** pemilik bilang "simpan". Setelah itu:
  1. Brief diperbarui.
  2. Branch di-merge ke `main`.
  3. Push hanya dengan izin pemilik, karena push ke `main` langsung tayang di production.

---

# Eksperimen: piringan yang memutar musik

Status: **percobaan** di branch `try/record-music`. Belum masuk `main`, belum di-push.

Urutan branch:
- `try/glisse-lula` (eksperimen Glisse + lula.gg)
- `craft-pass` (token gerak + material kaca, commit `e530f38` dan `d286983`)
- `try/record-music` (musik)

Titik aman sebelum musik: tag `before-record-music`. Tag ini sekarang menunjuk ke `d286983`, yaitu
craft pass, karena musik dibangun di atasnya. `docs/brief.md` belum diubah untuk musik.

## Saklar

| Saklar | Apa |
|---|---|
| `recordMusic` | Piringan di Contents bisa memutar musik. `false` = piringan, suara, dan tampilan persis seperti sebelumnya (sudah dicek: tidak ada tombol play, tidak ada baris "put on a record", jarak di HP sama). |
| `recordMusicSparkle` | ✦ kecil terlepas dari tepi piringan saat ada ketukan. Paling sering 1 per 1,5 detik. Tanpa reduced motion. |

## Apa yang dibuat

| Langkah | Apa | File | Commit |
|---|---|---|---|
| 1. Data | Tipe `Track`, daftar lagu di seed + `getTracks()`, semua teks di `copy.ts`. Satu lagu placeholder buatan script (24 detik, akor lembut, 128 kbps). | `src/content/types.ts`, `src/content/seed.ts`, `src/content/index.ts`, `src/content/copy.ts`, `scripts/make-placeholder-music.mjs`, `public/music/placeholder-loop.mp3` | `62a31f7` |
| 2. Mesin suara | Musik memakai AudioContext yang sama dengan suara alam. Angin turun ke ~30%, burung/jangkrik diam saat musik main. Musik makin teredam menjelang senja dan malam. Sound off = musik berhenti pelan. Pil Sound jadi equalizer, dan berubah jadi "♪ Judul ❚❚" saat piringan di luar layar. | `src/effects/music.ts`, `src/effects/ambience.ts`, `src/components/SoundToggle.tsx`, `src/app/(site)/layout.tsx` | `499be40` |
| 3. Piringan | Titik tengah = tombol play (hover: ▶, main: ❚❚, loading: cincin putus-putus). Saat main: piringan berputar ikut lagu, tonearm diam di groove luar dengan kilau, busur progres di tepi, caption "now playing". Drag saat main = scratch. Baris "put on a record" untuk keyboard. | `src/effects/RecordIndex.tsx`, `src/components/home/Contents.tsx`, `src/app/globals.css` | `05f40ae` |
| 4. Polesan | Jarak caption di HP, equalizer lebih hidup, sparkle ketukan. | `src/components/home/Contents.tsx`, `src/effects/music.ts`, `src/effects/RecordIndex.tsx`, `src/app/globals.css` | `bf7541f` |

## Sudah dicek (Chrome, dev server)
- Tidak ada request mp3 sebelum klik play (tab Network / resource timing: 0).
- Klik titik tengah: lagu dimuat, sound otomatis on, busur progres jalan, equalizer bergerak.
- Scroll ke Work: pil jadi "♪ Placeholder loop ❚❚", klik = pause.
- Sound off saat main: musik berhenti, tombol kembali ke "put on a record".
- Layar 375 px: caption tidak menabrak daftar bab (jarak 33 px). Area tap tombol play 51 px.
- Tidak ada error console dari fitur ini.
- fps saat musik + sparkle main: 106–138 (sebelumnya 110–130). Tidak berubah.

## Belum dicek
- Safari asli dan HP asli (iPhone butuh tap untuk audio; sudah ditangani lewat klik play).
- Tab tersembunyi: kodenya mem-pause, tapi belum dites manual.

## Ganti lagu placeholder dengan lagu asli
1. Taruh file MP3/AAC (128–160 kbps) di `public/music/`.
2. Ubah `seedTracks` di `src/content/seed.ts`: judul, kredit, lisensi, nama file, durasi.
3. Hanya musik buatan sendiri atau royalty-free dengan lisensi untuk web.

## Cara batal, matikan, atau simpan
- **Batal semua musik:** `git switch craft-pass`, lalu `git branch -D try/record-music`.
  Craft pass dan eksperimen Glisse/lula tetap ada di branch masing-masing.
- **Matikan lewat saklar:** `recordMusic: false` di `src/lib/experiments.ts`.
  Sparkle saja: `recordMusicSparkle: false`.
- **Simpan:** pemilik bilang "simpan". Brief diperbarui, lalu branch di-merge ke `main`.
  Push hanya dengan izin, karena push ke `main` langsung tayang di production.
