# Panduan Pak Ricko: yang perlu Bapak kerjakan sendiri

Karyawan AI tidak boleh membuat akun, memegang kata sandi, atau menyetujui syarat layanan atas nama Bapak. Jadi langkah-langkah di bawah ini harus Bapak kerjakan sendiri. Kerjakan berurutan. Bagian 1–3 cukup sekali, sekitar 30 menit.

---

## 1. Channel Discord `#produksi` (2 menit, sebelum merge)

Semua obrolan produksi episode pindah ke channel baru ini.

1. Di server Discord kantor, klik **+** di samping kategori channel → **Text Channel** → nama: `produksi` → **Create Channel**.
2. Bilang ke Claude Code (sesi developer): "channel produksi sudah dibuat". Claude menjalankan penyegaran channel dan memasukkan ID channel itu ke Pull Request.

> Kenapa tidak dijalankan sendiri? `.\tools\setup-discord.ps1 -SegarkanChannel` ikut menulis daftar channel ke `karyawan\CLAUDE.md`. File repo yang berubah membuat **Update Kantor** menolak jalan sampai perubahan itu di-commit. Kalau suatu saat Bapak menjalankannya sendiri, minta Claude Code meng-commit perubahan itu lewat PR.

## 2. Pasang perubahan kantor (5 menit)

1. Buka Pull Request "Kantor jadi studio Unlayer" di GitHub, klik **Merge pull request** → **Confirm merge**.
2. Klik ikon **Update Kantor** di desktop. Script ini menarik perubahan, memasang ulang Kantor 3D, menyiapkan database Task Control, lalu membuka ulang karyawan yang sedang menganggur supaya aturan baru langsung berlaku.
3. Buka Kantor 3D. Klik tombol **Studio** di bilah atas.
   - Di *Pipeline* harus ada **UNL-001 Moka Pot**, tahap **qc**, versi **v04**.
   - Di *Schedule* ada 3 jadwal rutin: Slate ide (Senin 09.05), Cek metrik (setiap hari 19.07), Rekap mingguan (Jumat 16.07).
4. Tunggu 1–2 menit, lalu lihat Pak Asep. Setelah dibuka ulang, ia menyalakan "penjaga" Task Control sendiri, tanpa membalas apa pun di Discord. Penjaga inilah yang membangunkannya kalau Bapak menekan Approve di layar Studio atau kalau jadwal rutin tiba.

> Kalau ada karyawan yang sedang sibuk saat Update Kantor, ia dibuka ulang belakangan, yaitu saat Bapak klik Update Kantor lagi setelah ia selesai.

## 3. Kunci API Gemini untuk suara narasi (5 menit)

Suara narasi dibuat dengan Gemini TTS sampai nanti pindah ke ElevenLabs. Kuncinya disimpan di komputer, **tidak** di GitHub dan **tidak** dikirim ke chat.

1. Buka **aistudio.google.com**, login dengan akun Google kantor.
2. Klik **Get API key** → **Create API key** → pilih (atau buat) project → salin kuncinya.
3. Dengan kunci masih tersalin, jalankan perintah ini di PowerShell. Kunci langsung disimpan ke file tanpa tampil di layar:

```powershell
New-Item -ItemType Directory -Force "$env:USERPROFILE\.kantor-ricko" | Out-Null; (Get-Clipboard) -join '' | Set-Content -NoNewline -Encoding ascii "$env:USERPROFILE\.kantor-ricko\gemini-key.txt"
```

4. Kabari Ujang di Discord: "kunci Gemini sudah disimpan". Ia akan mencoba satu kalimat suara. Kalau Google meminta billing atau kuotanya habis, Ujang akan bilang.

**Jangan pernah** menempelkan kunci API di Discord, di chat Claude, atau di file Google Drive.

## 4. Akun media sosial Unlayer (30–60 menit, sekali)

Saran: pakai satu email khusus Unlayer (misalnya Gmail baru) dan nyalakan verifikasi 2 langkah di semua akun. Simpan kata sandi di pengelola kata sandi Bapak, bukan di Drive.

| Kanal | Yang dibuat | Catatan |
|---|---|---|
| TikTok | Akun baru → **Settings → Account → Switch to Business Account** | Pilih username yang sama di semua kanal (cek ketersediaannya dulu, mis. `unlayer.id`). |
| Instagram | Akun baru → **Settings → Account type → Professional (Creator)** | Hubungkan ke Facebook Page di bawah ini. |
| YouTube | Channel baru dari akun Google Unlayer | Shorts otomatis dari video vertikal ≤ 60 detik. |
| Facebook | **Page** "Unlayer" (bukan profil pribadi) | Reels dari Page. |

Foto profil, nama tampilan, dan bio sebaiknya sama di semua kanal. Minta Ayu menyiapkan foto profil + banner, dan Kokom menyiapkan bio (tulis di `#produksi`).

Setelah semua akun jadi, kirim **username-nya saja** (tanpa kata sandi) ke `#produksi`. Ujang mencatatnya untuk paket tayang.

## 5. Program afiliasi (saat syarat terpenuhi)

- **TikTok Shop Affiliate**: daftar dari aplikasi TikTok (menu Creator/TikTok Shop). Biasanya ada syarat jumlah pengikut minimum, dan syaratnya bisa berubah. Daftar begitu syaratnya terpenuhi.
- **Shopee Affiliate Program**: daftar dari aplikasi Shopee atau situs resmi Shopee Affiliate.
- Kokom yang memilih produk dan menyiapkan link. Data pembayaran (rekening, NPWP) Bapak isi sendiri di aplikasinya; jangan dikirim ke karyawan.

## 6. Tugas rutin Bapak (setelah semuanya jalan)

Bapak hanya memegang **3 keputusan per episode**, semuanya lewat tombol **Studio** → *Waiting for you*:

| Keputusan | Kapan | Yang Bapak lihat |
|---|---|---|
| **Topik** | Senin, setelah Pak Asep mengirim 5 ide + skor | ide yang paling menarik |
| **Storyboard** | setelah Ayu & Joko selesai | storyboard + previz kasar |
| **Final** | setelah QC Neneng lulus (≥ 90 poin) | video jadi + caption + produk |

Pilih **Approve** atau **Request changes** (tulis catatannya di kotak catatan). Khusus topik ada juga **Reject** untuk membatalkan ide. Persetujuan berlaku untuk versi itu saja. Kalau video diubah lagi, karyawan wajib minta oke ulang.

Bapak juga boleh memutuskan lewat Discord ("oke storyboard UNL-002 v02"). Pak Asep yang mencatatnya ke Task Control.

**Unggah video.** Selama belum ada otomasi unggah, Ujang menyiapkan paket lengkap (video, cover, caption, link produk) di folder episode, beserta langkah unggah per kanal. Bapak mengunggah dari HP, lalu kirim link postingannya ke `#produksi`.

## 7. Langkah pertama: pilot

**Pilot** = 3 episode pertama (UNL-001 Moka Pot + 2 episode baru) yang dijalankan lewat alur kantor lengkap, dari ide sampai metrik 7 hari. Tujuannya menguji alur kerja dan biaya kuota, **bukan** menjadi patokan kualitas. Patokan kualitas tetap **Kitabedah**.

Yang perlu Bapak lakukan untuk memulai:
1. Selesaikan bagian 1–3 (channel, pasang perubahan, kunci Gemini).
2. Tulis di `#produksi`: "Neneng, QC Moka Pot v04 ya". Setelah lulus, oke final akan muncul di Studio.
3. Senin berikutnya Pak Asep otomatis mengirim slate ide. Pilih satu untuk UNL-002.
