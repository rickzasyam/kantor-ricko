---
name: unlayer-naskah
description: Menulis naskah narasi Unlayer (script.md + beats.csv) untuk video Unlayer 15–50 detik (semua format: What If, How It Works, Hidden Facts, Extreme Comparison, Deep Dive) — hook, struktur, bahasa ucap untuk TTS Gemini, ID klaim. Pakai saat menulis atau merevisi naskah, caption, dan arahan suara.
---

# Naskah Unlayer

## Struktur (Zona Emas 0→10K: 25–35 detik ≈ 70–95 kata, 7–10 beat; maks 45–50 dtk hanya bila mekanisme butuh)
Buka juga skill `unlayer-shortform-hooks` dan cek `PLAYBOOK-UNLAYER.md` sebelum menulis.

| Bagian | Waktu | Isi |
|---|---|---|
| Hook | 0–2 dtk | Pertanyaan akrab atau kejutan visual. Mekanisme sudah terbuka ≤ detik ke-2. Tanpa salam, tanpa klise AI ("Tahukah kamu..."). |
| Mekanisme | 2–26 dtk | Sebab → akibat padat, perubahan visual tiap 2–3 dtk, *micro-payoff* tiap 5–7 dtk. Istilah teknis didefinisikan saat muncul. |
| Jawaban + Sendability | 26–31 dtk | Jawab pertanyaan hook dalam satu kalimat tajam yang membuat penonton ingin mengirim ke teman (fakta mengejutkan / keselamatan / hemat uang). |
| Penutup (Loop + Teaser) | 2–3 dtk | **Seamless loop** (kalimat penutup menyambung ke kalimat pembuka) + **janji sub-seri & teaser siluet 1 dtk** episode berikutnya (*"Besok kita bongkar Air Fryer — follow biar nggak lewat"*). |
| CTA produk (opsional) | 2 dtk | Hanya bila cocok; sampai 600/1.000 follower, pemicu follow & loop didahulukan. |

Cuplikan pembuktian 15–20 detik: 0–3 pertanyaan, 3–7 membuka bagian dalam, 7–15 mekanisme, sisa jawaban.

## Hook dan postingan turunan (diperbarui 16 Des 2026)
- **Mekanisme sudah terlihat ≤ detik ke-2.** Frame pertama langsung bergerak + teks pertanyaan besar (lihat 6 arsitektur di skill `unlayer-shortform-hooks`).
- **A/B Test yang adil (tanpa bias platform):** Jangan membandingkan Hook A di TikTok vs Hook B di Instagram. Ikuti **Eksperimen Aktif Minggu Ini** di `PLAYBOOK-UNLAYER.md` (1 variabel di platform yang sama, atau 2 pembuka untuk **Instagram Trial Reels**), lalu catat `--tipe-hook`, `--detik-mekanisme`, `--pola-penutup`, dan `--hipotesis` di Task Control.
- **Naskah turunan** ditulis bersama naskah utama, potongan dari render yang sama (tanpa adegan baru):
  - *Cuplikan* 15–20 dtk: satu momen terkuat + pertanyaan di awal + "versi lengkapnya di profil".
  - *Fakta tersembunyi* 10–15 dtk: satu fakta mengejutkan dari `facts.md` + janji "masih ada X lagi".
  - *Carousel IG* 5–7 slide: hook, 3–5 langkah mekanisme (frame dari render), slide penutup dengan pertanyaan.
  Semua turunan dicantumkan di kartu `ringkas-final`: oke final episode berlaku untuk turunan yang tercantum.

## Gaya bahasa
- Bahasa Indonesia baku yang hangat, kalimat pendek (≤ 15 kata), aktif, konkret. Tanpa logat, tanpa bercanda kantor.
- Satu ide per kalimat. Kata kerja yang bisa digambar ("uap mendorong katup ke atas").
- Jangan melebih-lebihkan ("paling", "dua kali lebih cepat") kecuali ada di `facts.md`.
- **Bentuk ucap** (untuk TTS) terpisah dari **caption**: angka, satuan, simbol ditulis seperti diucapkan ("seratus dua puluh derajat Celsius", "satu koma tiga bar"). Caption boleh memakai simbol (120 °C).

## beats.csv
Header wajib (UTF-8, koma, kutip bila isinya ada koma):
```
id,teks,arahan,kamera,teknik,label,sfx,klaim,sorot
B01,"Kenapa panci presto bisa masak jauh lebih cepat?","penasaran, sedikit cepat","push-in pelan ke panci utuh",realistis,,desis pelan,,presto
B02,"Rahasianya ada pada uap yang terkunci di dalam.","tenang","X-ray tutup panci",x-ray,"uap terkunci",,F01,uap terkunci
```
- `teks` = bentuk ucap (dibacakan TTS). `arahan` = cara membaca untuk TTS (nada, tempo, penekanan).
- `kamera`, `teknik`, `label`, `sfx` diisi bersama Ayu (teknik: realistis / x-ray / exploded / cutaway / simulasi).
- `klaim` = ID klaim dari `facts.md` (kosong kalau kalimat tidak memuat klaim).
- `sorot` = 1–3 kata kunci beat itu (dipisah spasi, persis seperti di `teks`), tampil **kuning** di subtitle. Biasanya istilah atau angka yang sedang dijelaskan. Boleh kosong.
- Timing (mulai/selesai) **tidak** ditulis manual; dihitung dari audio final oleh Ujang (`audio/timing.json`).

## script.md
Judul, pertanyaan, durasi perkiraan, naskah utuh (bentuk caption), daftar klaim yang dipakai, versi + catatan revisi, caption per kanal (hook singkat + 1 kalimat penjelasan + disclosure afiliasi bila ada tautan).

## Cek sebelum menyerahkan
- [ ] Hook ≤ 2–3 detik dan berupa pertanyaan/kejanggalan; mekanisme sudah terlihat sebelum detik ke-3; ada hook A dan B.
- [ ] Penutup berisi janji lanjutan seri atau pertanyaan untuk komentar.
- [ ] Setiap klaim punya ID di `facts.md`.
- [ ] Dibaca keras-keras dalam durasi target (±2,7 kata/detik). Bahasa Indonesia rata-rata ±2,2 suku kata per kata, jadi hitung juga suku katanya: sasaran ±6 suku kata/detik. Narasi yang lambat (±4,5) terasa menyeret di video pendek.
- [ ] Hindari singkatan tanpa huruf hidup ("CR-V", "PVC") di tengah kalimat penting, atau tulis bentuk ucapnya: waktu kata di subtitle diperkirakan dari jumlah suku kata.
- [ ] Setiap beat bisa digambar (Ayu bisa menyebut teknik untuk tiap beat).
- [ ] Bentuk ucap bebas simbol dan singkatan yang sulit dibaca TTS.
