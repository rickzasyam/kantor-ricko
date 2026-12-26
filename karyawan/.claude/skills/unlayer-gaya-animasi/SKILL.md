---
name: unlayer-gaya-animasi
description: Animation Style Skill Unlayer — bahasa visual semua format Unlayer (What If, How It Works, Hidden Facts, Extreme Comparison, Deep Dive) (5 teknik khas, aturan kamera dan gerak, larangan). Pakai sebelum menyusun storyboard, model sheet, membangun atau mengubah scene 3D, dan saat menilai visual sebuah preview.
---

# Gaya animasi Unlayer

Tujuannya satu: **objek boleh berganti, bahasa visualnya tetap.** Penonton harus bisa mengenali video Unlayer tanpa melihat logo. Setiap gerak harus menjelaskan sesuatu yang sedang diucapkan narasi; kalau tidak menjelaskan apa-apa, buang.

Kode untuk semua teknik di bawah ada di kit `produksi/kit/` (lihat `produksi/README.md`). Pakai kit, jangan menulis ulang teknik dari nol; kalau kit kurang, catat kebutuhannya untuk Ujang/Joko (perbaikan lewat Pull Request).

## Visual DNA
- **Kesan**: premium, tenang, bersih, dapat dipercaya — seperti visualisasi produk kelas atas, **bukan kartun**. Pembedanya ada di tabel `unlayer/STANDAR.md` bagian 5; baca sebelum menulis storyboard dan sebelum membangun scene.
- **Latar**: benda utama hidup di **dunia yang meyakinkan** (mis. dapur yang hangat, modern, rapi), bukan di latar studio kosong sepanjang video. Shot mekanisme (X-ray, potongan, simulasi) memakai **panggung gelap** (`panggungGelap` di `kit/studio.js`), lalu kembali ke dunia nyata. Lihat bagian "Dunia, manusia & Matriks 3 Jalur Visual".
- **Cahaya**: satu lampu utama yang miring ke bagian yang dibahas + garis cahaya tipis di tepi benda; bagian lain dibiarkan gelap, jangan diratakan dengan lampu isi. Pantulan lingkungan (PMREM); tone mapping filmis; bayangan kontak halus.
- **Material** harus bisa dibedakan dan terasa nyata: stainless disikat/dipoles, aluminium, kaca, karet, plastik matte/glossy, air, uap. **Tidak boleh terlihat seperti plastik mainan.**
- **Warna aksen**: satu warna aksen per episode untuk komponen yang sedang dibahas. Arti warna konsisten di seluruh seri: oranye-merah = panas/energi, biru = dingin/air, kuning = tekanan/gaya, hijau = aman/berhasil. Jangan mengandalkan warna saja: tambah label, kontras bentuk, atau sorotan. Warna ini untuk label dan pendar kecil, **bukan untuk mengecat bendanya**: air tetap bening, tanah tetap warna tanah.
- **Tipografi**: label pendek (maks ±3 kata), besar, bahasa Indonesia, berjangkar ke komponen dengan garis penunjuk. Subtitle tebal, maks 2 baris.
- **Safe area 9:16**: jauhi 14% atas dan 22% bawah layar (antarmuka TikTok/Reels/Shorts), serta tepi kanan tempat tombol. Teks penting di tengah.

## Dunia, manusia & Matriks 3 Jalur Visual (diperbarui 17 Des 2026)
Jangan menyamaratakan semua episode harus selalu menampilkan manusia. Pilih **satu jalur visual** sejak `storyboard.md` berdasarkan kebutuhan ceritanya:

| Jalur | Jenis episode | Peran manusia & karakter | Ritme & gaya visual |
|---|---|---|---|
| **Jalur 1: Benda & Mekanisme Murni** | *How It Works* alat/benda sehari-hari yang fokus pada fisika di dalam benda (mis. Air Fryer, Moka Pot, Toren, Keramik) | **Tanpa orang utuh.** Fokus 100% pada benda nyata di dunianya. Tangan close-up (`buatTanganHalus`) hanya bila perlu aksi fisik (menyemprot, menarik gagang, memutar knop). | Satu dunia nyata yang utuh + bedah dalam (X-ray/cutaway/simulasi). Kamera mengalir panjang (1–3 gerakan utama). |
| **Jalur 2: Situasi Nyata → Bedah Mekanisme** | *How It Works* masalah/kejadian harian (mis. Motor brebet habis hujan, Regulator LPG mendesis, Mobil matic ditarik) | **Situasinya ditunjukkan lewat benda nyata** di pembuka (0–4 dtk) & penutup: roda, lampu, setang, kompor, tangan memasang regulator. Bukan boneka `buatKarakter`; orang hanya boleh jauh dan kabur. Lalu kamera menyelam masuk ke mesin/benda. | Wajib buka dengan **momen konkret + SFX khas** (cipratan air + brebet, bunyi *psss* gas) → transisi masuk ke bedah mekanisme. |
| **Jalur 3: Cerita Karakter & Sosial** | *What If* sejarah/sosial, sistem publik, skenario komedi/satir (mis. Andai VOC Tidak Bangkrut) | **Wajib pakai interaksi karakter** (`buatKarakter` di `kit/karakter.js`) yang berakting di set nyata (menyerahkan benda, antre, tap kartu, bingung, lemas). | **1 punchline / gagasan narasi = 1 shot komposisi khusus**, tempo cut cepat **1,5–3 dtk**. Dilarang mengganti tokoh dengan pion/benda mati di satu meja terus-menerus. |

Standar karakter & tangan (`produksi/kit/karakter.js`):
- **Gaya karakter (hanya Jalur 3)**: figurin matte editorial **dengan rambut simpel & ringan** (`pendek`, `klimis`, `ikal`, `bob`, `kuncir`, `hijab`, `wig-voc` — **bukan mannequin botak**) dan **wajah emotikon minimal bawaan** (mata titik kecil, garis hidung tipis, alis & mulut ekspresif: `netral`, `senyum`, `bingung`, `lemas`, `kaget`, `serius` agar ekspresi cerita terbaca ramah & jelas).
- **Tangan close-up**: wajib pakai `buatTanganHalus` (5 jari 2 ruas + manset kain + titik `pegangan`) saat kamera dekat ke aksi tangan — dilarang memakai kapsul/kotak kaku seperti Lego.
- **Kontak, skala & akting**: tempelkan properti ke `peganganKanan` / `peganganKiri` / `pegangan` agar tidak melayang atau menembus, gunakan `poseKarakter` / `transisiPose` dengan gerak napas & antisipasi. **Selalu verifikasi skala tinggi karakter (`opsi.tinggi`) terhadap furnitur & kendaraan** (meja dapur ~0,85 m, jok motor ~0,74 m) agar tokoh tidak tampak jangkung atau melayang.
- **Alat pilihan (pakai hanya kalau ceritanya butuh; tidak memakainya bukan temuan QC):**
  - **Telemetry/HUD hidup di shot mekanisme:** gunakan `meter()` dan **`kartuCek()`** di `kit/label.js` (angka/bar/status `✓` `✗` bergerak seirama dengan state 3D — mis. RPM, tekanan tabung→kompor, percikan busi) agar mekanisme terbaca tajam bahkan tanpa suara.
  - **Mood pencahayaan & bobot fisik:** ubah suasana cahaya mengikuti emosi adegan (mendung + aspal basah + lampu menyala saat hujan, kontras tegang saat bahaya gas, redup dramatis saat refleksi sejarah — bukan terang datar sepanjang video). Gunakan **`getarKamera()`** di `kit/kamera.js` untuk hentakan fisik mikro (stempel, mesin brebet, katup menutup).
  - **Bank Foley CC0 (`produksi/sfx.mjs`):** utamakan rekaman Foley asli berlisensi CC0 di `D:\Unlayer\aset\sfx\` (`node produksi\sfx.mjs cari` & `susun`) sebelum jatuh ke sintesis FFmpeg. Jaga ambient kontinu (angin/kipas) tetap halus agar tidak terdengar seperti *white noise*.
- **Lingkungan**: set yang dirancang, tidak berantakan, dan mendukung benda utama. Dunia tidak boleh beku (api bergoyang, uap, bayangan, cairan, getaran mesin). Joko memakai ulang dan memperkaya aset di `G:\My Drive\Kantor Ricko\03 Unlayer\Aset\` + gudang `produksi/aset.mjs`.

## Standar: video RAM (keputusan Pak Ricko, 23 Des 2026)
Baca `unlayer/STANDAR.md` bagian 2 dan 5, lalu tonton `03 Unlayer\Acuan Unlayer\standar-ram.mp4`: benda 3D detail memenuhi layar, latar gelap tenang, kamera pelan masuk makin dalam, teks sedikit.

**Contoh kodenya**: `produksi/contoh-adegan/ram`, `rumput`, dan `jalan` (cara menjalankan di `produksi/README.md`). `jalan` menunjukkan topik bukan teknologi yang dibuat seperti foto: batu pindaian, air bening, panggung gelap. Pelajari cara membuat bahan, detail kecil, cahaya, dan kameranya. Jangan menyalin topik atau angkanya.

## Urutan kerja: bagian tersulit dulu
Ringkasan panduan visual dari Astra, pembuat video contoh, supaya masalah ketahuan sebelum render penuh. Ini langkah kerja, bukan daftar temuan QC.
1. **Kelas benda**: produk tertentu butuh foto depan, samping, belakang, dan detail sambungannya. Kalau tidak lengkap, buat bentuk umum dan beri label "ilustrasi".
2. **Dua momen Hasyaapp** yang tugasnya sama dengan adeganmu (membuka penutup, memotong, mengalir) sebagai pembanding, bukan sekadar yang bagus.
3. **Tiga gambar uji dari momen tersulit**: sebelum, saat, dan sesudah kejadian. Lalu klip ±5 detik momen itu dengan **kamera diam**. Bahan dan cahayanya sudah jadi di tahap ini dan lolos tabel `STANDAR.md` bagian 5.
4. **Tumpuan dan sentuhan dulu**: benda yang bertumpu tidak melayang atau tembus, roda menggelinding sesuai jarak, tali tegang sebelum beban terangkat, serpihan terbang searah potongan lalu jatuh. Lihat dari samping, tanpa bayangan. Baru sesudah itu gerak kamera, tekstur mahal, dan render penuh.
5. **Siluet → ketebalan → sambungan → permukaan**: baut dan rel ada di tempat yang menahan beban, tepi logam diberi bevel supaya menangkap cahaya. Periksa sekali dalam abu-abu sebelum mewarnai.
6. **Bahan bening**: periksa tepinya, isi di baliknya, dan bayangannya. Plastik tipis tidak boleh tampak seperti kaca tebal.
7. **Penampang** memakai benda yang sama dengan bagian luarnya; tunjukkan bidang yang disayat, buka satu lapisan tiap kali, lalu kembali ke dampaknya di dunia nyata.
8. **Perumpamaan bukan gambar utama.** Yang memenuhi layar adalah benda aslinya.
9. **Tonton tanpa suara di lebar 360 piksel**: apa bendanya, di mana sebabnya, apa yang berubah. Periksa satu frame sebelum dan sesudah tiap potongan, dan tinjau lagi adegan yang lebih dari 6 detik.

## Inspirasi Kitabedah (dibedah 12 & 17 Des 2026)
Ini bahan pola cerita, bukan acuan gaya: acuan gaya = video RAM lalu Hasyaapp (`../../unlayer/STANDAR.md`), dijajarkan lewat `node produksi\banding.mjs <video.mp4>`. Reelnya ada di `03 Unlayer\Acuan Kitabedah\`. Selain bedah awal (toren & mobil ditarik), audit 564 post IG + 200 video YT `@kitabedah.id` (17 Des 2026) mengonfirmasi pola pemenangnya:
1. **Satu dunia Indonesia yang utuh.** Toren berdiri di menara besi di atas rumah beratap genteng; mobil mogok di jalan beraspal retak dengan trotoar & truk derek. Benda utama selalu berada di tempat penonton memakainya.
2. **Tiga jalur visual yang pas dengan topik.** Mereka TIDAK memaksa karakter di semua video: benda murni (*Toren*, *Ular vs Garam* 2,54 jt views YT) fokus 100% benda; masalah harian (*Mobil Ditarik*) buka situasi nyata + SFX lalu masuk mesin; cerita keluarga/kebiasaan (*Tuas P Nyangkut*) memakai akting karakter berpotongan cepat (42 shot dalam 56 dtk!).
3. **Pembuka situasional + jangkar konkret Indonesia.** Post dengan pembuka situasi nyata meraih **+74% likes**, dan yang memuat jangkar konkret Indonesia (harga `Rp`, waktu nyata, nama benda akrab) meraih **2× rata-rata likes**.
4. **Benda utama sangat detail & model jadi.** Ruang mesin lengkap dirakit dari model berlisensi (NVIDIA SimReady, Google Scanned Objects, Sketchfab, Poly Haven) yang juga sudah tersedia di gudang `produksi/aset.mjs`.
5. **Tulisan membantu penonton tanpa suara**: judul bab tetap di atas dengan kata kunci berwarna, kartu cek hidup, penanda skala/waktu, kutipan sumber resmi di layar, dan penutup yang tajam (tanpa ekor statis panjang) langsung kembali ke pembuka.

Wajib di setiap storyboard: **Jalur Visual (1/2/3)**, dunia tempat cerita terjadi, rencana gerak kamera/shot, judul bab, bukti bersumber (jika ada klaim angka), **daftar SFX kunci**, dan penutup yang tajam kembali ke pembuka.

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

Satu shot biasanya memakai satu teknik utama. Urutan cerita yang khas: realistis di dunia nyata (hook) → X-ray atau cutaway (masuk ke dalam) → exploded (susunan, bila perlu) → simulasi (mekanisme, termasuk skala mikro) → kembali ke dunia nyata (jawaban, hasil yang memuaskan). Pilih teknik karena memperjelas, bukan karena keren: setiap shot harus memberi informasi baru, menambah rasa penasaran, atau memajukan proses.

## Aturan menyutradarai (directing)
1. **Hook dalam 2 detik pertama**: tunjukkan benda + kejanggalan/pertanyaan, atau langsung aksi mekanis yang menarik. Jangan pembuka logo.
2. **Satu ide per shot, satu pusat perhatian per beat.** Yang tidak dibahas diredupkan atau diam.
3. **Kamera termotivasi**: mendekat saat narasi menunjuk bagian dalam, menjauh saat menyimpulkan. Gerakan: dolly, push-in, orbit pelan, transisi makro. Selalu ease-in/ease-out; pertahankan orientasi saat berpindah ke close-up.
4. **Sinkron ke narasi**: kejadian visual dimulai pada kata pemicu (dari `audio/timing.json`), bukan "kira-kira".
5. **Beri waktu membaca**: tahan 0,5–1 detik setelah reveal atau label muncul.
6. **Setiap fenomena fisik yang disebut narasi harus terlihat** (uap, tekanan, panas, aliran).
7. **Klaim di layar = klaim di `facts.md`**. Angka atau fitur model tertentu hanya kalau sudah terverifikasi; selain itu tampilkan sebagai ilustrasi.

## Hook, retensi, dan penutup (strategi follower, 14 Des 2026)
Video bagus yang ditinggal di detik ke-3 tidak menambah follower. Storyboard dirancang supaya orang **berhenti menggulir, bertahan sampai habis, lalu menekan Follow**. Peta untuk video 50–70 dtk (bentuk umum, bukan daftar wajib; video RAM lebih diutamakan):

| Waktu | Fungsi | Yang harus terjadi di layar |
|---|---|---|
| frame 1 | **Penghenti gulir** | Gambar paling mengejutkan sudah tampil di frame pertama: cuplikan momen wow dari tengah video, benda terbelah, atau kejanggalan. Teks pertanyaan besar sudah terbaca. Tanpa logo, tanpa layar hitam, tanpa pembuka pelan. |
| 0–3 dtk | **Hook** | Bagian dalam/mekanisme mulai terlihat sebelum detik ke-3 (X-ray kilat, retakan, potongan). |
| 3–6 dtk | **Loop terbuka** | Janji jawaban: pertanyaan hook baru dijawab di akhir, dan penonton diberi tahu itu ("jawabannya ada di bagian paling dalam"). |
| tiap 8–10 dtk | **Pengait ulang** | Satu perubahan besar: ganti teknik/gaya atau skala, angka mengejutkan di layar, atau pertanyaan kecil baru ("tapi kenapa nggak meledak?"). Untuk 60 dtk sekitar 4–5 pengait ulang. |
| 55–70% durasi | **Momen wow** | Adegan paling berani dan paling indah, biasanya gabungan gaya (exploded → X-ray → simulasi, atau gaya lain dari Resep gaya). Gambar yang ingin di-screenshot dan dibagikan. Frame pertama video boleh mengambil sekilas dari sini. |
| akhir −8 dtk | **Jawaban** | Pertanyaan hook dijawab dalam satu kalimat + kartu INTINYA. |
| 2–3 dtk terakhir | **Penutup/CTA** | Penutup tetap bergerak aktif lalu menyambung mulus ke frame pertama (*seamless loop*) + ajakan follow sub-seri atau pertanyaan terbuka untuk komentar (**dilarang menjanjikan judul episode berikutnya yang belum disetujui Pak Ricko**). **Dilarang ekor mati > 2 dtk** hanya menumpuk kartu teks diam setelah narasi selesai. CTA produk, kalau ada, singkat. |

Aturan tambahan:
- **Tidak ada gambar diam lebih dari 3 detik.** Framing berganti tiap 2–4 dtk (potongan atau gerak kamera), tanpa melanggar aturan kamera di atas.
- **Gabungkan gaya per adegan.** Satu video boleh (dan biasanya sebaiknya) memakai 2–4 teknik/gaya dari 37 gaya di "Resep gaya", masing-masing untuk satu tugas penjelasan. Dunia realistis tetap dasarnya. Standarnya video RAM.
- **Dua pembuka**: storyboard menulis frame pembuka versi A (TikTok) dan B (Instagram), sesuai hook A/B di naskah.
- **Kolom wajib di `storyboard.md`**: waktu · fungsi retensi (penghenti gulir / hook / loop terbuka / pengait ulang / wow / jawaban / penutup) · apa yang terlihat · teknik/gaya · kamera · label · alasan. Kalau ada jeda lebih dari 10 dtk tanpa pengait ulang, perbaiki sebelum minta oke.

## Pelajaran produksi dari kanal sejenis
Dari tiga video "3D engineering explainer" yang dibuat kanal lain dengan cara yang sama (benda dirakit dari kode, gerak dari waktu kata):
- **Satu kalimat narasi = satu perubahan di layar.** Benda muncul **saat disebut**, bukan sebelumnya. Istilah teknis mendapat label tepat saat diucapkan.
- **Sebab-akibat digambar sebagai gerak**: air mengalir membawa butiran, permukaan naik, dinding runtuh, benda melentur. Jangan cukup dengan label atau panah.
- **Gerak mekanis berulang** (piston, pompa, roda gigi): satu kurva sudut untuk seluruh video (kecepatan boleh berubah per kalimat), semua bagian dihitung dari sudut itu. Mesin tidak boleh terlihat berputar mundur.
- **Benda berputar di 30 fps** terlihat diam atau mundur kalau putaran per frame mendekati jarak antar-jari/lubang. Batasi putaran per detik, atau kurangi jari-jari dan lubang.
- **Mengganti bagian**: bagian baru tumbuh dulu, baru bagian lama hilang. Urutan sebaliknya menyisakan lubang kosong beberapa frame.
- **Api dan kilatan**: pakai gradasi dan transparansi; warna rata terbaca sebagai benda padat. Di frame puncaknya, kilatan harus lebih kecil dari ruang yang menampungnya.
- **Angka di layar hanya dari tabel cek fakta.** Kalau tidak ada angka yang terverifikasi, pakai penunjuk tanpa angka (mis. jarum suhu bertanda C dan H).
- **Bagian yang rumit** (lubang, ulir, sirip, profil bertingkat) boleh dimodelkan Joko dengan sculta (MCP), diekspor ke GLB, lalu dimuat ke adegan (lihat README produksi). Bentuk dasar tetap lebih ringan untuk bagian sederhana.

## Larangan
- **Kesan kartun di Jalur 1 dan 2**: semua yang ada di kolom kiri tabel `unlayer/STANDAR.md` bagian 5.
- **Ekor mati > 2 detik** di akhir video: dilarang membiarkan kamera diam di satu sudut sambil bergantian menumpuk kartu `INTINYA / Follow / Comment` setelah narasi habis.
- **Poster 2D datar di belakang properti mati** untuk menggantikan adegan interaksi karakter di Jalur 3 (atau menampilkan mannequin botak / tangan kotak kaku).
- **Preview atau final yang sunyi tanpa desain suara**: bunyi fisik kunci (SFX) dan BGM halus wajib dipasang sejak preview agar ritme storytelling bisa dinilai utuh.
- Transisi acak/dekoratif (wipe, spin, glitch, zoom blur tanpa alasan).
- Kamera goyang, berputar terus, atau bergerak tanpa motivasi.
- Objek sekadar berputar dengan label diam (kritik untuk eksperimen lama).
- Material seperti plastik mainan; warna jenuh/neon; latar ramai.
- Teks kecil, teks di luar safe area, lebih dari 2 baris subtitle.
- Gerak yang bertentangan dengan fisika (air mengalir ke arah salah, tekanan naik tanpa sumber panas).
- Logo/merek produk nyata di model kecuali episode membahas model itu dan sudah terverifikasi. Tulisan umum tanpa merek (ukuran, tegangan, arah pasang) justru dianjurkan supaya benda tidak polos.
- Video AI generatif atau aset tanpa lisensi jelas.

## Cek cepat sebelum menyerahkan visual
- [ ] **Jalur Visual (1/2/3)** sesuai topik: tidak memaksa karakter di Jalur 1, ada pembuka situasional di Jalur 2, ada interaksi karakter berambut simpel di Jalur 3.
- [ ] Tabel "Seperti foto, bukan kartun" (`unlayer/STANDAR.md` bagian 5) tidak dilanggar, dilihat pada lembar banding dengan Hasyaapp.
- [ ] Hook terlihat ≤ 2 detik, benda/situasi dikenali seketika; frame pertama sudah bergerak & terbaca tanpa suara.
- [ ] Peta retensi lengkap: loop terbuka, pengait ulang tiap 8–10 dtk, momen wow, jawaban tajam, **tanpa ekor mati > 2 detik** di penutup.
- [ ] Setiap shot punya satu alasan yang bisa disebut dalam satu kalimat; Jalur 3 memakai shot terpisah per punchline (1,5–3 dtk).
- [ ] Teknik dipakai sesuai tabel; cutaway bertutup, X-ray tetap menampakkan bagian dalam yang padat; tangan close-up memakai `buatTanganHalus`.
- [ ] Label pendek, berjangkar, terbaca di layar HP, di dalam safe area.
- [ ] Gerak sinkron dengan kata pemicu; ada SFX fisik kunci + BGM halus di preview/final.
- [ ] Tidak ada pelanggaran daftar larangan.
- [ ] `node produksi\cek-adegan.mjs <episode>\scene` tanpa MASALAH (dijalankan setiap adegan.js berubah, sebelum render).
- [ ] Setelah render: `node produksi\pindai-frame.mjs <folder-frame>` dan setiap frame tercurigai sudah dilihat.
