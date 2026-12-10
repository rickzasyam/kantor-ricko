---
name: unlayer-slate-ide
description: Menyusun slate 5 ide episode Unlayer How It Works dengan rubrik skor, kartu ide, dan kartu produk afiliasi. Pakai untuk slate mingguan Pak Asep, riset kandidat ide Neneng, atau saat Pak Ricko minta usulan topik.
---

# Slate ide mingguan

## Format editorial
Unlayer punya lima format: **How It Works**, **Hidden Facts**, **Extreme Comparison**, **What If**, dan **Deep Dive**. Selama pilot, semua ide adalah **How It Works** tentang benda rumah tangga. Hidden Facts dan Extreme Comparison boleh diusulkan setelah pilot selesai (sebut formatnya di kartu ide). What If dan Deep Dive menunggu keputusan Pak Ricko karena butuh bukti dan biaya tersendiri.

## Alur mingguan
1. **Senin pagi — Neneng riset** (dari jadwal, tanpa menunggu Pak Ricko) → file `Riset Ide/YYYY-MM-DD_riset-ide.md` → interkom Pak Asep.
2. **Pak Asep** menyerahkan pemilihan 5 ide + skor ke subagent Opus (bahan: file riset + evaluasi minggu lalu), memeriksa, mendaftarkan, dan minta oke topik.
3. **Pak Ricko** memilih. Ide yang disetujui masuk `riset` → Neneng mulai `facts.md`.

## Riset ide (Neneng)
Cari 8–10 kandidat benda/mekanisme yang **sedang dibicarakan orang Indonesia**, bukan daftar benda acak. Sinyal yang dicari, dari yang paling murah:
- **Tren & musim**: Google Trends wilayah Indonesia (7 dan 30 hari), kalender (musim hujan, Ramadan/Lebaran, mudik, tahun ajaran, Harbolnas 12.12), berita viral (mis. kasus panci meledak, banjir, mati listrik).
- **Pertanyaan nyata**: saran pencarian Google/YouTube ("kenapa…", "cara kerja…", "bahaya…"), pertanyaan di kolom komentar video sejenis, forum/Quora/Reddit berbahasa Indonesia.
- **Video yang sedang naik**: hasil pencarian TikTok/YouTube Shorts untuk topik itu, kanal pembanding (Kitabedah dan sejenisnya): judul, perkiraan tayangan, dan **celah** yang belum dijawab dengan animasi.
- **Produk laris**: kategori terlaris TikTok Shop/Shopee yang bisa dibedah (jalur afiliasi).
- **Evaluasi minggu lalu**: episode mana yang ditonton sampai habis, komentar penonton yang minta topik.

Cara kerja hemat:
- Mulai dengan WebSearch/WebFetch. Untuk satu-dua kandidat terkuat yang butuh penelusuran dalam, pakai skill `deep-research`.
- Chrome hanya untuk halaman yang tidak bisa dibaca lewat web (mis. hasil pencarian TikTok), maksimal ±10 halaman per riset, baca teks dulu sebelum screenshot. Video referensi ditonton dengan skill `eyes`, bukan diputar di Chrome.
- Setiap sinyal wajib ber-link dan bertanggal. Tulis "tidak ditemukan" kalau memang tidak ada; jangan mengarang angka tren atau tayangan.

Isi file riset: tabel kandidat (benda, pertanyaan penonton, sinyal + link + tanggal, kenapa sekarang, kandidat produk, catatan beban 3D), lalu 2–3 rekomendasimu dengan alasan singkat.

## Kartu ide (satu per ide)
- **Pertanyaan penonton** dalam bahasa sehari-hari ("Kenapa panci presto masak lebih cepat?").
- **Mekanisme yang akan terlihat**: satu kalimat adegan kunci (mis. "cutaway tutup panci, uap mengangkat pemberat katup").
- **Sumber awal** yang bisa diperiksa (manual pabrik, standar, sumber primer) — minimal satu.
- **Bukti minat**: frasa pencarian, pertanyaan di komentar, video pembanding beserta celahnya.
- **Kandidat produk** afiliasi (jika ada) dan apakah *model yang sama* atau *contoh sejenis*.
- **Beban produksi**: rendah / sedang / tinggi + alasan (jumlah komponen, simulasi cairan, dll.).

## Rubrik skor (nilai 0–5 per kriteria; skor = Σ nilai/5 × bobot; maks 100)
| Kriteria | Bobot |
|---|---:|
| Pertanyaan dekat dengan pengalaman penonton Indonesia | 25 |
| Mekanisme menarik ketika diperlihatkan | 20 |
| Bukti dan referensi visual bisa diperiksa | 25 |
| Produk relevan dan jalur afiliasinya layak | 20 |
| Beban produksi realistis untuk pilot | 10 |

Skor tinggi tetap butuh sumber untuk klaim inti. Kalau produk tidak cocok, hapus tautannya dan nilai episodenya dari manfaat edukasinya.

## Cara mendaftarkan
1. Untuk tiap ide: `node ../../tools/unlayer.mjs baru --judul "<Judul pendek>" --topik "<pertanyaan penonton>" --pic pak-asep`
2. Lalu `node ../../tools/unlayer.mjs minta-oke UNL-NNN topik --versi v01 --catatan "skor 82; produk: contoh sejenis"`
3. Kirim ke Pak Ricko di `#produksi`: tabel 5 ide (judul, pertanyaan, skor, produk, beban) + rekomendasimu. Beliau memilih di web kantor, halaman Home (Approve/Reject), atau membalas di Discord.
4. Ide yang ditolak otomatis `batal`; ide yang disetujui otomatis masuk `riset` → Neneng mulai `facts.md`.

## Ide awal yang sudah dibahas
Panci presto (kandidat pilot utama), termos/vacuum tumbler ("kekuatan sebuah ruang kosong"), magic com, moka pot (UNL-001, sudah dibuat), radiator mobil (eksperimen lama). Jangan mengusulkan ulang yang sudah tayang kecuali sebagai sudut baru.
