---
name: unlayer-naskah
description: Menulis naskah narasi Unlayer (script.md + beats.csv) untuk video Unlayer (episode utama 50–70 detik, turunan 10–20 detik) (semua format: What If, How It Works, Hidden Facts, Extreme Comparison, Deep Dive) — hook, struktur, bahasa ucap untuk TTS Gemini, ID klaim. Pakai saat menulis atau merevisi naskah, caption, dan arahan suara.
---

# Naskah Unlayer

## Struktur (episode utama 50–70 detik, ±135–185 kata)
Contoh utama: naskah video RAM, `unlayer/STANDAR.md` bagian 2 (kebutuhan penonton → keberatan → masuk ke dalam benda → jawaban).
Buka juga skill `unlayer-shortform-hooks`, `unlayer-gaya-animasi` (pilih **Jalur Visual 1 / 2 / 3**), dan cek `PLAYBOOK-UNLAYER.md` sebelum menulis. Kalau mekanismenya selesai sebelum 50 dtk, tambahkan jawaban atas keberatan penonton atau bukti bersumber, bukan pengulangan. Yang dilarang keras adalah **ekor mati > 2 dtk**.

| Bagian | Waktu | Isi |
|---|---|---|
| Hook | 0–2,5 dtk | Untuk **Jalur 1**: kejanggalan visual + pertanyaan akrab langsung pada benda. Untuk **Jalur 2 & 3**: **momen situasional konkret** yang pernah dialami penonton Indonesia + bunyi/sensasi khasnya (*"Habis terjang genangan air, motor jalan normal… tapi dua kilometer kemudian, gas diputar malah brebet."*). Tanpa salam, tanpa klise AI (*"Tahukah kamu..."*). |
| Mekanisme / Cerita | 2,5 dtk – ±80% durasi | Satu alur sebab → akibat yang mengalir, perubahan visual tiap 2–3 dtk, *micro-payoff* tiap 5–7 dtk. **Anti-brosur**: hindari gaya daftar kering (*"Pertama... Kedua... Ketiga..."*). Istilah teknis dijelaskan lewat aksi fisik, bukan definisi kamus. |
| Jawaban + Sendability | 3–5 dtk sebelum akhir | Jawab pertanyaan hook dalam satu kalimat tajam yang berguna (keselamatan / hemat uang / fakta bikin kaget) sehingga penonton ingin mengirim ke teman/keluarga. |
| Penutup (Loop + Diskusi) | 1,5–2,5 dtk | **Seamless loop** (kalimat penutup menyambung ke pembuka, potong ekor sunyi ≤ 0,5 dtk) + ajakan follow sub-seri atau pertanyaan terbuka untuk komentar. **Dilarang menjanjikan judul episode berikutnya yang belum disetujui Pak Ricko** (aturan 16 Des 2026). |
| CTA produk (opsional) | 2 dtk | Hanya bila cocok; sampai 600/1.000 follower, pemicu follow, DM share, & loop didahulukan. |

Cuplikan pembuktian 15–20 detik: 0–3 pertanyaan, 3–7 membuka bagian dalam, 7–15 mekanisme, sisa jawaban.

## Sebelum menulis: pilih ceritanya dulu
Ringkasan panduan cerita dari Astra, pembuat video contoh. Ini langkah kerja, bukan daftar temuan QC.
1. **Tulis penontonnya dalam satu kalimat**: sedang apa, mau apa, terhalang apa. RAM: "mau tambah RAM, harganya naik, padahal bukan pembeli server".
2. **Bandingkan tiga sudut cerita yang benar-benar berbeda** (bukan tiga susunan kata). Pilih satu, catat satu kalimat kenapa dua lainnya kalah.
3. **Tulis tiga pembuka** dengan cara memancing yang berbeda (kejadian, perbandingan, keberatan), masing-masing dengan jawabannya. Pembuka tanpa jawaban yang kuat dibuang.
4. **Kalau buktinya lemah, kecilkan janjinya**, jangan hias kalimatnya. Klaim angka punya sumber, tanggal, satuan, dan batasnya. Dua harga pada satu hari adalah contoh harga, bukan tren.
5. **Tes hapus**: tutup satu kalimat. Kalau ceritanya tetap utuh, kalimat itu dibuang.
6. **Tes telinga dan tes mata**: baca keras-keras tanpa gambar, lalu lihat gambarnya tanpa suara. Buang istilah bertumpuk dan kalimat berpola rapi yang terdengar seperti tulisan AI.
7. **Teks layar tidak membocorkan jawaban** sebelum gambarnya memperlihatkan.
8. **Tes cerita ulang**: minta rekan yang belum membaca brief (atau subagent tanpa brief) menyebut pertanyaan, sebab, dan jawabannya. Yang salah ditangkap diperbaiki di naskah, bukan dijelaskan ke pembacanya.

## Hook dan postingan turunan (diperbarui 16 Des 2026)
- **Mekanisme atau situasi inti sudah terlihat ≤ detik ke-2.** Frame pertama langsung bergerak + teks pertanyaan besar (lihat 8 arsitektur di skill `unlayer-shortform-hooks`).
- **A/B Test yang adil (tanpa bias platform):** Jangan membandingkan Hook A di TikTok vs Hook B di Instagram. Ikuti **Eksperimen Aktif Minggu Ini** di `PLAYBOOK-UNLAYER.md` (1 variabel di platform yang sama, atau 2 pembuka untuk **Instagram Trial Reels**), lalu catat `--tipe-hook`, `--detik-mekanisme`, `--pola-penutup`, dan `--hipotesis` di Task Control.
- **Naskah turunan** ditulis bersama naskah utama, potongan dari render yang sama (tanpa adegan baru):
  - *Cuplikan* 15–20 dtk: satu momen terkuat + pertanyaan di awal + "versi lengkapnya di profil".
  - *Fakta tersembunyi* 10–15 dtk: satu fakta mengejutkan dari `facts.md` + janji "masih ada X lagi".
  - *Carousel IG* 5–7 slide: hook, 3–5 langkah mekanisme (frame dari render), slide penutup dengan pertanyaan.
  Semua turunan dicantumkan di kartu `ringkas-final`: oke final episode berlaku untuk turunan yang tercantum.

## Gaya bahasa, kedalaman "KENAPA" & jangkar konkret 
- **Benang Merah Tunggal (Hook ↔ Isi Wajib Nyambung):** Jika pembuka memancing rasa penasaran tentang *satu kejadian spesifik* (mis. motor lewat genangan lalu brebet), paruh tengah **wajib membedah sebab-akibat fisika dari kejadian itu sampai tuntas** — dilarang pindah topik menjadi daftar servis berkala (*"Pertama... Kedua... Ketiga..."*) yang memutus rasa penasaran pembuka.
- **Bongkar "KENAPA", bukan cuma "APA":** Jangan berhenti di kalimat permukaan (*"pegas dan bagian lentur menstabilkan tekanan"*). Jelaskan *feedback loop* atau proses fisiknya dalam 1–2 kalimat konkret yang bisa digambar (*"tekanan naik mendorong karet membran naik, tuas otomatis menyempitkan katup; saat kompor menyala tekanan turun, pegas mendorong membran turun dan katup membuka lagi"*), sampai penonton refleks bilang *"OHHH pantesan!"*.
- **Grafik Emosi & 1 Momen Twist di 55–70% Durasi:** Jangan datar seperti buku teks. Sisipkan 1 titik balik, perbandingan mengejutkan, atau fakta tak terduga (mis. *"saat pilek, bau gas bisa tidak tercium"*, atau pergeseran nada serius Banda 1621 di `UNL-018`) yang memicu penonton mengirim video ke teman/keluarga.
- Bahasa Indonesia baku yang hangat, kalimat pendek (≤ 15 kata), aktif, konkret. Tanpa logat berlebihan, tanpa bercanda kantor.
- **Jangkar konkret Indonesia** (terbukti 2× rata-rata likes pada audit Kitabedah): gunakan konteks lokal & angka nyata yang ada di `facts.md` (mis. *Rp*, jarak/menit nyata, benda dapur/jalan Indonesia) alih-alih pernyataan abstrak.
- **Anti-gaya brosur/checklist**: jangan menulis seperti papan tips K3 (*"Pertama cek ini, kedua cek itu, ketiga..."*). Ceritakan *mengapa* suatu benda bereaksi secara fisik (sebab → akibat → satu tindakan kunci).
- Satu ide per kalimat. Kata kerja yang bisa digambar ("uap mendorong katup ke atas", "pejabat VOC menyodorkan keranjang pala").
- Jangan melebih-lebihkan ("paling", "dua kali lebih cepat") kecuali ada di `facts.md`.
- **Bentuk ucap** (untuk TTS) terpisah dari **caption**: angka, satuan, simbol ditulis seperti diucapkan ("seratus dua puluh derajat Celsius", "satu koma tiga bar"). Caption boleh memakai simbol (120 °C). Pastikan kata di `teks` sama persis dengan subtitle yang akan tampil (hindari selisih kata seperti *komen* vs *komentar*).

## beats.csv
Header wajib (UTF-8, koma, kutip bila isinya ada koma):
```
id,teks,arahan,kamera,teknik,label,sfx,klaim,sorot
B01,"Kenapa panci presto bisa masak jauh lebih cepat?","penasaran, sedikit cepat","push-in pelan ke panci utuh",realistis,,desis pelan,,presto
B02,"Rahasianya ada pada uap yang terkunci di dalam.","tenang","X-ray tutup panci",x-ray,"uap terkunci",,F01,uap terkunci
```
- `teks` = bentuk ucap (dibacakan TTS). `arahan` = cara membaca untuk TTS (nada, tempo, penekanan).
- `kamera`, `teknik`, `label`, `sfx` diisi bersama Ayu (teknik: realistis / x-ray / exploded / cutaway / simulasi / akting). **Kolom `sfx` tidak boleh kosong seluruhnya** — tandai bunyi fisik kunci di setiap momen penting (desis, cipratan, brebet, stempel, klik, desau udara) supaya Ujang memasangnya sejak preview.
- `klaim` = ID klaim dari `facts.md` (kosong kalau kalimat tidak memuat klaim).
- `sorot` = 1–3 kata kunci beat itu (dipisah spasi, persis seperti di `teks`), tampil **kuning** di subtitle. Biasanya istilah atau angka yang sedang dijelaskan. Boleh kosong.
- Timing (mulai/selesai) **tidak** ditulis manual; dihitung dari audio final oleh Ujang (`audio/timing.json`).

## script.md & Caption Mini-Artikel
Header wajib `script.md`: Judul, **Jalur Visual (1 / 2 / 3)**, pertanyaan inti, durasi perkiraan, naskah utuh (bentuk caption), daftar klaim yang dipakai, versi + catatan revisi, serta caption per kanal.

Untuk **Instagram Reels & TikTok**, pakai pola **Caption Mini-Artikel** (120–250 kata, terbukti menaikkan *Saves* dan putar ulang diam-diam saat penonton membaca):
1. **Baris 1 (Hook/Judul Pencarian ≤ 70 karakter)**: ringkas, jelas, mengandung kata kunci pencarian (terutama untuk YouTube Shorts & TikTok SEO).
2. **Ringkasan Fakta (3–5 poin singkat)**: angka konkret & sebab-akibat dari `facts.md` yang melengkapi video (boleh memakai simbol `°C`, `Rp`, `%`) + rujukan singkat bila ada.
3. **CTA Share Spesifik + Pertanyaan Komentar**: *"Simpan buat nanti, atau kirim ke temen yang sering..."* lalu *"Menurutmu, benda atau skenario apa lagi yang wajib kita bedah?"* (tanpa menjanjikan judul episode belum disetujui; tambah disclosure afiliasi bila ada tautan).

## Cek sebelum menyerahkan
- [ ] **Benang merah tunggal & kedalaman "KENAPA"**: isi tengah menjawab tuntas pertanyaan pembuka (tidak belok jadi daftar terputus), menjelaskan mekanisme *feedback loop*/fisika bukan sekadar nama komponen, dan memiliki 1 titik balik/twist di paruh kedua.
- [ ] **Jalur Visual (1/2/3)** tertulis jelas di `script.md`; Jalur 2 & 3 dibuka dengan momen situasional konkret (bukan pertanyaan textbook datar).
- [ ] Hook ≤ 2–3 detik, bebas gaya brosur/daftar cek, memuat jangkar konkret Indonesia bila relevan; ada variasi hook A dan B.
- [ ] Penutup menyambung ke loop + pertanyaan komentar / ajakan sub-seri **tanpa menjanjikan judul episode yang belum disetujui Pak Ricko**.
- [ ] Setiap klaim punya ID di `facts.md`; kolom `sfx` di `beats.csv` sudah menandai bunyi fisik kunci.
- [ ] Caption sudah memakai format **Caption Mini-Artikel** lengkap (judul pencarian + poin fakta + CTA share spesifik).
- [ ] Dibaca keras-keras dalam durasi target (±2,7 kata/detik, ±6 suku kata/detik). Narasi yang lambat (±4,5) terasa menyeret di video pendek.
- [ ] Hindari singkatan tanpa huruf hidup ("CR-V", "PVC") di tengah kalimat penting, atau tulis bentuk ucapnya: waktu kata di subtitle diperkirakan dari jumlah suku kata.
- [ ] Setiap beat bisa digambar (Ayu bisa menyebut teknik/adegan untuk tiap beat).
- [ ] Bentuk ucap bebas simbol dan singkatan yang sulit dibaca TTS.
