# Prototipe: "Nurture OS" jadi jam matahari + tarik matahari

Branch: `try/sundial-name` (dari `main`, commit `0efaaec`). Status: **prototipe, belum disetujui untuk live.**

## Apa yang berubah

1. **Turun dari Opening:** kita jatuh menembus awan sampai layar putih, awan sobek dari tengah, lalu bukit
   mendekat cepat dari atas. Mengikuti scroll, jadi scroll balik = terbang naik lagi.
2. **Hello (bab 01):** huruf raksasa "Nurture OS" (`copy.hero.wordmark`, keputusan pemilik 2026-12-23) jatuh dari
   langit satu per satu dan mendarat di rumput: rumput rebah melingkar, serpihan piksel terlempar, kamera
   tersentak sedikit. Scroll hanya memberi aba-aba; jatuhnya punya waktu sendiri. Bayangannya panjang di pagi hari
   dan memendek menjelang siang. Huruf masuk ke tanah sebelum Contents. Nama pemilik jadi baris kecil "by …".
   Huruf yang sudah mendarat tetap di tanah saat scroll naik; baru kembali ke langit saat layar tertutup awan.
   Di layar sempit kata terakhir turun ke baris kedua, lebih dekat ke kamera.
3. **Matahari bisa ditarik** (mouse/pen): halaman ikut bergerak ke jam itu. Petunjuk kecil "psst, pull me"
   muncul di Opening. Klik matahari 7× tetap membuka halaman malam. Di layar sentuh tarikan tetap jadi scroll.

Yang hilang saat saklar nyala: label skill vertikal di potongan awan.

## Saklar

`src/lib/experiments.ts`: `sundialName` dan `sunDrag`. Keduanya `false` = tampilan lama.

## File

| File | Isi |
|---|---|
| `src/effects/SundialName.tsx` | Huruf 3D (satu gambar teks ditumpuk 18 lapis), jatuh, pantulan, goyangan |
| `src/effects/CloudRush.tsx` | Menembus awan (kanal `dive`) |
| `src/effects/Motes.tsx`, `CameraRig.tsx` | Serpihan piksel dan sentakan kamera saat huruf mendarat |
| `src/engine/sundial.ts` | Data bersama + rumus bayangan (GLSL) |
| `src/effects/SunDrag.tsx` | Menarik matahari |
| `src/engine/time-scroll.ts` | Jam ke posisi scroll |
| `src/effects/Meadow.tsx` | Bayangan, gelombang rumput saat huruf mendarat, kabut lebih tipis dari atas |
| `src/engine/schedule.ts` | Posisi kamera bab Hello (`HERO_FALL`, `HERO_LATE`, kanal `name` dan `dive`) |
| `src/components/home/Hero.tsx` | `SundialHero`; `<h1>` asli tetap ada untuk pembaca layar dan cadangan |

## Hasil cek (2026-12-23, laptop AMD Radeon 890M)

- ESLint dan `npm run build` lolos.
- Versi terbaru dilihat di 1440×900 dan 375×812; versi pertama juga di 1024×768 dan 768×1024.
- Scroll balik ke Opening dan tarik matahari sampai Work tetap jalan.
- Waktu gambar GPU per frame di bab Hello, 1440×900: sekitar 3,2 ms, saat menembus awan sekitar 4,7 ms; 2,2 ms tanpa prototipe.
  Batas 60 fps adalah 16,6 ms. Ini penjumlahan median tiap objek utama, bukan fps yang terasa.
- Saklar mati: tampilan lama kembali (dicek pada versi pertama, belum diulang).

## Belum dicek

- fps nyata di jendela biasa dan di laptop yang lebih lemah.
- HP asli, Safari, Firefox.
- `prefers-reduced-motion` (baru dibaca dari kode, belum dicoba).
- Teks lain: huruf berekor seperti "g" dan "y" terpotong, dan paling banyak 24 huruf. "Nurture OS" aman.
- /admin dan halaman proyek setelah perubahan ini.
