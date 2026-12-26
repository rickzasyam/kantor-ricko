// Uji sambungan YouTube (youtube.mjs, rute server, perintah unggah) terhadap server Google tiruan.
// Tidak ada yang menyentuh Google sungguhan. Jalankan: node --test uji/youtube.test.mjs
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import http from 'node:http'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'yt-uji-'))
process.env.KANTOR_DIR = path.join(tmp, 'kantor')
process.env.UNLAYER_DRIVE = path.join(tmp, 'drive')
process.env.UNLAYER_MEDIA = path.join(tmp, 'media')

// --- Google tiruan ---
const catat = { meta: [], unggah: [] }
let privasi = 'public', berikanRefresh = true, putus = false
const tiruan = http.createServer(async (req, res) => {
  const u = new URL(req.url, 'http://x'), potong = []
  for await (const c of req) potong.push(c)
  const badan = Buffer.concat(potong)
  const kirim = (isi, kode = 200, kepala = {}) => { res.writeHead(kode, { 'Content-Type': 'application/json', ...kepala }); res.end(JSON.stringify(isi)) }
  if (u.pathname === '/token') {
    const p = new URLSearchParams(badan.toString())
    if (p.get('grant_type') === 'authorization_code') return p.get('code') === 'KODE' && p.get('client_secret') === 'RAHASIA' ? kirim({ access_token: 'AKSES1', ...(berikanRefresh ? { refresh_token: 'SEGAR' } : {}) }) : kirim({ error: 'invalid_grant' }, 400)
    if (p.get('grant_type') === 'refresh_token') return p.get('refresh_token') === 'SEGAR' ? kirim({ access_token: 'AKSES2' }) : kirim({ error: 'invalid_grant', error_description: `bad ${p.get('refresh_token')}` }, 400)
  }
  if (u.pathname === '/youtube/v3/channels') return req.headers.authorization === 'Bearer AKSES1' ? kirim({ items: [{ id: 'UC123', snippet: { title: 'Unlayer' } }] }) : kirim({ error: { message: 'no auth' } }, 401)
  if (u.pathname === '/upload/youtube/v3/videos' && req.method === 'POST') {
    catat.meta.push({ auth: req.headers.authorization, ukuran: req.headers['x-upload-content-length'], isi: JSON.parse(badan.toString()) })
    return kirim({}, 200, { Location: `${basis}/upload/youtube/v3/videos?upload_id=U1` })
  }
  if (u.pathname === '/upload/youtube/v3/videos' && req.method === 'PUT') {
    catat.unggah.push({ auth: req.headers.authorization, panjang: badan.length })
    if (putus) return req.socket.destroy()
    return kirim({ id: 'VID1', status: { privacyStatus: privasi } })
  }
  kirim({ error: { message: 'unknown ' + u.pathname } }, 404)
})
await new Promise(r => tiruan.listen(0, '127.0.0.1', r))
const basis = `http://127.0.0.1:${tiruan.address().port}`
Object.assign(process.env, { KANTOR_GOOGLE_AUTH: basis + '/auth', KANTOR_GOOGLE_TOKEN: basis + '/token', KANTOR_YOUTUBE_API: basis })
test.after(() => tiruan.close())

const Y = await import('../youtube.mjs')
const K = await import('../kanal.mjs')
const S = await import('../studio.mjs')

test('judul Shorts: baris pertama caption, maksimal 100 karakter, tanpa < >', () => {
  assert.equal(Y.judulDari('Kenapa <air> toren hijau?\nJawabannya...'), 'Kenapa air toren hijau?')
  assert.equal([...Y.judulDari('x'.repeat(150))].length, 100)
  assert.equal(Y.judulDari(''), 'Unlayer')
})

test('Connect YouTube: butuh Client ID + secret, minta refresh token, simpan di rahasia, state sekali pakai', async () => {
  assert.throws(() => Y.mulaiConnect('https://kantor.x.ts.net/oauth/youtube'), /Client ID and Client secret/)
  K.ubahKanal('youtube', { nilai: { client_id: 'KLIEN' }, rahasia: { client_secret: 'RAHASIA' } })
  const a = new URL(Y.mulaiConnect('https://kantor.x.ts.net/oauth/youtube')).searchParams
  assert.equal(a.get('access_type'), 'offline'); assert.equal(a.get('prompt'), 'consent')
  assert.match(a.get('scope'), /youtube\.upload/)
  assert.equal(a.get('redirect_uri'), 'https://kantor.x.ts.net/oauth/youtube')
  berikanRefresh = false
  await assert.rejects(Y.selesaiConnect(a.get('state'), 'KODE'), /long-term key/)
  berikanRefresh = true
  const b = new URL(Y.mulaiConnect('https://kantor.x.ts.net/oauth/youtube')).searchParams
  assert.deepEqual(await Y.selesaiConnect(b.get('state'), 'KODE'), { kanal: 'Unlayer' })
  await assert.rejects(Y.selesaiConnect(b.get('state'), 'KODE'), /expired or was already used/)
  const yt = K.daftarKanal().find(k => k.id === 'youtube')
  assert.equal(yt.status, 'api'); assert.equal(yt.nilai.channel_id, 'UC123'); assert.equal(yt.nilai.client_id, 'KLIEN')
  assert.ok(!JSON.stringify(K.daftarKanal()).includes('SEGAR'), 'refresh token tidak pernah keluar lewat daftar')
})

const video = path.join(tmp, 'UNL-001_v02.mp4')
fs.writeFileSync(video, Buffer.alloc(4321, 3))

test('unggah Shorts: token disegarkan, metadata publik + bukan untuk anak, berkas utuh; privat terdeteksi', async () => {
  assert.deepEqual(await Y.unggahKe('youtube', { video, caption: 'Hook?\nIsi' }), { id: 'VID1', url: 'https://www.youtube.com/shorts/VID1', privat: false })
  const m = catat.meta.at(-1)
  assert.equal(m.auth, 'Bearer AKSES2'); assert.equal(m.ukuran, '4321')
  assert.equal(m.isi.snippet.title, 'Hook?'); assert.equal(m.isi.snippet.description, 'Hook?\nIsi')
  assert.deepEqual(m.isi.status, { privacyStatus: 'public', selfDeclaredMadeForKids: false })
  assert.deepEqual(catat.unggah.at(-1), { auth: 'Bearer AKSES2', panjang: 4321 })
  privasi = 'private'
  assert.equal((await Y.unggahKe('youtube', { video, caption: 'x' })).privat, true)
})

test('galat Google tidak pernah memuat refresh token', async () => {
  K.ubahKanal('youtube', { rahasia: { refresh_token: 'BASI' } })
  try { await assert.rejects(Y.unggahKe('youtube', { video, caption: 'x' }), e => !e.message.includes('BASI') && /\*\*\*/.test(e.message)) }
  finally { K.ubahKanal('youtube', { rahasia: { refresh_token: 'SEGAR' } }) }
})

test('perintah unggah youtube: video private dicatat dijadwalkan + URL, lalu tidak diunggah dobel', async () => {
  privasi = 'private'
  const db = S.buka()
  const e = S.baru(db, { judul: 'Toren', oleh: 'pak-asep' })
  fs.writeFileSync(path.join(e.folder, 'ringkas-final-v02.md'), '# k')
  S.mintaOke(db, e.id, 'final', { versi: 'v02', oleh: 'pak-asep' }); S.putus(db, e.id, 'final', 'v02', 'setuju', { oleh: 'ricko' })
  fs.copyFileSync(video, path.join(e.folder, 'renders', `${e.id}_v02.mp4`))
  fs.writeFileSync(path.join(e.folder, 'publish.md'), '## YouTube Shorts\nCaption: Kenapa toren hijau?\nHashtag: #shorts\n')
  const jalankan = async (...a) => { try { const r = await promisify(execFile)(process.execPath, [path.resolve(import.meta.dirname, '..', '..', 'tools', 'unlayer.mjs'), 'unggah', e.id, ...a, '--oleh', 'ujang'], { env: process.env }); return { kode: 0, ...r } } catch (x) { return { kode: x.code, stdout: x.stdout, stderr: x.stderr } } }
  assert.match((await jalankan('shopee')).stderr, /TikTok masih manual|tersedia untuk instagram, facebook, youtube, tiktok/)
  const r = await jalankan('youtube')
  assert.equal(r.kode, 0, r.stderr); assert.match(r.stdout, /PRIVATE https:\/\/www.youtube.com\/shorts\/VID1/)
  assert.equal(catat.meta.at(-1).isi.snippet.description, 'Bongkar #1: Kenapa toren hijau?\n\n#shorts')
  assert.deepEqual(S.lihat(db, e.id).tayang.map(t => [t.kanal, t.status, t.url]), [['youtube', 'dijadwalkan', 'https://www.youtube.com/shorts/VID1']])
  const n = catat.unggah.length
  assert.match((await jalankan('youtube')).stdout, /sudah terunggah \(dijadwalkan\), dilewati/)
  assert.equal(catat.unggah.length, n, 'tidak diunggah dua kali')
  // jawaban YouTube hilang sesudah berkas terkirim: ditandai, tidak diunggah ulang
  S.setTayang(db, e.id, 'youtube', { status: 'gagal', oleh: 'ujang' })
  putus = true
  try { assert.match((await jalankan('youtube')).stderr, /mungkin sudah tayang/) } finally { putus = false }
  assert.equal(S.lihat(db, e.id).tayang[0].status, 'periksa')
  const m = catat.unggah.length
  assert.match((await jalankan('youtube')).stdout, /mungkin sudah tayang/)
  assert.equal(catat.unggah.length, m, 'tidak diunggah ulang sebelum dicek')
  db.close()
})

test('server: Connect YouTube wajib token, redirect ke Google dengan alamat kembali /oauth/youtube', async () => {
  const { mulaiServer } = await import('../server.mjs')
  const sv = await mulaiServer({ port: 0 })
  try {
    const b = `http://127.0.0.1:${sv.port}`
    assert.equal((await fetch(`${b}/api/youtube/connect?asal=http://127.0.0.1`)).status, 401)
    const r = await fetch(`${b}/api/youtube/connect?token=${sv.token}&asal=https://kantor.tail49d9cb.ts.net`, { redirect: 'manual' })
    assert.equal(r.status, 302)
    const lok = new URL(r.headers.get('location'))
    assert.equal(lok.origin + lok.pathname, basis + '/auth')
    assert.equal(lok.searchParams.get('redirect_uri'), 'https://kantor.tail49d9cb.ts.net/oauth/youtube')
    assert.match(await (await fetch(`${b}/oauth/youtube?state=palsu&code=KODE`)).text(), /Not connected: This sign-in link expired/)
  } finally { sv.tutup() }
})
