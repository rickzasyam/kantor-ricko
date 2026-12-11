---
name: unlayer-gaya-animasi
description: Animation Style Skill Unlayer — bahasa visual semua format Unlayer (What If, How It Works, Hidden Facts, Extreme Comparison, Deep Dive) (5 teknik khas, aturan kamera dan gerak, larangan). Pakai sebelum menyusun storyboard, model sheet, membangun atau mengubah scene 3D, dan saat menilai visual sebuah preview.
---

# Gaya animasi Unlayer

Tujuannya satu: **objek boleh berganti, bahasa visualnya tetap.** Penonton harus bisa mengenali video Unlayer tanpa melihat logo. Setiap gerak harus menjelaskan sesuatu yang sedang diucapkan narasi; kalau tidak menjelaskan apa-apa, buang.

Kode untuk semua teknik di bawah ada di kit `produksi/kit/` (lihat `produksi/README.md`). Pakai kit, jangan menulis ulang teknik dari nol; kalau kit kurang, catat kebutuhannya untuk Ujang/Joko (perbaikan lewat Pull Request).

## Visual DNA
- **Kesan**: premium, tenang, bersih, dapat dipercaya — seperti visualisasi produk kelas atas, bukan kartun.
- **Latar**: benda utama hidup di **dunia yang meyakinkan** (mis. dapur yang hangat, modern, rapi), bukan di latar studio kosong sepanjang video. Latar netral hanya untuk shot mekanisme (X-ray, potongan, simulasi), lalu kembali ke dunia nyata. Lihat bagian "Dunia & manusia".
- **Cahaya**: key lembut + fill + rim tipis untuk memisahkan siluet; pantulan lingkungan (PMREM); tone mapping filmis; bayangan kontak halus.
- **Material** harus bisa dibedakan dan terasa nyata: stainless disikat/dipoles, aluminium, kaca, karet, plastik matte/glossy, air, uap. **Tidak boleh terlihat seperti plastik mainan.**
- **Warna aksen**: satu warna aksen per episode untuk komponen yang sedang dibahas. Arti warna konsisten di seluruh seri: oranye-merah = panas/energi, biru = dingin/air, kuning = tekanan/gaya, hijau = aman/berhasil. Jangan mengandalkan warna saja: tambah label, kontras bentuk, atau sorotan.
- **Tipografi**: label pendek (maks ±3 kata), besar, bahasa Indonesia, berjangkar ke komponen dengan garis penunjuk. Subtitle tebal, maks 2 baris.
- **Safe area 9:16**: jauhi 14% atas dan 22% bawah layar (antarmuka TikTok/Reels/Shorts), serta tepi kanan tempat tombol. Teks penting di tengah.

## Dunia & manusia (dari Production Brief V2 yang disetujui Pak Ricko)
- **Perjalanan skala tiap episode**: dunia nyata → interaksi manusia sehari-hari → mekanisme tersembunyi → visual ilmiah/mikro (bila perlu) → kembali ke dunia nyata → hasil yang memuaskan. Perpindahan skala harus terasa disengaja (match cut, push-in ke dalam benda, transisi skala).
- **Lingkungan**: set yang dirancang, tidak berantakan, dan mendukung benda utama. Dunia tidak boleh beku: api bergoyang, uap, bayangan bergerak, cairan, gerak sekunder akibat sentuhan. Jangan ada gerak diam yang mengalihkan perhatian dari penjelasan.
- **Manusia sebagai pendukung** (tangan, lengan, setengah badan, atau tokoh utuh bila komposisinya lebih kuat), bukan subjek utama. Aksinya mengikuti narasi (mengisi, merakit, menyalakan kompor, menuang). Anatomi dan pegangan harus meyakinkan, kontak dengan benda tepat, tidak tembus atau melayang, gerak dengan antisipasi dan follow-through. Manusia bergaya (stylized) yang digarap rapi lebih baik daripada fotorealistis yang gagal.
- Kit `produksi/kit/` belum punya set dapur dan rig tangan atau karakter. Untuk episode pertama Joko membangunnya di scene episode. Bagian yang terbukti bagus diusulkan masuk kit lewat Pull Request (Ujang).

## Lima teknik khas
| Teknik | Kapan dipakai | Standar |
|---|---|---|
| **1. Realistis (photorealistic)** | Pembuka, penutup, saat penonton perlu mengenali benda | Bentuk utuh dikenali dari siluetnya; kamera setinggi mata atau sedikit di atas; gerak kamera pelan (push-in/orbit ≤ 20°). |
| **2. X-Ray reveal** | Memperlihatkan bagian dalam tanpa merusak bentuk luar | Cangkang luar memudar jadi "hantu" transparan dingin (fresnel) dalam 0,6–1,0 dtk; bagian dalam tetap padat dan terang; kamera diam atau push-in pelan saat reveal. |
| **3. Exploded view** | Menunjukkan susunan komponen | Komponen terurai di sepanjang sumbu rakitan aslinya, berurutan (bertahap 0,08–0,15 dtk antar bagian), tahan 0,5–1 dtk untuk dibaca, lalu menyatu lagi bila cerita lanjut ke benda utuh. Label muncul setelah bagian berhenti. |
| **4. Cutaway** | Melihat mekanisme di dalam yang tertutup | Bidang potong bergerak menyapu objek; permukaan potongan **padat dan diberi tutup** (tidak bolong), sedikit lebih gelap/berwarna; sudut potong dipilih supaya bagian kunci terlihat. |
| **5. Simulasi mekanisme** | Menjelaskan sebab-akibat: aliran, tekanan, panas, gerak | Partikel/aliran mengikuti jalur fisik yang benar; panas sebagai pendar oranye yang merambat; tekanan sebagai indikator yang naik bersamaan dengan efeknya. Komponen dan indikator yang bergantung pada mekanisme yang sama digerakkan dari **satu sumber state/persamaan waktu**. Kalau diperlambat dan itu penting, beri penanda ("diperlambat"). |

Satu shot biasanya memakai satu teknik utama. Urutan cerita yang khas: realistis di dunia nyata + manusia (hook) → X-ray atau cutaway (masuk ke dalam) → exploded (susunan, bila perlu) → simulasi (mekanisme, termasuk skala mikro) → kembali ke dunia nyata (jawaban, hasil yang memuaskan). Pilih teknik karena memperjelas, bukan karena keren: setiap shot harus memberi informasi baru, menambah rasa penasaran, atau memajukan proses.

## Aturan menyutradarai (directing)
1. **Hook dalam 2 detik pertama**: tunjukkan benda + kejanggalan/pertanyaan, atau langsung aksi mekanis yang menarik. Jangan pembuka logo.
2. **Satu ide per shot, satu pusat perhatian per beat.** Yang tidak dibahas diredupkan atau diam.
3. **Kamera termotivasi**: mendekat saat narasi menunjuk bagian dalam, menjauh saat menyimpulkan. Gerakan: dolly, push-in, orbit pelan, transisi makro. Selalu ease-in/ease-out; pertahankan orientasi saat berpindah ke close-up.
4. **Sinkron ke narasi**: kejadian visual dimulai pada kata pemicu (dari `audio/timing.json`), bukan "kira-kira".
5. **Beri waktu membaca**: tahan 0,5–1 detik setelah reveal atau label muncul.
6. **Setiap fenomena fisik yang disebut narasi harus terlihat** (uap, tekanan, panas, aliran).
7. **Klaim di layar = klaim di `facts.md`**. Angka atau fitur model tertentu hanya kalau sudah terverifikasi; selain itu tampilkan sebagai ilustrasi.

## Pelajaran produksi dari kanal sejenis
Dari tiga video "3D engineering explainer" yang dibuat kanal lain dengan cara yang sama (benda dirakit dari kode, gerak dari waktu kata):
- **Satu kalimat narasi = satu perubahan di layar.** Benda muncul **saat disebut**, bukan sebelumnya. Istilah teknis mendapat label tepat saat diucapkan.
- **Sebab-akibat digambar sebagai gerak**: air mengalir, permukaan naik, dinding runtuh, panah mendorong. Jangan cukup dengan label.
- **Gerak mekanis berulang** (piston, pompa, roda gigi): satu kurva sudut untuk seluruh video (kecepatan boleh berubah per kalimat), semua bagian dihitung dari sudut itu. Mesin tidak boleh terlihat berputar mundur.
- **Benda berputar di 30 fps** terlihat diam atau mundur kalau putaran per frame mendekati jarak antar-jari/lubang. Batasi putaran per detik, atau kurangi jari-jari dan lubang.
- **Mengganti bagian**: bagian baru tumbuh dulu, baru bagian lama hilang. Urutan sebaliknya menyisakan lubang kosong beberapa frame.
- **Api dan kilatan**: pakai gradasi dan transparansi; warna rata terbaca sebagai benda padat. Di frame puncaknya, kilatan harus lebih kecil dari ruang yang menampungnya.
- **Angka di layar hanya dari tabel cek fakta.** Kalau tidak ada angka yang terverifikasi, pakai penunjuk tanpa angka (mis. jarum suhu bertanda C dan H).
- **Bagian yang rumit** (lubang, ulir, sirip, profil bertingkat) boleh dimodelkan Joko dengan sculta (MCP), diekspor ke GLB, lalu dimuat ke adegan (lihat README produksi). Bentuk dasar tetap lebih ringan untuk bagian sederhana.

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
- [ ] `node produksi\cek-adegan.mjs <episode>\scene` tanpa MASALAH (dijalankan setiap adegan.js berubah, sebelum render).
- [ ] Setelah render: `node produksi\pindai-frame.mjs <folder-frame>` dan setiap frame tercurigai sudah dilihat.
