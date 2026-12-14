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
| B1 | `signalGlitch` | Getar sinyal singkat: pecahan RGB dan scanline | (diisi) | (diisi) | (diisi) |
| B2 | `contentsPeek` | Hover bab di Contents membuat langit mengintip jam bab itu | (diisi) | (diisi) | (diisi) |
| B3 | `nightCrt` | Halaman malam menyala seperti TV tabung | (diisi) | (diisi) | (diisi) |
| B4 | `nightGrid` | Grid wireframe tipis di bukit malam | (diisi) | (diisi) | (diisi) |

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
