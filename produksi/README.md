# Produksi Unlayer

Alat untuk membuat video "How It Works" vertikal (1080x1920, 30 fps, 9:16). Benda dirakit dari bentuk
dasar dengan three.js. Tidak ada video generatif: setiap frame dirender Chrome headless, lalu dirakit
dengan FFmpeg.

| Siapa | Bagian |
|---|---|
| Joko | adegan (`scene\adegan.js`) dengan `kit\` |
| Ujang | suara, subtitle, perakitan |

## Isi folder

| Path | Isi |
|---|---|
| `kit\` | modul adegan (ES module, dimuat di Chrome): panggung, bahan, bentuk, karakter & tangan (`karakter.js`), 5 teknik, kamera, label |
| `render.mjs` | adegan → frame JPG (`00000.jpg` ...); bisa dilanjutkan kalau terhenti |
| `suara.mjs` | `beats.csv` → narasi Gemini TTS + `audio\timing.json` (waktu terukur) |
| `subtitle.mjs` | `timing.json` → `narasi.srt` + `narasi.ass` (kata menyala satu per satu, kata `sorot` kuning) |
| `cek-adegan.mjs` | periksa adegan **sebelum** render (±30 dtk): kedipan, loncatan, label yang tidak hilang, narasi terpotong |
| `pindai-frame.mjs` | pindai **semua** frame setelah render (folder JPG atau MP4): frame yang berbeda sendiri + gambar bukti |
| `aset.mjs` | gudang aset: cari, ambil, dan catat kredit model jadi, tekstur foto, HDRI (Poly Haven, NVIDIA SimReady, Google Scanned Objects, Sketchfab) |
| `kit\aset.js` | `muatModel`, `pasangHdri`, `bahanTekstur` untuk memakai isi gudang di adegan |
| `contoh-aset\` | contoh adegan teras malam dari isi gudang |
| `banding.mjs` | video kita di atas video standar RAM (`03 Unlayer\Acuan Unlayer\`) dan video Hasyaapp (`03 Unlayer\Acuan Hasyaapp\`) pada posisi waktu yang sama → `banding-<nama>.jpg`; wajib sebelum `minta-oke storyboard`. Contoh tambahan ikut kalau diminta: `--acuan ram,rumput` (atau `gerhana`, `motor`). `--lawan <versi terbaik.mp4>` menjajarkan dua versi sebelum mengganti yang lama |
| `papan-cerita.mjs` | video previz/preview → satu gambar berderet ala komik (panel bernomor) untuk kartu keputusan Pak Ricko (`ringkas-<gerbang>-vNN.png`) |
| `rakit.mjs` | frame + narasi + musik/SFX + subtitle → `UNL-NNN_vNN.mp4` |
| `sfx.mjs` | cari bank Foley SFX CC0 (`D:\Unlayer\aset\sfx\`, 355 berkas) & susun trek `sfx.wav` tersinkron waktu |
| `templat\` | titik awal episode baru (`scene\adegan.js`, `scene\beats.csv`) |
| `contoh\` | klip uji panci presto (memakai kelima teknik) |
| `contoh-adegan\` | kode adegan RAM (versi panjang), rumput, dan jalan berlubang, untuk dipelajari |
| `lib\` | pembaca CSV dan WAV |
| `uji\` | uji otomatis: `node --test produksi/uji/` |

Yang dibutuhkan:
- Node dan FFmpeg (`ffmpeg`, `ffprobe`) di PATH, serta Google Chrome.
- `kantor-3d\node_modules\three`: `npm ci` di `kantor-3d` sudah memasangnya. three hanya disajikan dari sana.

## Kunci Gemini (sekali saja, oleh Pak Ricko)
1. Buka https://aistudio.google.com/apikey lalu klik **Create API key**.
2. Simpan kuncinya (satu baris) di `%USERPROFILE%\.kantor-ricko\gemini-key.txt`.

Kunci tidak pernah masuk repo dan tidak pernah dicetak. Env `GEMINI_API_KEY` juga dipakai kalau diisi.

Tanpa kunci, `suara.mjs` berhenti dengan pesan cara membuatnya, tetapi video tetap bisa dirakit tanpa narasi.

## Tempat file
| Apa | Di mana |
|---|---|
| Dokumen episode | `G:\My Drive\Kantor Ricko\03 Unlayer\Episode NNN - <Judul>\` |
| ├ `scene\` | `adegan.js`, `beats.csv` (ditulis Joko) |
| ├ `audio\` | `beats\B01.wav`..., `narasi.wav`, `timing.json`, `narasi.srt`, `narasi.ass` (dibuat alat) |
| └ `renders\` | `UNL-NNN_v01.mp4`, `_v02`, ... |
| Frame (besar) | `D:\Unlayer\UNL-NNN\frames-720` dan `frames-1080`, **jangan di C: atau Drive** |

## Episode baru
1. Salin `produksi\templat\` menjadi `G:\My Drive\Kantor Ricko\03 Unlayer\Episode 002 - Kulkas\`.
2. Isi `scene\beats.csv`, satu baris per ketukan narasi.
   - Header: `id,teks,arahan,kamera,teknik,label,sfx,klaim,sorot`.
   - `sorot` (boleh kosong): 1-3 kata dari `teks`, dipisah spasi, yang tampil kuning di subtitle. Diubah kapan saja; cukup jalankan `subtitle.mjs` lagi, suara tidak perlu dibuat ulang.
   - `teks` dibacakan apa adanya. `arahan` = gaya bicara untuk TTS. Kolom lain untuk sutradara dan QC.
3. Tulis `scene\adegan.js`, dimulai dari templat. Waktu gerak diambil dari ketukan: `k('B03').mulai`.
   - Jangan pakai angka detik mati, supaya gerak tetap pas setelah suara dibuat ulang.
4. Jalankan perintah di bawah, dari root repo.

## Urutan perintah (PowerShell, dari root repo)
```powershell
$EP = "G:\My Drive\Kantor Ricko\03 Unlayer\Episode 002 - Kulkas"

# 1. Suara: satu rekaman utuh (suara Puck) dibagi per ketukan + narasi.wav + timing.json. Naskah yang tidak berubah tidak diminta ulang.
node produksi\suara.mjs "$EP"                     # pilihan: --gaya "..." --ulang; cadangan: --per-ketukan

# 2. Pratinjau interaktif (penggeser waktu + putar). Ini mencetak alamat; buka di Chrome. Tambah &aman=1 untuk garis zona aman.
node produksi\render.mjs "$EP\scene" --pratinjau

# 3. Render pratinjau 720 lalu rakit untuk dicek
node produksi\render.mjs "$EP\scene" --lebar 720 --sampel 8 --keluar D:\Unlayer\UNL-002\frames-720
node produksi\cek-adegan.mjs "$EP\scene"                 # sebelum render; ulangi setiap adegan.js berubah
node produksi\subtitle.mjs "$EP\audio"
node produksi\rakit.mjs "$EP" --frames D:\Unlayer\UNL-002\frames-720 --kode UNL-002

# 4. Final 1080 (render boleh dihentikan dan dijalankan lagi: frame yang sudah ada dilewati)
node produksi\render.mjs "$EP\scene" --lebar 1080 --sampel 24 --keluar D:\Unlayer\UNL-002\frames-1080
node produksi\rakit.mjs "$EP" --frames D:\Unlayer\UNL-002\frames-1080 --kode UNL-002 --musik "$EP\audio\musik.mp3"
```

Suara dibuat lebih dulu karena `timing.json` menentukan kapan setiap gerak terjadi. Sebelum suara ada,
adegan memakai durasi cadangan di `ketukan(timing, {...})`. Samakan `durasi` di `adegan.js` dengan
`durasi` di `timing.json` (bisa ditambah sedikit ekor).

`rakit.mjs` selalu mengeluarkan:
- Video: 1080x1920, 30 fps, H.264 High, yuv420p, BT.709, faststart.
- Audio: AAC 48 kHz, sekitar -14 LUFS (loudnorm dua lintasan).

Pilihan `rakit.mjs`:
- `--musik` diulang kalau pendek, dan diredam otomatis saat narasi bicara.
- `--sfx` adalah satu file sepanjang video yang sudah ditata waktunya; **tidak** diredam narasi (hanya `--musik` yang diredam), jadi SFX yang jatuh bersama suara tetap terdengar.
- `--tanpa-subtitle` tidak membakar subtitle.
- `--versi N` memaksa nomor versi.

Di akhir, `rakit.mjs` memeriksa hasilnya dengan ffprobe dan menulis OK/X per syarat.

Setelah render (pratinjau maupun final), pindai semua frame:
```powershell
node produksi\pindai-frame.mjs D:\Unlayer\UNL-002\frames-1080      # atau langsung file MP4-nya
```
Setiap frame tercurigai dilihat di `kejanggalan.jpg` (sebelum | frame | sesudah). Wajar: gerak kamera sangat cepat,
partikel kecil. Cacat: benda hitam atau hilang sesaat, benda tertinggal satu frame.

## Subtitle
Potongan pendek (maks 2 baris) di pita zona aman. Di dalam potongan, kata menyala satu per satu mengikuti ucapan
(karaoke): kata yang belum diucap putih tembus, yang sudah diucap putih penuh, kata `sorot` kuning. Waktu kata
diperkirakan dari jumlah suku kata di dalam rentang ketukan yang terukur. Jadi tulis angka dan singkatan dalam
bentuk ucapnya ("seratus dua puluh", bukan "120") supaya perkiraannya pas.

## Gudang aset (model jadi, tekstur, HDRI)
Dunia dan benda pendukung tidak dirakit dari kotak: ambil model jadi berlisensi, sama dengan sumber kitabedah.id.
Gudang ada di `D:\Unlayer\aset\` (env `UNLAYER_ASET`), kreditnya di `kredit.json` gudang.

| Sumber | Isi | Lisensi |
|---|---|---|
| `polyhaven` / `tekstur` / `hdri` | model, tekstur foto 2k (warna, normal, kekasaran), HDRI 2k | CC0 |
| `simready` | 2.595 model NVIDIA (dapur, alat, bengkel, mobil per bagian, gudang) | CC BY 4.0 |
| `gso` | 1.031 pindaian Google (barang rumah tangga, mainan, sepatu) | CC BY 4.0 |
| `sketchfab` | model unduhan gratis; hanya CC0 / CC BY, NonCommercial dan NoDerivs ditolak | CC0 / CC BY |

```powershell
node produksi\aset.mjs cari motor scooter --sumber sketchfab     # kata bahasa Inggris; hasil bernomor + lembar gambar mini
node produksi\aset.mjs ambil sketchfab:057405f6dd1247ab88dc8e26ee9da462 tekstur:asphalt_02 hdri:kloppenheim_07_puresky
node produksi\aset.mjs kredit "<episode>\scene"                 # kredit.md + terbit di halaman Credits situs
```
Buka lembar gambar mininya sebelum memilih: nama menipu ("Scooter" bisa skuter tendang). Di adegan:
```js
import { muatModel, pasangHdri, bahanTekstur } from 'kit/aset.js';
await pasangHdri(S, 'hdri/kloppenheim_07_puresky-2k.hdr', { latar: true, intensitas: 0.6 });   // cahaya + langit
const aspal = await bahanTekstur('tekstur/asphalt_02', { ulang: [8, 6] });                     // ulang sesuai ukuran bidang
const motor = await muatModel('sketchfab/<uid>/scene.gltf', { tinggi: 1.1 });                   // titik nol tengah bawah, meter
```
SimReady dan Google sudah berukuran meter; model Sketchfab sering tidak, jadi beri `tinggi` atau `lebar`.
Kunci Sketchfab ada di `~\.kantor-ricko\rahasia\sketchfab-token.txt` (jangan dibaca ke log). CDN Sketchfab ke PC kantor
lambat (pernah ~25 KB/dtk), jadi alat memilih arsip yang lebih kecil dan menunggu sampai 20 menit per file.

## Bagian rumit dari sculta (tanpa Blender)
Joko punya tool MCP `sculta` (modeler 3D ringan, versi dikunci `sculta-3d@0.4.6` di `karyawan\joko\.mcp.json`).
Untuk bagian yang sulit dirakit dari bentuk dasar (lubang, ulir, sirip, potongan boolean), buat di sculta, ekspor ke
`scene\nama.glb`, lalu muat di `bangun`:
```js
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
const bagian = (await new GLTFLoader().loadAsync('/adegan/nama.glb')).scene;
bagian.traverse((o) => { if (o.isMesh) o.material = bajaSikat(); });   // pakai bahan kit supaya serasi
benda.add(bagian);
```
Bahan dari sculta diganti bahan kit supaya pencahayaan seragam. File `.glb` ikut tersimpan di folder `scene\`.
- Akhiri kode sculta dengan `| smooth(angle=35) | unwrap()` sebelum ekspor. Tanpa `unwrap` (UV), bahan bertekstur
  (`bajaSikat`, `aluminium`) tampil putih menyala. Bahan polos (`bajaPoles`, `kuningan`, `plastik*`, `karet`) aman tanpa UV.
- Satuan sculta meter; skala bagian ke ukuran benda lain di adegan (`bagian.scale.setScalar(...)`).

## Pratinjau vs final
| | Pratinjau | Final |
|---|---|---|
| `--lebar` | 720 (atau 360 untuk cek gerak cepat) | 1080 |
| `--sampel` | 6-8 (360: 2) | 16-24 |
| Kecepatan (RTX 3070) | 720/16: ±20 frame/dtk; 360/2: ±70 frame/dtk | 1080/24: ±6,4 frame/dtk (klip 20 dtk ≈ 1,5 menit) |

`--sampel` = jumlah render per frame yang dirata-rata. Hasilnya: tepi halus, motion blur, kedalaman ruang
(DOF), bayangan lembut. Lebar harus kelipatan 9.

Kalau GPU tidak terpakai, render jatuh ke SwiftShader (CPU), sekitar 300x lebih lambat (0,15 frame/dtk di
360/4). Akhir log menyebut `GPU` atau `SwiftShader`.

## API kit
Adegan mengekspor `{ judul, durasi, render?, async bangun(S, { timing }) }`. `bangun` mengembalikan
`{ update(t), overlay(ctx, t, W, H) }`. `S` berisi `THREE`, `scene`, `camera`, `W`, `H`, dan lainnya
(`kit/panggung.js`, `RENDER_BAKU`). Semua gerak harus fungsi murni dari `t`, supaya setiap frame bisa
dirender sendiri-sendiri.

**Dasar**
- `waktu.js`:
  - Kurva: `segmen(t, a, b, kurva.halus)`, `selubung(t, masuk, keluar)`.
  - Keyframe: `trek(keys)` (berhenti di tiap key) dan `jalur(keys)` (mengalir melewati key).
  - Ketukan: `ketukan(timing, cadangan)`.
  - Acak tetap: `acak`, `hash`, `derau`.
- `studio.js`:
  - `panggungGelap(S, { pusat, skala, daya, sudutKunci })`: **bawaan gaya "seperti foto"** (`unlayer/STANDAR.md` bagian 5). Latar hitam, garis cahaya di tepi benda, satu lampu miring. `daya` 1 untuk logam dan plastik mengilap, sekitar 3 untuk benda gelap atau basah.
  - `pasangStudio(S, { pusat })`: latar cyclorama, lampu kunci/tepi/isi, pantulan lingkungan.
  - `.redup(k)` menggelapkan latar, misalnya saat X-ray.
- `bahan.js`:
  - Logam: `bajaSikat`, `bajaPoles`, `aluminium`, `kuningan`.
  - Lain: `karet`, `plastikMatte(warna)`, `plastikMengilap(warna)`, `kaca`, `air`, `pijar(warna, kuat)`.
- `bentuk.js`:
  - `lathe([[r, y, fillet], ...])`: benda putar dengan sudut membulat.
  - `kotakBulat(w, h, d, r)`, `juring(r1, r2, a0, a1, y0, tebal)`.
  - `pasang(induk, geo, bahan, pos, nama)`.
- `kamera.js`:
  - `jalurKamera([[t, pos, sasaran, fov], ...])`, `orbit({...})`.
  - `rangkaianShot([{ mulai, kamera }])`: potong keras antar shot.
  - `getarKamera(k, t, { mulai, durasi, kuat })`: getaran mikro deterministik untuk bobot fisik benturan (stempel, mesin brebet, katup).
  - `terapkan(S.camera, k, { bukaan })`.
- `label.js` (selalu di dalam zona aman: 14% atas dan 22% bawah dihindari):
  - `label(ctx, S, { teks, jangkar, di, ke: [x, y], t, masuk, keluar })`. `kotak: false` = teks putih dan garis tipis tanpa kartu; `ket` = baris kecil kuning di bawahnya (sumber, "ilustrasi").
  - `judul(ctx, S, { baris, aksenBaris, t, masuk, keluar })`.
  - `meter(ctx, S, { x, y, baris: [{ nama, nilai, teks }] })`.
  - `kartuCek(ctx, S, { x, y, judul, item: [{ teks, status: 'ok'|'gagal'|'tunggu', masuk? }], t, masuk, keluar })`: kartu checklist/status hidup ala dokumenter.
- `karakter.js` (beserta hitungan murni di `karakter-pose.js` — `buatKarakter` hanya untuk **Jalur 3** cerita karakter; `buatTanganHalus` untuk semua jalur):
  - `buatKarakter({ peran, rambut, warnaKulit, wajah, ekspresi, pose, tinggi })`: figurin matte editorial berambut simpel & ringan (tinggi baku 1,70 m, sol menapak `y = 0`, menghadap `+Z`).
    - `peran`: `'warga'`, `'karyawan'`, `'petinggi-voc'`, `'prajurit-voc'`, `'montir'`, `'pengendara'`, `'ibu'`.
    - `rambut`: `'pendek'`, `'klimis'`, `'ikal'`, `'bob'`, `'kuncir'`, `'hijab'`, `'wig-voc'` (dan `'botak'` hanya bila cerita meminta).
    - `wajah`: bawaan **`'minimal'`** (mata titik kecil, garis hidung tipis, alis dinamis & mulut emotikon sederhana); opsi `'editorial'` (polos terpahat) untuk siluet latar.
    - `ekspresi`: `'netral'`, `'senyum'`, `'bingung'`, `'lemas'`, `'kaget'`, `'serius'` — otomatis mengikuti pose (`poseKarakter`), atau diatur manual lewat `aturEkspresi(kar, nama)` / `kar.setEkspresi(nama)`.
    - Titik tempel properti: `kar.peganganKanan` & `kar.peganganKiri` (otomatis menjaga benda tegak saat diulurkan).
  - `poseKarakter(kar, nama, t, opsi)` & `transisiPose(kar, poseA, poseB, u, t)`: 13 preset pose deterministik (`diam`, `jalan`, `antre`, `bingung`, `lemas`, `menyerahkan`, `menerima`, `tap-kartu`, `menunjuk`, `stempel`, `kaget`, `berkendara`, `duduk`).
  - `buatTanganHalus({ sisi, warnaKulit, warnaLengan, pose, skala })` & `aturJari(tangan, pose, intensitas)`: rig tangan close-up 5 jari 2 ruas + manset kain + `tangan.pegangan` (`buka`, `santai`, `genggam`, `cubit`, `tunjuk`, `semprot`).

**Lima teknik**
1. **PBR fotoreal**: bahan dari `bahan.js` dan `panggungGelap`. Tone mapping, bloom, vinyet, dan grain diatur `RENDER_BAKU` (bisa ditimpa lewat `render: {...}` di adegan).
2. **X-ray**: `const x = buatXray(cangkang, { warna })`, lalu `x.atur(p)` dengan `p` 0..1.
   - Cangkang memudar jadi hantu fresnel; isi tetap padat.
   - Buat **sebelum** `buatPotong`. Jangan tumpuk waktunya dengan potongan.
3. **Exploded view**: `const b = buatMeledak([{ objek, arah, jarak, urutan, putar }], { jeda, lama })`, lalu `b.atur(t, tBuka, tTutup)`.
   - Bagian lepas berurutan di sumbu rakitnya, tahan, lalu dipasang kembali dengan urutan terbalik.
4. **Cutaway**: `const p = buatPotong(akar, { bidang: [{ normal, d }], warnaTepi })`.
   - Atur dengan `p.setelD(i, d)`, `p.tepi(k)`, lalu `p.perbarui()` setiap frame.
   - Muka potong padat dan diwarnai. Warna khusus per mesh: `mesh.userData.warnaPotong`.
   - Bentuk harus tertutup dan tidak saling tumpang.
5. **Mekanisme**:
   - Aliran butir di kurva: `aliran(kurva, { jumlah, kecepatan })`.
   - Partikel bebas: `partikel({ posisi(i, t, o) })`.
   - Uap: `uap({ asal, arah, hidup, ukuran, alfa })`.
   - Api kompor: `api({...})`. Pendar panas: `cahayaPanas(bahan, warna)`.

`contoh\adegan.js` memakai semuanya dan menjadi contoh terlengkap.

## Klip contoh (presto, 19,5 dtk, tanpa suara)
Subtitle diberi tanda `[CONTOH]`. SFX-nya sintetis.

```powershell
node produksi\render.mjs produksi\contoh --lebar 720 --sampel 16 --keluar D:\Unlayer\contoh\frames-720
node produksi\contoh\rakit-contoh.mjs          # -> D:\Unlayer\contoh\UNL-000_vNN.mp4
```

## Contoh kode adegan (RAM, rumput, dan jalan)
RAM di sini versi panjang (68 dtk) dengan benda dan gaya yang sama. Video standarnya tetap `standar-ram.mp4` (31,6 dtk).
`jalan` (6 dtk) = contoh topik bukan teknologi yang dibuat seperti foto: batu pindaian, air bening, basah yang gelap mengilap, butiran hanyut pengganti panah.
`board.json` (RAM dan rumput) berisi waktu dan judul tiap adegan. Rumput dan jalan butuh aset CC0 dari gudang (sekali saja). Folder ini hanya untuk dipelajari: salin ke folder episode dulu sebelum mengubah apa pun, dan jangan mengutip harga atau klaim di layarnya.

```powershell
node produksi\aset.mjs ambil hdri:university_workshop hdri:golf_course_sunrise tekstur:grass_ground
node produksi\aset.mjs ambil polyhaven:moon_rock_02 polyhaven:moon_rock_03 polyhaven:moon_rock_06 polyhaven:moon_rock_07 tekstur:asphalt_04 tekstur:bicolour_gravel tekstur:excavated_soil_wall
node produksi\render.mjs produksi\contoh-adegan\ram\scene --lebar 540 --sampel 6 --dari 1000 --sampai 1000 --keluar D:\Unlayer\contoh\ram
node produksi\render.mjs produksi\contoh-adegan\jalan\scene --lebar 540 --sampel 12 --dari 84 --sampai 84 --keluar D:\Unlayer\contoh\jalan
```

`cek-adegan` melaporkan kedipan di RAM (detik 3,93 dan 11,73): itu lampu server yang memang berkelap-kelip di dekat potongan gambar.

## Uji
`node --test produksi/uji/` menguji (selain di bawah ini: hitungan `cek-adegan`, `pindai-frame`, dan subtitle karaoke):
- easing, garis waktu, dan ketukan;
- preset peran, rambut, pose karakter, transisi pose, dan pose jari (`karakter-pose.js`);
- getaran mikro kamera (`getarKamera`) dan penyusunan bank Foley SFX CC0 (`sfx.mjs`);
- CSV dan WAV;
- susunan `timing.json`;
- pemotongan subtitle;
- permintaan TTS terhadap server Gemini tiruan (env/parameter `GEMINI_API_BASE`, tanpa internet);
- susunan perintah ffmpeg.
