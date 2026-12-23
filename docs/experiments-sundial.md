# Prototipe: nama jadi jam matahari + tarik matahari

Branch: `try/sundial-name` (dari `main`, commit `0efaaec`). Status: **prototipe, belum disetujui untuk live.**

## Apa yang berubah

1. **Hello (bab 01):** kamera naik dan melihat padang rumput dari atas. Nama pemilik berdiri sebagai huruf
   raksasa di rumput. Bayangannya panjang di pagi hari dan memendek menjelang siang saat halaman di-scroll.
   Huruf masuk lagi ke tanah sebelum Contents datang. Ini **menggantikan** nama yang melayang di langit.
2. **Matahari bisa ditarik** (mouse/pen): halaman ikut bergerak ke jam itu. Petunjuk kecil "psst, pull me"
   muncul di Opening. Klik matahari 7× tetap membuka halaman malam. Di layar sentuh tarikan tetap jadi scroll.

Yang hilang saat saklar nyala: label skill vertikal di potongan awan.

## Saklar

`src/lib/experiments.ts`: `sundialName` dan `sunDrag`. Keduanya `false` = tampilan lama.

## File

| File | Isi |
|---|---|
| `src/effects/SundialName.tsx` | Huruf 3D: satu gambar teks ditumpuk 18 lapis |
| `src/engine/sundial.ts` | Data bersama + rumus bayangan (GLSL) |
| `src/effects/SunDrag.tsx` | Menarik matahari |
| `src/engine/time-scroll.ts` | Jam ke posisi scroll |
| `src/effects/Meadow.tsx` | Bayangan di tanah dan rumput, kabut lebih tipis dari atas |
| `src/engine/schedule.ts` | Posisi kamera bab Hello (`HERO_LATE`, kanal `name`) |
| `src/components/home/Hero.tsx` | `SundialHero`; `<h1>` asli tetap ada untuk pembaca layar dan cadangan |

## Hasil cek (2026-12-23, laptop AMD Radeon 890M)

- ESLint dan `npm run build` lolos.
- Tampilan dilihat di 1440×900, 1024×768, 768×1024, 375×812. Tidak ada scroll menyamping di 768 dan 1024.
- Waktu gambar GPU per frame di bab Hello, 1440×900: sekitar 5,4 ms dengan prototipe, 2,2 ms tanpa.
  Batas 60 fps adalah 16,6 ms. Ini penjumlahan median tiap objek utama, bukan fps yang terasa.
- Saklar mati: tampilan lama kembali.

## Belum dicek

- fps nyata di jendela biasa dan di laptop yang lebih lemah.
- HP asli, Safari, Firefox.
- `prefers-reduced-motion` (baru dibaca dari kode, belum dicoba).
- Nama panjang, atau huruf berekor seperti "g" dan "y" (bisa terpotong atau tenggelam di rumput).
- /admin dan halaman proyek setelah perubahan ini.
