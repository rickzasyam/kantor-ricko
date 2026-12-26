// Uji sambungan TikTok (tiktok.mjs, rute server, perintah unggah) terhadap server TikTok tiruan.
// Tidak ada yang menyentuh TikTok sungguhan. Jalankan: node --test uji/tiktok.test.mjs
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import http from 'node:http'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'tt-uji-'))
process.env.KANTOR_DIR = path.join(tmp, 'kantor')
process.env.UNLAYER_DRIVE = path.join(tmp, 'drive')
process.env.UNLAYER_MEDIA = path.join(tmp, 'media')
process.env.KANTOR_TIKTOK_JEDA = '1'

// --- TikTok tiruan: refresh token berputar (yang lama mati setelah dipakai), unggah per potongan ---
const catat = { init: [], potong: [], status: 0 }
let refreshSah = 'SEGAR1', nomor = 1, gagal = null, macet = false, videoAkun = []
const tiruan = http.createServer(async (req, res) => {
  const u = new URL(req.url, 'http://x'), potong = []
  for await (const c of req) potong.push(c)
  const badan = Buffer.concat(potong)
  const kirim = (isi, kode = 200) => { res.writeHead(kode, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(isi)) }
  const ok = data => kirim({ data, error: { code: 'ok', message: '' } })
  if (u.pathname === '/v2/oauth/token/') {
    const p = new URLSearchParams(badan.toString())
    if (p.get('client_secret') !== 'RAHASIA') return kirim({ error: 'invalid_client', error_description: 'bad secret' }, 400)
    if (p.get('grant_type') === 'authorization_code') return p.get('code') === 'KODE'
      ? kirim({ access_token: 'AKSES1', refresh_token: refreshSah, open_id: 'OPEN1', scope: p.get('code') === 'KODE' ? 'user.info.basic,video.upload' : '' })
      : kirim({ error: 'invalid_grant' }, 400)
    if (p.get('grant_type') === 'refresh_token') {
      if (p.get('refresh_token') !== refreshSah) return kirim({ error: 'invalid_grant', error_description: `stale ${p.get('refresh_token')}` }, 400)
      refreshSah = `SEGAR${++nomor}`
      return kirim({ access_token: 'AKSES2', refresh_token: refreshSah, open_id: 'OPEN1', scope: 'user.info.basic,video.upload' })
    }
  }
  if (u.pathname === '/v2/user/info/') return req.headers.authorization === 'Bearer AKSES1' ? ok({ user: { open_id: 'OPEN1', display_name: 'Unlayer' } }) : kirim({ error: { code: 'access_token_invalid', message: 'x' } }, 401)
  if (u.pathname === '/v2/post/publish/inbox/video/init/') {
    catat.init.push({ auth: req.headers.authorization, isi: JSON.parse(badan.toString()) })
    return ok({ publish_id: 'PUB1', upload_url: `${basis}/unggah/PUB1` })
  }
  if (u.pathname === '/unggah/PUB1' && req.method === 'PUT') {
    catat.potong.push({ rentang: req.headers['content-range'], panjang: badan.length })
    const total = Number(req.headers['content-range'].split('/')[1]), akhir = Number(req.headers['content-range'].split('-')[1].split('/')[0])
    res.writeHead(akhir + 1 === total ? 201 : 206); return res.end()
  }
  if (u.pathname === '/v2/video/list/') return ok({ videos: videoAkun, has_more: false })
  if (u.pathname === '/v2/post/publish/status/fetch/') {
    catat.status++
    if (gagal) return ok({ status: 'FAILED', fail_reason: gagal })
    if (macet) return ok({ status: 'PROCESSING_UPLOAD' })
    return ok({ status: catat.status % 2 ? 'PROCESSING_UPLOAD' : 'SEND_TO_USER_INBOX' })
  }
  kirim({ error: { code: 'not_found', message: u.pathname } }, 404)
})
await new Promise(r => tiruan.listen(0, '127.0.0.1', r))
const basis = `http://127.0.0.1:${tiruan.address().port}`
Object.assign(process.env, { KANTOR_TIKTOK_AUTH: basis + '/auth', KANTOR_TIKTOK_API: basis })
test.after(() => tiruan.close())

const T = await import('../tiktok.mjs')
const K = await import('../kanal.mjs')
const S = await import('../studio.mjs')
const MB = 1024 * 1024

test('potongan unggah sesuai aturan TikTok', () => {
  assert.deepEqual(T.potongan(3 * MB), { chunk_size: 3 * MB, total_chunk_count: 1 })
  assert.deepEqual(T.potongan(64 * MB), { chunk_size: 64 * MB, total_chunk_count: 1 })
  assert.deepEqual(T.potongan(95 * MB + 7), { chunk_size: 10 * MB, total_chunk_count: 9 })   // potongan terakhir 15 MB + 7 byte
})

test('Connect TikTok: butuh client key + secret, minta video.upload, simpan refresh token di rahasia, state sekali pakai', async () => {
  assert.throws(() => T.mulaiConnect('https://kantor.x.ts.net/oauth/tiktok'), /Client key and Client secret/)
  K.ubahKanal('tiktok', { nilai: { client_key: 'KUNCI' }, rahasia: { client_secret: 'RAHASIA' } })
  const a = new URL(T.mulaiConnect('https://kantor.x.ts.net/oauth/tiktok')).searchParams
  assert.equal(a.get('client_key'), 'KUNCI'); assert.equal(a.get('scope'), 'user.info.basic,user.info.stats,video.upload,video.list')
  assert.equal(a.get('redirect_uri'), 'https://kantor.x.ts.net/oauth/tiktok')
  assert.deepEqual(await T.selesaiConnect(a.get('state'), 'KODE'), { akun: 'Unlayer' })
  await assert.rejects(T.selesaiConnect(a.get('state'), 'KODE'), /expired or was already used/)
  const tt = K.daftarKanal().find(k => k.id === 'tiktok')
  assert.equal(tt.status, 'api'); assert.equal(tt.nilai.open_id, 'OPEN1')
  assert.ok(!JSON.stringify(K.daftarKanal()).includes('SEGAR'), 'refresh token tidak keluar lewat daftar')
})

const video = path.join(tmp, 'UNL-001_v02.mp4')
fs.writeFileSync(video, Buffer.alloc(4321, 3))

test('kirim ke draf: refresh token berputar dan yang baru disimpan, berkas utuh, tunggu sampai masuk inbox', async () => {
  assert.deepEqual(await T.unggahKe('tiktok', { video }), { id: 'PUB1', url: '', draf: true })
  assert.equal(K.kredensial('tiktok').refresh_token, refreshSah, 'refresh token baru tersimpan')
  assert.deepEqual(catat.init.at(-1), { auth: 'Bearer AKSES2', isi: { source_info: { source: 'FILE_UPLOAD', video_size: 4321, chunk_size: 4321, total_chunk_count: 1 } } })
  assert.deepEqual(catat.potong.at(-1), { rentang: 'bytes 0-4320/4321', panjang: 4321 })
  // unggahan kedua memakai refresh token yang sudah diputar, jadi tidak gagal "stale"
  await T.unggahKe('tiktok', { video })
})

test('video ditolak TikTok dan galat token: pesan jelas tanpa membocorkan rahasia', async () => {
  gagal = 'duration_check_failed'
  try { await assert.rejects(T.unggahKe('tiktok', { video }), /duration_check_failed/) } finally { gagal = null }
  const sah = refreshSah
  K.ubahKanal('tiktok', { rahasia: { refresh_token: 'BASI' } })
  try { await assert.rejects(T.unggahKe('tiktok', { video }), e => !e.message.includes('BASI') && !e.message.includes('RAHASIA') && /\*\*\*/.test(e.message)) }
  finally { K.ubahKanal('tiktok', { rahasia: { refresh_token: sah } }) }
})

test('perintah unggah tiktok: dicatat dijadwalkan, caption dicetak untuk Pak Ricko, tidak dikirim dobel', async () => {
  const db = S.buka()
  const e = S.baru(db, { judul: 'Toren', oleh: 'pak-asep' })
  fs.writeFileSync(path.join(e.folder, 'ringkas-final-v02.md'), '# k')
  S.mintaOke(db, e.id, 'final', { versi: 'v02', oleh: 'pak-asep' }); S.putus(db, e.id, 'final', 'v02', 'setuju', { oleh: 'ricko' })
  fs.copyFileSync(video, path.join(e.folder, 'renders', `${e.id}_v02.mp4`))
  fs.writeFileSync(path.join(e.folder, 'publish.md'), '## TikTok\nCaption: Kenapa toren hijau?\nHashtag: #fyp\n')
  const jalankan = async (...a) => { try { const r = await promisify(execFile)(process.execPath, [path.resolve(import.meta.dirname, '..', '..', 'tools', 'unlayer.mjs'), 'unggah', e.id, ...a, '--oleh', 'ujang'], { env: process.env }); return { kode: 0, ...r } } catch (x) { return { kode: x.code, stdout: x.stdout, stderr: x.stderr } } }
  const r = await jalankan('tiktok')
  assert.equal(r.kode, 0, r.stderr)
  assert.match(r.stdout, /draf\/inbox TikTok[\s\S]*Bongkar #1: Kenapa toren hijau\?\n\n#fyp/)
  assert.deepEqual(S.lihat(db, e.id).tayang.map(t => [t.kanal, t.status]), [['tiktok', 'dijadwalkan']])
  const n = catat.init.length
  assert.match((await jalankan('tiktok')).stdout, /sudah terunggah \(dijadwalkan\), dilewati/)
  assert.equal(catat.init.length, n, 'tidak dikirim dua kali')
  db.close()
})

test('server menemukan draf yang sudah di-Post Pak Ricko di akun TikTok dan mencatatnya tayang', async () => {
  const db = S.buka(), draf = S.drafTiktok(db)[0]
  assert.match(draf.caption, /^Bongkar #1: Kenapa toren hijau\?/, 'caption draf disimpan untuk Home')
  assert.ok(draf.berkas.endsWith('_v02.mp4') && draf.diunggah)
  videoAkun = [{ id: '7001', title: 'Bongkar #1: kenapa TOREN hijau? #fyp', create_time: Math.floor(Date.now() / 1000), share_url: 'https://www.tiktok.com/@unlayer.id/video/7001?utm_source=x', duration: 3 }]
  process.env.KANTOR_TIKTOK_CEK = '100'
  const { mulaiServer } = await import('../server.mjs')
  // izin lama (tanpa video.list): server melapor, tidak menebak
  const sv = await mulaiServer({ port: 0 })
  try {
    const ambil = async () => (await fetch(`http://127.0.0.1:${sv.port}/api/studio`, { headers: { Authorization: 'Bearer ' + sv.token } })).json()
    const tunggu = async cek => { for (let i = 0; i < 40 && !cek(await ambil()); i++) await new Promise(r => setTimeout(r, 100)); return ambil() }
    assert.match((await tunggu(r => r.cekTiktok.galat)).cekTiktok.galat, /video\.list/)
    K.ubahKanal('tiktok', { nilai: { izin: 'user.info.basic,video.upload,video.list' } })
    const r = await tunggu(r => r.tayang.some(t => t.kanal === 'tiktok' && t.status === 'tayang'))
    const t = r.tayang.find(t => t.kanal === 'tiktok')
    assert.deepEqual([t.status, t.url, t.caption.slice(0, 10)], ['tayang', 'https://www.tiktok.com/@unlayer.id/video/7001', 'Bongkar #1'])
    assert.equal(r.cekTiktok.galat, '')
  } finally { sv.tutup(); delete process.env.KANTOR_TIKTOK_CEK; db.close() }
})

test('TikTok tidak memastikan drafnya: ditandai periksa lengkap dengan caption, dan tetap ditemukan otomatis setelah di-Post', async () => {
  const db = S.buka()
  const e = S.baru(db, { judul: 'Macet', oleh: 'pak-asep' })
  fs.writeFileSync(path.join(e.folder, 'ringkas-final-v02.md'), '# k')
  S.mintaOke(db, e.id, 'final', { versi: 'v02', oleh: 'pak-asep' }); S.putus(db, e.id, 'final', 'v02', 'setuju', { oleh: 'ricko' })
  fs.copyFileSync(video, path.join(e.folder, 'renders', `${e.id}_v02.mp4`))
  fs.writeFileSync(path.join(e.folder, 'publish.md'), '## TikTok\nCaption: Kenapa jalan cepat berlubang?\n')
  const jalankan = async () => { try { const r = await promisify(execFile)(process.execPath, [path.resolve(import.meta.dirname, '..', '..', 'tools', 'unlayer.mjs'), 'unggah', e.id, 'tiktok', '--oleh', 'ujang'], { env: process.env }); return { kode: 0, ...r } } catch (x) { return { kode: x.code, stdout: x.stdout, stderr: x.stderr } } }
  const baris = () => S.lihat(db, e.id).tayang[0]
  gagal = 'duration_check_failed'
  try { assert.equal((await jalankan()).kode, 1) } finally { gagal = null }
  assert.deepEqual([baris().status, /duration_check_failed/.test(baris().catatan)], ['gagal', true])
  macet = true
  try { assert.match((await jalankan()).stderr, /Kirim caption/) } finally { macet = false }
  assert.equal(baris().status, 'periksa'); assert.match(baris().caption, /Kenapa jalan cepat berlubang\?/)
  assert.equal(S.catatTiktokDitemukan(db, [{ id: '99', title: baris().caption, create_time: Date.now() / 1000, share_url: 'https://www.tiktok.com/@unlayer.id/video/99' }]), 1)
  assert.equal(baris().status, 'tayang')
  db.close()
})

test('link pendek TikTok diubah jadi link lengkap (nomor video dibutuhkan tarik metrik)', async () => {
  const lompat = { 'https://vt.tiktok.com/ABC/': 'https://www.tiktok.com/@unlayer.id/video/77?_r=1&_t=x' }
  const ambil = async u => ({ headers: new Headers(lompat[u] ? { location: lompat[u] } : {}) })
  assert.equal(await T.linkLengkap('https://vt.tiktok.com/ABC/', ambil), 'https://www.tiktok.com/@unlayer.id/video/77')
  assert.equal(await T.linkLengkap('https://www.tiktok.com/@u/video/88?lang=id', async () => assert.fail('link lengkap tidak perlu dibuka')), 'https://www.tiktok.com/@u/video/88')
  await assert.rejects(T.linkLengkap('https://vt.tiktok.com/MATI/', ambil), /full link/)
  await assert.rejects(T.linkLengkap('https://vt.tiktok.com/X/', async () => { throw new Error('offline') }), /full link/)
})

test('server: Connect TikTok wajib token kantor, redirect ke TikTok dengan alamat kembali /oauth/tiktok', async () => {
  const { mulaiServer } = await import('../server.mjs')
  const sv = await mulaiServer({ port: 0 })
  try {
    const b = `http://127.0.0.1:${sv.port}`
    assert.equal((await fetch(`${b}/api/tiktok/connect?asal=http://127.0.0.1`)).status, 401)
    const r = await fetch(`${b}/api/tiktok/connect?token=${sv.token}&asal=https://kantor.tail49d9cb.ts.net`, { redirect: 'manual' })
    assert.equal(r.status, 302)
    const lok = new URL(r.headers.get('location'))
    assert.equal(lok.origin + lok.pathname, basis + '/auth')
    assert.equal(lok.searchParams.get('redirect_uri'), 'https://kantor.tail49d9cb.ts.net/oauth/tiktok')
    assert.match(await (await fetch(`${b}/oauth/tiktok?state=palsu&code=KODE`)).text(), /Not connected: This sign-in link expired/)
  } finally { sv.tutup() }
})
