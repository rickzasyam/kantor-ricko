---
name: unlayer-gaya-animasi
description: Animation Style Skill Unlayer — bahasa visual seri How It Works (5 teknik khas, aturan kamera dan gerak, larangan). Pakai sebelum menyusun storyboard, model sheet, membangun atau mengubah scene 3D, dan saat menilai visual sebuah preview.
---

# Gaya animasi Unlayer

Tujuannya satu: **objek boleh berganti, bahasa visualnya tetap.** Penonton harus bisa mengenali video Unlayer tanpa melihat logo. Setiap gerak harus menjelaskan sesuatu yang sedang diucapkan narasi; kalau tidak menjelaskan apa-apa, buang.

Kode untuk semua teknik di bawah ada di kit `produksi/kit/` (lihat `produksi/README.md`). Pakai kit, jangan menulis ulang teknik dari nol; kalau kit kurang, catat kebutuhannya untuk Ujang/Joko (perbaikan lewat Pull Request).

## Visual DNA
- **Kesan**: premium, tenang, bersih, dapat dipercaya — seperti visualisasi produk kelas atas, bukan kartun.
- **Latar**: studio netral hangat (krem/abu hangat), gradasi lembut, tanpa benda pengalih. Lingkungan nyata (dapur, kompor, tangan) boleh di pembuka/penutup untuk konteks, lalu masuk ke studio/potongan.
- **Cahaya**: key lembut + fill + rim tipis untuk memisahkan siluet; pantulan lingkungan (PMREM); tone mapping filmis; bayangan kontak halus.
- **Material** harus bisa dibedakan dan terasa nyata: stainless disikat/dipoles, aluminium, kaca, karet, plastik matte/glossy, air, uap. **Tidak boleh terlihat seperti plastik mainan.**
- **Warna aksen**: satu warna aksen per episode untuk komponen yang sedang dibahas. Arti warna konsisten di seluruh seri: oranye-merah = panas/energi, biru = dingin/air, kuning = tekanan/gaya, hijau = aman/berhasil. Jangan mengandalkan warna saja: tambah label, kontras bentuk, atau sorotan.
- **Tipografi**: label pendek (maks ±3 kata), besar, bahasa Indonesia, berjangkar ke komponen dengan garis penunjuk. Subtitle tebal, maks 2 baris.
- **Safe area 9:16**: jauhi 14% atas dan 22% bawah layar (antarmuka TikTok/Reels/Shorts), serta tepi kanan tempat tombol. Teks penting di tengah.

## Lima teknik khas
| Teknik | Kapan dipakai | Standar |
|---|---|---|
| **1. Realistis (photorealistic)** | Pembuka, penutup, saat penonton perlu mengenali benda | Bentuk utuh dikenali dari siluetnya; kamera setinggi mata atau sedikit di atas; gerak kamera pelan (push-in/orbit ≤ 20°). |
| **2. X-Ray reveal** | Memperlihatkan bagian dalam tanpa merusak bentuk luar | Cangkang luar memudar jadi "hantu" transparan dingin (fresnel) dalam 0,6–1,0 dtk; bagian dalam tetap padat dan terang; kamera diam atau push-in pelan saat reveal. |
| **3. Exploded view** | Menunjukkan susunan komponen | Komponen terurai di sepanjang sumbu rakitan aslinya, berurutan (bertahap 0,08–0,15 dtk antar bagian), tahan 0,5–1 dtk untuk dibaca, lalu menyatu lagi bila cerita lanjut ke benda utuh. Label muncul setelah bagian berhenti. |
| **4. Cutaway** | Melihat mekanisme di dalam yang tertutup | Bidang potong bergerak menyapu objek; permukaan potongan **padat dan diberi tutup** (tidak bolong), sedikit lebih gelap/berwarna; sudut potong dipilih supaya bagian kunci terlihat. |
| **5. Simulasi mekanisme** | Menjelaskan sebab-akibat: aliran, tekanan, panas, gerak | Partikel/aliran mengikuti jalur fisik yang benar; panas sebagai pendar oranye yang merambat; tekanan sebagai indikator yang naik bersamaan dengan efeknya. Komponen dan indikator yang bergantung pada mekanisme yang sama digerakkan dari **satu sumber state/persamaan waktu**. Kalau diperlambat dan itu penting, beri penanda ("diperlambat"). |

Satu shot biasanya memakai satu teknik utama. Urutan cerita yang khas: realistis (hook) → X-ray atau cutaway (masuk ke dalam) → exploded (susunan, bila perlu) → simulasi (mekanisme) → realistis (jawaban/penutup).

## Aturan menyutradarai (directing)
1. **Hook dalam 2 detik pertama**: tunjukkan benda + kejanggalan/pertanyaan, atau langsung aksi mekanis yang menarik. Jangan pembuka logo.
2. **Satu ide per shot, satu pusat perhatian per beat.** Yang tidak dibahas diredupkan atau diam.
3. **Kamera termotivasi**: mendekat saat narasi menunjuk bagian dalam, menjauh saat menyimpulkan. Gerakan: dolly, push-in, orbit pelan, transisi makro. Selalu ease-in/ease-out; pertahankan orientasi saat berpindah ke close-up.
4. **Sinkron ke narasi**: kejadian visual dimulai pada kata pemicu (dari `audio/timing.json`), bukan "kira-kira".
5. **Beri waktu membaca**: tahan 0,5–1 detik setelah reveal atau label muncul.
6. **Setiap fenomena fisik yang disebut narasi harus terlihat** (uap, tekanan, panas, aliran).
7. **Klaim di layar = klaim di `facts.md`**. Angka atau fitur model tertentu hanya kalau sudah terverifikasi; selain itu tampilkan sebagai ilustrasi.

## Larangan
- Transisi acak/dekoratif (wipe, spin, glitch, zoom blur tanpa alasan).
- Kamera goyang, berputar terus, atau bergerak tanpa motivasi.
- Objek sekadar berputar dengan label diam (kritik untuk eksperimen lama).
- Material seperti plastik mainan; warna jenuh/neon; latar ramai.
- Teks kecil, teks di luar safe area, lebih dari 2 baris subtitle.
- Gerak yang bertentangan dengan fisika (air mengalir ke arah salah, tekanan naik tanpa sumber panas).
- Logo/merek produk nyata di model kecuali episode membahas model itu dan sudah terverifikasi.
- Video AI generatif atau aset tanpa lisensi jelas.

## Cek cepat sebelum menyerahkan visual
- [ ] Hook terlihat ≤ 2 detik, benda dikenali dari siluetnya.
- [ ] Setiap shot punya satu alasan yang bisa disebut dalam satu kalimat.
- [ ] Teknik dipakai sesuai tabel; cutaway bertutup, X-ray tetap menampakkan bagian dalam yang padat.
- [ ] Label pendek, berjangkar, terbaca di layar HP, di dalam safe area.
- [ ] Gerak sinkron dengan kata pemicu; ada jeda untuk membaca.
- [ ] Tidak ada pelanggaran daftar larangan.
