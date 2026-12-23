# Kantor Ricko — Studio Unlayer

Enam karyawan AI (Claude Code) yang bekerja lewat Discord, saling berdiskusi lewat interkom, dan tampil sebagai karakter 3D di kantor virtual buatan sendiri (Kantor 3D, Three.js). Sejak Desember 2026 kantor ini 100% menjadi **studio produksi Unlayer**: video pendek vertikal 3D "How It Works" yang membedah cara kerja benda rumah tangga (lihat bagian [Unlayer](#unlayer)).

| Karyawan | Role | Nama interkom | Mesin & Model dasar | Asal |
|---|---|---|---|---|
| Pak Asep | Producer & koordinator produksi (manajer utama) | `pak-asep` | Codex · GPT-6.2 Sol (Medium) | Sunda (Bandung) |
| Kokom | Penulis naskah & monetisasi | `kokom` | Claude · Sonnet 5.5 (High) | Sunda (Garut) |
| Ujang | Developer & distribusi | `ujang` | Claude · Sonnet 5.5 (High) | Sunda (Sukabumi) |
| Joko | 3D Technical Artist | `joko` | Codex · GPT-6.3 Astra (High) | Jawa (Solo) |
| Neneng | Riset, cek fakta & QC | `neneng` | Claude · Sonnet 5.5 (High) | Jawa (Semarang) |
| Ayu | Art Director & storyboard | `ayu` | Claude · Sonnet 5.5 (High) | Bali (Denpasar) |

Tiap karyawan punya kepribadian dan logat daerah ringan (bagian "Siapa kamu" di `karyawan/<id>/CLAUDE.md`), dan ngobrol santai seperti rekan kantor, bukan seperti asisten AI (bagian "Ngobrol seperti orang kantor" di `karyawan/CLAUDE.md`). Dokumen untuk client tetap formal.

**Mesin hybrid (Claude + Codex + Antigravity) — bisa dibolak-balik kapan saja.** Pak Asep dan Joko memakai **Codex** (akun ChatGPT), empat lainnya **Claude Code**, supaya kuota tidak menumpuk di satu akun. Kalau kredit Codex habis, keduanya berhenti dan melapor di #produksi: isi kreditnya, atau pindahkan sementara ke model Claude. Pilihannya diatur di `tools/karyawan.json` (`"mesin": "codex" | "agy" | "claude"`, `"modelCodex"`, `"usahaCodex"`, `"modelAgy"`) **atau langsung dari dropdown AI Model di halaman Team web Kantor 3D** (memilih model `gpt-*` otomatis menjalankan karyawan lewat Codex, `gemini-*` lewat Antigravity; memilih `haiku`/`sonnet`/`opus` atau `claude-*` langsung mengembalikannya ke Claude Code). Setelah mengubah model, klik **Save & restart** atau buka ulang kantor (`.\tutup-kantor.ps1` lalu `.\mulai-kantor.ps1`). Semua konfigurasi Claude lama tetap utuh di `karyawan/<id>/kantor-settings.json`.

## Isi folder

```
CLAUDE.md                   panduan untuk sesi Claude Code yang mengubah repo ini (karyawan melewatinya)
mulai-kantor.ps1            buka kantor (terminal tersembunyi) + Kantor 3D
tutup-kantor.ps1            semua karyawan pulang
tampilkan-kantor.ps1        tampilkan / sembunyikan jendela terminal karyawan
karyawan/
  CLAUDE.md                 aturan kantor (berlaku untuk semua)
  <id>/CLAUDE.md            job description tiap karyawan
  <id>/kantor-settings.json model, ingatan, compact, hook interkom
tools/
  karyawan.json             daftar karyawan + channel Discord yang didengar
  atasan.json               selain Pak Ricko, siapa yang boleh memerintah lewat Discord (Bu Ghina)
  setup-discord.ps1         sambungkan token bot & channel
  jalankan-karyawan.ps1     jalankan satu karyawan (dipanggil mulai-kantor.ps1)
  kantor-umum.ps1           fungsi bersama script kantor
  pasang-shortcut.ps1       autostart Windows + ikon desktop (-Hapus untuk melepas)
  update-kantor.ps1         ambil perubahan dari GitHub lalu terapkan (ikon Update Kantor)
  pasang-kantor-3d.ps1      pasang tampilan Kantor 3D (Three.js) + pindahan sekali dari Pixel Office
  lepas-pixel-agents.mjs    lepas hook Pixel Agents lama dari ~/.claude/settings.json (dipanggil pemasang)
  buka-ulang-karyawan.ps1   buka ulang satu karyawan yang menganggur (tombol "Save & restart" di dashboard Staff)
  jobdesk.mjs               hook SessionStart: bacakan job desk tambahan dari dashboard Staff + tugas terbuka dari Task Control
  meja-bersih.ps1           tiap 04.00 (Task Scheduler): buka ulang karyawan yang menganggur dengan percakapan baru
  interkom-log.mjs          salin pesan interkom Claude ke #ruang-rapat + catat ringkasannya untuk animasi Kantor 3D
  interkom.mjs              interkom hybrid (Claude <-> Codex/Antigravity): kotak masuk, penjaga latar, #ruang-rapat & Kantor 3D
  giliran-codex.mjs         satu giliran kerja Codex: model, batas tulis, peninjau otomatis (dipakai jembatan-agy.mjs)
  jembatan-agy.mjs          jembatan karyawan Codex dan Antigravity (Discord Gateway + interkom + penjaga Task Control + status Kantor 3D)
  kirim-discord.mjs         kirim pesan/lampiran Discord proaktif atas nama bot karyawan Codex/Antigravity
  alarm-gagal.mjs           alarm di Discord saat karyawan gagal bekerja (login kedaluwarsa, kuota habis) atau menunggu izin
  status-kantor.mjs         status line karyawan: simpan pemakaian kuota Claude untuk panel Kantor 3D
  rapat.mjs                 mode rapat: karakter peserta berkumpul di Screening Room Kantor 3D
  unlayer.mjs               Task Control Unlayer dari terminal (episode, DNA, eksperimen, analitik-pola, panen-komentar, tayang, metrik, jadwal, penjaga)
  riset-sinyal.mjs          radar riset sinyal nyata: Google/YouTube Autocomplete ID, Google Trends RSS, dan YouTube Outlier Finder
karyawan/.claude/skills/    skill Unlayer untuk semua karyawan: gaya animasi, slate ide, naskah, shortform hooks, growth eval, QC, tayang
unlayer/
  template/                 dokumen kosong yang disalin ke folder episode baru (brief, facts, script, beats.csv, ...)
  PANDUAN-PAK-RICKO.md      yang harus Pak Ricko kerjakan sendiri (akun, API key, channel Discord)
produksi/                   alat produksi video: kit animasi Three.js, render, suara Gemini TTS, subtitle, rakit MP4
```

```
kantor-3d/                  tampilan kantor di browser, mandiri (satu-satunya paket: three)
  server.mjs                server kecil: sajikan halaman, baca status sesi Claude Code + kuota + rapat + interkom,
                            siarkan ke browser, API web ERP (Studio, Staff, kanal, integrasi, konten, berkas)
  studio.mjs                database Task Control (SQLite) + aturannya, dipakai server dan tools/unlayer.mjs
  kanal.mjs                 akun kanal & afiliasi + kunci API (disimpan terpisah, tidak pernah dikirim balik)
  meta.mjs                  Connect Facebook/Instagram (OAuth) + unggah Reels lewat Graph API
  youtube.mjs               Connect YouTube (OAuth Google) + unggah Shorts lewat YouTube Data API
  tiktok.mjs                Connect TikTok (Login Kit) + kirim video ke draf/inbox TikTok (Content Posting API)
  shopee.mjs                Link affiliate Shopee (Open API generateShortLink), dipakai `unlayer.mjs tautan-shopee`
  konten.mjs                bank konten dari folder episode + penyaji berkas aman (hanya folder Unlayer)
  web/
    index.html, gaya.css    kerangka web ERP (tema gelap bawaan, terang lewat Settings), font Inter di font/
    erp/                    halaman ERP: app.js (sidebar, rute, cari Ctrl+K), data.js (API + SSE), ui.js,
                            beranda, kantor, produksi, konten, kanal, analitik, tim, pengaturan,
                            penampil.js (putar video/baca dokumen), persetujuan.js (kartu Approve)
    denah.js                ruangan, pintu, furnitur, kursi, futon, tempat santai, peta jalan + pencari jalan
    model.js                model 3D furnitur dari bentuk dasar (tanpa berkas aset), digabung jadi 2 jaring
    tokoh.js                karakter 3D tiap karyawan + pose (jalan, mengetik, tidur, berendam, ...)
    tokoh.glb               model karyawan dari Blender (hasil model/karyawan.py)
    dunia.js                adegan: lantai, dinding, kolam onsen, cahaya pagi/siang/sore/malam, kamera
    simulasi.js             perilaku: kerja, interkom, rapat, tidur saat kuota habis, santai
    antarmuka.js            label nama & gelembung di atas karakter 3D
    utama.js                menyambung data ke dunia 3D; render dijeda saat halaman Office tidak dibuka
  model/
    karyawan.py             skrip Blender: model 6 karyawan mirip foto profil, ekspor ke web/tokoh.glb
  uji/
    kantor.test.mjs         uji otomatis (npm test): denah, perilaku, server, alat kantor
    kantor-tiruan.mjs       kantor tiruan untuk mencoba tampilan tanpa menyentuh kantor asli
```

Token bot, daftar akses, dan URL webhook disimpan di `%USERPROFILE%\.claude\channels\kantor-ricko\` — **di luar** folder ini, jadi tidak ikut ke GitHub.

## Setup pertama kali

### 1. Server Discord
Buat server Discord, lalu buat channel teks: `#lobby`, `#keuangan`, `#laporan-harian`, `#ruang-rapat`.
Channel proyek (`#proyek-<nama-client>`) dibuat nanti per proyek.

### 2. Enam bot (ulangi untuk tiap karyawan)
Di [Discord Developer Portal](https://discord.com/developers/applications):
1. **New Application** → beri nama karyawan (mis. `Pak Asep`). Foto profil boleh diisi.
2. Menu **Bot** → **Reset Token** → salin token (simpan sementara, nanti di-paste ke script).
3. Masih di menu **Bot**, nyalakan **Message Content Intent**.
4. Menu **OAuth2 → URL Generator**: centang scope `bot`, lalu permission
   *View Channels, Send Messages, Send Messages in Threads, Read Message History, Attach Files, Add Reactions*.
   Buka URL yang dihasilkan → pilih server kantor → **Authorize**.

### 3. Webhook untuk #ruang-rapat
Klik ⚙️ channel `#ruang-rapat` → **Integrations → Webhooks → New Webhook** → **Copy Webhook URL**.

### 4. Sambungkan semuanya
```powershell
.\tools\setup-discord.ps1
```
Script akan meminta: User ID Discord Anda, 6 token bot, dan URL webhook. Ketikan token tidak terlihat di layar.

### 5. Buka kantor
```powershell
.\mulai-kantor.ps1 -Tampil
```
- Pertama kali, tiap tab akan bertanya apakah folder ini dipercaya → pilih **Yes**. (Pakai `-Tampil` supaya dialog ini terlihat; setelahnya jendela boleh disembunyikan.)
- Kantor 3D terbuka di browser. Alamatnya tetap sama setiap kali (boleh di-bookmark); karyawan muncul begitu sesinya menyala.

### 6. Autostart & ikon desktop
```powershell
.\tools\pasang-shortcut.ps1
```
Kantor terbuka sendiri saat login Windows, plus ikon **Buka Kantor**, **Tutup Kantor**, dan **Lihat Kantor** di desktop.

### 7. Tes
Di `#lobby`: `@Pak Asep halo, perkenalkan diri lalu sapa tim lewat interkom`.
Balasan Pak Asep muncul di `#lobby`, obrolan interkomnya muncul di `#ruang-rapat`.

## Pemakaian harian

Karyawan bekerja di jendela Windows Terminal yang **disembunyikan** (tidak di layar, tidak di taskbar). Izin yang perlu persetujuan dikirim ke DM Discord Anda.

Yang boleh mengobrol dan memberi perintah lewat Discord: Pak Ricko dan orang di `tools/atasan.json` (sekarang **Bu Ghina**). Daftar ini disalin ke `access.json` tiap bot setiap kantor dibuka. Orang di daftar itu juga bisa menyetujui izin karyawan dari Discord, jadi isi hanya dengan orang yang dipercaya. Aksi yang tidak bisa dibatalkan (kirim ke klien, hapus, bayar, publish) tetap menunggu oke Pak Ricko.

**Alarm kegagalan.** Kalau karyawan tidak bisa mengerjakan pesan karena masalah akun Claude, botnya langsung membalas pesan itu di channel yang sama beserta cara memperbaikinya. Contohnya login kedaluwarsa, kuota Pro habis, atau masalah tagihan. Tanpa alarm ini yang terlihat hanya reaksi 👀 lalu sepi. Alarm hanya berjalan saat ada kegagalan, dan masalah yang sama di channel yang sama dilaporkan paling sering sekali per 30 menit. Kalau botnya tidak bisa mengirim, pesan masuk ke `#ruang-rapat`. Karyawan yang **berhenti di tengah tugas** (bahan bacaannya terlalu penuh) dilaporkan ke Pak Asep lewat interkom supaya tugasnya dikirim ulang. Karyawan yang **menunggu izin** juga dilaporkan dengan cara yang sama, karena pertanyaan izinnya muncul di terminal yang tersembunyi. Pengaturannya ada di hook `StopFailure` dan `Notification` (`kantor-settings.json`) serta `tools/alarm-gagal.mjs`.

Karyawan boleh membaca dan mengedit file di `Documents\Coding` (folder proyek seperti `rosanna-automation`) dan di Google Drive kantor tanpa ditanya dulu.

Login kedaluwarsa diperbaiki begini: buka PowerShell, ketik `claude`, lalu `/login`, lalu `/exit`. Setelah itu klik **Tutup Kantor** dan **Buka Kantor**.

**Kerja mandiri.** Karyawan diatur untuk bekerja sendiri sampai beres. Perintah Pak Ricko, termasuk yang diteruskan rekan lewat interkom, sudah dianggap izin untuk semua langkahnya. Sebelum mengubah besar file asli klien, mereka membuat cadangan dulu. Mereka hanya bertanya kalau kebutuhannya tidak jelas (semua pertanyaan dalam satu pesan), atau untuk empat hal yang tetap butuh oke Pak Ricko:
- kirim ke klien atau pihak luar
- hapus file asli klien
- pembayaran
- publish ke domain publik

Aturannya ada di bagian "Kerja mandiri sampai beres" di `karyawan/CLAUDE.md`.

**Supaya hemat kuota:**
- Tulis semua kebutuhan dalam **satu pesan**, karena setiap pesan membangunkan satu meja karyawan.
- Meja dibersihkan otomatis tiap jam 04.00 untuk karyawan yang menganggur (`tools\meja-bersih.ps1`, dipasang sekali dengan `.\tools\meja-bersih.ps1 -Pasang`). **Buka Kantor Baru** tetap bisa dipakai kapan saja, saat tim sedang santai.

| Kebutuhan | Ikon desktop | Perintah |
|---|---|---|
| Buka kantor (otomatis saat login) | Buka Kantor | `.\mulai-kantor.ps1` |
| Lihat / sembunyikan terminal karyawan | Lihat Kantor | `.\tampilkan-kantor.ps1` |
| Meja bersih semua karyawan sekarang (otomatis tiap 04.00 untuk yang menganggur) | Buka Kantor Baru | `.\mulai-kantor.ps1 -Baru` |
| Tutup kantor | Tutup Kantor | `.\tutup-kantor.ps1` |
| Ada karyawan yang tidak membalas | Buka Kantor (memperbaiki yang putus) | `.\mulai-kantor.ps1` |
| Hemat kuota: sebagian karyawan saja | | `.\mulai-kantor.ps1 -Hanya pak-asep,ujang,kokom` |
| Semua mulai percakapan baru | | `.\mulai-kantor.ps1 -Baru` |
| Setelah membuat channel `#proyek-...` baru (juga memperbarui daftar chat_id; lalu `-Baru` atau tutup-buka kantor) | | `.\tools\setup-discord.ps1 -SegarkanChannel` |
| Ganti token satu bot | | `.\tools\setup-discord.ps1 -Hanya kokom` |
| Lepas autostart & ikon | | `.\tools\pasang-shortcut.ps1 -Hapus` |
| Terapkan perubahan dari GitHub (setelah PR di-merge) | Update Kantor | `.\tools\update-kantor.ps1` |
| Tambah/hapus orang yang boleh memerintah karyawan di Discord (mis. Bu Ghina) | Update Kantor | edit `tools/atasan.json` (nama + Discord user ID), lalu Update Kantor |

## Web Unlayer Studio (ERP) & Kantor 3D

![Web Unlayer Studio](kantor-3d/pratinjau-erp.jpg)

Alamat Kantor 3D sekarang berupa web ERP bertema gelap (tema terang bisa dipilih di Settings) dengan sidebar:

| Halaman | Isi |
|---|---|
| **Home** | Yang butuh Pak Ricko (persetujuan: kartu keputusan ringkas + papan cerita langsung di kartu, Approve / Request changes / Reject + catatan, buka video/dokumen di tempat; karyawan yang menunggu izin), status tim, angka penting, diagram alur (episode per tahap dan karyawan, belah ketupat = gerbang oke; menyala kalau menunggu Bapak), aktivitas, jadwal berikutnya, kuota, dan **Ready to post**: draf TikTok yang tinggal di-Post (caption bisa disalin), YouTube yang masih private, unggahan manual (carousel), postingan gagal, dan yang tayang 24 jam terakhir. Server memeriksa akun TikTok tiap 10 menit selama ada draf (izin `video.list`, baca saja) dan mencatat video yang sudah di-Post sebagai tayang sendiri; tombol Done = tempel link kalau tidak ketemu |
| **Office** | Kantor 3D (di bawah) + kontrol kamera, label nama, kualitas grafis. Render 3D dijeda saat halaman lain dibuka supaya PC ringan. |
| **Production** | Tabel episode + panel detail (tahap, persetujuan, tayang, metrik, file), matriks publishing, jadwal rutin (bisa dijeda), aktivitas |
| **Content** | Bank konten: video hasil render (bisa diputar), ide, aset luar beserta lisensinya |
| **Channels** | TikTok, Instagram, YouTube, Facebook, TikTok Shop, Shopee: akun, status, kunci API. Kunci disimpan di `%USERPROFILE%\.kantor-ricko\rahasia\` dan tidak pernah ditampilkan ulang (hanya 4 huruf terakhir). Instagram + Facebook (`meta.mjs`) dan YouTube (`youtube.mjs`) bisa diunggah otomatis: isi kunci aplikasi di kartu Facebook (App ID, secret, config ID) YouTube (Client ID, secret), dan TikTok (Client key, secret), klik **Connect** dari alamat Tailscale https, lalu karyawan memakai `unlayer.mjs unggah UNL-NNN semua` setelah oke final. TikTok hanya sampai draf/inbox aplikasi TikTok (Pak Ricko menempel caption lalu Post), karena API TikTok tidak mengizinkan alat internal posting langsung. Kartu Shopee: isi App ID + secret dari menu Open API Shopee Affiliate, lalu karyawan membuat link affiliate sendiri dengan `unlayer.mjs tautan-shopee UNL-NNN <link produk>`. Situs Unlayer (privasi + syarat, dibutuhkan Google/TikTok): https://unlayer-id.github.io, repo `unlayer-id/unlayer-id.github.io`. |
| **Analytics** | Follower akun per kanal menuju syarat afiliasi (TikTok 600, IG 1.000; dicatat `unlayer.mjs follower <kanal> <jumlah>`), lalu tayangan, interaksi, follower baru per 1.000 tayangan, dan komisi per kanal dan per episode. Satu episode bisa punya beberapa postingan (`--jenis utama|cuplikan|fakta|carousel`, versi hook `--hook A|B`). `unlayer.mjs tarik-metrik` mengisi angka YouTube/Instagram/Facebook dan follower akunnya otomatis (`kantor-3d/tarik-metrik.mjs`, baca saja); tayangan IG/FB butuh izin `instagram_manage_insights` + `read_insights` di konfigurasi Facebook Login lalu Connect ulang. TikTok masih manual sampai aplikasi TikTok punya izin `video.list` + `user.info.stats` |
| **Expenses** | Biaya API berbayar per episode: token yang terpakai dan Rupiah-nya. Narasi Gemini dicatat otomatis oleh `produksi/suara.mjs`; Rupiah = token x tarif model yang diisi Kokom (`unlayer.mjs biaya tarif`). Top up dan langganan tidak dicatat. Total bulan ini juga tampil di Home |
| **Team** | Status karyawan, model AI, job desk, Save & restart |
| **Settings** | Tema, kualitas kantor, kunci Gemini/ElevenLabs, lokasi folder |

Cari episode atau karyawan dengan **Ctrl+K**. Logo kubus berlapis di sidebar adalah tanda sementara sampai file logo final ada.

![Kantor Ricko 3D](kantor-3d/pratinjau-kantor.jpg)

Kantor virtual 3D buatan sendiri (Three.js), bergaya **kantor Jepang yang hangat**: oak, plester krem, tatami, linen, rotan, batu, sage dan matcha. Semua furnitur dan karakter adalah model 3D ringan yang dirakit langsung di kode, tanpa berkas aset, jadi halaman termuat seketika. Tidak lagi memakai Pixel Agents.

| Ruangan | Isi | Yang duduk |
|---|---|---|
| Owner Office | meja eksekutif, bufet berlampu, akuarium, pojok baca | Pak Ricko |
| Producer Office | meja producer + clapperboard, papan jadwal episode, meja teh rendah | Pak Asep |
| Screening Room | meja panjang, 14 kursi, layar besar bergambar diagram exploded view, panel akustik, papan nama UNLAYER | (saat rapat) |
| Matcha Bar | konter + rak teh, bangku bar, meja kafe | - |
| Edit Bay | meja kerja sesuai jabatan (naskah, multi-monitor, render tower, buku riset, tablet gambar + storyboard), panggung foto dengan softbox + kamera, Render Corner, Voice Booth | Kokom, Ujang, Joko, Neneng, Ayu |
| Lounge | tatami, kursi telur rotan, chabudai + zabuton | - |
| Game Room | kotatsu + TV, 2 mesin arcade, gachapon, biliar, foosball, bean bag | - |
| Dojo | treadmill, rak dumbel, bench, samsak, zabuton meditasi | - |
| Onsen | kolam air panas beruap bertepi batu, kapibara, bambu, momiji, pinus, lentera batu, taman kerikil | - |
| Mess | enam futon berwarna, satu per karyawan | (saat kuota habis) |

**Kamera.** Seret untuk menggeser, roda mouse untuk zoom, seret tombol kanan atau tombol **Q** / **E** untuk memutar, klik dua kali untuk kembali ke tampilan penuh. Tombol yang sama ada di kanan atas halaman Office.

**Yang terlihat.**

- **Status kerja** di atas kepala tiap karyawan dalam bahasa manusia (mis. *Reading Google Sheets*), diambil dari status asli sesi Claude Code. Karyawan yang menunggu izin Pak Ricko ditandai merah **Needs approval**.
- **Interkom:** pengirim berjalan ke rekan yang dituju, lalu muncul gelembung berisi ringkasan satu kalimat (mis. *Ujang → Kokom: Teh Kokom, minta aturan lembur...*). Percakapan lengkap tetap di Discord `#ruang-rapat`.
- **Rapat:** peserta berkumpul di Screening Room, pemimpin rapat di kepala meja.
- **Kuota** di kiri bawah sidebar: limit 5 jam dan mingguan beserta jam reset. Begitu kuota habis, semua karyawan berjalan ke futonnya di **Mess** dan tidur sampai kuota pulih (mereka memakai satu akun, jadi tidur dan bangun bersamaan).
- **Saat menganggur** karyawan sesekali ke Matcha Bar, berendam di onsen, main di ruang game, olahraga atau meditasi di dojo, lalu kembali ke mejanya.
- **Cahaya** mengikuti jam PC: pagi, siang, sore keemasan, malam dengan pendar lampu kertas dan lentera. Mencoba waktu lain: tambahkan `&waktu=malam` di alamat (atau `pagi` / `siang` / `sore`).

![Malam hari](kantor-3d/pratinjau-malam.jpg)

![Tidur di Mess saat kuota habis](kantor-3d/pratinjau-mess.jpg)

**Halaman Team.** Buka **Team** di sidebar, nama di deretan bawah halaman Office, atau klik karakternya. Potret karyawan di kiri (status, ENERGY = sisa kuota 5 jam, FOCUS = sisa ruang konteks), pengaturan di kanan:

- **AI MODEL**: pilih model tiap karyawan. Daftarnya otomatis: keluarga model (`Opus (latest)` selalu berarti Opus terbaru, dst.) ditambah model yang dikenal Claude Code di PC ini, jadi model baru dari Anthropic muncul sendiri.
- **JOB DESK**: daftar tugas tetap tambahan (di samping job description di `karyawan/<id>/CLAUDE.md`), dibacakan ke karyawan setiap sesinya dibuka.
- **Save** menyimpan saja; **Save & restart** juga membuka ulang karyawan itu kalau sedang menganggur. Pengaturan baru berlaku setelah karyawan dibuka ulang.

![Halaman Team](kantor-3d/pratinjau-staff.jpg)

Semua teks antarmuka berbahasa Inggris; isi obrolan karyawan apa adanya. Data tampilan (kuota, rapat, interkom, pilihan Staff) disimpan di `%USERPROFILE%\.kantor-ricko\`, di luar repo.

- Pasang / perbarui tampilan: `.\tools\pasang-kantor-3d.ps1 -MulaiUlang`
- Ubah denah atau furnitur: `kantor-3d/web/denah.js` (letak) dan `model.js` (bentuk), lalu `npm test` di `kantor-3d` (memastikan semua kursi, futon, dan tempat santai masih bisa didatangi).
- Ubah tampang karyawan: edit `kantor-3d/model/karyawan.py`, lalu jalankan `"C:\Program Files\Blender Foundation\Blender 5.3\blender.exe" --background --python kantor-3d\model\karyawan.py` (menulis ulang `web/tokoh.glb`). Di Blender yang terbuka: tab Scripting > Open > Run Script untuk melihat modelnya di adegan "Karyawan". Bagian tubuh harus tetap 6 objek `<id>_<bagian>` dengan titik asal di sendinya, supaya pose jalan/duduk/tidur tetap jalan.
- Mencoba tanpa menyentuh kantor asli: lihat kepala `kantor-3d/uji/kantor-tiruan.mjs`.
- Hanya karyawan di `tools/karyawan.json` dan Pak Ricko (sesi di folder repo ini) yang tampil.

## Unlayer

Rencana bisnis lengkap: `G:\My Drive\Kantor Ricko\03 Unlayer\UNLAYER - Master Plan v1.3.md` (bagian "Keputusan v1.3" berisi keputusan terbaru). Yang harus Pak Ricko kerjakan sendiri (akun media sosial, afiliasi, kunci API Gemini, channel Discord): [`unlayer/PANDUAN-PAK-RICKO.md`](unlayer/PANDUAN-PAK-RICKO.md).

**Alur satu episode** (ID `UNL-001`, `UNL-002`, …): `ide → riset → naskah → storyboard → produksi → qc → siap → tayang → evaluasi`. Pak Ricko hanya memegang tiga keputusan: **topik**, **storyboard**, dan **final** — masing-masing terikat ke versi (oke untuk v02 tidak berlaku untuk v03).

| Tahap | PIC | Hasil |
|---|---|---|
| Slate 5 ide + skor (Senin) | Pak Asep (+ riset Neneng) | episode baru di Task Control, minta oke topik |
| Cek fakta sebelum gambar | Neneng | `facts.md` |
| Naskah + beat, kartu produk | Kokom | `script.md`, `beats.csv` |
| Storyboard + previz | Ayu + Joko | `storyboard.md`, previz → oke storyboard |
| Suara narasi + subtitle | Ujang | `audio/narasi.wav`, `timing.json` |
| Scene 3D, render, rakit | Joko | `renders/UNL-NNN_vNN.mp4` |
| QC: setara video RAM (`unlayer/STANDAR.md`) | Neneng | `review.md` |
| Paket tayang → oke final → unggah 4 kanal | Pak Asep, Kokom, Ujang | `publish.md`, URL di Task Control |
| Metrik 24 jam & 7 hari, evaluasi | Neneng, Kokom | `metrics.csv` |

**Folder.** Satu folder per episode di `G:\My Drive\Kantor Ricko\03 Unlayer\Episode NNN - <Judul>\` (dibuat otomatis, berisi template dari `unlayer/template/` + `scene/`, `audio/`, `renders/`). File berat (frame render) di `D:\Unlayer\UNL-NNN\`.

**Task Control (web ERP).** Persetujuan yang menunggu Pak Ricko tampil paling atas di **Home**; episode, publishing, jadwal rutin, dan riwayat di **Production**. Angka merah di sidebar = jumlah hal yang butuh Pak Ricko. Datanya satu file SQLite: `%USERPROFILE%\.kantor-ricko\unlayer.db`.

Karyawan mencatat lewat terminal: `node tools/unlayer.mjs daftar | lihat | baru | tahap | minta-oke | putus | oke | tayang | metrik | catat | jadwal` (rincian di `karyawan/CLAUDE.md`, bagian Task Control).

**Penjaga & jadwal.** Pak Asep menjalankan `node tools/unlayer.mjs tunggu` di latar belakang sejak shift dimulai (pesan pertama otomatis dari `perintahAwal` di `tools/karyawan.json`). Penjaga membangunkannya saat Pak Ricko memutuskan sesuatu di web kantor (halaman Home) atau saat jadwal tiba (Slate ide Senin 09.05, Cek metrik harian 19.07, Rekap Jumat 16.07). Satu slot jadwal hanya dijalankan sekali walau kantor dibuka ulang; penjaga yang lebih baru otomatis menggantikan yang lama.

**Alat produksi.** `produksi/` — lihat [`produksi/README.md`](produksi/README.md): kit animasi (5 teknik khas Unlayer), render frame lewat Chrome headless, suara Gemini TTS, subtitle, rakit MP4 1080×1920 30 fps.

**Skill Unlayer** (`karyawan/.claude/skills/`, terbaca semua karyawan Claude maupun Antigravity): `unlayer-gaya-animasi` (Animation Style Skill), `unlayer-slate-ide` (80/20 niche & rubrik ide), `unlayer-naskah`, `unlayer-shortform-hooks` (hook 0–2 dtk, 25–35 dtk, seamless loop, sendability), `unlayer-growth-eval` (retensi, outlier, eksperimen & `PLAYBOOK-UNLAYER.md`), `unlayer-qc`, `unlayer-tayang`.

## Rapat & kerja bareng

Minta rapat lewat Pak Asep, misalnya di `#lobby`: `@Pak Asep rapat kickoff proyek X dengan Kokom dan Ujang`.

1. Pak Asep menentukan agenda dan peserta, lalu menjalankan `node tools/rapat.mjs mulai`. Karakter peserta berjalan ke **Screening Room** dan duduk di sana; Pak Asep di kepala meja.
2. Putaran pendapat dan tanggapan lewat interkom. Semuanya tampil di `#ruang-rapat`.
3. Notulen disimpan di `G:\My Drive\Kantor Ricko\03 Unlayer\Rapat\`, ringkasannya dikirim ke Discord, lalu `rapat.mjs selesai` mengembalikan semua ke mejanya. Kalau lupa ditutup, rapat berakhir sendiri setelah 60 menit.

Di luar rapat, karyawan saling menghubungi langsung (tanya data, serah terima, laporan QA) dan cukup mengabari Pak Asep. Aturannya ada di bagian "Kerja bareng" dan "Rapat" di `karyawan/CLAUDE.md`.

Mode rapat bisa juga dijalankan manual:
```powershell
node tools/rapat.mjs mulai --topik "Kickoff" --peserta pak-asep,kokom,ujang --menit 30
node tools/rapat.mjs status
node tools/rapat.mjs selesai
```

## Mengubah kantor lewat sesi cloud

Pekerjaan mengubah kode repo ini (script, aturan karyawan, Kantor 3D) bisa dikerjakan di **sesi cloud** Claude Code, supaya kuota Pro tetap untuk karyawan. Sesi cloud berjalan di komputer Anthropic dengan salinan repo dari GitHub, membaca `CLAUDE.md` di root repo, lalu mengirim hasilnya sebagai Pull Request.

1. Pastikan Claude GitHub App punya akses ke repo `rickzasyam/kantor-ricko` (github.com/settings/installations → Claude → Repository access).
2. Buka sesi baru dan pilih **Cloud** (aplikasi desktop), atau buka claude.ai/code. Pilih repo `kantor-ricko`, lalu tulis permintaannya.
3. Periksa Pull Request-nya di GitHub, lalu klik **Merge**.
4. Di PC kantor, klik ikon **Update Kantor**: perubahan diambil, Kantor 3D dipasang ulang kalau perlu, dan karyawan yang menganggur dibuka ulang supaya memakai aturan baru.

Yang tetap butuh PC ini (sesi lokal atau ikon desktop): menghidupkan/memeriksa karyawan, setup Discord, melihat Kantor 3D, dan urusan disk/RAM.

## Ingatan karyawan

Tiga lapis supaya karyawan tidak lupa:

1. **Job description** (`CLAUDE.md`) — dibaca setiap kali bekerja, tidak pernah hilang.
2. **Ingatan jangka panjang** (auto memory) — catatan yang ditulis karyawan sendiri, tersimpan di
   `Google Drive/Kantor Ricko/02 Karyawan/<Nama>/memori/` dan dimuat setiap sesi.
3. **Percakapan terakhir** — `mulai-kantor.ps1` otomatis melanjutkan percakapan terakhir (`--continue`),
   kecuali meja bersih jam 04.00 (`tools/meja-bersih.ps1`): karyawan yang menganggur mulai percakapan baru, dan hook
   SessionStart (`tools/jobdesk.mjs`) membacakan tugas terbukanya dari Task Control dan interkom 12 jam terakhir.
   Kalau percakapan sudah panjang (±170 ribu token), Claude Code merangkumnya otomatis (compact)
   supaya hemat kuota; hal penting dipertahankan sesuai bagian "Instruksi compact" di aturan kantor.

**Peta Obsidian.** `Google Drive/Kantor Ricko/` adalah vault Obsidian: ingatan karyawan (`02 Karyawan`) dan folder Unlayer
(`03 Unlayer`, termasuk catatan induk `UNL-NNN.md` per episode) ada di satu peta. Karyawan menautkan catatannya dengan
`[[UNL-002]]` dan nama rekan (`[[Neneng]]`, catatan `02 Karyawan/<Nama>/<Nama>.md`), sehingga graph view menunjukkan siapa
mengerjakan episode apa dan pelajaran apa yang lahir dari mana.

## Catatan

- Semua karyawan memakai **satu akun Claude Pro** — kuota dipakai bersama. Karyawan yang menunggu di-tag tidak memakai kuota.
- Enam karyawan yang bekerja bersamaan memakai banyak RAM. Kalau ditambah game atau aplikasi berat, RAM 16 GB habis dan Windows memakai disk C: sebagai memori tambahan (pagefile) sampai C: penuh. Akibatnya file gagal disimpan (`ENOSPC`) dan sebagian karyawan bisa mati. Sisakan ruang kosong di C: (idealnya 30 GB lebih), dan saat main game kecilkan kantor: `.\mulai-kantor.ps1 -Hanya pak-asep` atau tutup kantor dulu. Karyawan yang mati dihidupkan lagi lewat ikon **Buka Kantor**.
- Mode izin: **auto** — aksi aman berjalan tanpa bertanya, aksi berisiko diperiksa dulu. Karyawan yang terhenti karena kuota Pro habis menunggu lalu melanjutkan sendiri setelah kuota pulih (`autoContinueAtUsageLimit`, dipasang `mulai-kantor.ps1` di `~/.claude/settings.json`).
- *Background session* Claude Code (`claude --bg`) sudah diuji dan tidak dipakai: plugin Discord gagal menyala di proses cadangan daemon, hilang saat sesi dibangunkan ulang, dan sesi yang menganggur dimatikan setelah ±1 jam. Sebagai gantinya jendela terminal disembunyikan.
- Tidak bisa dijalankan di GitHub Actions / Vercel: karyawan butuh PC ini (login Claude, Google Drive `G:`, Kantor 3D lokal).
- Plugin Discord hanya aktif di sesi karyawan (`enabledPlugins` di `kantor-settings.json`); di sesi Claude Code lain dimatikan di `~/.claude/settings.json`. Kalau plugin itu gagal di sesi mana pun, Claude Code menandainya "perlu login" di `~/.claude/mcp-needs-auth-cache.json` dan semua sesi berikutnya melewatkannya — `mulai-kantor.ps1` menghapus tanda itu setiap membuka kantor.
- Script karyawan membuang variabel sesi Claude Code warisan (kalau kantor dibuka dari dalam sesi Claude Code lain), supaya karyawan tetap terdaftar di interkom.
- Channel Discord di [Claude Code Channels](https://code.claude.com/docs/en/channels) masih *research preview*.
