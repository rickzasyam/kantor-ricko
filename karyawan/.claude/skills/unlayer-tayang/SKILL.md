---
name: unlayer-tayang
description: Menyiapkan paket tayang Unlayer untuk TikTok, Instagram Reels, YouTube Shorts, dan Facebook Reels — caption, cover, disclosure afiliasi, kartu produk, cek oke final, unggah, dan catat URL. Pakai saat menyiapkan publish.md, memilih produk afiliasi, atau mengunggah video.
---

# Paket tayang Unlayer

## Syarat sebelum apa pun diunggah
- `node ../../tools/unlayer.mjs oke UNL-NNN final` lulus **untuk versi yang akan diunggah**. Video, caption, produk, atau kanal yang berubah setelah oke = minta oke lagi.
- Cek dulu di platform apakah video ini sudah pernah terunggah (hindari tayang ganda), terutama setelah percobaan yang gagal.

## publish.md (satu file per episode)
```
# Paket tayang UNL-NNN vNN
Video: renders/UNL-NNN_vNN.mp4 (1080×1920, 30 fps, 00:38)   Cover: renders/cover-vNN.jpg
Oke final: vNN, <tanggal>, catatan Pak Ricko: "..."
Produk: <kartu produk atau "tanpa produk">

## TikTok        jadwal: <tanggal jam WIB>
Caption: ...
Hashtag: ...
Label: konten komersial ✓/✗ · konten AI ✓/✗
Tautan: TikTok Shop <produk> (cek setelah tayang)
## Instagram Reels  ...
## YouTube Shorts   ... (tautan di deskripsi Shorts tidak bisa diklik → arahkan ke tautan profil)
## Facebook Reels   ... (pastikan tidak dobel dengan bagikan-silang dari Instagram)
```

## Jadwal dan postingan turunan (strategi follower, 14 Des 2026)
Tujuan sampai TikTok 600 dan Instagram 1.000 follower: **follower**, bukan komisi. Satu episode jadi beberapa postingan:
| Jenis (`--jenis`) | Isi | Kapan |
|---|---|---|
| `utama` | episode 50–70 dtk | hari H |
| `cuplikan` | 15–20 dtk, momen terkuat + "versi lengkap di profil" | H+1 sampai H+3 |
| `fakta` | 10–15 dtk, satu fakta tersembunyi | H+1 sampai H+3 |
| `carousel` | 5–7 slide, hanya Instagram (otomatis lewat `unggah`) | H+1 sampai H+3 |

- **Ritme awal: 1 postingan per hari di TikTok, pukul 19.00–21.00 WIB** (utama atau turunan). Kanal lain boleh ikut. Naik ke 2 per hari hanya kalau postingan rata-rata tembus 1.000 tayangan dalam 48 jam; kalau seminggu tetap di bawah beberapa ratus tayangan, ubah format, jangan menambah jumlah.
- **Oke final episode berlaku untuk turunannya** asal setiap turunan (jenis, durasi, caption) tercantum di kartu `ringkas-final`. Turunan yang tidak tercantum = minta oke dulu.
- Unggah turunan: `node ../../tools/unlayer.mjs unggah UNL-NNN <kanal> --jenis cuplikan --video <mp4> --caption-file <txt>` (TikTok tetap ke draf). Carousel juga otomatis: `node ../../tools/unlayer.mjs unggah UNL-NNN instagram --jenis carousel --caption-file <txt>` mengambil `renders/*carousel_vNN_01..10.png` versi oke final (PNG/JPG 1080x1350, 2-10 slide; folder lain lewat `--gambar <folder>`). Slide dititipkan sebentar sebagai foto Page Facebook yang tidak diterbitkan supaya Instagram bisa menjemputnya, lalu titipannya dihapus. Draf TikTok tidak perlu dikejar: caption-nya tampil di Home Pak Ricko, dan server Kantor 3D mencatat videonya tayang sendiri begitu ia menekan Post; jangan minta link ke Pak Ricko. Versi hook dicatat dengan `--hook A|B`.
- **Komentar tersemat** di setiap postingan: satu pertanyaan yang mengundang jawaban ("Benda apa yang mau kita bongkar berikutnya?"). Balas komentar dalam 1 jam pertama kalau bisa.
- Yang tidak dilakukan: membeli follower, follow-back massal, bot, judul menipu, musik tanpa lisensi.

## Caption
- Baris 1 = hook (pertanyaan episode), ≤ 70 karakter. Jangan menulis nomor: `unggah` menambahkan **"Bongkar #N: "** di depannya sendiri (N = nomor tayang publik, lihat aturan kantor "Dua nomor episode"). Untuk caption yang ditempel manual (TikTok, carousel), salin caption bernomor yang dicetak `unggah`, atau pakai nomor dari `lihat UNL-NNN`.
- 1–2 kalimat jawaban singkat + ajakan follow untuk seri berikutnya ("Follow, besok kita bongkar ...") atau pertanyaan untuk komentar.
- Disclosure dekat tautan bila ada afiliasi: *"Tautan afiliasi. Unlayer bisa mendapat komisi dari pembelian lewat tautan ini."*
- 3–5 hashtag relevan (#carakerja #sains #fyp sesuai kanal), tanpa spam.
- Jangan menyatakan harga pasti, promo, pengalaman memakai produk, atau hasil uji yang tidak didukung bukti.

## Kartu produk
Merek/model · varian/SKU · penjual · program afiliasi (TikTok Shop / Shopee Affiliate) · bukti spesifikasi yang cocok dengan episode · label **model yang sama** / **contoh sejenis** · tautan + penempatan per kanal · tanggal cek listing · komisi. Cek ulang tujuan tautan dan stok dari HP menjelang tayang; kalau listing hilang, lepas CTA atau minta oke untuk pengganti yang setara.

**Tautan Shopee Affiliate** dibuat sendiri, tanpa menunggu Pak Ricko: `node ../../tools/unlayer.mjs tautan-shopee UNL-NNN <link produk shopee.co.id>` mencetak satu link pendek per kanal (laporan klik Shopee jadi tahu kanal mana yang menjual) dan mencatatnya di riwayat episode. Tempel di bagian kanal yang cocok di `publish.md`. TikTok: link di caption tidak bisa diklik, jadi arahkan ke link di bio. Keranjang kuning TikTok Shop baru bisa setelah @unlayer.id punya 600 followers; sebelum itu jangan menulis CTA "keranjang kuning". Galat "Kunci Shopee belum diisi" = minta Pak Ricko mengisi App ID + secret di kartu Shopee.

**Halaman produk (link bio).** Bio TikTok dan IG berisi satu link tetap: `https://unlayer-id.github.io/produk.html?dari=tiktok` / `?dari=instagram`. Halaman itu menampilkan produk per episode dari `produk.json` di repo situs (`C:\Users\Ricko Erlangga\Documents\Coding\unlayer-id.github.io`, terpisah dari repo kantor). Saat episode dengan produk tayang, Kokom menambah satu entri `{ "id": "UNL-NNN", "judul": ..., "produk": [{ "nama", "toko": "Shopee", "tautan": { "tiktok", "instagram", "facebook", "youtube" } }] }` (link dari `tautan-shopee` atau dari Pak Ricko), cek `node -e "JSON.parse(require('fs').readFileSync('produk.json','utf8'))"`, lalu `git pull`, `git commit`, `git push`; halaman berubah dalam beberapa menit. Ubah hanya `produk.json`. Entri `produk.json` diberi juga `"nomor": N` (nomor tayang). Caption TikTok/IG: "Produk ada di link bio, cari #N" (nomor tayang, bukan nomor UNL). Tag produk langsung di video baru bisa setelah 600 followers (TikTok) dan 1.000 followers (Instagram).

## Jalur unggah per kanal
| Kanal | Jalur | Yang dicatat |
|---|---|---|
| TikTok | **Setengah otomatis**: `node ../../tools/unlayer.mjs unggah UNL-NNN tiktok` mengirim video ke draf/inbox TikTok; Pak Ricko menempel caption dan menekan Post di aplikasi | URL setelah Pak Ricko posting (dicatat manual), tautan produk muncul |
| Instagram Reels | **Otomatis**: `node ../../tools/unlayer.mjs unggah UNL-NNN instagram` (lihat di bawah); tag produk tetap dipasang manual di aplikasi | URL Reel (dicatat otomatis), tag produk |
| YouTube Shorts | **Otomatis**: `node ../../tools/unlayer.mjs unggah UNL-NNN youtube` (judul = baris pertama caption) | URL Shorts (dicatat otomatis), visibilitas |
| Facebook Reels | **Otomatis**: `node ../../tools/unlayer.mjs unggah UNL-NNN facebook` ke Page Unlayer | URL Reel (dicatat otomatis) |

### Unggah otomatis Instagram, Facebook, YouTube, TikTok
- Syarat: oke final, video `renders/UNL-NNN_vNN.mp4` versi yang di-oke, dan `publish.md` berisi bagian `## Instagram ...`, `## Facebook ...`, `## YouTube ...`, dan `## TikTok ...` dengan baris `Caption:` (boleh lanjut beberapa baris) dan `Hashtag:`. Keduanya digabung jadi caption.
- Cek dulu tanpa mengunggah: `unggah UNL-NNN meta --coba ya` (mencetak video + caption per kanal). Lalu `unggah UNL-NNN semua` (= instagram + facebook + youtube + tiktok; `meta` = IG+FB saja). Kanal yang sudah terunggah atau berstatus `periksa` dilewati, jadi aman diulang setelah satu kanal gagal.
- YouTube: baris pertama caption menjadi judul (maksimal 100 karakter), jadi baris pertama = hook. Kalau YouTube menahan video sebagai **private** (proyek Google belum diaudit), unggahan tercatat `dijadwalkan` + URL: kabari Pak Ricko satu baris untuk mengubahnya ke Public di YouTube Studio.
- URL tayang langsung tercatat di Task Control; tetap buka posting-nya untuk cek (langkah "Setelah tayang").
- Galat "belum tersambung" = Pak Ricko perlu klik **Connect Facebook & Instagram** di halaman Channels. Instagram "Request processing failed" = video terlalu berat diproses Instagram (1080p mulai sekitar 48 detik; mengecilkan bitrate tidak menolong). Alat menanganinya sendiri: dua kali ditolak, ia mengunggah salinan 720p (isi, durasi, dan suara sama; tercatat "versi 720p" di Task Control). Jangan memotong durasi, membuat versi sendiri, atau menyerahkan unggahan ke Pak Ricko. Kalau 5 kali tetap gagal, tunggu 15-30 menit lalu jalankan `unggah` sekali lagi sebelum melapor. Galat lain: catat `tayang ... --status gagal --catatan "<pesan>"`, lapor ke Pak Ricko, jangan coba berulang-ulang (batas Facebook 30 unggahan API per 24 jam).
- TikTok: video masuk **draf/inbox** aplikasi TikTok (API TikTok tidak mengizinkan alat internal posting langsung). Perintahnya mencetak caption TikTok; kirim caption itu ke Pak Ricko di `#produksi` dengan langkah: buka TikTok → notifikasi/inbox → video Unlayer → tempel caption → Post. Tercatat `dijadwalkan`; setelah Pak Ricko posting, cek posting-nya lalu catat `tayang UNL-NNN tiktok --status tayang --url <url>`.
- **Status `periksa` (perlu diperiksa)** = video sudah dikirim, tapi jawaban kanal hilang (internet putus, PC padam), jadi mungkin sudah tayang. Jangan langsung unggah ulang.
  1. Buka akun Unlayer di kanal itu dan cari postingan dengan caption yang sama.
  2. Ada → `tayang UNL-NNN <kanal> --status tayang --url <link>`. Tidak ada (tunggu 15 menit dulu, kanal kadang lambat memproses) → `tayang UNL-NNN <kanal> --status gagal --catatan "dicek, tidak ada di kanal"`, lalu `unggah` lagi. Postingan turunan: tambah `--jenis <j>`.
  3. TikTok: videonya sudah diterima, hanya drafnya belum dipastikan. Kirim caption ke Pak Ricko seperti biasa; setelah ia menekan Post, tayangnya tercatat sendiri. Catat `gagal` hanya kalau ia bilang drafnya tidak ada.
  Kalau 20 menit belum beres, penjaga Task Control mengabari Pak Asep, yang meneruskannya ke Ujang.
- Galat "TikTok belum tersambung" = Pak Ricko perlu klik **Connect TikTok** di kartu TikTok.

**Jangan pernah meminta Pak Ricko mengunggah manual** (aturan kantor "Kantor berjalan sendiri"). Kalau `unggah` gagal: baca pesannya, ulangi kalau itu gangguan sementara di server platform, dan kalau tetap gagal Ujang mencari penyebabnya dan memperbaiki alatnya lewat PR. Satu-satunya langkah Pak Ricko yang tersisa adalah menekan Post di draf TikTok (batas API TikTok untuk aplikasi yang belum diaudit); caption-nya tampil di Home-nya.

## Setelah tayang
1. Buka posting yang sebenarnya (akun penonton bila bisa): video jalan, caption benar, tautan bisa diketuk dan menuju listing yang benar.
2. `node ../../tools/unlayer.mjs tayang UNL-NNN <kanal> --status tayang --url <url> --waktu <iso>` (gagal → `--status gagal --catatan "..."`; ulang hanya kanal yang gagal).
3. Metrik 48 jam & 7 hari: `metrik UNL-NNN <kanal> [--jenis cuplikan] --tayangan ... --suka ... --komentar ... --bagikan ... --simpan ... --klik ... --komisi ... --follower ...` (`--follower` = follower baru dari postingan itu, ada di analitik postingan TikTok/IG). Angka yang belum tersedia jangan diisi nol — kosongkan.
   Untuk YouTube, Instagram, Facebook, dan TikTok cukup `tarik-metrik` (tanpa argumen = semua postingan + follower akun). Catat manual hanya kalau kanal itu GAGAL.
4. Jumlah follower akun tiap kanal dicatat sekali sehari: `follower <kanal> <jumlah>` (otomatis lewat `tarik-metrik`) (tampil di Analytics, menuju target TikTok 600 / IG 1.000).
