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
- Kit `produksi/kit/` belum punya set rumah dan rig tangan atau karakter. Joko membangun **Rumah Unlayer** sekali di `G:\My Drive\Kantor Ricko\03 Unlayer\Aset\rumah\` dari gudang aset `produksi/aset.mjs` (Poly Haven, SimReady, Scanned Objects, Sketchfab CC0/CC BY) + bentuk kit, lalu memakai ulang dan memperkayanya tiap episode. Bagian kode yang terbukti bagus diusulkan masuk kit lewat Pull Request (Ujang).

## Patokan Kitabedah (dibedah 12 Des 2026)
Reelnya ada di `03 Unlayer\Acuan Kitabedah\` (toren, mobil ditarik, motor matic, meteran air); jajarkan video kita dengan `node produksi\banding.mjs <video.mp4>`. Moka Pot bukan pembanding. Dua reel yang dibedah: toren air ("Toren murah, air ijo", 58 dtk) dan mobil matic ditarik tali (44 dtk). Yang membuat mereka di atas kita:
1. **Satu dunia Indonesia yang utuh.** Toren berdiri di menara besi di atas rumah: atap genteng, dinding bata, dan di bawahnya rumah dibelah memperlihatkan dapur (rice cooker, rak piring, wajan) dan kamar mandi (gayung). Mobil mogok di jalan beraspal retak dengan trotoar, mobil tetangga, dan truk derek. Benda utama selalu berada di tempat penonton memakainya.
2. **Benda utama sangat detail.** Ruang mesin lengkap (baut tutup mesin, selang, pegas suspensi, karet as roda, aki), jelas dirakit dari banyak bagian dan aset jadi, bukan kotak dan tabung.
3. **Kamera mengalir.** Toren: 2 potongan dalam 58 dtk. Mobil: satu gerakan 34 dtk dari jalan masuk ke transmisi lalu keluar. Skala berpindah dengan mulus: rumah → dinding toren → ikut sinar matahari menembus dinding → masuk air → sel lumut membelah.
4. **Cerita = keputusan penonton.** Buka dengan benda nyata yang bermasalah (ember air hijau, mobil mogok), bandingkan pilihan dengan angka bersumber ("±Rp2 jt · Harga Tokopedia, 24 Nov 2026"), jelaskan mekanismenya, tutup dengan kesimpulan yang berguna ("Selisih harga = beli gelap. Gelap nggak harus mahal."), lalu **kembali ke gambar pembuka** supaya video berputar mulus.
5. **Tulisan membantu penonton tanpa suara**: judul bab tetap di atas dengan kata kunci berwarna ("Dinding toren murah: **tipis**"), kartu cek yang berubah mengikuti cerita ("Lumut butuh: air ✓ cahaya ✓ makanan ✓"), penanda skala dan waktu ("ILUSTRASI · diperbesar", "hitungan minggu"), kutipan buku manual atau angka di layar, dan kartu **INTINYA** di akhir.
6. **Detail dari model jadi.** Halaman kredit kitabedah.id (diperbarui 5 Des 2026) menyebut Paket 3D mereka: 3.874 model (2.595 NVIDIA SimReady, 1.031 Google Scanned Objects, 219 Sketchfab), tekstur ambientCG/Poly Haven, HDRI Poly Haven. Mereka merakit dunia dari model itu, bukan dari kotak. Semua sumber itu ada di gudang aset kita.

Wajib di setiap storyboard: dunia tempat cerita terjadi, 1–3 gerakan kamera panjang, judul bab, satu bukti bersumber di layar, kartu INTINYA, dan penutup yang kembali ke pembuka.

## Resep gaya (prompt Futurepedia, kode lengkap di `03 Unlayer\Gaya\3D-Style-Prompts-Part-*.txt`)
Tampilan dasar Unlayer tetap dunia realistis di atas. Gaya di bawah ini hanya **sisipan untuk satu adegan** yang butuh cara pandang khusus, supaya identitas seri tidak berubah-ubah. Kode gaya memakai kit STAGE yang sama dengan `produksi/kit/panggung.js`, jadi bisa dipindahkan: ambil fungsi pembentuk (mis. `turned`, `helix`, material, cara menata label), bukan seluruh gaya beserta latarnya.

| Kebutuhan adegan | Gaya | Cari di file dengan |
|---|---|---|
| Isi benda tanpa membongkar | **X-Ray** (≤ 3 bagian dalam, satu warna hangat untuk bagian kunci) | `Name: X-Ray` |
| Susunan bagian | **Exploded View** (dipakai Moka Pot) | `Name: Exploded View` |
| Ukuran dan rancangan | **Blueprint Build** (gambar teknik → rangka → benda padat) | `Name: Blueprint Build` |
| Sel, molekul, butiran, sesuatu yang diperbesar | **Particle Swarm** | `Name: Particle Swarm` |
| Cairan, campuran, takaran | **Glass and Light** | `Name: Glass and Light` |
| Extreme Comparison: angka dan skala | **Data Skyline**, **Toy Blocks** | `Name: Data Skyline` |
| Aliran dalam sistem (listrik, air, uang) | **White Model**, **Tiny Diorama** | `Name: White Model` |
| What If: rantai sebab-akibat | **Domino Chain** | `Name: Domino Chain` |
| What If sejarah dan topik sensitif (perang, tokoh) | **Painted**, **Paper Pop-Up**, **Spotlight Stage** (tidak ada kekerasan realistis) | `Name: Painted` |
| Deep Dive: garis waktu 3–5 titik | **Museum Gallery** | `Name: Museum Gallery` |
| Adegan produk afiliasi di akhir | **Studio Product** | `Name: Studio Product` |

File-nya besar (±4 MB): cari baris `Name:` dengan Grep, lalu baca bagian gaya itu saja dengan `offset`/`limit`.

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

## Hook, retensi, dan penutup (strategi follower, 14 Des 2026)
Video bagus yang ditinggal di detik ke-3 tidak menambah follower. Storyboard dirancang supaya orang **berhenti menggulir, bertahan sampai habis, lalu menekan Follow**. Peta untuk video 40–50 dtk:

| Waktu | Fungsi | Yang harus terjadi di layar |
|---|---|---|
| frame 1 | **Penghenti gulir** | Gambar paling mengejutkan sudah tampil di frame pertama: cuplikan momen wow dari tengah video, benda terbelah, atau kejanggalan. Teks pertanyaan besar sudah terbaca. Tanpa logo, tanpa layar hitam, tanpa pembuka pelan. |
| 0–3 dtk | **Hook** | Bagian dalam/mekanisme mulai terlihat sebelum detik ke-3 (X-ray kilat, retakan, potongan). |
| 3–6 dtk | **Loop terbuka** | Janji jawaban: pertanyaan hook baru dijawab di akhir, dan penonton diberi tahu itu ("jawabannya ada di bagian paling dalam"). |
| tiap 8–10 dtk | **Pengait ulang** | Satu perubahan besar: ganti teknik/gaya atau skala, angka mengejutkan di layar, atau pertanyaan kecil baru ("tapi kenapa nggak meledak?"). Untuk 45 dtk minimal 3 pengait ulang (±10, ±20, ±30 dtk). |
| 55–70% durasi | **Momen wow** | Adegan paling berani dan paling indah, biasanya gabungan gaya (exploded → X-ray → simulasi, atau gaya lain dari Resep gaya). Gambar yang ingin di-screenshot dan dibagikan. Frame pertama video boleh mengambil sekilas dari sini. |
| akhir −8 dtk | **Jawaban** | Pertanyaan hook dijawab dalam satu kalimat + kartu INTINYA. |
| 3–5 dtk terakhir | **Penutup/CTA** | Kartu seri **tanpa nomor**: "Berikutnya: <benda/topik>" + ajakan follow (atau pertanyaan untuk kolom komentar). Frame terakhir menyambung ke frame pertama supaya video berputar mulus dan ditonton ulang. CTA produk, kalau ada, setelah ini dan singkat. |

Aturan tambahan:
- **Tidak ada gambar diam lebih dari 3 detik.** Framing berganti tiap 2–4 dtk (potongan atau gerak kamera), tanpa melanggar aturan kamera di atas.
- **Gabungkan gaya per adegan.** Satu video boleh (dan biasanya sebaiknya) memakai 2–4 teknik/gaya dari 37 gaya di "Resep gaya", masing-masing untuk satu tugas penjelasan. Dunia realistis tetap dasarnya. Patokannya kitabedah.id, dan targetnya melampauinya.
- **Dua pembuka**: storyboard menulis frame pembuka versi A (TikTok) dan B (Instagram), sesuai hook A/B di naskah.
- **Kolom wajib di `storyboard.md`**: waktu · fungsi retensi (penghenti gulir / hook / loop terbuka / pengait ulang / wow / jawaban / penutup) · apa yang terlihat · teknik/gaya · kamera · label · alasan. Kalau ada jeda lebih dari 10 dtk tanpa pengait ulang, perbaiki sebelum minta oke.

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
- [ ] Hook terlihat ≤ 2 detik, benda dikenali dari siluetnya; frame pertama sudah mengejutkan tanpa suara.
- [ ] Peta retensi lengkap: loop terbuka, pengait ulang tiap 8–10 dtk, momen wow, jawaban, penutup seri + ajakan follow yang menyambung ke frame pertama.
- [ ] Setiap shot punya satu alasan yang bisa disebut dalam satu kalimat.
- [ ] Teknik dipakai sesuai tabel; cutaway bertutup, X-ray tetap menampakkan bagian dalam yang padat.
- [ ] Label pendek, berjangkar, terbaca di layar HP, di dalam safe area.
- [ ] Gerak sinkron dengan kata pemicu; ada jeda untuk membaca.
- [ ] Tidak ada pelanggaran daftar larangan.
- [ ] `node produksi\cek-adegan.mjs <episode>\scene` tanpa MASALAH (dijalankan setiap adegan.js berubah, sebelum render).
- [ ] Setelah render: `node produksi\pindai-frame.mjs <folder-frame>` dan setiap frame tercurigai sudah dilihat.
