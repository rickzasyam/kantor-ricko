// Uji pemindai konten + /api/berkas (akar yang diizinkan, realpath, ekstensi, Range, token).
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'konten-uji-'))
const DRIVE = path.join(tmp, 'drive'), MEDIA = path.join(tmp, 'media'), LUAR = path.join(tmp, 'luar')
Object.assign(process.env, { KANTOR_DIR: path.join(tmp, 'kantor'), UNLAYER_DRIVE: DRIVE, UNLAYER_MEDIA: MEDIA })
const { pindaiKonten, bacaCsv } = await import('../konten.mjs')
const { mulaiServer } = await import('../server.mjs')
const S = await import('../studio.mjs')

const folder = path.join(DRIVE, 'Episode 001 - Satu')
fs.mkdirSync(path.join(folder, 'renders'), { recursive: true }); fs.mkdirSync(path.join(MEDIA, 'UNL-001', 'renders'), { recursive: true }); fs.mkdirSync(LUAR, { recursive: true })
const VIDEO = Buffer.from('0123456789'.repeat(100))   // 1000 byte
fs.writeFileSync(path.join(folder, 'renders', 'a.mp4'), VIDEO)
fs.writeFileSync(path.join(MEDIA, 'UNL-001', 'renders', 'b.mp4'), VIDEO)
const lama = new Date(Date.now() - 86400000); fs.utimesSync(path.join(folder, 'renders', 'a.mp4'), lama, lama)
fs.writeFileSync(path.join(folder, 'renders', 'cover_v1.png'), 'png')
fs.writeFileSync(path.join(folder, 'brief.md'), '# Brief é')
fs.writeFileSync(path.join(folder, 'notes.docx'), 'x')
fs.writeFileSync(path.join(folder, 'assets.csv'), 'aset,jenis,kreator,sumber_url,lisensi,dipakai_di,perubahan,catatan\nFoto,gambar,Jane,https://x,CC BY 4.0,s1,,"a, ""b"""\n\n')
fs.writeFileSync(path.join(LUAR, 'rahasia.txt'), 'RAHASIA')
fs.writeFileSync(path.join(folder, 'x.exe'), 'MZ')

test('pindaiKonten: render terbaru dulu, sampul, dokumen, aset; folder hilang tidak error', () => {
  const { episode } = pindaiKonten([{ id: 'UNL-001', judul: 'Satu', tahap: 'qc', folder }, { id: 'UNL-009', judul: 'Hilang', tahap: 'ide', folder: path.join(DRIVE, 'tidak-ada') }, { id: 'UNL-010', judul: 'Tanpa', tahap: 'ide', folder: '' }])
  const e = episode[0]
  assert.deepEqual(e.render.map(r => r.nama), ['b.mp4', 'a.mp4'])
  assert.equal(e.render[0].ukuran, 1000)
  assert.equal(e.sampul, path.join(folder, 'renders', 'cover_v1.png'))
  assert.deepEqual(e.dokumen.map(d => d.nama).sort(), ['assets.csv', 'brief.md'])
  assert.deepEqual(e.aset, [{ judul: 'Foto', kreator: 'Jane', lisensi: 'CC BY 4.0', link: 'https://x', catatan: 'a, "b"' }])
  for (const x of episode.slice(1)) { assert.deepEqual([x.render, x.dokumen, x.aset, x.sampul], [[], [], [], null]) }
  assert.deepEqual(bacaCsv('a,b\r\n1,"2\n3"\r\n'), [['a', 'b'], ['1', '2\n3']])
})

test('/api/berkas: akar, ekstensi, traversal, junction, Range, token; /api/konten', async () => {
  const db = S.buka(); S.baru(db, { judul: 'Satu', oleh: 'ricko' }); db.close()   // folder dari studio (kosong), cukup untuk rute
  const s = await mulaiServer({ port: 0 })
  try {
    const dasar = `http://127.0.0.1:${s.port}`, h = { Authorization: `Bearer ${s.token}` }
    const berkas = (p, extra = {}) => fetch(`${dasar}/api/berkas?path=${encodeURIComponent(p)}`, { headers: { ...h, ...extra } })
    assert.equal((await fetch(`${dasar}/api/berkas?path=${encodeURIComponent(path.join(folder, 'brief.md'))}`)).status, 401)
    assert.equal((await fetch(`${dasar}/api/berkas?token=${s.token}&path=${encodeURIComponent(path.join(folder, 'brief.md'))}`)).status, 200)   // ?token= untuk <video>/<img>

    const md = await berkas(path.join(folder, 'brief.md'))
    assert.equal(md.status, 200); assert.equal(md.headers.get('content-type'), 'text/plain; charset=utf-8'); assert.equal(await md.text(), '# Brief é')
    assert.equal((await berkas(path.join(MEDIA, 'UNL-001', 'renders', 'b.mp4'))).headers.get('content-type'), 'video/mp4')

    assert.equal((await berkas(path.join(folder, 'x.exe'))).status, 403)           // ekstensi tidak diizinkan
    assert.equal((await berkas(path.join(folder, 'notes.docx'))).status, 403)
    assert.equal((await berkas(path.join(LUAR, 'rahasia.txt'))).status, 403)        // di luar akar
    assert.equal((await berkas(path.join(folder, '..', '..', 'luar', 'rahasia.txt'))).status, 403)   // traversal ..
    assert.equal((await berkas(folder + path.sep + '..' + path.sep + '..' + path.sep + 'luar' + path.sep + 'rahasia.txt')).status, 403)
    assert.equal((await berkas(path.join(tmp, 'drive-lain', 'x.txt'))).status, 403) // awalan sama, akar beda
    assert.equal((await berkas(path.join(os.homedir(), '.kantor-ricko', 'token.txt'))).status, 403)
    if (process.platform === 'win32') assert.equal((await berkas('C:\\Windows\\win.ini')).status, 403)   // drive/akar lain
    assert.equal((await berkas('relatif/brief.md')).status, 400)
    assert.equal((await berkas(path.join(folder, 'tidak-ada.md'))).status, 404)
    assert.equal((await fetch(`${dasar}/api/berkas`, { headers: h })).status, 400)

    // junction/symlink di dalam akar yang menunjuk keluar: ditolak setelah realpath
    let tautan = false
    try { fs.symlinkSync(LUAR, path.join(folder, 'tautan'), 'junction'); tautan = true } catch {}
    if (tautan) assert.equal((await berkas(path.join(folder, 'tautan', 'rahasia.txt'))).status, 403)
    else console.warn('junction tidak bisa dibuat: tes tautan dilewati')

    // Range
    const r1 = await berkas(path.join(folder, 'renders', 'a.mp4'), { Range: 'bytes=10-19' })
    assert.equal(r1.status, 206); assert.equal(r1.headers.get('content-range'), 'bytes 10-19/1000'); assert.equal(await r1.text(), '0123456789')
    const r2 = await berkas(path.join(folder, 'renders', 'a.mp4'), { Range: 'bytes=990-' })
    assert.equal(r2.status, 206); assert.equal((await r2.arrayBuffer()).byteLength, 10)
    const r3 = await berkas(path.join(folder, 'renders', 'a.mp4'), { Range: 'bytes=-5' })
    assert.equal(r3.status, 206); assert.equal(await r3.text(), '56789')
    assert.equal((await berkas(path.join(folder, 'renders', 'a.mp4'), { Range: 'bytes=5000-6000' })).status, 416)
    const penuh = await berkas(path.join(folder, 'renders', 'a.mp4'))
    assert.equal(penuh.status, 200); assert.equal(penuh.headers.get('accept-ranges'), 'bytes'); assert.equal((await penuh.arrayBuffer()).byteLength, 1000)

    // /api/konten: episode dari DB, tidak pernah 500
    const k = await fetch(`${dasar}/api/konten`, { headers: h })
    assert.equal(k.status, 200)
    const { episode } = await k.json()
    assert.equal(episode[0].id, 'UNL-001'); assert.ok(Array.isArray(episode[0].render))
  } finally { await s.tutup() }
})
