---
name: unlayer-qc
description: Rubrik QC 100 poin Unlayer (lulus ≥ 90) dan format review.md untuk previz, preview, dan video final How It Works. Pakai saat memeriksa video, naskah, atau paket tayang sebelum minta oke Pak Ricko.
---

# QC Unlayer

## Cara memeriksa
1. Cek teknis: `ffprobe` → 1080×1920 (preview boleh 720×1280), 30 fps, ada trek audio, durasi sesuai.
2. **Putaran 1, dengan suara**: cerita, ritme, sinkronisasi kata pemicu ↔ gerak, kejelasan pengucapan.
3. **Putaran 2, tanpa suara**: apakah gambar + subtitle saja sudah menjelaskan; label terbaca di ukuran HP.
4. Lembar kontak / frame kunci (skill `eyes`): hook, momen potongan, jawaban; zoom sambungan kritis.
5. Cocokkan setiap klaim di layar/narasi dengan `facts.md`; cocokkan produk/CTA dengan kartu produk.
6. Bandingkan dengan versi sebelumnya di timestamp yang sama (apakah temuan lama sudah beres, ada yang rusak baru?).

## Rubrik (100 poin)
| Bagian | Poin | Yang dinilai |
|---|---:|---|
| Fakta & produk | 20 | Klaim inti terbukti; model/varian/listing cocok atau dilabeli ilustrasi; disclosure ada |
| Kejelasan mekanisme | 20 | Penonton paham sebab-akibatnya; setiap fenomena yang disebut terlihat; satu ide per shot |
| Hook & cerita | 15 | Hook ≤ 2–3 dtk; alur pertanyaan → dalam → mekanisme → jawaban; tidak ada bagian mubazir |
| Kualitas visual & gaya | 15 | Sesuai skill `unlayer-gaya-animasi`: material nyata, cahaya, teknik benar, tidak ada larangan yang dilanggar |
| Gerak & timing | 10 | Sinkron ke kata pemicu; ada jeda baca; kamera termotivasi dan halus |
| Audio | 10 | Pengucapan tepat, level stabil (±-14 LUFS), tanpa clipping; musik/SFX tidak menutupi narasi |
| Keterbacaan HP | 5 | Teks besar, di safe area (bukan 14% atas / 22% bawah), subtitle ≤ 2 baris |
| Teknis & hak aset | 5 | Spesifikasi file benar; tidak ada frame rusak/kedip; `assets.csv` lengkap dan lisensinya jelas |

**Lulus = skor ≥ 90 dan tidak ada temuan kritis.** Temuan kritis (otomatis tidak lulus): klaim inti salah, render rusak, listing/tautan menyesatkan, lisensi aset belum jelas.

## review.md
```
# Review UNL-NNN vNN — <tanggal>
Skor: 87/100 — PERLU PERBAIKAN
| Bagian | Skor | Catatan |
|---|---|---|
| Fakta & produk | 20/20 | |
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
