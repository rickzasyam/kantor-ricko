// Uji Task Control Unlayer: aturan di studio.mjs, CLI tools/unlayer.mjs, dan rute /api/studio.
// Semua memakai folder sementara (KANTOR_DIR / UNLAYER_DRIVE / UNLAYER_MEDIA). Jalankan: npm test.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { execFileSync, spawnSync } from 'node:child_process'

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'unlayer-uji-'))
const KANTOR = path.join(tmp, 'kantor'), DRIVE = path.join(tmp, 'drive'), MEDIA = path.join(tmp, 'media'), TEMPLAT = path.join(tmp, 'template')
Object.assign(process.env, { KANTOR_DIR: KANTOR, UNLAYER_DRIVE: DRIVE, UNLAYER_MEDIA: MEDIA, UNLAYER_TEMPLATE: TEMPLAT })
const S = await import('../studio.mjs')
const baruDb = () => S.buka(path.join(tmp, `db-${Math.random().toString(36).slice(2)}.db`))
const galat = (fn, pola) => assert.throws(fn, pola)

test('episode baru: id berurutan, folder + subfolder + template (tanpa menimpa), folder media', () => {
  fs.mkdirSync(path.join(TEMPLAT, 'sub'), { recursive: true })
  fs.writeFileSync(path.join(TEMPLAT, 'README.txt'), 'dari template')
  fs.writeFileSync(path.join(TEMPLAT, 'sub', 'a.txt'), 'a')
  const db = baruDb()
  const a = S.baru(db, { judul: 'Moka Pot', pic: 'pak-asep', tenggat: '2026-07-10', oleh: 'pak-asep' })
  assert.equal(a.id, 'UNL-001')
  assert.equal(a.folder, path.join(DRIVE, 'Episode 001 - Moka Pot'))
  for (const s of ['scene', 'audio', 'renders']) assert.ok(fs.statSync(path.join(a.folder, s)).isDirectory(), s)
  assert.equal(fs.readFileSync(path.join(a.folder, 'sub', 'a.txt'), 'utf8'), 'a')
  assert.ok(fs.statSync(path.join(MEDIA, 'UNL-001')).isDirectory())
  assert.match(fs.readFileSync(path.join(a.folder, 'UNL-001.md'), 'utf8'), /# UNL-001 · Moka Pot[\s\S]*\[\[UNL-001\]\]/)
  fs.writeFileSync(path.join(a.folder, 'UNL-001.md'), 'diubah')
  S.tulisCatatanInduk(a.folder, 'UNL-001', 'Moka Pot')   // catatan induk tidak ditimpa
  assert.equal(fs.readFileSync(path.join(a.folder, 'UNL-001.md'), 'utf8'), 'diubah')
  const b =S.baru(db, { judul: 'Kopi: Aeropress?', oleh: 'ricko' })
  assert.equal(b.id, 'UNL-002')
  assert.equal(path.basename(b.folder), 'Episode 002 - Kopi Aeropress')
  // template tidak menimpa file yang sudah ada
  fs.writeFileSync(path.join(a.folder, 'README.txt'), 'punyaku')
  fs.cpSync(TEMPLAT, a.folder, { recursive: true, force: false, errorOnExist: false })
  assert.equal(fs.readFileSync(path.join(a.folder, 'README.txt'), 'utf8'), 'punyaku')
  assert.equal(S.lihat(db, 'UNL-001').episode.tahap, 'ide')
  galat(() => S.baru(db, { judul: '  ' }), /Judul/)
  galat(() => S.baru(db, { judul: 'x', pic: 'siapa' }), /PIC/)
  galat(() => S.baru(db, { judul: 'x', tenggat: '10/07/2026' }), /Tenggat/)
  assert.equal(S.idEpisode('2'), 'UNL-002')
  db.close()
})

test('tugas terbuka karyawan untuk meja bersih: hanya episode aktif miliknya, dengan catatan terakhir', () => {
  const db = baruDb()
  const a = S.baru(db, { judul: 'Termos', pic: 'neneng', tenggat: '2026-12-20', oleh: 'pak-asep' })
  S.catat(db, a.id, 'facts.md v01 selesai', 'neneng')
  const b = S.baru(db, { judul: 'Batal', pic: 'neneng', oleh: 'pak-asep' })
  S.setTahap(db, b.id, 'batal', { oleh: 'pak-asep' })
  S.baru(db, { judul: 'Punya Kokom', pic: 'kokom', oleh: 'pak-asep' })
  const teks = S.tugasKaryawan(db, 'neneng')
  assert.match(teks, /UNL-001 Termos · tahap ide · tenggat 2026-12-20/)
  assert.match(teks, /facts\.md v01 selesai/)
  assert.doesNotMatch(teks, /Batal|Kokom/)
  assert.equal(S.tugasKaryawan(db, 'joko'), '')
  db.close()
})

test('persetujuan terikat versi, pindah tahap otomatis, permintaan baru mengganti yang lama', () => {
  const db = baruDb(), { id } = S.baru(db, { judul: 'Uji', oleh: 'ricko' })
  assert.equal(S.oke(db, id, 'topik'), null)
  S.mintaOke(db, id, 'topik', { versi: 'v01', oleh: 'pak-asep' })
  S.mintaOke(db, id, 'topik', { versi: 'v02', oleh: 'pak-asep' })
  assert.equal(db.prepare("SELECT status FROM persetujuan WHERE versi = 'v01'").get().status, 'diganti')
  galat(() => S.putus(db, id, 'topik', 'v01', 'setuju'), /Tidak ada permintaan/)     // versi lama sudah diganti
  galat(() => S.putus(db, id, 'storyboard', 'v02', 'setuju'), /Tidak ada permintaan/)  // gerbang lain
  galat(() => S.putus(db, id, 'topik', 'v02', 'mungkin'), /Keputusan/)
  assert.equal(S.putus(db, id, 'topik', 'v02', 'revisi', { catatan: 'Ganti sudut pandang' }), null)
  assert.equal(S.lihat(db, id).episode.tahap, 'ide', 'revisi tidak memindahkan tahap')
  assert.equal(S.oke(db, id, 'topik'), null)
  galat(() => S.putus(db, id, 'topik', 'v02', 'setuju'), /Tidak ada permintaan/)     // sudah diputus
  S.mintaOke(db, id, 'topik', { versi: 'v03' })
  assert.equal(S.putus(db, id, 'topik', 'v03', 'setuju'), 'riset')
  assert.equal(S.oke(db, id, 'topik'), 'v03')
  S.mintaOke(db, id, 'storyboard', { versi: 'v01' })
  assert.equal(S.putus(db, id, 'storyboard', 'v01', 'setuju'), 'produksi')
  S.mintaOke(db, id, 'final', { versi: 'v05', file: 'D:\\x.mp4' })
  assert.equal(S.oke(db, id, 'final'), null, 'menunggu = belum')
  assert.equal(S.putus(db, id, 'final', 'v05', 'setuju'), 'siap')
  S.mintaOke(db, id, 'final', { versi: 'v06' })
  assert.equal(S.oke(db, id, 'final'), null, 'permintaan terbaru yang menentukan')
  const lain = S.baru(db, { judul: 'Lain', oleh: 'ricko' }).id
  S.mintaOke(db, lain, 'topik', { versi: 'v01' })
  assert.equal(S.putus(db, lain, 'topik', 'v01', 'tolak'), 'batal')
  assert.equal(S.lihat(db, lain).episode.tahap, 'batal')
  assert.ok(S.lihat(db, id).log.length > 0)
  db.close()
})

test('oke final menutup permintaan lama yang masih menunggu, episode lain tidak tersentuh', () => {
  const db = baruDb(), { id } = S.baru(db, { judul: 'Basi', oleh: 'ricko' }), lain = S.baru(db, { judul: 'Lain', oleh: 'ricko' }).id
  S.mintaOke(db, id, 'storyboard', { versi: 'v03' }); S.mintaOke(db, lain, 'storyboard', { versi: 'v01' })
  S.mintaOke(db, id, 'final', { versi: 'v10' }); S.putus(db, id, 'final', 'v10', 'revisi')
  assert.equal(S.lihat(db, id).persetujuan.filter(p => p.status === 'menunggu').length, 1, 'revisi final tidak menutup apa-apa')
  S.mintaOke(db, id, 'final', { versi: 'v11' }); S.putus(db, id, 'final', 'v11', 'setuju')
  galat(() => S.putus(db, id, 'storyboard', 'v03', 'setuju'), /Tidak ada permintaan/)
  assert.equal(S.oke(db, id, 'final'), 'v11')
  assert.equal(S.lihat(db, id).episode.tahap, 'siap')
  assert.equal(S.lihat(db, lain).persetujuan[0].status, 'menunggu')
  db.close()
})

test('tayang ditolak sebelum gerbang final disetujui; metrik dan tahap divalidasi', () => {
  const db = baruDb(), { id } = S.baru(db, { judul: 'Tayang', oleh: 'ricko' })
  galat(() => S.setTayang(db, id, 'tiktok', { status: 'tayang' }), /belum disetujui/)
  galat(() => S.setTayang(db, id, 'tiktok', { status: 'dijadwalkan' }), /belum disetujui/)
  S.setTayang(db, id, 'tiktok', { status: 'belum' })                        // boleh
  galat(() => S.setTayang(db, id, 'tiktok', { status: 'aneh' }), /Status/)
  galat(() => S.setTayang(db, id, 'x', { status: 'belum' }), /Kanal/)
  S.mintaOke(db, id, 'final', { versi: 'v01' }); S.putus(db, id, 'final', 'v01', 'setuju')
  S.setTayang(db, id, 'youtube', { status: 'dijadwalkan' })
  S.setTayang(db, id, 'tiktok', { status: 'tayang', jenis: 'cuplikan', url: 'https://t.example/c' })
  assert.equal(S.lihat(db, id).episode.tahap, 'siap')                      // draf dan turunan belum memindahkan kartu
  galat(() => S.setTahap(db, id, 'tayang', { oleh: 'pak-asep' }), /belum punya postingan utama/)
  S.setTayang(db, id, 'tiktok', { status: 'tayang', url: 'https://t.example/1' })
  assert.equal(S.lihat(db, id).episode.tahap, 'tayang')                    // postingan utama tayang -> Published
  const t = S.lihat(db, id).tayang.find(x => x.kanal === 'tiktok' && x.jenis === 'utama')
  assert.deepEqual([t.status, t.url], ['tayang', 'https://t.example/1']); assert.ok(t.waktu)
  S.catatMetrik(db, id, 'tiktok', { tayangan: '1200', suka: '30' })
  assert.equal(db.prepare('SELECT tayangan, suka, komentar FROM metrik').get().tayangan, 1200)
  galat(() => S.catatMetrik(db, id, 'tiktok', { tayangan: '-1' }), /angka/)
  galat(() => S.catatMetrik(db, id, 'tiktok', {}), /minimal/)
  galat(() => S.setTahap(db, id, 'entah'), /Tahap/)
  S.setTahap(db, id, 'evaluasi', { versi: 'v07', pic: 'neneng', catatan: 'selesai' })
  S.setTahap(db, id, 'tayang'); S.setTahap(db, id, 'evaluasi')              // sudah ada postingannya: boleh kembali
  assert.deepEqual([S.lihat(db, id).episode.tahap, S.lihat(db, id).episode.pic], ['evaluasi', 'neneng'])
  db.close()
})

test('angka yang belum tercatat tidak dijumlahkan sebagai nol', async () => {
  const { jumlahAda } = await import('../web/erp/angka.js')
  assert.equal(jumlahAda([{ klik: null }, {}], 'klik'), null)
  assert.equal(jumlahAda([], 'klik'), null)
  assert.equal(jumlahAda([{ klik: 0 }, { klik: null }], 'klik'), 0)
  assert.equal(jumlahAda([{ klik: 2 }, { klik: null }, { klik: 3 }], 'klik'), 5)
})

test('episode siap terkunci: karyawan tidak bisa membongkarnya tanpa kutipan izin Pak Ricko', () => {
  const db = baruDb(), { id } = S.baru(db, { judul: 'RAM', oleh: 'ricko' })
  S.setTahap(db, id, 'siap', { versi: 'v03', oleh: 'pak-asep' })
  for (const t of ['naskah', 'qc', 'batal']) galat(() => S.setTahap(db, id, t, { versi: 'v04', oleh: 'pak-asep' }), /terkunci/)
  galat(() => S.setTahap(db, id, 'naskah', { izin: '  ', oleh: 'pak-asep' }), /terkunci/)
  assert.deepEqual([S.lihat(db, id).episode.tahap, S.lihat(db, id).episode.versi], ['siap', 'v03'])
  S.setTahap(db, id, 'siap', { versi: 'v03', oleh: 'pak-asep' })            // tetap di siap boleh
  S.setTahap(db, id, 'naskah', { izin: 'tolong ganti pembukanya', oleh: 'pak-asep' })
  assert.match(S.lihat(db, id).log.at(-1).pesan, /Izin Pak Ricko: tolong ganti pembukanya/)
  S.setTahap(db, id, 'siap', { oleh: 'pak-asep' }); S.setTahap(db, id, 'produksi', { oleh: 'ricko' })
  db.close()
})

test('strategi follower: postingan turunan per kanal, hook, metrik per postingan, follower akun', () => {
  const db = baruDb(), { id } = S.baru(db, { judul: 'Turunan', oleh: 'ricko' })
  S.mintaOke(db, id, 'final', { versi: 'v01' }); S.putus(db, id, 'final', 'v01', 'setuju')
  S.setTayang(db, id, 'tiktok', { status: 'tayang', url: 'https://t.example/utama', hook: 'A' })
  S.setTayang(db, id, 'tiktok', { status: 'tayang', jenis: 'cuplikan', url: 'https://t.example/cuplikan' })
  S.setTayang(db, id, 'instagram', { status: 'tayang', jenis: 'carousel', url: 'https://i.example/c' })
  galat(() => S.setTayang(db, id, 'tiktok', { status: 'tayang', jenis: 'carousel' }), /hanya untuk Instagram/)
  galat(() => S.setTayang(db, id, 'tiktok', { status: 'tayang', jenis: 'aneh' }), /Jenis postingan/)
  S.setTayang(db, id, 'tiktok', { status: 'tayang', url: 'https://t.example/utama2' })   // tanpa --hook: hook lama tetap
  const t = S.lihat(db, id).tayang
  assert.deepEqual(t.map(x => [x.kanal, x.jenis]), [['instagram', 'carousel'], ['tiktok', 'utama'], ['tiktok', 'cuplikan']])
  assert.deepEqual([t[1].url, t[1].hook], ['https://t.example/utama2', 'A'])
  S.catatMetrik(db, id, 'tiktok', { tayangan: '2000', follower: '12' })
  S.catatMetrik(db, id, 'tiktok', { jenis: 'cuplikan', tayangan: '900', follower: '3' })
  assert.deepEqual(S.ringkasan(db).metrik.map(m => [m.jenis, m.tayangan, m.follower]), [['cuplikan', 900, 3], ['utama', 2000, 12]])
  S.catatFollower(db, 'tiktok', 150)
  galat(() => S.catatFollower(db, 'tiktok', -1), /bilangan bulat/)
  galat(() => S.catatFollower(db, 'x', 5), /Kanal/)
  const r = S.ringkasan(db)
  assert.deepEqual([r.follower.map(f => [f.kanal, f.jumlah]), r.targetFollower.tiktok], [[['tiktok', 150]], 600])
  db.close()
})

test('DB lama (tayang berkunci episode+kanal) dipindah tanpa kehilangan data', async () => {
  const { DatabaseSync } = await import('node:sqlite')
  const file = path.join(tmp, 'lama.db'), lama = new DatabaseSync(file)
  lama.exec(`CREATE TABLE tayang(episode TEXT NOT NULL, kanal TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'belum', url TEXT NOT NULL DEFAULT '',
      waktu TEXT NOT NULL DEFAULT '', catatan TEXT NOT NULL DEFAULT '', PRIMARY KEY(episode, kanal));
    CREATE TABLE metrik(id INTEGER PRIMARY KEY AUTOINCREMENT, episode TEXT NOT NULL, kanal TEXT NOT NULL, diambil TEXT NOT NULL,
      tayangan INTEGER, suka INTEGER, komentar INTEGER, bagikan INTEGER, simpan INTEGER, klik INTEGER, komisi REAL);
    INSERT INTO tayang VALUES ('UNL-001','tiktok','tayang','https://t.example/x','2026-12-13T18:39:00Z','manual');
    INSERT INTO metrik(episode, kanal, diambil, tayangan) VALUES ('UNL-001','tiktok','2026-12-14T00:00:00Z', 77);`)
  lama.close()
  const db = S.buka(file)
  assert.deepEqual(db.prepare('SELECT episode, kanal, jenis, status, url, catatan, hook FROM tayang').all().map(x => ({ ...x })),
    [{ episode: 'UNL-001', kanal: 'tiktok', jenis: 'utama', status: 'tayang', url: 'https://t.example/x', catatan: 'manual', hook: '' }])
  assert.deepEqual({ ...db.prepare('SELECT jenis, tayangan, follower FROM metrik').get() }, { jenis: 'utama', tayangan: 77, follower: null })
  assert.ok(['caption', 'berkas', 'durasi', 'diunggah'].every(k => db.prepare('PRAGMA table_info(tayang)').all().some(c => c.name === k)), 'kolom Ready to post ditambahkan')
  db.close()
  S.buka(file).close()   // dibuka ulang: tidak dipindah dua kali
})

test('Ready to post: draf menyimpan caption/berkas/durasi, video TikTok dicocokkan otomatis, durasi MP4 terbaca', () => {
  const db = baruDb(), { id } = S.baru(db, { judul: 'Langit', oleh: 'ricko' })
  S.mintaOke(db, id, 'final', { versi: 'v01' }); S.putus(db, id, 'final', 'v01', 'setuju')
  S.setTayang(db, id, 'tiktok', { status: 'dijadwalkan', caption: 'Bongkar #1: Kenapa langit biru?\nBaris dua', berkas: 'G:\\x\\UNL_v01.mp4', durasi: 48.5 })
  S.setTayang(db, id, 'tiktok', { status: 'dijadwalkan', jenis: 'cuplikan', caption: 'Cuplikan langit', durasi: 20.4 })
  const utama = S.drafTiktok(db).find(t => t.jenis === 'utama')
  assert.deepEqual([utama.caption, utama.berkas, utama.durasi], ['Bongkar #1: Kenapa langit biru?\nBaris dua', 'G:\\x\\UNL_v01.mp4', 48.5])
  assert.ok(Date.parse(utama.diunggah) > Date.now() - 60e3)
  galat(() => S.setTayang(db, id, 'tiktok', { status: 'belum', durasi: 'lama' }), /Durasi/)
  const t = Math.floor(Date.now() / 1000), url = n => `https://www.tiktok.com/@u/video/${n}?utm_x=1`
  const video = [
    { id: '9001', title: 'Bongkar #1: Kenapa langit biru? Baris dua', create_time: t - 86400, share_url: url(9001), duration: 48 },   // sebelum draf dikirim
    { id: '9002', title: 'BONGKAR #1 — kenapa langit biru?? baris dua #sains', create_time: t, share_url: url(9002), duration: 48 },
    { id: '9003', title: 'cuplikan langit!!', create_time: t, share_url: url(9003), duration: 35 },                              // durasi jauh beda
  ]
  assert.equal(S.catatTiktokDitemukan(db, video), 1)
  const r = S.lihat(db, id).tayang
  const u = r.find(x => x.jenis === 'utama'), c = r.find(x => x.jenis === 'cuplikan')
  assert.deepEqual([u.status, u.url, u.caption.slice(0, 10), u.durasi], ['tayang', 'https://www.tiktok.com/@u/video/9002', 'Bongkar #1', 48.5])
  assert.equal(c.status, 'dijadwalkan')
  assert.equal(S.catatTiktokDitemukan(db, video), 0, 'video yang sudah tercatat tidak dipakai lagi')
  // data lama tanpa caption: hanya lewat durasi, dan hanya kalau calonnya tepat satu
  const lama = { episode: id, jenis: 'fakta', caption: '', durasi: 15, diunggah: '' }
  const v15 = n => ({ id: n, title: 'x', create_time: t, share_url: url(n), duration: 15 })
  assert.equal(S.cocokkanTiktok([lama], [v15('1')]).length, 1)
  assert.equal(S.cocokkanTiktok([lama], [v15('1'), v15('2')]).length, 0)
  // durasi MP4 dari kotak mvhd (versi 0): timescale 1000, durasi 48500
  const mvhd = Buffer.alloc(100); mvhd.writeUInt32BE(1000, 12); mvhd.writeUInt32BE(48500, 16)
  const kotak = (nama, isi) => { const k = Buffer.alloc(8); k.writeUInt32BE(8 + isi.length, 0); k.write(nama, 4, 'latin1'); return Buffer.concat([k, isi]) }
  const mp4 = path.join(tmp, 'kecil.mp4'), bukan = path.join(tmp, 'bukan.mp4')
  fs.writeFileSync(mp4, Buffer.concat([kotak('ftyp', Buffer.alloc(8)), kotak('moov', kotak('mvhd', mvhd))]))
  fs.writeFileSync(bukan, Buffer.from('bukan video sama sekali'))
  assert.equal(S.durasiMp4(mp4), 48.5)
  assert.equal(S.durasiMp4(bukan), null)
})

test('nomor tayang publik: urut menurut tayang (bukan UNL), sekali per episode, caption bernomor, DB lama diisi', async () => {
  const db = baruDb(), ep = j => { const { id } = S.baru(db, { judul: j, oleh: 'ricko' }); S.mintaOke(db, id, 'final', { versi: 'v01' }); S.putus(db, id, 'final', 'v01', 'setuju'); return id }
  const a = ep('A'), b = ep('B'), c = ep('C')
  assert.equal(S.nomorTayang(db, c), 1)   // belum ada yang tayang: calon #1, belum disimpan
  S.setTayang(db, c, 'youtube', { status: 'dijadwalkan', url: 'https://y.example/c' })
  S.setTayang(db, c, 'tiktok', { status: 'tayang' })   // kanal kedua: nomor tetap
  S.setTayang(db, b, 'tiktok', { status: 'tayang', jenis: 'cuplikan' })   // turunan tidak memberi nomor
  S.setTayang(db, a, 'instagram', { status: 'tayang' })
  const nomor = id => S.lihat(db, id).episode.nomor
  assert.deepEqual([nomor(c), nomor(a), nomor(b)], [1, 2, null])
  assert.equal(S.nomorTayang(db, b), 3)
  assert.equal(S.captionBernomor('Kenapa moka pot bisa?', 3), 'Bongkar #3: Kenapa moka pot bisa?')
  assert.equal(S.captionBernomor('Bongkar #13: salah nomor', 3), 'Bongkar #3: salah nomor')
  db.close()

  const { DatabaseSync } = await import('node:sqlite')
  const file = path.join(tmp, 'tanpa-nomor.db'), lama = new DatabaseSync(file)
  lama.exec(`CREATE TABLE episode(id TEXT PRIMARY KEY, judul TEXT NOT NULL, topik TEXT NOT NULL DEFAULT '', tahap TEXT NOT NULL DEFAULT 'ide',
      pic TEXT NOT NULL DEFAULT '', versi TEXT NOT NULL DEFAULT '', tenggat TEXT NOT NULL DEFAULT '', folder TEXT NOT NULL DEFAULT '',
      catatan TEXT NOT NULL DEFAULT '', dibuat TEXT NOT NULL, diubah TEXT NOT NULL);
    CREATE TABLE tayang(episode TEXT NOT NULL, kanal TEXT NOT NULL, jenis TEXT NOT NULL DEFAULT 'utama', status TEXT NOT NULL DEFAULT 'belum', url TEXT NOT NULL DEFAULT '',
      waktu TEXT NOT NULL DEFAULT '', catatan TEXT NOT NULL DEFAULT '', hook TEXT NOT NULL DEFAULT '', PRIMARY KEY(episode, kanal, jenis));
    INSERT INTO episode(id, judul, dibuat, diubah) VALUES ('UNL-001','Moka','x','x'), ('UNL-004','LPG','x','x'), ('UNL-007','Air fryer','x','x');
    INSERT INTO tayang(episode, kanal, status, waktu) VALUES ('UNL-007','tiktok','tayang','2026-12-01T00:00:00Z'), ('UNL-001','tiktok','tayang','2026-12-13T00:00:00Z'), ('UNL-001','youtube','tayang','2026-11-30T00:00:00Z');`)
  lama.close()
  const db2 = S.buka(file)
  assert.deepEqual(db2.prepare('SELECT id, nomor FROM episode ORDER BY id').all().map(x => [x.id, x.nomor]), [['UNL-001', 1], ['UNL-004', null], ['UNL-007', 2]])
  db2.close()
})

test('jadwal: tiap slot (tanggal lokal + jam) dikeluarkan sekali, hari dicocokkan, slot lama tidak dikejar', () => {
  const db = baruDb()
  const senin = S.tambahJadwal(db, { karyawan: 'pak-asep', nama: 'Slate', hari: '1', jam: '09:05', perintah: 'susun ide' })
  S.tambahJadwal(db, { karyawan: 'neneng', nama: 'Metrik', hari: '', jam: '19:07', perintah: 'catat metrik' })
  galat(() => S.tambahJadwal(db, { karyawan: 'neneng', nama: 'x', jam: '25:00', perintah: 'y' }), /Jam/)
  galat(() => S.tambahJadwal(db, { karyawan: 'neneng', nama: 'x', hari: '8', jam: '10:00', perintah: 'y' }), /Hari/)
  const Senin = (j, m) => new Date(2026, 6, 6, j, m)     // 6 Juli 2026 = Senin
  assert.deepEqual(S.kabarBaru(db, Senin(9, 4)), [])
  const a = S.kabarBaru(db, Senin(9, 5))
  assert.equal(a.length, 1); assert.match(a[0], /Tugas terjadwal untuk Pak Asep \(Slate\): susun ide/)
  assert.deepEqual(S.kabarBaru(db, Senin(9, 6)), [], 'slot yang sama tidak diulang')
  assert.equal(S.kabarBaru(db, Senin(20, 0)).length, 1, 'metrik harian hari itu')
  assert.deepEqual(S.kabarBaru(db, new Date(2026, 6, 7, 10, 0)), [], 'Selasa: Slate bukan hari Senin, metrik belum jam 19:07')
  assert.equal(S.kabarBaru(db, new Date(2026, 6, 7, 19, 30)).length, 1, 'metrik Selasa')
  assert.equal(S.kabarBaru(db, new Date(2026, 6, 13, 9, 10)).length, 1, 'Senin depan = slot baru')
  S.aktifkanJadwal(db, senin, false)
  assert.deepEqual(S.kabarBaru(db, new Date(2026, 6, 20, 9, 10)), [], 'jadwal mati')
  galat(() => S.aktifkanJadwal(db, 99, true), /tidak ada/)
  S.hapusJadwal(db, senin)
  assert.equal(S.daftarJadwal(db).length, 1)
  db.close()
})

test('pelayan: kabar keputusan sekali saja, yang terbaru menang, siap diulang', async () => {
  const file = path.join(tmp, 'pelayan.db'), a = S.buka(file), b = S.buka(file), c = S.buka(file)
  const { id } = S.baru(a, { judul: 'Pelayan', oleh: 'ricko' })
  // pelayan A menunggu tanpa kabar, lalu B menggantikannya: A keluar diam-diam
  const pa = S.tunggu(a, { jedaMs: 15 })
  await new Promise(r => setTimeout(r, 60))
  const pb = S.tunggu(b, { jedaMs: 15 })
  assert.equal(await pa, null)
  S.mintaOke(c, id, 'topik', { versi: 'v01', oleh: 'pak-asep' })
  S.putus(c, id, 'topik', 'v01', 'setuju', { catatan: 'Mantap', oleh: 'ricko' })
  const teks = await pb
  assert.match(teks, /^KABAR TASK CONTROL\n- Keputusan Pak Ricko: UNL-001 topik v01 = SETUJU\. Catatan: Mantap\n/)
  assert.match(teks, /tunggu$/)
  assert.ok(S.kabarTerakhir().endsWith(teks + '\n'), 'salinan kabar tersimpan kalau keluaran penjaga hilang')
  assert.deepEqual(S.kabarBaru(c, new Date(2026, 6, 6, 3, 0)), [], 'keputusan tidak dikabarkan dua kali')
  assert.equal(c.prepare('SELECT dikabarkan FROM persetujuan').get().dikabarkan, 1)
  // pelayan yatim tidak menandai apa pun: keputusan baru tetap utuh untuk pelayan terbaru
  const yatim = S.tunggu(a, { jedaMs: 15 }), terbaru = S.tunggu(b, { jedaMs: 15 })
  assert.equal(await yatim, null)
  S.mintaOke(c, id, 'storyboard', { versi: 'v01' }); S.putus(c, id, 'storyboard', 'v01', 'revisi', { catatan: 'Perbaiki shot 3' })
  assert.match(await terbaru, /storyboard v01 = REVISI\. Catatan: Perbaiki shot 3/)
  // batas waktu
  assert.match(await S.tunggu(c, { maksJam: 0, jedaMs: 5 }), /^Tidak ada kabar baru/)
  for (const d of [a, b, c]) d.close()
})

test('siapkan: idempotent, jadwal bawaan sekali, UNL-001 hanya kalau foldernya ada', () => {
  const db = baruDb(), drive = process.env.UNLAYER_DRIVE
  process.env.UNLAYER_DRIVE = path.join(tmp, 'drive-siapkan')    // folder Moka Pot dari uji lain tidak boleh ikut
  assert.deepEqual(S.siapkan(db), ['3 jadwal bawaan dipasang'])
  assert.deepEqual(S.siapkan(db), [])
  assert.equal(S.daftarJadwal(db).length, 3)
  const moka = path.join(process.env.UNLAYER_DRIVE, 'Episode 001 - Moka Pot')
  fs.mkdirSync(moka, { recursive: true })
  assert.deepEqual(S.siapkan(db), ['UNL-001 Moka Pot didaftarkan'])
  const e = S.lihat(db, 'UNL-001').episode
  assert.deepEqual([e.tahap, e.pic, e.versi, e.folder], ['qc', 'pak-asep', 'v04', moka])
  assert.deepEqual(S.siapkan(db), [])
  process.env.UNLAYER_DRIVE = drive
  db.close()
})

test('CLI: perintah utama, kode keluar, dan pelaku dari nama folder', () => {
  const env = { ...process.env, KANTOR_DIR: path.join(tmp, 'kantor-cli'), UNLAYER_DRIVE: path.join(tmp, 'drive-cli') }
  const cli = path.resolve(import.meta.dirname, '..', '..', 'tools', 'unlayer.mjs')
  const jalan = (argumen, cwd) => spawnSync(process.execPath, [cli, ...argumen], { env, encoding: 'utf8', cwd })
  assert.match(jalan(['siapkan']).stdout, /3 jadwal/)
  const baru = jalan(['baru', '--judul', 'Uji CLI', '--topik', 'satu baris', '--pic', 'ujang', '--tenggat', '2026-08-01'])
  assert.equal(baru.status, 0); assert.match(baru.stdout, /^UNL-001\nFolder: .*Episode 001 - Uji CLI/)
  assert.match(jalan(['daftar']).stdout, /UNL-001\s+Uji CLI\s+ide\s+ujang/)
  assert.equal(jalan(['oke', 'UNL-001', 'topik']).stdout.trim(), 'BELUM')
  assert.equal(jalan(['oke', 'UNL-001', 'topik']).status, 1)
  const dirAyu = path.resolve(import.meta.dirname, '..', '..', 'karyawan', 'ayu')
  const tanpaKartu = jalan(['minta-oke', 'UNL-001', 'topik', '--versi', 'v01'], dirAyu)
  assert.equal(tanpaKartu.status, 1); assert.match(tanpaKartu.stderr, /Kartu keputusan.*ringkas-topik-v01\.md/)
  fs.writeFileSync(path.join(baru.stdout.split('\n')[1].slice('Folder: '.length), 'ringkas-topik-v01.md'), '# Kartu\n')
  assert.equal(jalan(['minta-oke', 'UNL-001', 'topik', '--versi', 'v01', '--file', 'D:\\a.pdf'], dirAyu).status, 0)
  assert.match(jalan(['lihat', 'UNL-001']).stdout, /diminta ayu/, 'pelaku = nama folder karyawan')
  // oke storyboard: selain kartu, wajib papan referensi (referensi.md + 5 foto), putaran model, dan lembar banding
  const folder = baru.stdout.split('\n')[1].slice('Folder: '.length)
  fs.writeFileSync(path.join(folder, 'ringkas-storyboard-v01.md'), '# Kartu\n')
  const tanpaRef = jalan(['minta-oke', 'UNL-001', 'storyboard', '--versi', 'v01'], dirAyu)
  assert.equal(tanpaRef.status, 1); assert.match(tanpaRef.stderr, /Papan referensi[\s\S]*referensi\.md[\s\S]*baru 0[\s\S]*model-vNN/)
  fs.mkdirSync(path.join(folder, 'referensi'))
  fs.writeFileSync(path.join(folder, 'referensi', 'referensi.md'), '# Ref\n')
  for (let i = 1; i <= 5; i++) fs.writeFileSync(path.join(folder, 'referensi', `foto-${i}.jpg`), '')
  assert.match(jalan(['minta-oke', 'UNL-001', 'storyboard', '--versi', 'v01'], dirAyu).stderr, /model-vNN/)
  fs.writeFileSync(path.join(folder, 'renders', 'model-v01.png'), '')
  assert.match(jalan(['minta-oke', 'UNL-001', 'storyboard', '--versi', 'v01'], dirAyu).stderr, /banding-<previz>\.jpg[\s\S]*banding\.mjs/)
  fs.writeFileSync(path.join(folder, 'renders', 'banding-previz-v01.jpg'), '')
  assert.equal(jalan(['minta-oke', 'UNL-001', 'storyboard', '--versi', 'v01'], dirAyu).status, 0)
  assert.match(jalan(['putus', 'UNL-001', 'topik', '--versi', 'v09', 'setuju']).stderr, /Gagal/)
  assert.equal(jalan(['putus', 'UNL-001', 'topik', '--versi', 'v01', 'setuju', '--catatan', 'oke']).status, 0)
  const o = jalan(['oke', 'UNL-001', 'topik']); assert.equal(o.stdout.trim(), 'v01'); assert.equal(o.status, 0)
  assert.equal(jalan(['tayang', 'UNL-001', 'tiktok', '--status', 'tayang']).status, 1)
  assert.equal(jalan(['catat', 'UNL-001', 'halo', 'dunia']).status, 0)
  assert.match(jalan(['lihat', 'UNL-001']).stdout, /ricko: halo dunia/)
  assert.equal(jalan(['jadwal', 'tambah', '--karyawan', 'kokom', '--nama', 'Cek', '--hari', '1,5', '--jam', '08:30', '--perintah', 'x']).status, 0)
  assert.match(jalan(['jadwal']).stdout, /kokom\s+Cek\s+Sen,Jum\s+08:30/)
  assert.equal(jalan(['jadwal', 'aktif', '4', 'tidak']).status, 0)
  for (const salah of [[], ['xx'], ['baru'], ['tahap', 'UNL-001'], ['jadwal', 'hapus']]) {
    const r = jalan(salah); assert.equal(r.status, 2, salah.join(' ')); assert.match(r.stderr + r.stdout, /Pemakaian/)
  }
})

test('server: rute /api/studio wajib token, memvalidasi, menyiarkan perubahan dari proses lain, dan DB rusak tidak mengganggu kantor', async () => {
  const dirServer = path.join(tmp, 'kantor-server')
  process.env.KANTOR_DIR = dirServer
  const db = S.buka()
  const { id } = S.baru(db, { judul: 'Server', pic: 'joko', oleh: 'ricko' })
  S.mintaOke(db, id, 'storyboard', { versi: 'v02', file: 'G:\\sb.pdf', oleh: 'ayu' })
  S.siapkan(db)
  const { mulaiServer } = await import('../server.mjs')
  const s = await mulaiServer({ port: 0 })
  try {
    const dasar = `http://127.0.0.1:${s.port}`, kunci = { Authorization: 'Bearer ' + s.token }
    const pos = (jalur, isi) => fetch(dasar + jalur, { method: 'POST', headers: { ...kunci, 'Content-Type': 'application/json' }, body: JSON.stringify(isi) })
    assert.equal((await fetch(dasar + '/api/studio')).status, 401)
    assert.equal((await pos('/api/studio/putus', {})).status, 400)
    const r = await (await fetch(dasar + '/api/studio', { headers: kunci })).json()
    assert.equal(r.menunggu, 1); assert.equal(r.tahap[0].id, 'ide'); assert.equal(r.tahap.at(-1).id, 'batal')
    assert.deepEqual([r.persetujuan[0].episode, r.persetujuan[0].judul, r.persetujuan[0].file], [id, 'Server', 'G:\\sb.pdf'])
    assert.equal(r.jadwal.length, 3); assert.ok(r.log.length >= 2)

    assert.equal((await pos('/api/studio/putus', { episode: id, gerbang: 'storyboard', versi: 'v02', keputusan: 'boleh' })).status, 400)
    assert.equal((await pos('/api/studio/putus', { episode: 'bukan', gerbang: 'storyboard', versi: 'v02', keputusan: 'setuju' })).status, 400)
    assert.equal((await pos('/api/studio/putus', { episode: id, gerbang: 'storyboard', versi: 'v09', keputusan: 'setuju' })).status, 409, 'versi tidak cocok')

    const res = await fetch(`${dasar}/api/events?token=${s.token}`), baca = res.body.getReader()
    let teks = ''
    const tunggu = async pola => { const batas = Date.now() + 6000; while (!pola.test(teks) && Date.now() < batas) teks += new TextDecoder().decode((await baca.read()).value); assert.match(teks, pola) }
    await tunggu(/event: state/)
    await new Promise(r => setTimeout(r, 1700))               // server mencatat data_version awal dulu
    S.catat(db, id, 'dari proses lain', 'joko')               // koneksi lain = seperti CLI karyawan
    await tunggu(/event: studio\ndata: .*dari proses lain/)

    assert.equal((await pos('/api/studio/putus', { episode: id, gerbang: 'storyboard', versi: 'v02', keputusan: 'setuju', catatan: 'Bagus' })).status, 200)
    assert.equal(S.oke(db, id, 'storyboard'), 'v02')
    assert.equal(S.lihat(db, id).episode.tahap, 'produksi')
    assert.equal(S.lihat(db, id).log.at(-1).oleh, 'ricko')
    assert.equal((await pos('/api/studio/jadwal/1', { aktif: false })).status, 200)
    assert.equal((await pos('/api/studio/jadwal/1', { aktif: 'ya' })).status, 400)
    assert.equal((await pos('/api/studio/jadwal/999', { aktif: true })).status, 404)
    assert.equal(S.daftarJadwal(db)[0].aktif, 0)
    // tombol Done di Home: link harus milik kanalnya, dan episode harus sudah oke final
    assert.equal((await pos('/api/studio/tayang', { episode: id, kanal: 'instagram', jenis: 'carousel', url: 'https://contoh.com/p/1' })).status, 400)
    assert.equal((await pos('/api/studio/tayang', { episode: id, kanal: 'instagram', jenis: 'carousel', url: 'bukan link' })).status, 400)
    assert.equal((await pos('/api/studio/tayang', { episode: id, kanal: 'instagram', jenis: 'carousel', url: 'https://www.instagram.com/p/abc/' })).status, 409)
    assert.ok('cekTiktok' in (await (await fetch(dasar + '/api/studio', { headers: kunci })).json()))
    await baca.cancel()
  } finally { await s.tutup(); db.close() }

  // DB tidak bisa dibuka (unlayer.db berupa folder): Studio 503, kantor tetap hidup
  const rusak = path.join(tmp, 'kantor-rusak')
  fs.mkdirSync(path.join(rusak, 'unlayer.db'), { recursive: true })
  process.env.KANTOR_DIR = rusak
  const { mulaiServer: mulai2 } = await import('../server.mjs')
  const s2 = await mulai2({ port: 0 })
  try {
    const kunci = { Authorization: 'Bearer ' + s2.token }
    assert.equal((await fetch(`http://127.0.0.1:${s2.port}/api/studio`, { headers: kunci })).status, 503)
    assert.equal((await fetch(`http://127.0.0.1:${s2.port}/api/state`, { headers: kunci })).status, 200)
  } finally { await s2.tutup() }
})

test('biaya API: token per episode, tarif menghitung ulang perkiraan, episode dari path, tabel lama, CLI', () => {
  const db = baruDb(), { id } = S.baru(db, { judul: 'Biaya', oleh: 'ricko' })
  const pakai = S.catatBiaya(db, { layanan: 'Gemini', model: 'tts-x', episode: id, tokenMasuk: 1000, tokenKeluar: 50000, oleh: 'ujang' })
  S.catatBiaya(db, { layanan: 'elevenlabs', rupiah: '12.500', keterangan: 'SFX', tanggal: '2026-12-01' })
  galat(() => S.catatBiaya(db, { layanan: 'gemini' }), /--token-masuk/)
  galat(() => S.catatBiaya(db, { layanan: 'gemini', rupiah: -5 }), />= 0/)
  let b = S.daftarBiaya(db)
  assert.equal(b.find(x => x.layanan === 'elevenlabs').nilai, 12500)
  assert.equal(b.find(x => x.id === pakai).nilai, null)      // tarif belum ada
  S.aturTarif(db, 'tts-x', { masuk: 10000, keluar: 200000 })
  b = S.daftarBiaya(db)
  assert.equal(b.find(x => x.id === pakai).nilai, 10 + 10000)   // 1rb token x Rp10rb/jt + 50rb x Rp200rb/jt
  assert.equal(b.find(x => x.id === pakai).perkiraan, 1)
  assert.equal(S.episodeDariPath(db, 'D:\\Unlayer\\UNL-001\\scene\\beats.csv'), id)
  assert.equal(S.episodeDariPath(db, path.join(DRIVE, 'Episode 001 - Biaya', 'beats.csv')), id)
  assert.equal(S.episodeDariPath(db, 'D:\\Unlayer\\UNL-099\\beats.csv'), '')
  assert.equal(S.ringkasan(db).biaya.length, 2)
  S.hapusBiaya(db, pakai)
  assert.equal(S.daftarBiaya(db).length, 1)

  // tabel bentuk sebelumnya (pembayaran saja, tanpa kolom token): dibangun ulang, barisnya tetap
  const file = path.join(tmp, 'biaya-lama.db'), lama = S.buka(file)
  lama.exec(`DROP TABLE biaya; CREATE TABLE biaya(id INTEGER PRIMARY KEY AUTOINCREMENT, waktu TEXT NOT NULL, layanan TEXT NOT NULL, episode TEXT NOT NULL DEFAULT '',
    rupiah REAL NOT NULL, keterangan TEXT NOT NULL DEFAULT '', oleh TEXT NOT NULL DEFAULT '');
    INSERT INTO biaya(waktu, layanan, rupiah) VALUES ('2026-12-14T00:00:00Z', 'gemini', 5000);`)
  lama.close()
  const baru = S.buka(file)
  assert.deepEqual(S.daftarBiaya(baru).map(x => [x.layanan, x.nilai]), [['gemini', 5000]])
  S.catatBiaya(baru, { layanan: 'gemini', model: 'm', tokenKeluar: 10 })
  baru.close()

  const env = { ...process.env, KANTOR_DIR: path.join(tmp, 'kantor-biaya') }
  const jalan = (...a) => spawnSync(process.execPath, [path.join(import.meta.dirname, '..', '..', 'tools', 'unlayer.mjs'), 'biaya', ...a], { encoding: 'utf8', env })
  assert.equal(jalan('catat', '--layanan', 'gemini', '--model', 'm', '--token-keluar', '2000000').status, 0)
  let r = jalan()
  assert.equal(r.status, 0, r.stderr)
  assert.match(r.stdout, /Belum ada tarif untuk: m/)
  jalan('tarif', 'm', '--masuk', '0', '--keluar', '100000')
  assert.match(jalan().stdout, /2\.000\.000 token, ±Rp 200\.000/)
})

test('perlu diperiksa: hanya satu sesi boleh mengirim perintah terbit; yang tak kunjung jelas dikabarkan sekali per percobaan', () => {
  const db = baruDb(), { id } = S.baru(db, { judul: 'Periksa', oleh: 'ricko' })
  galat(() => S.setTayang(db, id, 'instagram', { status: 'periksa' }), /belum disetujui/)
  S.mintaOke(db, id, 'final', { versi: 'v01' }); S.putus(db, id, 'final', 'v01', 'setuju', { oleh: 'ricko' })
  const nanti = menit => new Date(Date.now() + menit * 60e3), kabar = menit => S.kabarBaru(db, nanti(menit)).filter(b => /unggahan/.test(b))
  db.exec('UPDATE jadwal SET aktif = 0')
  S.setTayang(db, id, 'instagram', { status: 'periksa' })
  galat(() => S.setTayang(db, id, 'instagram', { status: 'periksa' }), /sudah terkirim/)      // sesi kedua kalah
  S.setTayang(db, id, 'youtube', { status: 'tayang', url: 'https://y.example/1' })
  galat(() => S.setTayang(db, id, 'youtube', { status: 'periksa' }), /sudah terkirim/)
  assert.deepEqual(kabar(5), [], 'mungkin masih berjalan')
  assert.match(kabar(21)[0], new RegExp(`Ujang.*${id} instagram`))
  assert.deepEqual(kabar(22), [], 'sekali saja')
  S.setTayang(db, id, 'instagram', { status: 'gagal' })
  S.setTayang(db, id, 'instagram', { status: 'periksa' })                                     // dicek, lalu diulang
  db.prepare("UPDATE tayang SET diunggah = ? WHERE kanal = 'instagram'").run(nanti(1).toISOString())
  assert.equal(kabar(22).length, 1, 'percobaan baru dikabarkan lagi')
  db.close()
})

test('hitungan kanal: hanya postingan utama yang tayang', async () => {
  const { kanalTayang } = await import('../web/erp/angka.js')
  const t = (kanal, status, jenis = 'utama', episode = 'UNL-001') => ({ episode, kanal, jenis, status })
  assert.equal(kanalTayang([t('tiktok', 'tayang'), t('instagram', 'periksa'), t('youtube', 'tayang'), t('facebook', 'tayang', 'cuplikan'), t('facebook', 'tayang', 'utama', 'UNL-002')], 'UNL-001'), 2)
})

test('kunci unggah: sesi kedua ditolak selama kunci dipegang, kunci basi dibuka sendiri', () => {
  const lepas = S.kunciUnggah('UNL-900', 'instagram', 'carousel')
  assert.equal(typeof lepas, 'function')
  assert.equal(S.kunciUnggah('UNL-900', 'instagram', 'carousel'), null)           // dobel ditolak
  assert.equal(typeof S.kunciUnggah('UNL-900', 'instagram', 'fakta'), 'function')  // jenis lain bebas
  assert.equal(typeof S.kunciUnggah('UNL-900', 'instagram', 'carousel', -1), 'function') // umurMaks lewat = basi
  lepas()
  const lagi = S.kunciUnggah('UNL-900', 'instagram', 'carousel')
  assert.equal(typeof lagi, 'function'); lagi()
})
