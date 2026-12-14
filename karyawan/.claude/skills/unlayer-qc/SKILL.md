---
name: unlayer-qc
description: Rubrik QC 100 poin Unlayer (lulus ≥ 85, bobot Production Brief V2) dan format review.md untuk previz, preview, dan video final Unlayer (semua format). Pakai saat memeriksa video, naskah, atau paket tayang sebelum minta oke Pak Ricko.
---

# QC Unlayer

## Cara memeriksa
1. Cek teknis: `ffprobe` → 1080×1920 (preview boleh 720×1280), 30 fps, ada trek audio, durasi 40–50 detik (lebih dari 50 detik = gagal: Instagram tidak bisa diunggah otomatis).
2. **Putaran 1, dengan suara**: cerita, ritme, sinkronisasi kata pemicu ↔ gerak, kejelasan pengucapan.
3. **Putaran 2, tanpa suara**: apakah gambar + subtitle saja sudah menjelaskan; label terbaca di ukuran HP.
4. Lembar kontak / frame kunci (skill `eyes`): hook, momen potongan, jawaban; zoom sambungan kritis.
   - Gambar diam yang bersih tidak menjamin animasinya bersih. Jalankan `node produksi\pindai-frame.mjs <video.mp4>`: setiap frame tercurigai dilihat di `kejanggalan.jpg` dan dicatat (wajar / cacat) di review.
   - Minta Joko menyertakan hasil `cek-adegan.mjs` versi itu; temuan MASALAH yang tersisa = temuan utama.
5. Cocokkan setiap klaim di layar/narasi dengan `facts.md`; cocokkan produk/CTA dengan kartu produk.
   - **Cek hook (strategi follower)**: lihat frame 0, 1, 2, dan 3 detik tanpa suara. Frame pertama bukan logo/benda diam, teks pertanyaan terbaca sejak frame pertama, bagian dalam/mekanisme sudah terlihat sebelum detik ke-3. Gagal salah satu = temuan utama, karena orang menggulir lewat sebelum detik ke-3. Penutup berisi janji lanjutan atau pertanyaan untuk komentar.
   - **Cek retensi**: susuri video dan tulis waktu tiap pengait ulang (ganti teknik/gaya/skala, angka mengejutkan, pertanyaan baru). Jeda lebih dari 10 detik tanpa pengait ulang, gambar diam lebih dari 3 detik, tidak ada momen wow, atau penutup tanpa kartu seri/ajakan follow = temuan utama. Bandingkan juga dengan data retensi episode sebelumnya kalau ada (detik di mana penonton paling banyak pergi).
   - Postingan turunan (cuplikan, fakta, carousel) diperiksa dengan cek teknis dan cek hook yang sama; durasinya boleh di bawah 40 detik.
6. Bandingkan dengan versi sebelumnya di timestamp yang sama (apakah temuan lama sudah beres, ada yang rusak baru?).

## Rubrik (100 poin, bobot dari scorecard Production Brief V2)
| Bagian | Poin | Yang dinilai |
|---|---:|---|
| Cerita & daya tarik | 15 | Hook ≤ 2–3 dtk, mekanisme terlihat sebelum detik ke-3, penutup mengajak follow/komentar; alur pertanyaan → dalam → mekanisme → jawaban; tiap shot memberi info baru; tidak ada bagian mubazir |
| Akurasi & kejelasan ilmiah | 15 | Klaim cocok dengan `facts.md`; penonton paham sebab-akibatnya; setiap fenomena yang disebut terlihat |
| Kualitas model 3D | 10 | Bentuk dan proporsi benar, detail cukup dilihat dari dekat, material tidak seperti plastik mainan |
| Lingkungan & kehidupan dunia | 10 | Benda hidup di dunia yang meyakinkan (bukan studio kosong sepanjang video); dunia tidak beku |
| Interaksi manusia | 10 | Tangan/tokoh meyakinkan, kontak tepat, tidak tembus/melayang, gerak dengan antisipasi |
| Animasi & visualisasi proses fisik | 15 | Lima teknik dipakai tepat; aliran/panas/tekanan sesuai fisika; gerak sekunder ada |
| Sinematografi & transisi | 10 | Kamera termotivasi dan halus; perpindahan skala disengaja; sinkron ke kata pemicu |
| Cahaya, material & art direction | 5 | Sesuai skill `unlayer-gaya-animasi`; tidak ada larangan yang dilanggar |
| Sinkron audio & desain suara | 5 | Pengucapan tepat, level stabil (±-14 LUFS), tanpa clipping; musik/SFX tidak menutupi narasi |
| Keterbacaan HP & siap tayang | 5 | Teks besar di safe area (bukan 14% atas / 22% bawah), subtitle ≤ 2 baris; spesifikasi file benar |

Nilai berdasarkan bukti visual yang sebenarnya (frame, timestamp), jangan menaikkan skor supaya lolos. Kalau sebuah adegan gagal, tulis kenapa dan usulan perbaikannya.

**Lulus = skor ≥ 85 (target 8,5/10 di Production Brief V2) dan tidak ada temuan kritis.** Temuan kritis (otomatis tidak lulus, berapa pun skornya): klaim inti salah, render rusak/berkedip, model/varian/listing produk tidak cocok tanpa label "contoh sejenis", disclosure afiliasi tidak ada, lisensi aset di `assets.csv` belum jelas.

## review.md
```
# Review UNL-NNN vNN — <tanggal>
Skor: 82/100 — PERLU PERBAIKAN
| Bagian | Skor | Catatan |
|---|---|---|
| Cerita & daya tarik | 13/15 | Hook baru jelas di detik ke-4 |
| ... | | |

## Temuan
| Versi | Waktu | Tingkat | Masalah | Bukti | Perbaikan diminta | PIC |
|---|---|---|---|---|---|---|
| v02 | 00:08 | utama | Label "gasket" menunjuk tutup | frame 240 | Geser jangkar label ke cincin karet | Joko |

## Yang sudah dicek
ffprobe, 2× putar, klaim F01–F07, kartu produk, assets.csv
```
Tingkat: **kritis** (wajib beres sebelum tayang), **utama** (wajib beres sebelum oke final), **minor** (boleh dicatat untuk episode berikutnya).

Setelah review: kirim ringkasan + lokasi `review.md` ke pembuat dan Pak Asep lewat interkom, `catat` di Task Control. Kalau lulus, Pak Asep yang mengirim paket untuk oke final.
