// Pemindai konten episode + penyaji berkas aman untuk ERP Unlayer.
// Hanya membaca isi folder yang disebut (tanpa rekursi). Berkas hanya disajikan kalau realpath-nya
// di dalam UNLAYER_DRIVE / UNLAYER_MEDIA dan ekstensinya masuk daftar putih.
import fs from 'node:fs'
import path from 'node:path'

const dirDrive = () => process.env.UNLAYER_DRIVE ?? 'G:\\My Drive\\Kantor Ricko\\03 Unlayer'
const dirMedia = () => process.env.UNLAYER_MEDIA ?? 'D:\\Unlayer'

const JENIS = {
  '.mp4': 'video/mp4', '.webm': 'video/webm', '.mov': 'video/quicktime',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp',
  '.md': 'text/plain; charset=utf-8', '.txt': 'text/plain; charset=utf-8', '.csv': 'text/plain; charset=utf-8',
  '.srt': 'text/plain; charset=utf-8', '.ass': 'text/plain; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.pdf': 'application/pdf',
}

/** Isi satu folder (bukan subfolder) yang cocok dengan pola nama; folder hilang -> []. */
function isiFolder(dir, pola) {
  let daftar = []
  try { daftar = fs.readdirSync(dir, { withFileTypes: true }) } catch { return [] }
  const hasil = []
  for (const d of daftar) {
    if (!d.isFile() || !pola.test(d.name)) continue
    try { const st = fs.statSync(path.join(dir, d.name)); hasil.push({ nama: d.name, path: path.join(dir, d.name), ukuran: st.size, diubah: st.mtime.toISOString() }) } catch {}
  }
  return hasil
}

/** CSV sederhana (kutip ganda, koma, baris baru di dalam kutip). */
export function bacaCsv(teks) {
  const baris = []; let sel = '', row = [], kutip = false
  for (let i = 0; i < teks.length; i++) {
    const c = teks[i]
    if (kutip) { if (c === '"') { if (teks[i + 1] === '"') { sel += '"'; i++ } else kutip = false } else sel += c }
    else if (c === '"') kutip = true
    else if (c === ',') { row.push(sel); sel = '' }
    else if (c === '\n' || c === '\r') { if (c === '\r' && teks[i + 1] === '\n') i++; row.push(sel); sel = ''; baris.push(row); row = [] }
    else sel += c
  }
  if (sel || row.length) { row.push(sel); baris.push(row) }
  return baris
}

function bacaAset(file) {
  let teks = ''
  try { teks = fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '') } catch { return [] }
  const [kepala, ...isi] = bacaCsv(teks), h = (kepala ?? []).map(x => x.trim().toLowerCase())
  const kol = n => h.indexOf(n)
  return isi.filter(r => r.some(x => x.trim())).map(r => {
    const a = n => (r[kol(n)] ?? '').trim()
    return { judul: a('aset'), kreator: a('kreator'), lisensi: a('lisensi'), link: a('sumber_url'), catatan: a('catatan') }
  })
}

/** episode = baris tabel episode (id, judul, tahap, folder, format, pilar). */
export function pindaiKonten(episode) {
  return {
    episode: episode.map(e => {
      const folder = e.folder || '', media = path.join(dirMedia(), e.id)
      const lokasi = [folder && path.join(folder, 'renders'), path.join(media, 'renders')].filter(Boolean)
      const render = lokasi.flatMap(d => isiFolder(d, /\.mp4$/i)).sort((a, b) => b.diubah.localeCompare(a.diubah))
      const gambar = /^(cover|sampul|thumb).*\.(jpe?g|png)$/i
      const sampul = [folder, ...lokasi].filter(Boolean).flatMap(d => isiFolder(d, gambar))[0]?.path ?? null
      const dokumen = (folder ? isiFolder(folder, /\.(md|csv|srt)$/i) : []).map(({ nama, path, diubah }) => ({ nama, path, diubah }))
      return { id: e.id, judul: e.judul, tahap: e.tahap, format: e.format ?? '', pilar: e.pilar ?? '', folder, media, render, sampul, dokumen, aset: folder ? bacaAset(path.join(folder, 'assets.csv')) : [] }
    }),
  }
}

const huruf = process.platform === 'win32' ? s => s.toLowerCase() : s => s
const didalam = (akar, p) => { const a = huruf(akar), x = huruf(p); return x === a || x.startsWith(a.endsWith(path.sep) ? a : a + path.sep) }
const akarSah = () => [dirDrive(), dirMedia()].map(d => { try { return fs.realpathSync(d) } catch { return null } }).filter(Boolean)

/** Sajikan berkas (dengan Range). Hanya path absolut di dalam akar yang diizinkan, dinilai SETELAH realpath. */
export function sajikanBerkas(req, res, diminta) {
  const tolak = (kode, pesan) => { res.writeHead(kode, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }); res.end(JSON.stringify({ galat: pesan })) }
  if (typeof diminta !== 'string' || !diminta || diminta.includes('\0') || !path.isAbsolute(diminta)) return tolak(400, 'Invalid path')
  let nyata
  try { nyata = fs.realpathSync(diminta) } catch {
    // tidak ada: 404 hanya kalau jalurnya memang di dalam akar (jangan bocorkan isi luar akar)
    const sah = [dirDrive(), dirMedia()].some(a => didalam(path.resolve(a), path.resolve(diminta)))
    return sah ? tolak(404, 'File not found') : tolak(403, 'Not allowed')
  }
  const jenis = JENIS[path.extname(nyata).toLowerCase()]
  if (!akarSah().some(a => didalam(a, nyata)) || !jenis) return tolak(403, 'Not allowed')
  let st
  try { st = fs.statSync(nyata) } catch { return tolak(404, 'File not found') }
  if (!st.isFile()) return tolak(404, 'File not found')
  const kepala = { 'Content-Type': jenis, 'Accept-Ranges': 'bytes', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' }
  let awal = 0, akhir = st.size - 1, kode = 200
  const rentang = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range ?? '')
  if (rentang && (rentang[1] || rentang[2])) {   // shortcut: satu rentang saja, cukup untuk <video>
    if (rentang[1]) { awal = Number(rentang[1]); if (rentang[2]) akhir = Math.min(Number(rentang[2]), akhir) }
    else { awal = Math.max(0, st.size - Number(rentang[2])) }
    if (awal > akhir || awal >= st.size) { res.writeHead(416, { 'Content-Range': `bytes */${st.size}` }); return res.end() }
    kode = 206; kepala['Content-Range'] = `bytes ${awal}-${akhir}/${st.size}`
  }
  kepala['Content-Length'] = st.size ? akhir - awal + 1 : 0
  res.writeHead(kode, kepala)
  if (!st.size) return res.end()
  const aliran = fs.createReadStream(nyata, { start: awal, end: akhir })
  aliran.on('error', () => res.destroy())
  res.on('close', () => aliran.destroy())
  aliran.pipe(res)
}
