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
| A1 | `glassAdmin` | Bar atas /admin dan tombolnya memakai kaca Glisse | (diisi) | (diisi) | (diisi) |
| A2 | `glassPills` | Pil kecil publik (Say hi, Sound, Back) memakai kaca Glisse | (diisi) | (diisi) | (diisi) |
| B1 | `signalGlitch` | Getar sinyal singkat: pecahan RGB dan scanline | (diisi) | (diisi) | (diisi) |
| B2 | `contentsPeek` | Hover bab di Contents membuat langit mengintip jam bab itu | (diisi) | (diisi) | (diisi) |
| B3 | `nightCrt` | Halaman malam menyala seperti TV tabung | (diisi) | (diisi) | (diisi) |
| B4 | `nightGrid` | Grid wireframe tipis di bukit malam | (diisi) | (diisi) | (diisi) |

**fps awal** (Chrome, dev server, panel Browser terlihat):
- Home bagian About: sekitar 120–130 fps, kualitas q2.
- /admin: 180 fps (batas refresh layar).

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
