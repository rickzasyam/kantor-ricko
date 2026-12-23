---
name: unlayer-growth-eval
description: Protokol evaluasi mingguan berbasis data retensi, radar riset sinyal nyata (Autocomplete, Trends, YouTube Outlier), manajemen eksperimen satu variabel, dan pembaruan PLAYBOOK-UNLAYER.md agar tim makin pintar tiap minggu menuju 10K follower. Pakai saat evaluasi mingguan (Minggu 20:00), riset ide Senin, panen komentar, atau audit performa episode.
---

# Evaluasi Pertumbuhan & Self-Learning Unlayer (0 → 10K Follower)

AI unggul membaca pola dari pengulangan — **hanya jika data berlabel rapi dan hipotesis diuji satu per satu.** Skill ini mengikat siklus belajar tertutup (*closed-loop*) antara data nyata dan produksi minggu berikutnya.

## 1. KPI Target Fase 0 → 10K Follower

| Metrik | Target Sehat | Arti & Aksi Jika Di Bawah Target |
|---|---:|---|
| **Hook Rate / 3-Second Hold** (`100 - skip_3dtk`) | **≥ 65–70%** *(alarm < 60%)* | Di bawah 60% = masalah **Hook 0–2 dtk** (frame pertama lambat/terlalu abstrak). Otomatis tersedia di IG (`reels_skip_rate`) dan YT Shorts (`engagedViews ÷ views` setelah 48 jam). |
| **Average Percentage Viewed (APV)** / Retensi | **≥ 85–100%+** (bandingkan dengan video berdurasi mirip) | Drop di tengah = video terlalu panjang / jeda visual > 3 dtk. Padatkan bagian itu (target episode tetap 50–70 dtk), tambah *micro-payoff* tiap 5–7 dtk & *seamless loop*. |
| **Like Rate** (khususnya YouTube Shorts) | **≥ 2–4%** | Di bawah 1% (seperti baseline YT Shorts UNL-014: 0,6%) = salah satu penyebab utama mentok di Pool 2 (~1.200–1.300 views). Perkuat kedekatan topik (`benda-harian`) & pancing interaksi. |
| **Sends / Share per 1.000 Reach** | **≥ 5 / 1K** | Rendah = kurang momen *"eh liat deh!"* yang layak dikirim ke teman/keluarga via DM. Tambah fakta mengejutkan atau info keselamatan/hemat uang. |
| **Saves per 1.000 Reach** (IG) | **≥ 5 / 1K** | Rendah = kurang nilai rujukan (cheat sheet visual / label jelas). |
| **Follows per 1.000 Views** | **≥ 5–10 / 1K** | Views tinggi tapi follow < 2/1K (seperti baseline UNL-001) = **identitas seri & janji episode berikutnya belum kuat**. Perjelas sub-seri + teaser 1 detik siluet episode besok. |

### Matriks Diagnosis 2×2 (Jangan Salah Bongkar Bagian Video!)

| Pola Angka | Diagnosis | Aksi Spesifik Tim |
|---|---|---|
| **Hook Rate < 60%** *(mis. UNL-014 IG fakta: 48,2%, tonton 6,6 dtk)* | Masalah **murni di 0–2 detik pertama**. | Neneng bedah detik 0–3 pakai `eyes`; Ayu & Kokom ganti visual/teks pembuka (belah objek 3D langsung di detik 0), **jangan buru-buru buang topiknya**. |
| **Hook Rate ≥ 70% TAPI Views/Share rendah** *(mis. UNL-014 IG utama: 71,2%, 0 share/save)* | **Hook sudah lolos**; masalah di **isi tengah (pacing/durasi) atau kurang alasan di-share/save**. | **Jangan ubah pola hook-nya!** Fokus padatkan bagian tengah, tambah *micro-payoff* tiap 5–7 dtk, dan sisipkan 1 fakta *"eh liat deh!"*. |
| **Hook Rate tinggi + Views > 10K TAPI Follow rendah** *(mis. UNL-001 TikTok: 12K views)* | Video disukai, tapi **alasan follow belum terasa**. | Kunci label sub-seri + tambah teaser siluet 1 detik episode besok di penutup + komen tersemat. |
| **YouTube Shorts mentok ~1.200–1.300 views** *(Tembok Pool 2)* | Gagal di salah satu dari **3 lampu hijau YT Shorts**: (1) Stayed to watch `< 70%`, (2) APV `< 85%`, atau (3) Like rate `< 2%` + 0 komen. | Padatkan tanpa ekor mati + *seamless loop*, pakai topik `benda-harian` (80% jadwal), buka objek bergerak di 0–1,5 dtk, dan selipkan pemicu komentar ringan. |

## 2. Pelabelan DNA Wajib (Agar AI Bisa Membaca Pola)

Setiap episode baru wajib diberi DNA agar `analitik-pola` bisa membandingkan antar kelompok:
```bash
node ../../tools/unlayer.mjs dna UNL-NNN --format how-it-works --pilar benda-harian
```
- `--format`: `how-it-works` | `what-if` | `hidden-facts` | `extreme-comparison` | `deep-dive`
- `--pilar`: `benda-harian` | `otomotif-mesin` | `sains-alam` | `sejarah-dunia` | `berita-viral` | `lainnya`

Setiap postingan yang tayang wajib dilengkapi DNA hook & eksperimen:
```bash
node ../../tools/unlayer.mjs tayang UNL-NNN tiktok --status tayang --url <url> --tipe-hook visual-kejutan --detik-mekanisme 1.5 --pola-penutup "loop+teaser" --hipotesis "durasi 28 dtk menaikkan hold & follow"
```
- `--tipe-hook`: `visual-kejutan` | `pertanyaan-akrab` | `mitos-vs-fakta` | `perbandingan-skala` | `bahaya-tersembunyi` | `balas-komentar` | `lainnya`

## 3. Ritual Evaluasi Mingguan (Minggu 20:00 WIB — Neneng + Pak Asep)

Jalankan berurutan sebelum riset Senin 07:05:
1. **Tarik seluruh data & retensi terbaru:**
   ```bash
   node ../../tools/unlayer.mjs tarik-metrik
   node ../../tools/unlayer.mjs panen-komentar semua semua --simpan ya
   node ../../tools/unlayer.mjs analitik-pola
   ```
   *(Kalau TikTok gagal otomatis atau butuh angka retensi TikTok Studio yang belum ada di API, tandai jelas sebagai belum tersedia — jangan diisi nol.)*
2. **Bedah Top 2 & Bottom 2 dengan `eyes`:**
   - Buka video dengan performa terbaik dan terburuk minggu ini memakai `eyes` (lembar kontak detik 0–3, tengah, penutup).
   - Catat perbedaan visual & ritme konkret (bukan opini umum seperti "kurang menarik", melainkan "detik 0–2 masih objek diam, mekanisme baru terbuka di 0:04").
3. **Evaluasi Eksperimen Minggu Ini:**
   - Lihat eksperimen aktif (`node ../../tools/unlayer.mjs eksperimen`).
   - Tutup hanya jika data 48 jam sudah masuk: `eksperimen tutup <id> --status terbukti|gagal --hasil "<angka>" --pelajaran "<1 kalimat>"`.
4. **Disiplin Statistik (Anti-Kesimpulan Prematur):**
   - **Jangan** ubah aturan permanen hanya dari 1 video!
   - Syarat naik ke bagian **Aturan Terbukti (Proven Rules)** di `PLAYBOOK-UNLAYER.md`: pola konsisten minimal di **n ≥ 3 postingan** pada **platform yang sama**.
   - **Dilarang A/B test silang platform** (Hook A di TikTok vs Hook B di IG = bias platform). Uji **1 variabel per minggu** di platform yang sama, atau pakai fitur **Instagram Trial Reels** untuk membandingkan 2 versi pembuka ke non-follower secara adil.
5. **Perbarui `G:\My Drive\Kantor Ricko\03 Unlayer\PLAYBOOK-UNLAYER.md` bersama Pak Asep:**
   - Perbarui tabel performa dan blok `<!-- RINGKASAN-SHIFT:MULAI --> ... <!-- RINGKASAN-SHIFT:SELESAI -->` (jaga ≤ 25 baris agar padat saat disuntik otomatis ke semua karyawan lewat `tools/jobdesk.mjs`).
   - Buka tepat **1 eksperimen baru** untuk minggu depan (`eksperimen tambah --variabel ... --hipotesis ...`) dan tulis di bagian *Eksperimen Aktif Minggu Ini*.

## 4. Radar Riset Sinyal Nyata (Senin Pagi — Neneng)

Sebelum menyusun `Riset Ide/YYYY-MM-DD_riset-ide.md`, **wajib** jalankan radar sinyal nyata:
```bash
node ../../tools/riset-sinyal.mjs paket --keluar "G:\My Drive\Kantor Ricko\03 Unlayer\Riset Ide\radar-terbaru.md"
```
Atau jalankan terpisah sesuai kebutuhan:
- `node ../../tools/riset-sinyal.mjs tanya "cara kerja " "kenapa motor " "isi dalam "` → pertanyaan nyata yang diketik orang Indonesia di Google & YouTube.
- `node ../../tools/riset-sinyal.mjs tren` → topik hangat harian Google Trends Indonesia.
- `node ../../tools/riset-sinyal.mjs outlier --hari 120 --min-skor 2.0` → cari video di channel acuan (`unlayer/kanal-acuan.json`) yang views-nya **≥ 2–3× median channel** (*Outlier Score* tinggi = topik terbukti meledak secara algoritma!).

Gunakan hasil radar ini + `Riset Ide/komentar-terbaru.md` + `PLAYBOOK-UNLAYER.md` sebagai bahan utama riset 8–10 kandidat (dengan **Aturan 80/20 Niche**: 80% payung *Bongkar Benda & Sistem Sehari-hari Indonesia*, 20% eksperimen format lain).
