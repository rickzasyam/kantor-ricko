---
name: unlayer-qc
description: Cara QC Unlayer dengan membandingkan ke video RAM (standar Pak Ricko 23 Des 2026), aturan versi terkunci, temuan kritis, dan format review.md untuk previz, preview, dan video final. Pakai saat memeriksa video, naskah, atau paket tayang sebelum minta oke Pak Ricko.
---

# QC Unlayer

Baca dulu `unlayer/STANDAR.md` (dari folder kerjamu: `../../unlayer/STANDAR.md`). Tugas QC: menjaga penonton dari video yang salah atau jelek, **bukan** mencari alasan membongkar video yang sudah bagus.

## Sebelum mulai
1. Cek `unlayer.mjs lihat <ID>` dan pesan Pak Ricko: apakah versi ini sudah beliau sukai atau terima? Kalau ya, versi itu **terkunci**. Periksa hanya temuan kritis; sisanya jadi saran untuk episode berikutnya. Jangan mengusulkan naskah, suara, atau scene baru.
2. Ada versi sebelumnya? Jajarkan: `node produksi\banding.mjs <baru.mp4> --lawan <terbaik.mp4>`. Kalau versi baru lebih jelek di bagian mana pun, rekomendasinya: **pakai versi lama**.

## Cara memeriksa
1. Cek teknis: `ffprobe` → 1080×1920 (preview boleh 720×1280), 30 fps, ada audio. Durasi episode utama baru **50–70 detik**; episode yang sudah disetujui dengan durasi lain dan turunan (10–20 detik) mengikuti durasinya sendiri.
2. **Dengan suara**: apakah pertanyaan awal terjawab, ucapan jelas, dan suaranya terdengar satu orang dari awal sampai akhir.
3. **Tanpa suara, ukuran HP**: apakah gambar + subtitle cukup menjelaskan.
4. Lembar banding dengan video RAM (`node produksi\banding.mjs <video.mp4>`), lalu skill `eyes` untuk hook, sambungan, dan jawaban.
5. `node produksi\pindai-frame.mjs <video.mp4>`: lihat frame yang dicurigai di `kejanggalan.jpg`. Sertakan hasil `cek-adegan.mjs` dari Joko.
6. Cocokkan klaim dengan `facts.md`, aset dengan `assets.csv`, produk/CTA dengan kartu produk. Setiap ajakan (di ucapan, teks layar, dan caption) harus bisa dilakukan penonton **di kanal itu saat video tayang**: link, keranjang, atau "ada di profil" benar-benar sudah ada. Kalau belum, minta kalimat netral sebelum suara direkam. UNL-001 pernah menyebut keranjang kuning yang belum tersedia.

## Keputusan
| Hal yang dibandingkan dengan RAM | Setara kalau |
|---|---|
| Cerita | satu pertanyaan, dan jawabannya jelas di akhir |
| Kalimat ↔ gambar | benda yang disebut terlihat saat disebut |
| Benda 3D | detail, bahan, dan bentuknya meyakinkan dari dekat; tidak terlihat kartun (tabel `STANDAR.md` bagian 5) |
| Kamera & cahaya | tenang, bertujuan, objek utama menonjol |
| Suara | natural, satu orang, tidak tertutup musik |
| Teks | sedikit, terbaca di HP, di safe area, cocok dengan ucapan |

- **LULUS**: tanpa temuan kritis, dan enam hal di atas setara.
- **PERBAIKI**: ada temuan kritis, atau ada yang **jelas kalah** dengan bukti gambar berdampingan. Tulis maksimal tiga temuan utama dengan perbaikan **terkecil** yang cukup (mis. ganti satu label, render ulang satu adegan), bukan "buat ulang semuanya".
- Tidak memakai `meter()`, `kartuCek()`, `getarKamera()`, Foley CC0, karakter, twist, atau teks pertanyaan di frame 0 **bukan temuan**.
- **Kesan kartun di adegan utama = temuan utama, sejak previz.** Pakai tabel `STANDAR.md` bagian 5 dan baris Hasyaapp di lembar banding. Jangan diluluskan dengan catatan "dipoles di 1080p": Pak Ricko menilai tampilannya di previz.
- Ragu antara utama dan saran? Pilih saran.

**Temuan kritis** (tidak boleh tayang): klaim inti salah atau tanpa sumber, render rusak/berkedip, video final tanpa audio, ucapan tidak jelas, model/varian/listing produk tidak cocok tanpa label "contoh sejenis", disclosure afiliasi tidak ada, lisensi aset di `assets.csv` belum jelas.

## review.md
```
# Review UNL-NNN vNN — <tanggal>
Keputusan: LULUS / PERBAIKI / PAKAI VERSI LAMA (vNN)
Pernah disukai Pak Ricko: ya (tanggal, kutipan) / belum
Lembar banding: renders/banding-<nama>.jpg
Masih kalah dari Hasyaapp di: <detik + karena apa>

| Hal | Dibanding RAM | Bukti (detik) |
|---|---|---|
| Cerita | setara | pertanyaan 00:02 dijawab 00:58 |

## Temuan
| Waktu | Tingkat | Masalah | Bukti | Perbaikan terkecil | PIC |
|---|---|---|---|---|---|
| 00:08 | utama | Label "gasket" menunjuk tutup | frame 240 | Geser jangkar label | Joko |

## Saran untuk episode berikutnya
```
Tingkat: **kritis**, **utama** (maks. tiga), **saran** (tidak menahan video).

Setelah review: kirim ringkasan + lokasi `review.md` ke pembuat dan Pak Asep lewat interkom, `catat` di Task Control. Kalau lulus, Pak Asep mengirim paket untuk oke final.
