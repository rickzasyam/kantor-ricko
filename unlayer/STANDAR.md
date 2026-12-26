# Standar video Unlayer (keputusan Pak Ricko, 23 Des 2026)

**Acuan utama: video RAM** (`UNL-024`, `preview-v04-subtitle-puck.mp4`). Salinannya ada di `G:\My Drive\Kantor Ricko\03 Unlayer\Acuan Unlayer\standar-ram.mp4`. Tonton dulu (skill `eyes`) sebelum mengerjakan episode baru. Kata Pak Ricko: visual dan ceritanya sudah bagus sekali, jelas, dan padat informasinya. **Arah gaya jangka panjang: empat video Hasyaapp** (`03 Unlayer\Acuan Hasyaapp\`) untuk realisme bahan, detail benda, cahaya, dan kamera. Kitabedah hanya contoh sumber aset 3D, bukan acuan gaya. Kalau aturan lain di skill, Playbook, atau memo lama bertentangan dengan file ini, **file ini yang berlaku**.

**Contoh tambahan** (Pak Ricko, 23 Des 2026: "Ya, jadikan contoh"), di folder yang sama dengan video RAM, naskahnya di `tambahan-<nama>-naskah.txt`. Tonton yang jenis topiknya paling dekat dengan episodemu:

| File | Untuk topik | Yang ditiru | Jangan ditiru |
|---|---|---|---|
| `tambahan-rumput.mp4` (64 dtk) | alat dan mesin | dua harga yang jauh berbeda sebagai pembuka, rumput yang meyakinkan, penutup mesin dibuka lalu titik potongnya diperbesar | - |
| `tambahan-gerhana.mp4` (53 dtk) | alam dan sains | keanehan di dua kalimat pertama, sudut pandang dari Bulan, penutup yang kembali ke hal sehari-hari (matahari terbenam) | - |
| `tambahan-motor.mp4` (54 dtk) | gejala dan kerusakan | **ceritanya saja**: gejala, cara kerja normal, bagian yang gagal, akibatnya terasa | adegan awal yang terlalu gelap, bentuk motor yang masih sederhana |

RAM tetap patokan utama dan pembanding QC. Untuk menjajarkan dengan contoh juga: `node produksi\banding.mjs <video.mp4> --acuan ram,rumput`. Tiru cara bercerita dan mutu gambarnya, bukan topik, warna, atau kalimatnya. Ketiganya **hanya contoh, bukan episode siap tayang**: jangan diunggah, dan jangan mengutip angka atau klaimnya tanpa cek sumber sendiri. Kode adegan rumput dan RAM (versi panjang 68 detik) ada di `produksi/contoh-adegan/`.

## 1. Yang sudah disukai Pak Ricko tidak boleh dirusak
- Versi yang sudah disukai atau diterima Pak Ricko (di web, Discord, atau sudah di tahap `siap`) **terkunci**. Jangan menimpa atau menghapus file-nya, dan jangan membuat ulang naskah, suara, atau scene-nya atas inisiatif tim atau karena skor QC.
- **"Publish aja", "gas", atau "oke tayang" dari Pak Ricko untuk video yang sudah jadi = oke final.** Pak Asep langsung mencatatnya untuk versi yang beliau maksud (`putus ... final --versi vNN setuju`, kutip kata-katanya di `--catatan`) dan meneruskan ke Ujang. Jangan ditahan demi skor, cek tambahan, atau versi baru. Kalau ada temuan kritis (bagian 4), kirim satu pertanyaan ke Pak Ricko saat itu juga. Kalau alat gagal, bilang terus terang bahwa videonya belum tayang.
- QC boleh menemukan kekurangan di versi terkunci. Tulis sebagai catatan untuk **episode berikutnya**. Hanya temuan kritis (bagian 4) yang dibawa ke Pak Ricko, dengan usul perbaikan terkecil.
- Task Control menolak menarik mundur episode dari `siap` tanpa `--izin "<kutipan pesan Pak Ricko>"`. Jangan mengarang kutipan.
- **Revisi harus lebih bagus dari versi sebelumnya.** Jajarkan versi baru dengan versi terbaik (`produksi\banding.mjs <baru> --lawan <terbaik>`). Kalau bagian mana pun lebih jelek, versi lama yang dipakai.
- Render cadangan, blockout, atau animatik 2D bukan pengganti gambar 3D yang sudah jadi. Kalau GPU bermasalah, lapor; jangan menurunkan gaya gambarnya.

## 2. Apa yang membuat video RAM bagus
1. **Satu pertanyaan, satu keberatan, satu jawaban.** "Kamu cuma mau nambah RAM. Kok harus saingan sama server AI?" → "Padahal RAM-nya beda" → jawabannya: yang direbut adalah jatah produksi cip → harga di toko bisa ikut naik.
2. **Kebutuhan penonton di kalimat pertama**, bahasa ngobrol yang pendek, tanpa istilah yang tidak ditunjukkan.
3. **Satu kalimat = satu gambar.** Benda yang disebut langsung terlihat besar, lalu kamera masuk makin dalam (modul → kemasan → wafer → mesin → lapisan) dan kembali ke benda awal di akhir.
4. **Benda 3D detail memenuhi layar** sejak frame pertama: tulisan komponen, goresan logam, baut, selang, pantulan. Latar gelap dan tenang. Bukan ikon, diagram datar, atau kota mainan.
5. **Teks layar sedikit**: judul 2–4 kata, subtitle maksimal dua baris, satu label kecil (sumber atau "ilustrasi"). Tanpa panel meter, bar, atau kartu cek kalau ceritanya tidak butuh.
6. **Kamera pelan dan bertujuan**, dekat ke bagian yang sedang dijelaskan.
7. **Sumber jujur**: laporan industri untuk sebabnya, harga satu pedagang hanya contoh, tanggalnya tertulis.

## 3. Durasi dan suara
- **Episode utama baru: 50–70 detik** (±135–185 kata). Hitung dari rekaman, bukan perkiraan. Tambahan waktu dipakai untuk menjawab keberatan penonton dan menunjukkan bukti (berita, jurnal, angka bersumber), bukan mengulang atau memperlambat. Kepadatan tetap seperti RAM.
- Video RAM sendiri tetap 31,6 detik. Episode yang storyboard-nya sudah disetujui memakai durasi yang disetujui. Turunan: cuplikan 15–20 dtk, fakta 10–15 dtk.
- **Suara: Puck, direkam satu kali utuh** (bawaan `produksi\suara.mjs`). Jangan menyambung rekaman per kalimat atau beda pengambilan: nadanya berubah seperti orang lain. Mengganti suara versi yang sudah disukai perlu oke Pak Ricko.
- Puck dan Fenrir sama-sama suara bawaan Gemini TTS dan syarat Google tidak membedakannya. Mengganti nama suara **tidak** menyelesaikan pertanyaan hak pakai, jadi itu bukan alasan merekam ulang.

## 4. Cara menilai (QC)
Pertanyaan QC: **"Kalau dijajarkan dengan video RAM, apakah ini setara?"** Skor angka tidak lagi menentukan lulus.

**LULUS** kalau tidak ada temuan kritis dan enam hal ini setara RAM: (1) pertanyaan awal terjawab, (2) tiap kalimat terlihat di gambar, (3) detail dan bahan benda, (4) kamera dan cahaya, (5) suara natural dan konsisten, (6) teks terbaca di HP.

- **Kritis** (tidak boleh tayang): klaim inti salah atau tanpa sumber, render rusak/berkedip, tanpa audio, ucapan tidak jelas, lisensi aset tidak jelas, produk menyesatkan, disclosure afiliasi hilang.
- **Utama** (perbaiki dulu): salah satu dari enam hal di atas **jelas kalah** dari RAM, dibuktikan dengan gambar berdampingan dan detiknya. Maksimal tiga, urut dari yang paling terasa bagi penonton.
- **Saran**: sisanya. Dicatat, tidak menahan video.

Tidak memakai suatu alat atau pola (`meter()`, `kartuCek()`, `getarKamera()`, Foley, karakter, teks pertanyaan di frame 0, twist) **bukan temuan**. Itu pilihan kreatif. Yang dinilai hasil di mata penonton.

Cukup **satu putaran perbaikan** dari QC. Kalau sesudah itu masih ada perbedaan pendapat, Pak Asep menunjukkan kedua versi ke Pak Ricko, bukan membuat versi ketiga.

## 5. Seperti foto, bukan kartun (Pak Ricko, 26 Des 2026)
Kata Pak Ricko setelah melihat previz lantai keramik, jalan berlubang, dan pompa air: "masih banyak kartunnya menurutku, kurang wow kayak video buatan Hasyaapp". Tema Hasyaapp memang teknologi, tetapi detail seperti itu "mau diterapkan juga di konten kita". Jadi bagian ini berlaku untuk **semua topik**: jalan, lantai, air, perabot, alam.

| Yang membuat kartun | Ganti dengan |
|---|---|
| Boneka atau orang utuh berwajah emotikon | tanpa orang. Kalau aksinya perlu: tangan yang meyakinkan, atau orang yang jauh dan kabur |
| Air dan lembap dicat biru, bola-bola biru | air bening yang memantul dan membiaskan; basah = bahannya lebih gelap dan licin |
| Panah kuning atau oranye | geraknya sendiri: butir halus yang hanyut, benda yang melentur, retakan yang merambat, uap |
| Penampang datar dari depan, berlama-lama | penampang dari sudut tiga perempat, lalu kamera masuk sampai dekat sekali |
| Latar krem dan cahaya rata dari segala arah | panggung gelap: satu lampu miring ke bagian yang dibahas + garis cahaya di tepi benda (`panggungGelap`) |
| Batu, tanah, serpihan, kendaraan dari bentuk polos | model atau pindaian asli dari gudang aset; ukuran, warna, dan arahnya tidak seragam |
| Bodi, ban, dan papan nama yang kosong | tulisan umum yang wajar (ukuran ban, tegangan, arah pasang), tanpa merek |
| Judul, kotak label, dan subtitle bertumpuk | garis tipis dan satu label tanpa kotak (`kotak: false`), selain subtitle |

- **Contoh jadinya**: `produksi/contoh-adegan/jalan` (6 detik, roda truk di atas aspal yang fondasinya tergerus air). Topiknya bukan teknologi, alatnya sama dengan yang kita punya.
- **Mulai dari satu momen tersulit.** Buat momen itu sampai lolos tabel di atas, baru kerjakan adegan lain dengan bahan dan cahaya yang sama.
- **Dinilai sejak previz**, karena di situlah Pak Ricko memutuskan. Previz boleh kecil dan bersampel rendah, tetapi bahan, cahaya, air, orang, dan kameranya sudah jadi. "Nanti dipoles di 1080p" tidak berlaku untuk isi tabel: 1080p hanya menambah ketajaman.
- **Yang meloloskan visual menulis satu kalimat**: di detik berapa gambarnya masih kalah dari Hasyaapp, dan karena apa. Kalau adegan utama masih melanggar tabel, previz belum dikirim ke Pak Ricko.
- **Tidak berlaku surut.** Video yang sudah diterima Pak Ricko tetap terkunci (bagian 1).
- **Pengecualian**: cerita bertokoh (Jalur 3, mis. sejarah VOC) boleh memakai karakter.
