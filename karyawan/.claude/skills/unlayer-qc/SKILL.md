---
name: unlayer-qc
description: Rubrik QC 100 poin Unlayer (lulus ≥ 95 untuk episode baru UNL-020+ / standar 9,5–10/10 keputusan Pak Ricko 17 Des 2026; batch lama UNL-004/007/018/019 ≥ 85) dan format review.md untuk previz, preview, dan video final Unlayer. Pakai saat memeriksa video, naskah, atau paket tayang sebelum minta oke Pak Ricko.
---

# QC Unlayer

## Cara memeriksa
1. Cek teknis: `ffprobe` → 1080×1920 (preview boleh 720×1280), 30 fps, ada trek audio, durasi target 25–35 detik (maks 50 detik bila mekanisme butuh; turunan boleh 10–20 detik).
2. **Putaran 1, dengan suara**: cerita, ritme, sinkronisasi kata pemicu ↔ gerak, kejelasan pengucapan.
3. **Putaran 2, tanpa suara**: apakah gambar + subtitle saja sudah menjelaskan; label terbaca di ukuran HP.
4. Lembar kontak / frame kunci (skill `eyes`): hook, momen potongan, jawaban; zoom sambungan kritis.
   - Gambar diam yang bersih tidak menjamin animasinya bersih. Jalankan `node produksi\pindai-frame.mjs <video.mp4>`: setiap frame tercurigai dilihat di `kejanggalan.jpg` dan dicatat (wajar / cacat) di review.
   - Minta Joko menyertakan hasil `cek-adegan.mjs` versi itu; temuan MASALAH yang tersisa = temuan utama.
5. Cocokkan setiap klaim di layar/narasi dengan `facts.md`; cocokkan produk/CTA dengan kartu produk.
   - **Cek hook & loop (strategi 0→10K)**: lihat frame 0, 1, 2, dan 3 detik tanpa suara. Frame pertama bergerak (bukan logo/benda diam), teks pertanyaan terbaca sejak frame pertama, bagian dalam/mekanisme atau situasi utama sudah terlihat **≤ detik ke-2** (maks 3 dtk). Cek juga penutup: ada *seamless loop* / pertanyaan komentar tanpa menjanjikan judul episode yang belum disetujui. Gagal salah satu = temuan utama.
   - **Cek ekor mati (dead tail)**: periksa 5 detik terakhir video! Jika kamera membeku di 1 sudut hanya menumpuk kartu `INTINYA / Follow / Comment` lebih dari **2,5 detik** setelah narasi selesai = **temuan utama** (wajib dipangkas).
   - **Cek kesesuaian Jalur Visual (1/2/3)**: Jalur 1 fokus benda murni (tidak memaksa karakter); Jalur 2 wajib punya pembuka situasional + SFX sebelum menyelam ke mekanisme; Jalur 3 wajib memakai interaksi karakter nyata dari `kit/karakter.js` (rambut simpel tidak botak tanpa alasan, 1 punchline = 1 shot, bukan pion/benda mati dengan poster 2D di satu meja sepanjang video). Tangan close-up wajib memakai `buatTanganHalus`. Pelanggaran jalur atau tangan kaku = **temuan utama**.
   - **Cek benang merah & kedalaman "KENAPA" (WAJIB ≥ 95 untuk `UNL-020+`)**: pastikan isi tengah menjawab langsung kejadian/pertanyaan pembuka (tidak putus menjadi daftar servis/tips terpisah), menjelaskan *feedback loop*/fisika **KENAPA** mekanismenya bekerja (bukan sekadar menyebut nama komponen), dan memiliki 1 titik balik/fakta mengejutkan di paruh kedua. Gagal salah satu pada `UNL-020+` = **temuan utama**.
   - **Cek telemetry hidup, mood & proporsi skala (WAJIB untuk `UNL-020+`)**: shot mekanisme inti wajib menampilkan indikator hidup (`meter()` / `kartuCek()`) yang sinkron dengan animasi 3D; pencahayaan bermood sesuai emosi adegan (tidak datar semua) + `getarKamera()` pada benturan fisik; skala tinggi & posisi duduk karakter harus proporsional terhadap meja/kendaraan. Gagal pada `UNL-020+` = **temuan utama**.
   - **Cek desain suara & kesesuaian teks (preview & final)**: pastikan ada trek audio, utamakan Foley asli CC0 (`produksi/sfx.mjs`, `D:\Unlayer\aset\sfx\`), ambient kontinu (kipas/angin) tidak bising seperti *white noise*, dan kata di subtitle 100% cocok dengan ucapan TTS. Preview sunyi tanpa SFX/BGM atau subtitle beda kata dengan ucapan = **temuan utama**; final tanpa trek audio = **temuan kritis**.
   - **Cek retensi**: susuri video dan cek tempo perubahan visual (target ganti sudut/gerak tiap **2–3 detik**, *micro-payoff* tiap **5–7 detik**, tanpa gambar diam > 2,5 detik). Bandingkan dengan temuan `PLAYBOOK-UNLAYER.md` dan `analitik-pola`.
   - Postingan turunan (cuplikan, fakta, carousel) diperiksa dengan cek teknis dan cek hook yang sama; durasinya boleh di bawah 40 detik.
6. Bandingkan dengan versi sebelumnya di timestamp yang sama (apakah temuan lama sudah beres, ada yang rusak baru?).

## Gerbang naratif (biner) sebelum rubrik skor
Jalankan **sebelum** menghitung skor 100 poin (rapat 18 Des 2026). Hasilnya `narrative-qc-vNN.md` dengan `Status: LOLOS` atau `GAGAL`; episode `GAGAL` tidak diberi skor dan kembali ke pembuat. `minta-oke storyboard/final` menolak otomatis tanpa berkas ini (lihat "Narrative QC & Hard Gate" di `karyawan/CLAUDE.md`).
1. **Pre-Render Narrative Check** (ringan, sebelum Joko render): cocokkan hook, isi, penutup dengan Janji Utama di brief.
2. **Independent Cold-Read:** `node ../../tools/unlayer.mjs cold-paket UNL-NNN`, lalu jalankan subagent segar yang hanya melihat isi folder itu. Ia menjawab empat hal: janji hook yang ditangkap, jawaban yang diterima, satu hal yang diingat, celah/salah paham. Bandingkan dengan Janji Utama (`Cocok dengan Janji Utama? YA/TIDAK`).
3. **8 pilar** (`LULUS`/`GAGAL`/`N/A`, satu baris per pilar, format baku di notulen bab 2.C): Hook-Payoff Alignment, Narrative Consistency, Cause-and-Effect Validation, Viewer Perspective, Information Relevance, Payoff Satisfaction, Visual-Narrative Alignment, Retention Quality. Sesuaikan penafsiran dengan format: How It Works menutup dengan solusi/pegangan praktis; What If, Hidden Facts, Extreme Comparison boleh `N/A` untuk Payoff Satisfaction (dengan alasan format).
4. **6 Cacat Kritis**: centang `[x]` hanya bila cacatnya benar-benar tidak ada. Satu saja tidak tercentang = `GAGAL`.
- **Kalibrasi `GAGAL` (uji 6 putaran UNL-019, usul Pak Asep 19 Des):** `GAGAL` hanya dipicu ≥1 dari 6 Cacat Kritis atau Cold-Reader gagal menjelaskan ulang alur utama (`TIDAK`). Pertanyaan ensiklopedis/sub-level di luar cakupan 35 detik atau di luar batas `facts.md` dicatat sebagai *LULUS dengan catatan* (masuk polesan produksi atau Caption Mini-Artikel), bukan alasan mengulang putaran.
- Reviewer = Neneng (atau subagent bentukannya), **tidak pernah** pembuat isi (Kokom, Ayu, Joko) maupun Pak Asep. Berkas dinilai basi bila storyboard.md, script.md, atau kartu keputusan diubah sesudahnya: nilai ulang.

## Rubrik (100 poin, bobot dari scorecard Production Brief V2)
| Bagian | Poin | Yang dinilai |
|---|---:|---|
| Cerita & daya tarik | 15 | Hook ≤ 2–3 dtk, mekanisme terlihat sebelum detik ke-3, penutup mengajak follow/komentar; alur pertanyaan → dalam → mekanisme → jawaban; tiap shot memberi info baru; tidak ada bagian mubazir |
| Akurasi & kejelasan ilmiah | 15 | Klaim cocok dengan `facts.md`; penonton paham sebab-akibatnya; setiap fenomena yang disebut terlihat |
| Kualitas model 3D | 10 | Bentuk dan proporsi benar, detail cukup dilihat dari dekat, material tidak seperti plastik mainan |
| Lingkungan & kehidupan dunia | 10 | Benda hidup di dunia yang meyakinkan (bukan studio kosong sepanjang video); dunia tidak beku |
| Interaksi manusia / fisik | 10 | Jalur 2/3: karakter (`kit/karakter.js`, rambut simpel) & tangan (`buatTanganHalus`) meyakinkan, kontak tepat, tidak tembus/melayang, akting ekspresif. Jalur 1 (benda murni tanpa manusia): dinilai dari kejelasan interaksi fisik/mekanis benda (tidak dikurangi poin hanya karena tanpa manusia) |
| Animasi & visualisasi proses fisik | 15 | Lima teknik dipakai tepat; aliran/panas/tekanan sesuai fisika; gerak sekunder ada |
| Sinematografi & transisi | 10 | Kamera termotivasi dan halus; perpindahan skala disengaja; sinkron ke kata pemicu |
| Cahaya, material & art direction | 5 | Sesuai skill `unlayer-gaya-animasi`; tidak ada larangan yang dilanggar |
| Sinkron audio & desain suara | 5 | Pengucapan tepat, level stabil (±-14 LUFS), tanpa clipping; musik/SFX tidak menutupi narasi |
| Keterbacaan HP & siap tayang | 5 | Teks besar di safe area (bukan 14% atas / 22% bawah), subtitle ≤ 2 baris; spesifikasi file benar |

Nilai berdasarkan bukti visual yang sebenarnya (frame, timestamp), jangan menaikkan skor supaya lolos. Kalau sebuah adegan gagal, tulis kenapa dan usulan perbaikannya.

**Ambang lulus QC (keputusan Pak Ricko, 17 Des 2026):**
- **Episode baru (`UNL-020` ke atas): WAJIB skor ≥ 95/100 (standar 9,5–10/10)**, tanpa temuan kritis, dan tanpa temuan utama. Skor 85–94 **BELUM LULUS** — kembalikan ke tim untuk menaikkan kedalaman penjelasan, telemetry hidup, mood/bobot visual, atau Foley CC0. **Dilarang keras mengatrol skor agar lulus.**
- **Batch transisi (`UNL-004`, `UNL-007`, `UNL-018`, `UNL-019`):** tetap lulus di ≥ 85/100 dengan catatan poles produksi di `memo-standar-95-dan-poles-produksi.md`.

Temuan kritis (otomatis tidak lulus, berapa pun skornya): klaim inti salah, render rusak/berkedip, video final tanpa trek audio, model/varian/listing produk tidak cocok tanpa label "contoh sejenis", disclosure afiliasi tidak ada, lisensi aset di `assets.csv` belum jelas.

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
