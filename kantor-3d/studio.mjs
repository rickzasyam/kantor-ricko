// Task Control Unlayer: database produksi + semua aturannya, dipakai bersama oleh server Kantor 3D
// (panel Studio) dan CLI karyawan (tools/unlayer.mjs). Satu-satunya tempat aturan bisnis, supaya
// server dan CLI tidak pernah berbeda pendapat.
//
// DB: <dirKantor>/unlayer.db (SQLite lewat node:sqlite, mode WAL supaya server dan beberapa
// karyawan bisa menulis bersamaan). Dokumen: env UNLAYER_DRIVE, media berat: env UNLAYER_MEDIA.
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import crypto from 'node:crypto'
import { fileURLToPath } from 'node:url'

// node:sqlite masih "experimental" dan mencetak peringatan; hanya peringatan itu yang dibungkam.
const emitAsli = process.emitWarning
process.emitWarning = (w, ...a) => /SQLite/i.test(String(w?.message ?? w)) ? undefined : emitAsli.call(process, w, ...a)
const { DatabaseSync } = await import('node:sqlite')
process.emitWarning = emitAsli

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

export const dirKantor = () => process.env.KANTOR_DIR ?? path.join(os.homedir(), '.kantor-ricko')

// Kunci unggah lintas proses: berkas dibuat eksklusif ('wx'); mengembalikan fungsi pelepas, atau null kalau sudah dipegang sesi lain.
// shortcut: kunci macet dianggap basi setelah umurMaks lalu dibuka sendiri; dua sesi yang membuka kunci basi di detik yang sama bisa lolos bersamaan.
export function kunciUnggah(id, kanal, jenis, umurMaks = 15 * 60e3) {
  const dir = path.join(dirKantor(), 'kunci'), file = path.join(dir, `unggah-${id}-${kanal}-${jenis}.lock`)
  fs.mkdirSync(dir, { recursive: true })
  for (let i = 0; i < 2; i++) {
    try { fs.closeSync(fs.openSync(file, 'wx')); return () => fs.rmSync(file, { force: true }) } catch (x) {
      if (x.code !== 'EEXIST') throw x
      try { if (Date.now() - fs.statSync(file).mtimeMs > umurMaks) fs.rmSync(file, { force: true }); else return null } catch { /* hilang di antara cek: coba lagi */ }
    }
  }
  return null
}
export const dirDrive = () => process.env.UNLAYER_DRIVE ?? 'G:\\My Drive\\Kantor Ricko\\03 Unlayer'
export const dirMedia = () => process.env.UNLAYER_MEDIA ?? 'D:\\Unlayer'
export const roster = () => { try { return JSON.parse(fs.readFileSync(path.join(ROOT, 'tools', 'karyawan.json'), 'utf8')) } catch { return [] } }

export const TAHAP = [['ide', 'Idea'], ['riset', 'Research'], ['naskah', 'Script'], ['storyboard', 'Storyboard'], ['produksi', 'Production'],
  ['qc', 'QC'], ['siap', 'Ready to post'], ['tayang', 'Published'], ['evaluasi', 'Evaluation'], ['batal', 'Cancelled']].map(([id, label]) => ({ id, label }))
export const GERBANG = ['topik', 'storyboard', 'final']
export const KEPUTUSAN = ['setuju', 'revisi', 'tolak']
export const KANAL = ['tiktok', 'instagram', 'youtube', 'facebook']
export const STATUS_TAYANG = ['belum', 'dijadwalkan', 'tayang', 'gagal']
// Strategi follower (14 Des 2026): satu episode dipecah jadi beberapa postingan; carousel hanya Instagram.
export const JENIS_POSTING = ['utama', 'cuplikan', 'fakta', 'carousel']
export const TARGET_FOLLOWER = { tiktok: 600, instagram: 1000 }
// gerbang+keputusan -> tahap baru (revisi tidak memindahkan apa-apa)
const PINDAH = { 'topik/setuju': 'riset', 'topik/tolak': 'batal', 'storyboard/setuju': 'produksi', 'final/setuju': 'siap' }

const SKEMA = `
CREATE TABLE IF NOT EXISTS episode(id TEXT PRIMARY KEY, judul TEXT NOT NULL, topik TEXT NOT NULL DEFAULT '', tahap TEXT NOT NULL DEFAULT 'ide',
  pic TEXT NOT NULL DEFAULT '', versi TEXT NOT NULL DEFAULT '', tenggat TEXT NOT NULL DEFAULT '', folder TEXT NOT NULL DEFAULT '',
  catatan TEXT NOT NULL DEFAULT '', dibuat TEXT NOT NULL, diubah TEXT NOT NULL, nomor INTEGER);
CREATE UNIQUE INDEX IF NOT EXISTS episode_nomor ON episode(nomor);
CREATE TABLE IF NOT EXISTS persetujuan(id INTEGER PRIMARY KEY AUTOINCREMENT, episode TEXT NOT NULL, gerbang TEXT NOT NULL, versi TEXT NOT NULL,
  file TEXT NOT NULL DEFAULT '', status TEXT NOT NULL DEFAULT 'menunggu', catatan TEXT NOT NULL DEFAULT '', diminta_oleh TEXT NOT NULL DEFAULT '',
  diminta TEXT NOT NULL, diputus_oleh TEXT NOT NULL DEFAULT '', diputus TEXT NOT NULL DEFAULT '', catatan_putus TEXT NOT NULL DEFAULT '',
  dikabarkan INTEGER NOT NULL DEFAULT 0);
CREATE INDEX IF NOT EXISTS ix_persetujuan ON persetujuan(episode, gerbang, id);
CREATE TABLE IF NOT EXISTS tayang(episode TEXT NOT NULL, kanal TEXT NOT NULL, jenis TEXT NOT NULL DEFAULT 'utama', status TEXT NOT NULL DEFAULT 'belum', url TEXT NOT NULL DEFAULT '',
  waktu TEXT NOT NULL DEFAULT '', catatan TEXT NOT NULL DEFAULT '', hook TEXT NOT NULL DEFAULT '',
  caption TEXT NOT NULL DEFAULT '', berkas TEXT NOT NULL DEFAULT '', durasi REAL, diunggah TEXT NOT NULL DEFAULT '', PRIMARY KEY(episode, kanal, jenis));
CREATE TABLE IF NOT EXISTS metrik(id INTEGER PRIMARY KEY AUTOINCREMENT, episode TEXT NOT NULL, kanal TEXT NOT NULL, diambil TEXT NOT NULL,
  tayangan INTEGER, suka INTEGER, komentar INTEGER, bagikan INTEGER, simpan INTEGER, klik INTEGER, komisi REAL,
  jenis TEXT NOT NULL DEFAULT 'utama', follower INTEGER);
CREATE TABLE IF NOT EXISTS follower(id INTEGER PRIMARY KEY AUTOINCREMENT, kanal TEXT NOT NULL, diambil TEXT NOT NULL, jumlah INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS jadwal(id INTEGER PRIMARY KEY AUTOINCREMENT, karyawan TEXT NOT NULL, nama TEXT NOT NULL, hari TEXT NOT NULL DEFAULT '',
  jam TEXT NOT NULL, perintah TEXT NOT NULL, aktif INTEGER NOT NULL DEFAULT 1);
CREATE TABLE IF NOT EXISTS jalan_jadwal(jadwal_id INTEGER NOT NULL, slot TEXT NOT NULL, waktu TEXT NOT NULL, PRIMARY KEY(jadwal_id, slot));
CREATE TABLE IF NOT EXISTS penjaga(id INTEGER PRIMARY KEY CHECK(id = 1), token TEXT NOT NULL, pid INTEGER, sejak TEXT);
CREATE TABLE IF NOT EXISTS biaya(id INTEGER PRIMARY KEY AUTOINCREMENT, waktu TEXT NOT NULL, layanan TEXT NOT NULL,
  episode TEXT NOT NULL DEFAULT '', model TEXT NOT NULL DEFAULT '', token_masuk INTEGER, token_keluar INTEGER, rupiah REAL,
  keterangan TEXT NOT NULL DEFAULT '', oleh TEXT NOT NULL DEFAULT '');
CREATE TABLE IF NOT EXISTS tarif(model TEXT PRIMARY KEY, masuk REAL NOT NULL, keluar REAL NOT NULL, diubah TEXT NOT NULL, oleh TEXT NOT NULL DEFAULT '');
CREATE TABLE IF NOT EXISTS log(id INTEGER PRIMARY KEY AUTOINCREMENT, waktu TEXT NOT NULL, episode TEXT NOT NULL DEFAULT '', oleh TEXT NOT NULL DEFAULT '', pesan TEXT NOT NULL);
`

/** Buka (dan siapkan) database. Pemanggil yang menutupnya. */
export function buka(file = path.join(dirKantor(), 'unlayer.db')) {
  fs.mkdirSync(path.dirname(file), { recursive: true })
  const db = new DatabaseSync(file)
  db.exec('PRAGMA busy_timeout = 5000; PRAGMA journal_mode = WAL; PRAGMA synchronous = NORMAL')
  pindahSkema(db)
  pindahBiaya(db)
  db.exec(SKEMA)
  return db
}

/** DB lama (sebelum 14 Des 2026): tayang berkunci (episode, kanal) dan metrik tanpa jenis/follower. */
function pindahSkema(db) {
  const kolom = t => db.prepare(`PRAGMA table_info(${t})`).all().map(k => k.name)
  const tayang = kolom('tayang')
  if (tayang.length && !tayang.includes('jenis')) transaksi(db, () => {
    // kunci utama SQLite tidak bisa diubah: bangun ulang tabelnya, semua baris lama menjadi postingan 'utama'
    db.exec(`ALTER TABLE tayang RENAME TO tayang_lama;
      CREATE TABLE tayang(episode TEXT NOT NULL, kanal TEXT NOT NULL, jenis TEXT NOT NULL DEFAULT 'utama', status TEXT NOT NULL DEFAULT 'belum', url TEXT NOT NULL DEFAULT '',
        waktu TEXT NOT NULL DEFAULT '', catatan TEXT NOT NULL DEFAULT '', hook TEXT NOT NULL DEFAULT '', PRIMARY KEY(episode, kanal, jenis));
      INSERT INTO tayang(episode, kanal, status, url, waktu, catatan) SELECT episode, kanal, status, url, waktu, catatan FROM tayang_lama;
      DROP TABLE tayang_lama;`)
  })
  // 15 Des 2026: caption/berkas/durasi/waktu draf disimpan supaya Home bisa menampilkan tugas posting Pak Ricko
  // dan video TikTok yang ia post bisa dicocokkan otomatis
  const tayangKini = kolom('tayang')
  if (tayangKini.length) for (const [k, def] of [['caption', "TEXT NOT NULL DEFAULT ''"], ['berkas', "TEXT NOT NULL DEFAULT ''"], ['durasi', 'REAL'], ['diunggah', "TEXT NOT NULL DEFAULT ''"]])
    if (!tayangKini.includes(k)) db.exec(`ALTER TABLE tayang ADD COLUMN ${k} ${def}`)
  const metrik = kolom('metrik')
  if (metrik.length && !metrik.includes('jenis')) db.exec("ALTER TABLE metrik ADD COLUMN jenis TEXT NOT NULL DEFAULT 'utama'; ALTER TABLE metrik ADD COLUMN follower INTEGER")
  // nomor tayang publik (#1, #2, ...): episode yang sudah terunggah diberi nomor menurut urutan tayangnya
  const episode = kolom('episode')
  if (episode.length && !episode.includes('nomor')) transaksi(db, () => {
    db.exec('ALTER TABLE episode ADD COLUMN nomor INTEGER')
    const urut = db.prepare(`SELECT episode, MIN(CASE WHEN waktu = '' THEN '9999' ELSE waktu END) AS awal FROM tayang
      WHERE jenis = 'utama' AND status IN ('tayang','dijadwalkan') GROUP BY episode ORDER BY awal, episode`).all()
    urut.forEach((t, i) => db.prepare('UPDATE episode SET nomor = ? WHERE id = ?').run(i + 1, t.episode))
  })
}

/** Tabel biaya bentuk lama (14 Des 2026: dengan kolom jenis bayar/pakai, atau hanya pembayaran tanpa token): dibangun ulang
 *  sebagai biaya pemakaian API; kolom yang sama ikut dipindah supaya tidak ada catatan yang hilang. */
function pindahBiaya(db) {
  const kolom = db.prepare('PRAGMA table_info(biaya)').all().map(k => k.name)
  if (!kolom.length || (!kolom.includes('jenis') && kolom.includes('model'))) return
  const sama = ['id', 'waktu', 'layanan', 'episode', 'model', 'token_masuk', 'token_keluar', 'rupiah', 'keterangan', 'oleh'].filter(k => kolom.includes(k)).join(', ')
  transaksi(db, () => db.exec(`ALTER TABLE biaya RENAME TO biaya_lama;
    CREATE TABLE biaya(id INTEGER PRIMARY KEY AUTOINCREMENT, waktu TEXT NOT NULL, layanan TEXT NOT NULL,
      episode TEXT NOT NULL DEFAULT '', model TEXT NOT NULL DEFAULT '', token_masuk INTEGER, token_keluar INTEGER, rupiah REAL,
      keterangan TEXT NOT NULL DEFAULT '', oleh TEXT NOT NULL DEFAULT '');
    INSERT INTO biaya(${sama}) SELECT ${sama} FROM biaya_lama; DROP TABLE biaya_lama;`))
}

/** Nomor tayang episode: yang sudah ada, atau nomor berikutnya (belum disimpan) untuk caption sebelum diunggah. */
export function nomorTayang(db, id) {
  const e = ambilEpisode(db, id)
  return e.nomor ?? db.prepare('SELECT COALESCE(MAX(nomor), 0) + 1 AS n FROM episode').get().n
}

/** "Bongkar #N" di baris pertama caption (jadi judul YouTube). Nomor yang salah ditulis di caption dibetulkan. */
export function captionBernomor(caption, nomor) {
  if (/Bongkar #\d+/i.test(caption)) return caption.replace(/Bongkar #\d+/gi, `Bongkar #${nomor}`)
  return `Bongkar #${nomor}: ${caption}`
}

/** Penanda perubahan oleh koneksi LAIN (PRAGMA data_version tidak berubah oleh tulisan sendiri). */
export const versiData = db => db.prepare('PRAGMA data_version').get().data_version

const iso = () => new Date().toISOString()
const dua = n => String(n).padStart(2, '0')
const tglLokal = d => `${d.getFullYear()}-${dua(d.getMonth() + 1)}-${dua(d.getDate())}`
const bersih = s => String(s ?? '').replace(/\s+/g, ' ').trim()

function transaksi(db, fn) {
  db.exec('BEGIN IMMEDIATE')
  try { const hasil = fn(); db.exec('COMMIT'); return hasil } catch (e) { try { db.exec('ROLLBACK') } catch {} throw e }
}

/** Pelaku: --oleh, kalau tidak nama folder kerja bila itu id karyawan, kalau tidak 'ricko'. */
export function pelaku(oleh) {
  if (oleh) return String(oleh)
  const dir = path.basename(process.cwd()).toLowerCase()
  return roster().some(k => k.id === dir) ? dir : 'ricko'
}

const tulisLog = (db, episode, oleh, pesan) => db.prepare('INSERT INTO log(waktu, episode, oleh, pesan) VALUES (?,?,?,?)').run(iso(), episode || '', oleh, pesan)

/** "2" / "unl-2" / "UNL-002" -> "UNL-002". */
export function idEpisode(s) {
  const m = /^(?:UNL-)?(\d{1,6})$/i.exec(bersih(s))
  if (!m) throw new Error(`ID episode tidak valid: "${s}" (contoh: UNL-002)`)
  return 'UNL-' + m[1].padStart(3, '0')
}
function ambilEpisode(db, id) {
  const e = db.prepare('SELECT * FROM episode WHERE id = ?').get(id = idEpisode(id))
  if (!e) throw new Error(`Episode ${id} tidak ada.`)
  return e
}
const pilih = (nilai, daftar, nama) => { if (!daftar.includes(nilai)) throw new Error(`${nama} tidak valid: "${nilai}". Pilihan: ${daftar.join(', ')}`); return nilai }
const versiSah = v => { v = bersih(v).toLowerCase(); if (!/^v\d{2,3}$/.test(v)) throw new Error(`Versi tidak valid: "${v}" (contoh: v02)`); return v }
const picSah = pic => { pic = bersih(pic).toLowerCase(); if (pic && !roster().some(k => k.id === pic)) throw new Error(`PIC tidak dikenal: ${pic}`); return pic }

// ---------- episode ----------

export function daftarEpisode(db, semua = false) {
  return db.prepare(`SELECT e.*, (SELECT COUNT(*) FROM persetujuan p WHERE p.episode = e.id AND p.status = 'menunggu') AS menunggu FROM episode e
    ${semua ? '' : "WHERE e.tahap NOT IN ('batal','evaluasi')"} ORDER BY e.id`).all()
}

export function lihat(db, id) {
  const e = ambilEpisode(db, id)
  return {
    episode: e,
    persetujuan: db.prepare('SELECT * FROM persetujuan WHERE episode = ? ORDER BY id').all(e.id),
    tayang: db.prepare("SELECT * FROM tayang WHERE episode = ? ORDER BY kanal, jenis <> 'utama', jenis").all(e.id),
    log: db.prepare('SELECT * FROM log WHERE episode = ? ORDER BY id DESC LIMIT 10').all(e.id).reverse(),
  }
}

/** Catatan induk UNL-NNN.md: simpul episode di peta Obsidian, tujuan tautan [[UNL-NNN]] dari catatan karyawan. Tidak menimpa. */
export function tulisCatatanInduk(folder, id, judul) {
  try {
    fs.writeFileSync(path.join(folder, `${id}.md`), `# ${id} · ${judul}\n\nCatatan induk episode untuk peta Obsidian. Catatan apa pun tentang episode ini cukup menautkan [[${id}]].\nStatus terkini ada di Task Control: \`node ../../tools/unlayer.mjs lihat ${id}\`.\n`, { flag: 'wx' })
  } catch (e) { if (e.code !== 'EEXIST') throw e }
}

/** Episode baru + folder dokumen (dengan isi template) + folder media. Gagal bikin folder tidak membatalkan episode. */
export function baru(db, { judul, topik = '', pic = '', tenggat = '', oleh }) {
  judul = bersih(judul)
  if (!judul) throw new Error('Judul wajib diisi (--judul).')
  pic = picSah(pic)
  tenggat = bersih(tenggat)
  if (tenggat && !/^\d{4}-\d{2}-\d{2}$/.test(tenggat)) throw new Error('Tenggat harus berformat YYYY-MM-DD.')
  const id = transaksi(db, () => {
    const maks = db.prepare("SELECT MAX(CAST(SUBSTR(id, 5) AS INTEGER)) AS n FROM episode").get().n ?? 0
    const id = 'UNL-' + String(maks + 1).padStart(3, '0'), t = iso()
    db.prepare('INSERT INTO episode(id, judul, topik, tahap, pic, tenggat, dibuat, diubah) VALUES (?,?,?,?,?,?,?,?)').run(id, judul, bersih(topik), 'ide', pic, tenggat, t, t)
    tulisLog(db, id, pelaku(oleh), `Episode baru: ${judul}`)
    return id
  })
  const nomor = id.slice(4), folder = path.join(dirDrive(), `Episode ${nomor} - ${judul.replace(/[<>:"/\\|?*]/g, '').trim()}`), media = path.join(dirMedia(), id)
  let peringatan = ''
  try {
    for (const s of ['scene', 'audio', 'renders']) fs.mkdirSync(path.join(folder, s), { recursive: true })
    const templat = process.env.UNLAYER_TEMPLATE ?? path.join(ROOT, 'unlayer', 'template')   // env: untuk pengujian
    if (fs.existsSync(templat)) fs.cpSync(templat, folder, { recursive: true, force: false, errorOnExist: false })   // tidak menimpa
    tulisCatatanInduk(folder, id, judul)
    fs.mkdirSync(media, { recursive: true })
  } catch (e) { peringatan = `Folder belum lengkap (${e.message}). Buat sendiri: ${folder}` }
  db.prepare('UPDATE episode SET folder = ? WHERE id = ?').run(folder, id)
  return { id, folder, media, peringatan }
}

export function setTahap(db, id, tahap, { pic, versi, catatan, oleh } = {}) {
  const e = ambilEpisode(db, id)
  pilih(tahap, TAHAP.map(t => t.id), 'Tahap')
  const bagian = ['tahap = ?', 'diubah = ?'], nilai = [tahap, iso()]
  if (pic !== undefined) { bagian.push('pic = ?'); nilai.push(picSah(pic)) }
  if (versi !== undefined) { bagian.push('versi = ?'); nilai.push(versiSah(versi)) }
  if (catatan) { bagian.push('catatan = ?'); nilai.push(bersih(catatan)) }
  transaksi(db, () => {
    db.prepare(`UPDATE episode SET ${bagian.join(', ')} WHERE id = ?`).run(...nilai, e.id)
    tulisLog(db, e.id, pelaku(oleh), `Tahap ${e.tahap} -> ${tahap}${versi ? ' ' + versiSah(versi) : ''}${catatan ? '. ' + bersih(catatan) : ''}`)
  })
}

export function catat(db, id, pesan, oleh) {
  const e = ambilEpisode(db, id)
  if (!bersih(pesan)) throw new Error('Pesan kosong.')
  tulisLog(db, e.id, pelaku(oleh), bersih(pesan))
}

// ---------- persetujuan ----------

// Kartu keputusan: ringkasan satu layar untuk Pak Ricko, tampil langsung di kartu Approve web ERP.
// Dokumen lengkap (storyboard, naskah, review) tetap untuk tim; Pak Ricko cukup membaca kartu ini.
export const namaRingkas = (gerbang, versi) => `ringkas-${gerbang}-${versiSah(versi)}.md`

/** Untuk CLI karyawan: tolak minta-oke yang belum menyertakan kartu keputusan di folder episode. */
export function cekRingkas(db, id, gerbang, versi) {
  const e = ambilEpisode(db, id)
  pilih(gerbang, GERBANG, 'Gerbang')
  const f = path.join(e.folder || dirDrive(), namaRingkas(gerbang, versi))
  if (!fs.existsSync(f)) throw new Error(`Kartu keputusan untuk Pak Ricko belum ada: ${f}\nTulis dulu sesuai format "Kartu keputusan" di karyawan/CLAUDE.md, lalu ulangi minta-oke.`)
  if (gerbang === 'storyboard') cekReferensi(path.dirname(f))
  return f
}

// Keputusan Pak Ricko 12 Des 2026: model harus dibangun dari riset bentuk (manual + foto), bukan dari ingatan,
// dan bentuknya ikut dinilai di oke storyboard lewat gambar putaran model di samping foto.
function cekReferensi(folder) {
  const ref = path.join(folder, 'referensi')
  const gambar = fs.existsSync(ref) ? fs.readdirSync(ref).filter(n => /\.(jpe?g|png|webp)$/i.test(n)) : []
  const masalah = []
  if (!fs.existsSync(path.join(ref, 'referensi.md'))) masalah.push(`- ${path.join(ref, 'referensi.md')} belum ada`)
  if (gambar.length < 5) masalah.push(`- foto produk di ${ref} baru ${gambar.length}, minimal 5`)
  const renders = path.join(folder, 'renders')
  if (!(fs.existsSync(renders) && fs.readdirSync(renders).some(n => /^model-v\d+\.png$/i.test(n)))) masalah.push(`- ${path.join(renders, 'model-vNN.png')} (putaran model di samping foto) belum ada`)
  if (masalah.length) throw new Error(`Papan referensi belum lengkap untuk oke storyboard:\n${masalah.join('\n')}\nLihat "Papan referensi wajib" di karyawan/CLAUDE.md.`)
}

export function mintaOke(db, id, gerbang, { versi, file = '', catatan = '', oleh } = {}) {
  const e = ambilEpisode(db, id)
  pilih(gerbang, GERBANG, 'Gerbang'); versi = versiSah(versi)
  return transaksi(db, () => {
    db.prepare("UPDATE persetujuan SET status = 'diganti' WHERE episode = ? AND gerbang = ? AND status = 'menunggu'").run(e.id, gerbang)
    const r = db.prepare('INSERT INTO persetujuan(episode, gerbang, versi, file, catatan, diminta_oleh, diminta) VALUES (?,?,?,?,?,?,?)').run(e.id, gerbang, versi, bersih(file), bersih(catatan), pelaku(oleh), iso())
    tulisLog(db, e.id, pelaku(oleh), `Minta persetujuan ${gerbang} ${versi}`)
    return Number(r.lastInsertRowid)
  })
}

/** Keputusan Pak Ricko: harus cocok dengan permintaan menunggu berversi sama. Mengembalikan tahap baru (atau null). */
export function putus(db, id, gerbang, versi, keputusan, { catatan = '', oleh } = {}) {
  const e = ambilEpisode(db, id)
  pilih(gerbang, GERBANG, 'Gerbang'); pilih(keputusan, KEPUTUSAN, 'Keputusan'); versi = versiSah(versi)
  return transaksi(db, () => {
    const p = db.prepare("SELECT id FROM persetujuan WHERE episode = ? AND gerbang = ? AND versi = ? AND status = 'menunggu' ORDER BY id DESC").get(e.id, gerbang, versi)
    if (!p) throw new Error(`Tidak ada permintaan ${gerbang} ${versi} yang menunggu untuk ${e.id}. Mungkin versinya sudah diganti.`)
    const o = pelaku(oleh), t = iso(), baruTahap = PINDAH[`${gerbang}/${keputusan}`] ?? null
    // Keputusan yang dicatat karyawan (dari Discord) sudah diketahui pencatatnya: penjaga tidak perlu
    // membangunkan Pak Asep lagi. Hanya keputusan Pak Ricko dari layar Studio yang dikabarkan.
    db.prepare('UPDATE persetujuan SET status = ?, diputus_oleh = ?, diputus = ?, catatan_putus = ?, dikabarkan = ? WHERE id = ?').run(keputusan, o, t, bersih(catatan), o === 'ricko' ? 0 : 1, p.id)
    tulisLog(db, e.id, o, `${gerbang} ${versi} = ${keputusan.toUpperCase()}${catatan ? '. ' + bersih(catatan) : ''}`)
    if (baruTahap) {
      db.prepare('UPDATE episode SET tahap = ?, diubah = ? WHERE id = ?').run(baruTahap, t, e.id)
      tulisLog(db, e.id, o, `Tahap ${e.tahap} -> ${baruTahap} (otomatis)`)
    }
    return baruTahap
  })
}

/** Versi yang disetujui untuk gerbang itu, atau null. Yang menentukan permintaan TERBARU (bukan yang diganti). */
export function oke(db, id, gerbang) {
  pilih(gerbang, GERBANG, 'Gerbang')
  const p = db.prepare("SELECT versi, status FROM persetujuan WHERE episode = ? AND gerbang = ? AND status != 'diganti' ORDER BY id DESC").get(idEpisode(id), gerbang)
  return p?.status === 'setuju' ? p.versi : null
}

// ---------- tayang & metrik ----------

const jenisSah = (jenis, kanal) => {
  pilih(jenis, JENIS_POSTING, 'Jenis postingan')
  if (jenis === 'carousel' && kanal !== 'instagram') throw new Error('Carousel hanya untuk Instagram.')
  return jenis
}

/** Satu baris per postingan: episode + kanal + jenis. Oke final episode mencakup postingan turunannya. */
export function setTayang(db, id, kanal, { status, jenis = 'utama', hook = '', url = '', waktu = '', catatan = '', caption = '', berkas = '', durasi = null, oleh } = {}) {
  const e = ambilEpisode(db, id)
  pilih(kanal, KANAL, 'Kanal'); pilih(status, STATUS_TAYANG, 'Status'); jenisSah(jenis, kanal)
  if ((status === 'dijadwalkan' || status === 'tayang') && !oke(db, e.id, 'final')) throw new Error(`${e.id} belum disetujui Pak Ricko di gerbang final: tidak boleh ${status}.`)
  if (waktu && Number.isNaN(Date.parse(waktu))) throw new Error('Waktu harus berformat ISO, mis. 2026-07-01T19:00.')
  if (!waktu && status === 'tayang') waktu = iso()
  if (durasi !== null && !(Number(durasi) > 0)) throw new Error('Durasi harus angka detik.')
  // caption disimpan utuh (baris baru dipertahankan) supaya bisa disalin Pak Ricko dari Home
  const teksCaption = String(caption ?? '').trim().slice(0, 5000)
  transaksi(db, () => {
    db.prepare(`INSERT INTO tayang(episode, kanal, jenis, status, url, waktu, catatan, hook, caption, berkas, durasi, diunggah) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)
      ON CONFLICT(episode, kanal, jenis) DO UPDATE SET status = excluded.status, url = excluded.url, waktu = excluded.waktu, catatan = excluded.catatan,
        hook = CASE WHEN excluded.hook = '' THEN tayang.hook ELSE excluded.hook END,
        caption = CASE WHEN excluded.caption = '' THEN tayang.caption ELSE excluded.caption END,
        berkas = CASE WHEN excluded.berkas = '' THEN tayang.berkas ELSE excluded.berkas END,
        durasi = COALESCE(excluded.durasi, tayang.durasi),
        diunggah = CASE WHEN excluded.diunggah = '' THEN tayang.diunggah ELSE excluded.diunggah END`)
      .run(e.id, kanal, jenis, status, bersih(url), waktu, bersih(catatan), bersih(hook), teksCaption, String(berkas ?? '').trim(), durasi === null ? null : Number(durasi), status === 'dijadwalkan' ? iso() : '')
    tulisLog(db, e.id, pelaku(oleh), `${kanal}${jenis === 'utama' ? '' : ' ' + jenis}: ${status}${url ? ' ' + bersih(url) : ''}`)
    // postingan utama pertama yang terunggah memberi episode nomor tayang publik berikutnya
    if (jenis === 'utama' && (status === 'tayang' || status === 'dijadwalkan') && e.nomor == null) {
      const n = nomorTayang(db, e.id)
      db.prepare('UPDATE episode SET nomor = ? WHERE id = ?').run(n, e.id)
      tulisLog(db, e.id, pelaku(oleh), `Nomor tayang: Bongkar #${n}`)
    }
  })
}

// Teks dibandingkan tanpa huruf besar, tanda baca, dan spasi: Pak Ricko menempel caption di aplikasi, kadang sedikit diubah.
const intiTeks = s => String(s ?? '').toLowerCase().normalize('NFKD').replace(/[^a-z0-9]/g, '')

/** Cocokkan draf TikTok yang menunggu (status dijadwalkan) dengan video di akun. Murni hitungan, tanpa jaringan.
 *  draf: baris tayang; video: { id, title, create_time (detik), share_url, duration (detik) }; terpakai: id video yang sudah tercatat.
 *  Video baru dianggap milik draf kalau dibuat setelah draf dikirim dan 30 huruf pertama captionnya sama; draf tanpa caption
 *  (data lama) hanya dicocokkan lewat durasi kalau calonnya tepat satu. Durasi yang jelas beda selalu menolak. */
export function cocokkanTiktok(draf, video, terpakai = new Set()) {
  const pakai = new Set(terpakai), hasil = []
  for (const d of draf) {
    const sejak = d.diunggah ? Date.parse(d.diunggah) - 5 * 60e3 : 0
    const awal = intiTeks(d.caption).slice(0, 30)
    const calon = video.filter(v => !pakai.has(String(v.id)) && v.create_time * 1000 >= sejak &&
      !(d.durasi && v.duration && Math.abs(v.duration - d.durasi) > 1.5))
    const v = awal ? calon.find(v => intiTeks(v.title || v.video_description).includes(awal))
      : d.durasi && calon.length === 1 ? calon[0] : null
    if (!v) continue
    pakai.add(String(v.id))
    hasil.push({ draf: d, video: v, url: `https://www.tiktok.com/${new URL(v.share_url).pathname.replace(/^\/+/, '')}`, waktu: new Date(v.create_time * 1000).toISOString() })
  }
  return hasil
}

/** Durasi video MP4 dalam detik dari kotak moov/mvhd (tanpa ffprobe); null kalau tidak terbaca. */
export function durasiMp4(file) {
  const fd = fs.openSync(file, 'r')
  try {
    const b = Buffer.alloc(16)
    const cari = (awal, akhir, nama) => {
      for (let o = awal; o + 8 <= akhir;) {
        fs.readSync(fd, b, 0, 16, o)
        let n = b.readUInt32BE(0), kepala = 8
        if (n === 1) { n = Number(b.readBigUInt64BE(8)); kepala = 16 } else if (n === 0) n = akhir - o
        if (n < 8) return null
        if (b.toString('latin1', 4, 8) === nama) return [o + kepala, o + n]
        o += n
      }
      return null
    }
    const moov = cari(0, fs.fstatSync(fd).size, 'moov'), mvhd = moov && cari(moov[0], moov[1], 'mvhd')
    if (!mvhd) return null
    const m = Buffer.alloc(32); fs.readSync(fd, m, 0, 32, mvhd[0])
    const v1 = m[0] === 1, skala = m.readUInt32BE(v1 ? 20 : 12), lama = v1 ? Number(m.readBigUInt64BE(24)) : m.readUInt32BE(16)
    return skala ? Math.round(lama / skala * 100) / 100 : null
  } finally { fs.closeSync(fd) }
}

/** Draf TikTok yang menunggu Pak Ricko menekan Post (dicek otomatis oleh server Kantor 3D). */
export const drafTiktok = db => db.prepare("SELECT * FROM tayang WHERE kanal = 'tiktok' AND status = 'dijadwalkan'").all()

/** Catat video TikTok yang ditemukan di akun sebagai tayang; kembalikan jumlahnya. */
export function catatTiktokDitemukan(db, video) {
  const terpakai = new Set(db.prepare("SELECT url FROM tayang WHERE kanal = 'tiktok' AND url <> ''").all().map(t => t.url.split('/').filter(Boolean).pop().split('?')[0]))
  const cocok = cocokkanTiktok(drafTiktok(db), video, terpakai)
  for (const c of cocok) setTayang(db, c.draf.episode, 'tiktok', { status: 'tayang', jenis: c.draf.jenis, url: c.url, waktu: c.waktu, catatan: 'ditemukan otomatis di akun TikTok setelah Pak Ricko menekan Post', oleh: 'sistem' })
  return cocok.length
}

export function catatMetrik(db, id, kanal, angka, oleh) {
  const e = ambilEpisode(db, id)
  pilih(kanal, KANAL, 'Kanal')
  const jenis = jenisSah(angka.jenis ?? 'utama', kanal)
  const nilai = k => { if (angka[k] === undefined) return null; const n = Number(angka[k]); if (!Number.isFinite(n) || n < 0) throw new Error(`--${k} harus angka >= 0.`); return n }
  const v = ['tayangan', 'suka', 'komentar', 'bagikan', 'simpan', 'klik', 'komisi', 'follower'].map(nilai)
  if (v.every(x => x === null)) throw new Error('Isi minimal satu angka (--tayangan, --suka, ...).')
  db.prepare('INSERT INTO metrik(episode, kanal, diambil, tayangan, suka, komentar, bagikan, simpan, klik, komisi, follower, jenis) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)').run(e.id, kanal, iso(), ...v, jenis)
  tulisLog(db, e.id, pelaku(oleh), `Metrik ${kanal}${jenis === 'utama' ? '' : ' ' + jenis}: ${v[0] ?? '-'} tayangan`)
}

/** Jumlah follower akun per kanal (angka di profil saat dicek), untuk grafik menuju syarat afiliasi. */
export function catatFollower(db, kanal, jumlah, oleh) {
  pilih(kanal, KANAL, 'Kanal')
  const n = Number(jumlah)
  if (!Number.isInteger(n) || n < 0) throw new Error('Jumlah follower harus bilangan bulat >= 0.')
  transaksi(db, () => {
    db.prepare('INSERT INTO follower(kanal, diambil, jumlah) VALUES (?,?,?)').run(kanal, iso(), n)
    tulisLog(db, '', pelaku(oleh), `Follower ${kanal}: ${n}`)
  })
}
export const daftarFollower = db => db.prepare('SELECT kanal, diambil, jumlah FROM follower ORDER BY diambil').all()

// ---------- pengeluaran ----------

// Biaya API berbayar per episode (keputusan Pak Ricko 14 Des 2026): token yang terpakai dan Rupiah-nya.
// Rupiah tanpa angka pasti dihitung saat dibaca dari tarif model (Rp per 1 juta token), jadi tarif yang
// diisi belakangan ikut memperbaiki baris lama. Top up dan langganan tidak dicatat di sini.
const angkaBiaya = (v, nama) => {
  if (v === undefined || v === null || v === '') return null
  const n = Number(String(v).replace(/[_.](?=\d{3}(\D|$))/g, ''))   // "150.000" / "150_000" = 150000
  if (!Number.isFinite(n) || n < 0) throw new Error(`--${nama} harus angka >= 0.`)
  return n
}

export function catatBiaya(db, { layanan, rupiah, episode = '', model = '', tokenMasuk, tokenKeluar, keterangan = '', tanggal = '', oleh } = {}) {
  layanan = bersih(layanan).toLowerCase()
  if (!/^[a-z0-9][a-z0-9 .-]{1,29}$/.test(layanan)) throw new Error('Isi --layanan, misalnya gemini, elevenlabs.')
  const ep = episode ? ambilEpisode(db, episode).id : ''
  const masuk = angkaBiaya(tokenMasuk, 'token-masuk'), keluar = angkaBiaya(tokenKeluar, 'token-keluar'), rp = angkaBiaya(rupiah, 'rupiah')
  if (masuk === null && keluar === null && rp === null) throw new Error('Isi --token-masuk/--token-keluar atau --rupiah.')
  if (tanggal && !/^\d{4}-\d{2}-\d{2}$/.test(bersih(tanggal))) throw new Error('--tanggal harus YYYY-MM-DD.')
  // tanggal tanpa jam: tengah hari waktu lokal supaya tetap jatuh di hari & bulan yang sama
  const waktu = tanggal ? new Date(bersih(tanggal) + 'T12:00:00').toISOString() : iso()
  return transaksi(db, () => {
    const r = db.prepare('INSERT INTO biaya(waktu, layanan, episode, model, token_masuk, token_keluar, rupiah, keterangan, oleh) VALUES (?,?,?,?,?,?,?,?,?)')
      .run(waktu, layanan, ep, bersih(model), masuk, keluar, rp, bersih(keterangan), pelaku(oleh))
    const isi = [masuk !== null || keluar !== null ? `${((masuk ?? 0) + (keluar ?? 0)).toLocaleString('id-ID')} token` : '', rp !== null ? `Rp ${Math.round(rp).toLocaleString('id-ID')}` : ''].filter(Boolean).join(', ')
    tulisLog(db, ep, pelaku(oleh), `Biaya API #${r.lastInsertRowid}: ${layanan} ${isi}${bersih(keterangan) ? ' (' + bersih(keterangan) + ')' : ''}`)
    return Number(r.lastInsertRowid)
  })
}

export function hapusBiaya(db, n, oleh) {
  const r = db.prepare('DELETE FROM biaya WHERE id = ?').run(Number(n))
  if (!r.changes) throw new Error(`Biaya #${n} tidak ada.`)
  tulisLog(db, '', pelaku(oleh), `Biaya #${n} dihapus`)
}

/** Tarif model dalam Rupiah per 1 juta token (masuk = teks yang dikirim, keluar = hasil, misalnya token audio). */
export function aturTarif(db, model, { masuk, keluar } = {}, oleh) {
  model = bersih(model)
  if (!model) throw new Error('Isi nama model, misalnya gemini-3.8-flash-tts.')
  const m = angkaBiaya(masuk, 'masuk'), k = angkaBiaya(keluar, 'keluar')
  if (m === null || k === null) throw new Error('Tarif butuh --masuk dan --keluar (Rupiah per 1 juta token).')
  db.prepare('INSERT INTO tarif(model, masuk, keluar, diubah, oleh) VALUES (?,?,?,?,?) ON CONFLICT(model) DO UPDATE SET masuk = excluded.masuk, keluar = excluded.keluar, diubah = excluded.diubah, oleh = excluded.oleh')
    .run(model, m, k, iso(), pelaku(oleh))
  tulisLog(db, '', pelaku(oleh), `Tarif ${model}: Rp ${m} masuk / Rp ${k} keluar per 1 juta token`)
}
export const daftarTarif = db => db.prepare('SELECT * FROM tarif ORDER BY model').all()

/** Semua biaya, terbaru dulu. nilai = rupiah pasti, atau perkiraan dari tarif (perkiraan = 1), atau null kalau tarif belum ada. */
export const daftarBiaya = db => db.prepare(`SELECT b.*, COALESCE(b.rupiah, (COALESCE(b.token_masuk, 0) * t.masuk + COALESCE(b.token_keluar, 0) * t.keluar) / 1e6) AS nilai,
  b.rupiah IS NULL AS perkiraan FROM biaya b LEFT JOIN tarif t ON t.model = b.model ORDER BY b.waktu DESC, b.id DESC`).all()

/** Episode dari path kerja alat produksi: folder D:\\Unlayer\\UNL-007\\... atau "Episode 007 - ..." di Drive. */
export function episodeDariPath(db, p) {
  const m = /(?:^|[\\/])UNL-(\d{3,})(?=[\\/]|$)/i.exec(p) ?? /(?:^|[\\/])Episode (\d{3,})\b/i.exec(p)
  if (!m) return ''
  const id = 'UNL-' + m[1]
  return db.prepare('SELECT id FROM episode WHERE id = ?').get(id) ? id : ''
}

// ---------- jadwal ----------

export const daftarJadwal = db => db.prepare('SELECT j.*, (SELECT MAX(waktu) FROM jalan_jadwal WHERE jadwal_id = j.id) AS terakhir FROM jadwal j ORDER BY j.id').all()

export function tambahJadwal(db, { karyawan, nama, hari = '', jam, perintah, oleh }) {
  karyawan = bersih(karyawan).toLowerCase()
  if (!roster().some(k => k.id === karyawan)) throw new Error(`Karyawan tidak dikenal: ${karyawan}`)
  if (!bersih(nama) || !bersih(perintah)) throw new Error('--nama dan --perintah wajib diisi.')
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(bersih(jam))) throw new Error('Jam harus berformat HH:MM.')
  const hariList = bersih(hari).split(',').map(s => s.trim()).filter(Boolean)
  if (hariList.some(h => !/^[1-7]$/.test(h))) throw new Error('Hari harus 1-7 (1=Senin ... 7=Minggu), pisahkan dengan koma.')
  const r = db.prepare('INSERT INTO jadwal(karyawan, nama, hari, jam, perintah) VALUES (?,?,?,?,?)').run(karyawan, bersih(nama), [...new Set(hariList)].sort().join(','), bersih(jam), bersih(perintah))
  tulisLog(db, '', pelaku(oleh), `Jadwal baru #${r.lastInsertRowid}: ${karyawan} "${bersih(nama)}" ${jam}`)
  return Number(r.lastInsertRowid)
}

export function hapusJadwal(db, n, oleh) {
  const r = db.prepare('DELETE FROM jadwal WHERE id = ?').run(Number(n))
  if (!r.changes) throw new Error(`Jadwal #${n} tidak ada.`)
  db.prepare('DELETE FROM jalan_jadwal WHERE jadwal_id = ?').run(Number(n))
  tulisLog(db, '', pelaku(oleh), `Jadwal #${n} dihapus`)
}

export function aktifkanJadwal(db, n, ya, oleh) {
  const r = db.prepare('UPDATE jadwal SET aktif = ? WHERE id = ?').run(ya ? 1 : 0, Number(n))
  if (!r.changes) throw new Error(`Jadwal #${n} tidak ada.`)
  tulisLog(db, '', pelaku(oleh), `Jadwal #${n} ${ya ? 'diaktifkan' : 'dimatikan'}`)
}

/** Pemasangan idempotent: jadwal bawaan + pendaftaran UNL-001 kalau foldernya sudah ada. */
// Ide dicari tim sendiri dari riset; Pak Asep lalu memilih 5 lewat subagent Opus (aturan di karyawan/pak-asep/CLAUDE.md).
export const RISET_IDE = 'Riset ide mingguan sesuai skill unlayer-slate-ide (bagian Riset ide): cari 8-10 kandidat lintas lima format (What If, How It Works, Hidden Facts, Extreme Comparison, Deep Dive) dari berita & viral, tren, pertanyaan penonton, video yang sedang naik, dan evaluasi minggu lalu; produk hanya kalau cocok; simpan ke folder Riset Ide; lalu interkom Pak Asep supaya ia menyusun slate 5 ide.'

export function siapkan(db) {
  const hasil = []
  if (!db.prepare('SELECT COUNT(*) AS n FROM jadwal').get().n) {
    for (const [karyawan, nama, hari, jam, perintah] of [
      ['neneng', 'Riset ide mingguan', '1', '07:05', RISET_IDE],
      ['neneng', 'Cek metrik', '', '19:07', 'Catat metrik tiap kanal untuk episode yang tayang 1, 3, atau 7 hari lalu.'],
      ['pak-asep', 'Rekap mingguan', '5', '16:07', 'Kirim rekap produksi minggu ini ke #laporan-harian.'],
    ]) db.prepare('INSERT INTO jadwal(karyawan, nama, hari, jam, perintah) VALUES (?,?,?,?,?)').run(karyawan, nama, hari, jam, perintah)
    hasil.push('3 jadwal bawaan dipasang')
  }
  const folder = path.join(dirDrive(), 'Episode 001 - Moka Pot')
  if (!db.prepare("SELECT 1 FROM episode WHERE id = 'UNL-001'").get() && fs.existsSync(folder)) {
    const t = iso()
    db.prepare("INSERT INTO episode(id, judul, topik, tahap, pic, versi, folder, catatan, dibuat, diubah) VALUES ('UNL-001','Moka Pot','','qc','pak-asep','v04',?,?,?,?)")
      .run(folder, 'Fase 4 selesai (film tinjauan + subtitle). Sisa Fase 5: oke gambar & suara, render final 1080, pilih produk, QC tayang.', t, t)
    tulisLog(db, 'UNL-001', 'ricko', 'Episode lama didaftarkan (Moka Pot, tahap qc)')
    hasil.push('UNL-001 Moka Pot didaftarkan')
  }
  return hasil
}

// ---------- penjaga (tunggu) ----------

const namaKaryawan = id => roster().find(k => k.id === id)?.nama ?? id

/** Kabar yang belum disampaikan: keputusan baru + jadwal yang slotnya sudah tiba hari ini. Menandai semuanya. */
export function kabarBaru(db, sekarang = new Date()) {
  const baris = []
  for (const p of db.prepare("SELECT * FROM persetujuan WHERE status IN ('setuju','revisi','tolak') AND dikabarkan = 0 ORDER BY id").all()) {
    // penanda atomik: kalau dua penjaga berpapasan, hanya satu yang menang
    if (db.prepare('UPDATE persetujuan SET dikabarkan = 1 WHERE id = ? AND dikabarkan = 0').run(p.id).changes !== 1) continue
    baris.push(`Keputusan Pak Ricko: ${p.episode} ${p.gerbang} ${p.versi} = ${p.status.toUpperCase()}.${p.catatan_putus ? ' Catatan: ' + p.catatan_putus : ''}`)
  }
  const menitIni = sekarang.getHours() * 60 + sekarang.getMinutes(), hariIni = String(sekarang.getDay() || 7), tgl = tglLokal(sekarang)
  for (const j of db.prepare('SELECT * FROM jadwal WHERE aktif = 1 ORDER BY id').all()) {
    const [h, m] = j.jam.split(':').map(Number)
    if (j.hari && !j.hari.split(',').includes(hariIni)) continue
    if (menitIni < h * 60 + m) continue
    // slot = tanggal lokal + jam: slot kemarin tidak pernah dikeluarkan, dan satu slot hanya sekali
    if (db.prepare('INSERT OR IGNORE INTO jalan_jadwal(jadwal_id, slot, waktu) VALUES (?,?,?)').run(j.id, `${tgl} ${j.jam}`, iso()).changes !== 1) continue
    baris.push(`Tugas terjadwal untuk ${namaKaryawan(j.karyawan)} (${j.nama}): ${j.perintah}`)
  }
  return baris
}

export const PERINTAH_ULANG = 'node ../../tools/unlayer.mjs tunggu'

/** Salinan kabar terakhir yang dikeluarkan penjaga (waktu UTC di baris pertama), '' kalau belum ada. */
export const kabarTerakhir = () => { try { return fs.readFileSync(path.join(dirKantor(), 'kabar-terakhir.txt'), 'utf8') } catch { return '' } }
const AKHIRAN = `Setelah selesai menangani kabar ini, jalankan lagi penjaga di latar belakang (Bash, run_in_background): ${PERINTAH_ULANG}`

/** Penjaga: kembali dengan teks kabar, atau null kalau digantikan penjaga yang lebih baru (diam-diam). */
export async function tunggu(db, { maksJam = 12, jedaMs = 5000, sekarang = () => new Date() } = {}) {
  const token = crypto.randomUUID()
  db.prepare('INSERT OR REPLACE INTO penjaga(id, token, pid, sejak) VALUES (1,?,?,?)').run(token, process.pid, iso())
  const batas = Date.now() + maksJam * 3600_000
  for (;;) {
    // penjaga yatim (sisa sebelum restart) keluar tanpa menandai apa pun
    if (db.prepare('SELECT token FROM penjaga WHERE id = 1').get()?.token !== token) return null
    let baris = []
    try { baris = kabarBaru(db, sekarang()) } catch {}   // DB sibuk sesaat: coba lagi di putaran berikut
    if (baris.length) {
      const teks = ['KABAR TASK CONTROL', ...baris.map(b => '- ' + b), AKHIRAN].join('\n')
      // Kabar sudah ditandai terkirim; keluaran latar belakang pernah hilang (14 Des 2026), jadi simpan salinannya.
      // salinan gagal ditulis tidak boleh menelan kabar yang sudah ditandai
      try { fs.mkdirSync(dirKantor(), { recursive: true }); fs.writeFileSync(path.join(dirKantor(), 'kabar-terakhir.txt'), `${iso()}\n${teks}\n`) } catch {}
      return teks
    }
    if (Date.now() > batas) return `Tidak ada kabar baru selama ${maksJam} jam. ${AKHIRAN}`
    await new Promise(r => setTimeout(r, jedaMs))
  }
}

/** Tugas terbuka satu karyawan, dibacakan hook SessionStart (tools/jobdesk.mjs) supaya meja bersih tetap tahu kerjaannya. '' kalau tidak ada. */
export function tugasKaryawan(db, id) {
  const baris = daftarEpisode(db).filter(e => e.pic === id).map(e => {
    const akhir = db.prepare('SELECT waktu, oleh, pesan FROM log WHERE episode = ? ORDER BY id DESC LIMIT 1').get(e.id)
    return `- ${e.id} ${e.judul} · tahap ${e.tahap}${e.versi ? ` · ${e.versi}` : ''}${e.tenggat ? ` · tenggat ${e.tenggat}` : ''}${e.menunggu ? ' · menunggu oke Pak Ricko' : ''}\n  folder: ${e.folder || '-'}` +
      (akhir ? `\n  terakhir (${akhir.waktu.slice(0, 16)}, ${akhir.oleh}): ${akhir.pesan}` : '')
  })
  if (!baris.length) return ''
  return `Tugas terbukamu di Task Control (episode dengan PIC ${id}). Baca dokumen di folder episodenya sebelum melanjutkan:\n${baris.join('\n')}\n`
}

// ---------- ringkasan untuk panel Studio ----------

export function ringkasan(db) {
  const menunggu = db.prepare("SELECT p.*, e.judul FROM persetujuan p JOIN episode e ON e.id = p.episode WHERE p.status = 'menunggu' ORDER BY p.id").all()
  const putusan = db.prepare("SELECT p.*, e.judul FROM persetujuan p JOIN episode e ON e.id = p.episode WHERE p.status IN ('setuju','revisi','tolak') ORDER BY p.diputus DESC, p.id DESC LIMIT 20").all()
  return {
    tahap: TAHAP,
    karyawan: roster().map(k => ({ id: k.id, nama: k.nama, jabatan: k.jabatan ?? '' })),
    episode: db.prepare('SELECT * FROM episode ORDER BY id').all(),
    persetujuan: [...menunggu, ...putusan],
    tayang: db.prepare("SELECT * FROM tayang ORDER BY episode, kanal, jenis <> 'utama', jenis").all(),
    // baris terbaru per postingan (episode, kanal, jenis)
    metrik: db.prepare('SELECT episode, kanal, jenis, diambil, tayangan, suka, komentar, bagikan, simpan, klik, komisi, follower FROM metrik WHERE id IN (SELECT MAX(id) FROM metrik GROUP BY episode, kanal, jenis) ORDER BY episode, kanal, jenis').all(),
    follower: daftarFollower(db),
    biaya: daftarBiaya(db),
    tarif: daftarTarif(db),
    targetFollower: TARGET_FOLLOWER,
    jadwal: daftarJadwal(db),
    log: db.prepare('SELECT * FROM log ORDER BY id DESC LIMIT 40').all(),
    menunggu: menunggu.length,
  }
}
