---
name: unlayer-slate-ide
description: Menyusun slate 5 ide episode Unlayer lintas lima format (What If, How It Works, Hidden Facts, Extreme Comparison, Deep Dive) dari riset tren dan berita, dengan rubrik skor, kartu ide, pagar topik sensitif, dan kartu produk afiliasi kalau cocok. Pakai untuk slate mingguan Pak Asep, riset kandidat ide Neneng, atau saat Pak Ricko minta usulan topik.
---

# Slate ide mingguan

## Format editorial (Aturan 80/20 Niche — Fase 0 → 10K Follower)
Unlayer adalah media rasa penasaran dengan lima format (**What If**, **How It Works**, **Hidden Facts**, **Extreme Comparison**, **Deep Dive**). Namun berdasarkan evaluasi data awal (16 Des 2026), melompat-lompat 5 topik acak melemahkan pengenalan algoritma dan konversi follow. Karena itu berlaku **Aturan 80/20**:
- **80% slate (4 dari 5 ide)** fokus pada **payung pemenang utama: Bongkar Benda & Sistem Sehari-hari Indonesia** (`pilar: benda-harian` / `otomotif-mesin`, mis. peralatan dapur, motor/mobil, utilitas rumah) dengan **sub-seri yang erat** agar algoritma & penonton langsung tahu kenapa harus menekan Follow.
- **20% slate (1 dari 5 ide)** didedikasikan untuk **eksperimen format lain** (`What If`, `Extreme Comparison`, `Hidden Facts`, `Deep Dive`) yang sedang ramai atau punya *Outlier Score* tinggi.
- Afiliasi tetap bonus, bukan syarat. Baca `PLAYBOOK-UNLAYER.md` dan jalankan radar sinyal nyata (`node ../../tools/riset-sinyal.mjs paket`) sebelum memilih kandidat.

**Tujuan utama sampai TikTok 600 dan Instagram 1.000 follower: menambah follower**, bukan komisi (keputusan Pak Ricko 14 Des 2026, `03 Unlayer/UNLAYER - Strategi Follower v1.md`). Ide yang bagus membuat orang menekan Follow: ia bagian dari **seri** yang jelas, punya episode lanjutan yang bisa dijanjikan di akhir video, bisa dipecah jadi postingan turunan (cuplikan 15–20 dtk, fakta tersembunyi 10–15 dtk, carousel IG), dan memancing komentar.

## Alur mingguan
1. **Senin pagi — Neneng riset** (dari jadwal, tanpa menunggu Pak Ricko) → file `Riset Ide/YYYY-MM-DD_riset-ide.md` → interkom Pak Asep.
2. **Pak Asep** menyerahkan pemilihan 5 ide + skor ke subagent Opus (bahan: file riset + evaluasi minggu lalu), memeriksa, mendaftarkan, dan minta oke topik.
3. **Pak Ricko** memilih. Ide yang disetujui masuk `riset` → Neneng mulai `facts.md`.

**Jalur cepat 48 jam** untuk topik yang sedang ramai (berita, viral): Pak Asep boleh mendaftarkan satu ide di luar slate mingguan, minta oke topik lewat Discord, dan targetnya tayang dalam 48 jam sebagai video 15–25 detik. Oke final tetap wajib, juga lewat Discord.

## Riset ide (Neneng)
**Langkah 0 (wajib sebelum WebSearch):** Jalankan radar sinyal nyata & panen komentar:
```bash
node ../../tools/riset-sinyal.mjs paket --keluar "G:\My Drive\Kantor Ricko\03 Unlayer\Riset Ide\radar-terbaru.md"
node ../../tools/unlayer.mjs panen-komentar semua semua --simpan ya
node ../../tools/unlayer.mjs analitik-pola
```
Baca `radar-terbaru.md` (Google Trends Indonesia RSS, Google/YouTube Autocomplete Indonesia, dan YouTube Outlier Score ≥ 2× di channel acuan), `komentar-terbaru.md`, serta `PLAYBOOK-UNLAYER.md` untuk menyaring 8–10 kandidat topik (80% payung benda/sistem harian Indonesia + 20% eksperimen format lain). Sinyal yang dicari:
- **Berita & viral**: berita nasional/dunia minggu ini (sains, teknologi, bencana, antariksa, sejarah yang sedang dibicarakan, film/series yang ramai), topik trending di TikTok/X/YouTube Indonesia. Banyak ide What If dan Deep Dive lahir dari sini.
- **Tren & musim**: Google Trends wilayah Indonesia (7 dan 30 hari), kalender (musim hujan, Ramadan/Lebaran, mudik, tahun ajaran, Harbolnas 12.12, hari bersejarah).
- **Pertanyaan nyata**: saran pencarian Google/YouTube ("kenapa…", "cara kerja…", "bahaya…"), pertanyaan di kolom komentar video sejenis, forum/Quora/Reddit berbahasa Indonesia.
- **Video yang sedang naik**: hasil pencarian TikTok/YouTube Shorts untuk topik itu, kanal pembanding (Kitabedah dan sejenisnya): judul, perkiraan tayangan, dan **celah** yang belum dijawab dengan animasi.
- **Produk laris** (opsional): kategori terlaris TikTok Shop/Shopee yang bisa dibedah. Cukup satu-dua kandidat; jangan sampai riset didominasi produk.
- **Evaluasi minggu lalu**: episode mana yang ditonton sampai habis, **follower baru per 1.000 tayangan** per postingan (`node ../../tools/unlayer.mjs follower` dan halaman Analytics).
- **Panen komentar** (wajib tiap minggu): pertanyaan penonton di kolom komentar Unlayer sendiri. Setiap pertanyaan yang layak jadi episode masuk tabel kandidat dan dinilai dengan rubrik yang sama, dengan link komentarnya. Ide dari komentar penonton dapat nilai penuh di "bukti minat", dan videonya nanti membalas komentar itu (fitur balas komentar dengan video di TikTok).

Cara kerja hemat:
- Mulai dengan WebSearch/WebFetch untuk menyaring 8–10 kandidat.
- **Wajib:** dua kandidat teratas diperdalam dengan skill `deep-research` sebelum file riset dikirim. Tulis "deep-research: ya" dan 2–3 sumber utamanya di baris kandidat itu. Kandidat lain cukup WebSearch.
- **Wajib:** setiap video yang dijadikan sinyal (video yang sedang naik, kanal pembanding) ditonton dengan skill `eyes` (`eyes index <url>` lalu lembar kontak dan transkrip), bukan dinilai dari judul atau thumbnail. Catat di tabel apa yang membuatnya ditonton: hook 2 detik pertama, durasi, celah yang belum dijawab. Jangan memutarnya di Chrome.
- Chrome hanya untuk halaman yang tidak bisa dibaca lewat web (mis. hasil pencarian TikTok), maksimal ±10 halaman per riset, baca teks dulu sebelum screenshot.
- Setiap sinyal wajib ber-link dan bertanggal. Tulis "tidak ditemukan" kalau memang tidak ada; jangan mengarang angka tren atau tayangan.

Isi file riset: tabel kandidat (topik, **format**, pertanyaan penonton, sinyal + link + tanggal, kenapa sekarang, kandidat produk atau "tanpa produk", **sensitivitas** rendah/sedang/tinggi, catatan beban 3D), lalu 2–3 rekomendasimu dengan alasan singkat.

## Kartu ide (satu per ide)
- **Format**: What If / How It Works / Hidden Facts / Extreme Comparison / Deep Dive.
- **Pertanyaan penonton** dalam bahasa sehari-hari ("Kenapa panci presto masak lebih cepat?", "Apa jadinya kalau Bumi berhenti berputar?").
- **Momen visual kunci**: satu kalimat adegan yang membuat orang berhenti menggulir (mis. "cutaway tutup panci, uap mengangkat pemberat katup", "atmosfer tersapu ke timur dengan kecepatan 1.600 km/jam").
- **Sumber awal** yang bisa diperiksa (manual pabrik, standar, jurnal, sejarawan/lembaga resmi, sumber primer) — minimal satu. Untuk What If: dasar ilmiah/sejarah yang menjadi titik berangkat skenario.
- **Bukti minat**: frasa pencarian, pertanyaan di komentar, video pembanding beserta celahnya.
- **Kandidat produk** afiliasi kalau memang cocok (*model yang sama* atau *contoh sejenis*), atau tulis "tanpa produk".
- **Sensitivitas**: rendah / sedang / tinggi + alasan (lihat "Topik sensitif").
- **Beban produksi**: rendah / sedang / tinggi + alasan (jumlah komponen, simulasi cairan, dll.).
- **Seri & lanjutan**: masuk seri apa (mis. "Isi Dapur #3"), dan episode berikutnya yang bisa dijanjikan di akhir video.
- **Turunan**: satu kalimat ide cuplikan dan satu fakta tersembunyi yang bisa dipotong dari episode ini; carousel IG kalau ada urutan langkah.

## Rubrik skor (nilai 0–5 per kriteria; skor = Σ nilai/5 × bobot; maks 100)
| Kriteria | Bobot |
|---|---:|
| Daya penasaran: orang ingin tahu jawabannya, dan sedang dibicarakan sekarang | 25 |
| Potensi follower: bagian dari seri, ada lanjutan yang bisa dijanjikan, bisa dipecah jadi turunan, memancing komentar | 20 |
| Momen visual 3D yang kuat (tak terlihat jadi terlihat) dan bisa terlihat sebelum detik ke-3 | 20 |
| Bukti dan referensi bisa diperiksa | 20 |
| Beban produksi realistis | 10 |
| Bonus: jalur afiliasi wajar (0 kalau tanpa produk, tidak mengurangi) | 5 |

Skor tinggi tetap butuh sumber untuk klaim inti. Ide tanpa produk tidak boleh dikalahkan hanya karena tidak ada produk: kalau dua ide berselisih ≤ 10 poin dan selisihnya dari bonus afiliasi, pilih yang lebih bikin penasaran.

## Topik sensitif
Perang, tokoh kontroversial, genosida, bencana dengan korban, agama, politik, dan kesehatan boleh diangkat (mis. "bagaimana kalau Jerman menang Perang Dunia II"), dengan pagar:
- Sudut **penjelasan**: sebab-akibat, sains, sejarah. Tidak mengagungkan, membenarkan, atau menertawakan kekerasan dan korban; tidak memakai simbol kebencian sebagai hiasan.
- What If sejarah selalu berangkat dari fakta yang terverifikasi, dan narasi menegaskan bagian mana yang **skenario**.
- Tidak membahas cara membuat senjata/bahan berbahaya, dan tidak memihak dalam politik praktis atau SARA.
- Tandai sensitivitas di kartu ide. **Tinggi** = topik yang rawan dibatasi jangkauannya atau dihapus oleh TikTok/YouTube; tulis risikonya supaya Pak Ricko memutuskan dengan sadar. Afiliasi tidak dipasang di episode bersensitivitas tinggi.

## Cara mendaftarkan
1. Untuk tiap ide (sertakan DNA `--format` & `--pilar` agar analitik pola berjalan): `node ../../tools/unlayer.mjs baru --judul "<Judul pendek>" --topik "<pertanyaan penonton>" --format how-it-works --pilar benda-harian --pic pak-asep`
2. Lalu `node ../../tools/unlayer.mjs minta-oke UNL-NNN topik --versi v01 --catatan "What If; skor 82; tanpa produk; sensitivitas rendah"`
3. Kirim ke Pak Ricko di `#produksi`: tabel 5 ide (judul, format, pertanyaan, skor, produk/tanpa produk, sensitivitas, beban) + rekomendasimu. Beliau memilih di web kantor, halaman Home (Approve/Reject), atau membalas di Discord.
4. Ide yang ditolak otomatis `batal`; ide yang disetujui otomatis masuk `riset` → Neneng mulai `facts.md`.

## Ide awal yang sudah dibahas
How It Works: panci presto, termos/vacuum tumbler ("kekuatan sebuah ruang kosong"), magic com, moka pot (UNL-001, sudah dibuat), radiator mobil (eksperimen lama). Format lain belum punya ide yang dibahas; riset minggu depan wajib membawa kandidat What If, Hidden Facts, Extreme Comparison, atau Deep Dive. Jangan mengusulkan ulang yang sudah tayang kecuali sebagai sudut baru.
