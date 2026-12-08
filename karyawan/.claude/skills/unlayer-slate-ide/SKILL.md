---
name: unlayer-slate-ide
description: Menyusun slate 5 ide episode Unlayer How It Works dengan rubrik skor, kartu ide, dan kartu produk afiliasi. Pakai untuk slate mingguan Pak Asep, riset kandidat ide Neneng, atau saat Pak Ricko minta usulan topik.
---

# Slate ide mingguan

## Format editorial
Unlayer punya lima format: **How It Works**, **Hidden Facts**, **Extreme Comparison**, **What If**, dan **Deep Dive**. Selama pilot, semua ide adalah **How It Works** tentang benda rumah tangga. Hidden Facts dan Extreme Comparison boleh diusulkan setelah pilot selesai (sebut formatnya di kartu ide). What If dan Deep Dive menunggu keputusan Pak Ricko karena butuh bukti dan biaya tersendiri.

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
