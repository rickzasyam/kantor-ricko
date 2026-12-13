---
name: unlayer-naskah
description: Menulis naskah narasi Unlayer (script.md + beats.csv) untuk video Unlayer 15–50 detik (semua format: What If, How It Works, Hidden Facts, Extreme Comparison, Deep Dive) — hook, struktur, bahasa ucap untuk TTS Gemini, ID klaim. Pakai saat menulis atau merevisi naskah, caption, dan arahan suara.
---

# Naskah Unlayer

## Struktur (40–50 detik ≈ 110–135 kata, ±10–14 beat)

Batas keras 50 detik untuk video final: Instagram menolak unggah otomatis (API) untuk video 55 detik, sedangkan 50 detik lolos (diuji 14 Des 2026).
| Bagian | Waktu | Isi |
|---|---|---|
| Hook | 0–2/3 dtk | Pertanyaan atau kejanggalan yang dekat dengan pengalaman penonton. Tanpa salam, tanpa "halo guys". |
| Masuk | 3–7 dtk | "Rahasianya ada di dalam…" — alasan untuk membuka benda. |
| Mekanisme | 7–30 dtk | Sebab → akibat, satu langkah per beat, mengikuti urutan fisik. Istilah teknis didefinisikan saat pertama muncul. |
| Jawaban | akhir | Jawab pertanyaan hook dalam satu kalimat yang bisa diingat. |
| CTA (opsional) | 2–3 dtk | Ajakan ringan sesuai paket tayang, mis. "Lagi pilih panci presto? Cek varian yang kami periksa." |

Cuplikan pembuktian 15–20 detik: 0–3 pertanyaan, 3–7 membuka bagian dalam, 7–15 mekanisme, sisa jawaban.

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
- [ ] Hook ≤ 2–3 detik dan berupa pertanyaan/kejanggalan.
- [ ] Setiap klaim punya ID di `facts.md`.
- [ ] Dibaca keras-keras dalam durasi target (±2,7 kata/detik). Bahasa Indonesia rata-rata ±2,2 suku kata per kata, jadi hitung juga suku katanya: sasaran ±6 suku kata/detik. Narasi yang lambat (±4,5) terasa menyeret di video pendek.
- [ ] Hindari singkatan tanpa huruf hidup ("CR-V", "PVC") di tengah kalimat penting, atau tulis bentuk ucapnya: waktu kata di subtitle diperkirakan dari jumlah suku kata.
- [ ] Setiap beat bisa digambar (Ayu bisa menyebut teknik untuk tiap beat).
- [ ] Bentuk ucap bebas simbol dan singkatan yang sulit dibaca TTS.
