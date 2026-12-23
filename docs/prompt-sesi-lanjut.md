# Prompt untuk sesi lanjutan

Salin semua teks di dalam kotak ke sesi baru yang dibuka di folder ini.

```text
Lanjutkan prototipe di branch try/sundial-name sampai siap tayang. Bicara Bahasa Indonesia, kata sederhana.

BACA DULU
- CLAUDE.md dan docs/brief.md (brief yang menang kalau ada yang bertentangan)
- docs/experiments-sundial.md: isi prototipe, saklar, hasil cek, dan yang belum dicek
- revisi.md: rencana navigasi bab + dua perbaikan di Thanks

TUJUAN
Pengunjung bilang "wow" di layar kedua, dan HR yang buru-buru tetap sampai ke Work dengan satu klik
(dua ketukan di HP).

KERJAKAN BERURUTAN, satu commit per langkah. Berhenti dan minta saya review setelah tiap tahap.
Pesan ini adalah "OKE TERAPKAN" untuk tahap 1 dan 2.

Tahap 1: matangkan jam matahari dan tarik matahari
- Huruf raksasanya "Nurture OS" (copy.hero.wordmark), jatuh satu per satu setelah kita menembus awan.
  Rasakan temponya di browser biasa: scroll pelan, cepat, dan balik ke atas. Tidak boleh ada jeda kosong.
- Cek ulang 768 dan 1024 px, dan saklar mati = tampilan lama.
- Label skill di potongan awan hilang di versi ini. Usulkan tempat baru yang sederhana, tunggu jawaban saya.
- Cek reduced motion: huruf langsung berdiri, awan cuma memudar putih, kamera tidak naik tinggi.
- Ukur fps di jendela browser biasa yang terlihat, saklar nyala dan mati. Target 60 fps. Kalau kurang,
  turunkan jumlah lapisan huruf dulu, baru jumlah rumput.
- Pastikan klik matahari 7x, ketik "polaris", tombol, tautan, dan pilih teks tetap jalan.
- Di layar sentuh matahari tidak bisa ditarik. Itu disengaja, dan petunjuknya tidak boleh muncul di sana.

Tahap 2: navigasi bab + dua perbaikan
- Ikuti revisi.md, tapi mulai dari branch ini, bukan dari main.
- Garis bab, petunjuk "psst, pull me", dan petunjuk "press the sun 7x" tidak boleh saling menimpa.

Tahap 3: rumput menulis (percobaan, JANGAN mulai sebelum saya setuju)
- Angin lewat, lalu rumput rebah membentuk kata, seperti crop circle. Kandidat tempat: judul bab Work.
- Teknik yang bisa dipakai ulang: gambar teks (mask) di src/effects/SundialName.tsx dan dorongan rumput
  di src/effects/Meadow.tsx.
- Judul asli tetap ada sebagai teks HTML. Jangan menambah panjang scroll. Beri saklar sendiri di
  src/lib/experiments.ts. Kalau tidak terbaca di 375 px atau fps turun, bilang jujur dan buang.

ATURAN
- Jangan push atau merge tanpa izin saya. Push ke main langsung tayang.
- Tanya dulu sebelum menyalakan dev server atau tes di browser.
- Sebelum commit: npm run lint dan npm run build harus lolos.
- Tanpa paket baru. Teks masuk src/content/copy.ts. Design References/ tidak boleh disentuh.
- Jangan pakai nama album, judul lagu, lirik, nama artis, atau gambar albumnya. (Tulisan "Nurture OS" adalah
  permintaan saya. Tanya saya dulu soal ini sebelum tayang.)

RISIKO YANG SUDAH DIKETAHUI
- Branch try/glisse-lula, craft-pass, dan try/record-music juga punya src/lib/experiments.ts dan mengubah
  Meadow.tsx, Hero.tsx, serta world-store.ts. Akan bentrok kalau digabung. Tanya saya urutan gabungnya.
- Di try/record-music tombol Sound melebar di HP dan bisa menabrak pil bab.

SELESAI KALAU
- Checklist di revisi.md dan daftar "Belum dicek" di docs/experiments-sundial.md sudah dijalankan.
  Yang tidak bisa dites (misalnya HP asli) ditulis apa adanya.
- Setelah saya terima: catat keputusannya di docs/brief.md, hapus saklar yang tidak dipakai lagi.
- Laporan akhir: apa yang berubah, di mana melihatnya, apa yang belum dites, plus screenshot desktop dan HP.
```
