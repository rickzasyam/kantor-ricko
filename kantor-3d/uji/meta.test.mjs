// Uji sambungan Meta (meta.mjs, rute server, perintah unggah) terhadap server Graph API tiruan.
// Tidak ada yang menyentuh Meta sungguhan. Jalankan: node --test uji/meta.test.mjs
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import http from 'node:http'
import { execFile, spawnSync } from 'node:child_process'
import { promisify } from 'node:util'

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'meta-uji-'))
process.env.KANTOR_DIR = path.join(tmp, 'kantor')
process.env.UNLAYER_DRIVE = path.join(tmp, 'drive')
process.env.UNLAYER_MEDIA = path.join(tmp, 'media')
process.env.KANTOR_META_JEDA = '5'

// --- Graph API tiruan ---
const catat = { unggah: [], panggil: [], foto: [], hapus: [], anak: [], carousel: null }
let putus = () => false, statusFb = null   // putus(jalur, param) = koneksi ditutup tanpa jawaban; statusFb = status video FB pengganti
let rusak = false, cekIg = 0, igGagal = 0, ig503 = 0   // igGagal/ig503 = berapa unggahan IG berikutnya yang ditolak / dijawab 503
const tiruan = http.createServer(async (req, res) => {
  const u = new URL(req.url, 'http://x'), potong = []
  for await (const c of req) potong.push(c)
  const badan = Buffer.concat(potong), p = req.method === 'POST' && !u.pathname.startsWith('/rupload') ? new URLSearchParams(badan.toString()) : u.searchParams
  const kirim = isi => { res.writeHead(isi.error ? 400 : 200, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(isi)) }
  const j = u.pathname.replace(/^\/graph\//, '')
  catat.panggil.push(`${req.method} ${j} ${p.get('access_token') ?? ''}`)
  if (putus(j, p)) return req.socket.destroy()
  if (u.pathname.startsWith('/rupload/')) { catat.unggah.push({ jalur: u.pathname, auth: req.headers.authorization, offset: req.headers.offset, ukuran: req.headers.file_size, panjang: badan.length })
    if (ig503 > 0 && u.pathname.includes('ig-api-upload') && ig503--) { res.writeHead(503); return res.end() }
    if (igGagal > 0 && u.pathname.includes('ig-api-upload') && igGagal--) { res.writeHead(400, { 'Content-Type': 'application/json' }); return res.end(JSON.stringify({ debug_info: { retriable: false, type: 'ProcessingFailedError', message: 'Request processing failed' } })) }
    return kirim({ success: true }) }
  if (rusak) return kirim({ error: { message: `Invalid token ${p.get('access_token')}` } })
  if (j === 'oauth/access_token') return kirim({ access_token: p.get('code') === 'KODE' ? 'PENDEK' : p.get('fb_exchange_token') === 'PENDEK' ? 'PANJANG' : 'SALAH' })
  if (j === 'me/accounts') return kirim(p.get('access_token') === 'PANJANG' ? { data: [{ id: '111', name: 'Unlayer', access_token: 'TOKENHALAMAN', instagram_business_account: { id: '222', username: 'unlayer.id' } }] } : { error: { message: 'bad token' } })
  if (j === '111/photos') { catat.foto.push(badan.includes('name="published"\r\n\r\nfalse')); return kirim({ id: 'F' + catat.foto.length }) }
  if (/^F\d+$/.test(j)) { if (req.method === 'DELETE') { catat.hapus.push(j); return kirim({ success: true }) } return kirim({ images: [{ width: 540, source: 'kecil' }, { width: 1080, source: `https://cdn.example/${j}.jpg` }] }) }
  if (j === '222/media' && p.get('is_carousel_item')) { catat.anak.push(p.get('image_url')); return kirim({ id: 'K' + catat.anak.length }) }
  if (j === '222/media' && p.get('media_type') === 'CAROUSEL') { catat.carousel = { anak: p.get('children'), caption: p.get('caption') }; return kirim({ id: 'CR' }) }
  if (/^(K\d+|CR)$/.test(j)) return kirim({ status_code: 'FINISHED' })
  if (j === '222/media_publish' && p.get('creation_id') === 'CR') return kirim({ id: 'M2' })
  if (j === 'M2') return kirim({ permalink: 'https://www.instagram.com/p/car/' })
  if (j === '222/media') return kirim({ id: 'C1', uri: `${basis}/rupload/ig-api-upload/C1` })
  if (j === 'C1') return kirim({ status_code: ++cekIg < 2 ? 'IN_PROGRESS' : 'FINISHED' })
  if (j === '222/media_publish') return kirim({ id: 'M1' })
  if (j === 'M1') return kirim({ permalink: 'https://www.instagram.com/reel/abc/' })
  if (j === '111/video_reels') return kirim(p.get('upload_phase') === 'start' ? { video_id: 'V1', upload_url: `${basis}/rupload/video-upload/V1` } : { success: p.get('video_state') === 'PUBLISHED' && !!p.get('description') })
  if (j === 'V1' && statusFb) return kirim({ status: statusFb })
  if (j === 'V1') return kirim({ status: { video_status: 'ready', publishing_phase: { status: 'complete' } } })
  kirim({ error: { message: 'unknown ' + j } })
})
await new Promise(r => tiruan.listen(0, '127.0.0.1', r))
const basis = `http://127.0.0.1:${tiruan.address().port}`
Object.assign(process.env, { KANTOR_META_GRAPH: basis + '/graph', KANTOR_META_WWW: basis + '/www', KANTOR_META_RUPLOAD: basis })
test.after(() => tiruan.close())

const M = await import('../meta.mjs')
const K = await import('../kanal.mjs')
const S = await import('../studio.mjs')

test('caption dari publish.md: bagian kanal, Caption + lanjutan + Hashtag, abaikan Label/Tautan', () => {
  const pub = '# Paket\nVideo: x\n\n## TikTok  jadwal: besok\nCaption: salah\n## Instagram Reels\nCaption: Kenapa air toren jadi hijau?\nBaris kedua jawabannya.\nHashtag: #sains #rumah\nLabel: konten AI ✓\n## Facebook Reels\nCaption: FB saja\n'
  assert.equal(M.captionPublish(pub, 'instagram'), 'Kenapa air toren jadi hijau?\nBaris kedua jawabannya.\n\n#sains #rumah')
  assert.equal(M.captionPublish(pub, 'facebook'), 'FB saja')
  assert.equal(M.captionPublish(pub, 'youtube'), '')
})

test('caption: baris Rujukan/Sumber ikut caption, bukan dibuang sebagai isian baru', () => {
  const pub = '## TikTok\nCaption: Kenapa?\n\nRujukan: CDC, FDA.\nSumber: ANTARA.\nHashtag: #sains\nLabel: konten AI ✓\nRujukan: catatan tim\n'
  assert.equal(M.captionPublish(pub, 'tiktok'), 'Kenapa?\n\nRujukan: CDC, FDA.\nSumber: ANTARA.\n\n#sains')
})

test('Connect: butuh App ID + secret, state sekali pakai, token halaman tersimpan di rahasia untuk FB dan IG', async () => {
  assert.throws(() => M.mulaiConnect('https://kantor.x.ts.net/oauth/meta'), /App ID and App secret/)
  K.ubahKanal('facebook', { nilai: { app_id: '999' }, rahasia: { app_secret: 'RAHASIAAPP' } })
  const alamat = new URL(M.mulaiConnect('https://kantor.x.ts.net/oauth/meta'))
  assert.equal(alamat.origin + alamat.pathname, basis + '/www/dialog/oauth')
  assert.equal(alamat.searchParams.get('redirect_uri'), 'https://kantor.x.ts.net/oauth/meta')
  assert.match(alamat.searchParams.get('scope'), /instagram_content_publish/)
  const state = alamat.searchParams.get('state')
  assert.deepEqual(await M.selesaiConnect(state, 'KODE'), { halaman: 'Unlayer', instagram: 'unlayer.id' })
  await assert.rejects(M.selesaiConnect(state, 'KODE'), /expired or was already used/)
  // Aplikasi baru (Facebook Login for Business): config_id menggantikan scope
  K.ubahKanal('facebook', { nilai: { app_id: '999', config_id: '555' } })
  const baru = new URL(M.mulaiConnect('https://kantor.x.ts.net/oauth/meta')).searchParams
  assert.equal(baru.get('config_id'), '555'); assert.equal(baru.get('scope'), null)
  const fb = K.daftarKanal().find(k => k.id === 'facebook'), ig = K.daftarKanal().find(k => k.id === 'instagram')
  assert.equal(fb.status, 'api'); assert.equal(fb.nilai.page_id, '111'); assert.equal(fb.nilai.app_id, '999')
  assert.equal(ig.status, 'api'); assert.equal(ig.nilai.ig_user_id, '222')
  assert.ok(!JSON.stringify(K.daftarKanal()).includes('TOKENHALAMAN'), 'token tidak pernah keluar lewat daftar')
  assert.equal(K.kredensial('instagram').access_token, 'TOKENHALAMAN')
})

const video = path.join(tmp, 'UNL-001_v02.mp4')
fs.writeFileSync(video, Buffer.alloc(12345, 7))

test('unggah Reels Instagram + Facebook: rupload dengan ukuran berkas utuh, tunggu selesai, kembalikan tautan', async () => {
  catat.unggah.length = 0
  assert.deepEqual(await M.unggahKe('instagram', { video, caption: 'Halo' }), { id: 'M1', url: 'https://www.instagram.com/reel/abc/', ringan: false })
  assert.deepEqual(await M.unggahKe('facebook', { video, caption: 'Halo' }), { id: 'V1', url: 'https://www.facebook.com/reel/V1' })
  assert.deepEqual(catat.unggah.map(u => [u.jalur, u.auth, u.offset, u.ukuran, u.panjang]), [
    ['/rupload/ig-api-upload/C1', 'OAuth TOKENHALAMAN', '0', '12345', 12345],
    ['/rupload/video-upload/V1', 'OAuth TOKENHALAMAN', '0', '12345', 12345]])
  await assert.rejects(M.unggahKe('youtube', { video, caption: 'x' }), /belum tersedia/)
})

const adaFfmpeg = spawnSync('ffmpeg', ['-version']).status === 0
test('Instagram menolak: ukuran penuh dicoba 2 kali, lalu versi 720p, menyerah setelah 5 kali dengan jalan keluar', { skip: !adaFfmpeg && 'butuh ffmpeg' }, async () => {
  const asli = path.join(tmp, 'UNL-002_v01.mp4')
  const b = spawnSync('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', 'testsrc2=s=1080x1920:r=30:d=0.5', '-f', 'lavfi', '-i', 'sine=d=0.5', '-c:v', 'libx264', '-preset', 'ultrafast', '-c:a', 'aac', asli], { encoding: 'utf8' })
  assert.equal(b.status, 0, b.stderr)
  const penuh = fs.statSync(asli).size, sisa = () => fs.readdirSync(os.tmpdir()).filter(f => f.startsWith('ig-720p-')).length, awal = sisa()
  const coba = async gagal => { catat.unggah.length = 0; igGagal = gagal; try { return await M.unggahKe('instagram', { video: asli, caption: 'x' }) } finally { igGagal = 0 } }
  const terbit = ringan => ({ id: 'M1', url: 'https://www.instagram.com/reel/abc/', ringan })
  assert.deepEqual(await coba(1), terbit(false), 'gagal sekali di ambang: ukuran penuh tetap dipakai')
  assert.deepEqual(catat.unggah.map(u => u.panjang), [penuh, penuh])
  assert.deepEqual(await coba(2), terbit(true))
  assert.deepEqual(catat.unggah.map(u => u.panjang === penuh), [true, true, false])
  assert.equal(fs.statSync(asli).size, penuh, 'video yang di-oke tidak tersentuh')
  await assert.rejects(coba(99), /Request processing failed \(5 kali berturut-turut, termasuk versi 720p\).*Ujang memeriksa.*Jangan minta Pak Ricko/)
  assert.equal(catat.unggah.length, 5)
  assert.equal(sisa(), awal, 'berkas sementara dibersihkan')
})

test('versi 720p gagal dibuat: galatnya jelas dan tidak ada yang terbit', async () => {
  catat.panggil.length = 0; igGagal = 99
  try { await assert.rejects(M.unggahKe('instagram', { video, caption: 'x' }), /versi 720p gagal dibuat/) } finally { igGagal = 0 }
  assert.ok(!catat.panggil.some(p => p.includes('media_publish')))
})

test('gangguan sesaat (HTTP 503, sambungan putus) diulang tanpa turun ke 720p; yang terbit tetap satu', async () => {
  let jatah = { '222/media': 1, '/rupload/ig-api-upload/C1': 1 }
  putus = j => jatah[j] > 0 && jatah[j]--
  catat.panggil.length = 0; catat.unggah.length = 0; ig503 = 1
  try {
    assert.equal((await M.unggahKe('instagram', { video, caption: 'x' })).ringan, false)
    assert.deepEqual(catat.unggah.map(u => u.panjang), [12345, 12345])
    assert.equal(catat.panggil.filter(p => p.startsWith('POST 222/media_publish')).length, 1)
    catat.panggil.length = 0; ig503 = 99
    await assert.rejects(M.unggahKe('instagram', { video, caption: 'x' }), /HTTP 503 \(5 kali berturut-turut\)/)
    assert.ok(!catat.panggil.some(p => p.includes('media_publish')))
  } finally { putus = () => false; ig503 = 0 }
})

test('galat Meta tidak pernah memuat token', async () => {
  rusak = true
  try { await assert.rejects(M.unggahKe('facebook', { video, caption: 'x' }), e => !e.message.includes('TOKENHALAMAN') && /\*\*\*/.test(e.message)) }
  finally { rusak = false }
})

test('perintah unggah: ditolak tanpa oke final, --coba menampilkan caption, unggah mencatat URL dan tidak dobel', async () => {
  const db = S.buka()
  const e = S.baru(db, { judul: 'Toren', oleh: 'pak-asep' })
  const jalankan = async (...a) => { try { const r = await promisify(execFile)(process.execPath, [path.resolve(import.meta.dirname, '..', '..', 'tools', 'unlayer.mjs'), 'unggah', e.id, ...a, '--oleh', 'ujang'], { env: process.env }); return { kode: 0, ...r } } catch (x) { return { kode: x.code, stdout: x.stdout, stderr: x.stderr } } }
  assert.match((await jalankan('meta')).stderr, /belum oke final/)
  fs.writeFileSync(path.join(e.folder, 'ringkas-final-v02.md'), '# k')
  S.mintaOke(db, e.id, 'final', { versi: 'v02', oleh: 'pak-asep' }); S.putus(db, e.id, 'final', 'v02', 'setuju', { oleh: 'ricko' })
  assert.match((await jalankan('meta')).stderr, /Video tidak ada/)
  fs.copyFileSync(video, path.join(e.folder, 'renders', `${e.id}_v02.mp4`))
  assert.match((await jalankan('meta')).stderr, /Caption instagram tidak ditemukan/)
  fs.writeFileSync(path.join(e.folder, 'publish.md'), '## Instagram Reels\nCaption: IG cap\n## Facebook Reels\nCaption: FB cap\n')
  assert.match((await jalankan('meta', '--coba', 'ya')).stdout, /\[coba\] instagram[\s\S]*IG cap[\s\S]*\[coba\] facebook[\s\S]*FB cap/)
  assert.equal(S.lihat(db, e.id).tayang.length, 0, 'coba tidak mencatat apa pun')
  assert.match((await jalankan('meta', '--video', video.replace('_v02', '_v01'))).stderr, /bukan versi yang di-oke/)
  const r = await jalankan('meta')
  assert.equal(r.kode, 0, r.stderr); assert.match(r.stdout, /instagram: tayang https:\/\/www.instagram.com\/reel\/abc\//)
  assert.deepEqual(S.lihat(db, e.id).tayang.map(t => [t.kanal, t.status, t.url]), [['facebook', 'tayang', 'https://www.facebook.com/reel/V1'], ['instagram', 'tayang', 'https://www.instagram.com/reel/abc/']])
  assert.match((await jalankan('instagram')).stdout, /sudah terunggah \(tayang\), dilewati/)
  db.close()
})

test('unggahan terputus: sesudah perintah terbit ditandai periksa dan tidak diulang; sebelum itu boleh langsung diulang', async () => {
  const db = S.buka()
  const e = S.baru(db, { judul: 'Putus', oleh: 'pak-asep' })
  fs.writeFileSync(path.join(e.folder, 'ringkas-final-v02.md'), '# k')
  S.mintaOke(db, e.id, 'final', { versi: 'v02', oleh: 'pak-asep' }); S.putus(db, e.id, 'final', 'v02', 'setuju', { oleh: 'ricko' })
  fs.copyFileSync(video, path.join(e.folder, 'renders', `${e.id}_v02.mp4`))
  fs.writeFileSync(path.join(e.folder, 'publish.md'), '## Instagram Reels\nCaption: IG cap\n## Facebook Reels\nCaption: FB cap\n')
  const unggah = async k => { try { const r = await promisify(execFile)(process.execPath, [path.resolve(import.meta.dirname, '..', '..', 'tools', 'unlayer.mjs'), 'unggah', e.id, k, '--oleh', 'ujang'], { env: process.env }); return { kode: 0, ...r } } catch (x) { return { kode: x.code, stdout: x.stdout, stderr: x.stderr } } }
  const baris = k => S.lihat(db, e.id).tayang.find(t => t.kanal === k), terbit = () => catat.panggil.filter(p => p.includes('media_publish')).length
  try {
    putus = j => j.startsWith('/rupload/')                       // video belum sampai: pasti belum tayang
    assert.equal((await unggah('instagram')).kode, 1)
    assert.equal(baris('instagram'), undefined, 'boleh langsung diulang')

    for (const jawabanHilang of ['222/media_publish', 'M1']) {   // jawaban terbit hilang; terbit tapi tautannya gagal diambil
      putus = j => j === jawabanHilang
      const r = await unggah('instagram')
      assert.equal(r.kode, 1); assert.match(r.stderr, /mungkin sudah tayang[\s\S]*--status tayang --url[\s\S]*--status gagal/)
      assert.equal(baris('instagram').status, 'periksa')
      assert.equal(S.lihat(db, e.id).episode.tahap, 'siap', 'belum terbukti tayang')
      assert.ok(S.lihat(db, e.id).episode.nomor, 'nomor di caption yang mungkin sudah publik tidak boleh dipakai episode lain')
      putus = () => false
      const n = terbit()
      assert.match((await unggah('instagram')).stdout, /mungkin sudah tayang/)
      assert.equal(terbit(), n, 'tidak dikirim dua kali')
      S.setTayang(db, e.id, 'instagram', { status: 'gagal', catatan: 'dicek, tidak ada di kanal', oleh: 'ujang' })
    }
    assert.match((await unggah('instagram')).stdout, /instagram: tayang/)

    putus = (j, p) => j === '111/video_reels' && p.get('upload_phase') === 'finish'
    assert.equal((await unggah('facebook')).kode, 1); assert.equal(baris('facebook').status, 'periksa')
    putus = () => false
    S.setTayang(db, e.id, 'facebook', { status: 'gagal', oleh: 'ujang' })
    statusFb = { video_status: 'error', processing_phase: { status: 'error', error: { message: 'bad codec' } } }
    assert.equal((await unggah('facebook')).kode, 1)
    assert.deepEqual([baris('facebook').status, /bad codec/.test(baris('facebook').catatan)], ['gagal', true], 'ditolak tegas = tidak perlu dicek')
  } finally { putus = () => false; statusFb = null }
  db.close()
})

test('carousel Instagram: slide versi oke dititipkan sebagai foto Page tak terbit, dijemput IG, lalu titipan dihapus', async () => {
  const db = S.buka()
  const e = S.baru(db, { judul: 'Slide', oleh: 'pak-asep' })
  fs.writeFileSync(path.join(e.folder, 'ringkas-final-v03.md'), '# k')
  S.mintaOke(db, e.id, 'final', { versi: 'v03', oleh: 'pak-asep' }); S.putus(db, e.id, 'final', 'v03', 'setuju', { oleh: 'ricko' })
  for (const n of ['v03_02', 'v03_01', 'v03_03', 'v02_01']) fs.writeFileSync(path.join(e.folder, 'renders', `${e.id}-carousel_${n}.png`), 'png ' + n)
  const cap = path.join(tmp, 'carousel.txt'); fs.writeFileSync(cap, 'Geser untuk lihat caranya.')
  const jalankan = async (...a) => { try { const r = await promisify(execFile)(process.execPath, [path.resolve(import.meta.dirname, '..', '..', 'tools', 'unlayer.mjs'), 'unggah', e.id, ...a, '--oleh', 'ujang'], { env: process.env }); return { kode: 0, ...r } } catch (x) { return { kode: x.code, stdout: x.stdout, stderr: x.stderr } } }
  assert.match((await jalankan('meta', '--jenis', 'carousel', '--caption-file', cap)).stderr, /Carousel hanya ke Instagram/)
  // episode yang memakai model CC BY: ditolak sebelum apa pun diunggah selama kreditnya belum ada di halaman Credits situs
  fs.writeFileSync(path.join(e.folder, 'kredit.md'), '# Kredit\n\n- `simready/ember.glb`: Ember karya NVIDIA, NVIDIA SimReady, CC BY 4.0, https://x\n')
  process.env.UNLAYER_SITUS = path.join(tmp, 'situs'); fs.mkdirSync(process.env.UNLAYER_SITUS, { recursive: true })
  assert.match((await jalankan('instagram', '--jenis', 'carousel', '--caption-file', cap)).stderr, /memakai aset CC BY tapi kreditnya belum ada di https:\/\/unlayer-id.github.io\/kredit.html/)
  assert.equal(catat.foto.length, 0, 'belum ada yang diunggah')
  fs.writeFileSync(path.join(process.env.UNLAYER_SITUS, 'kredit.json'), JSON.stringify({ aset: [{ sumber: 'NVIDIA SimReady', judul: 'Ember', episode: [e.id] }] }))
  const r = await jalankan('instagram', '--jenis', 'carousel', '--caption-file', cap)
  assert.equal(r.kode, 0, r.stderr); assert.match(r.stdout, /3 slide carousel[\s\S]*instagram: tayang https:\/\/www.instagram.com\/p\/car\//)
  assert.deepEqual(catat.foto, [true, true, true], 'foto Page tidak diterbitkan')
  assert.deepEqual(catat.anak, ['https://cdn.example/F1.jpg', 'https://cdn.example/F2.jpg', 'https://cdn.example/F3.jpg'], 'versi lama tidak ikut, ukuran terbesar')
  assert.equal(catat.carousel.anak, 'K1,K2,K3'); assert.match(catat.carousel.caption, /^Bongkar #\d+: Geser untuk lihat caranya.$/)
  assert.deepEqual(catat.hapus, ['F1', 'F2', 'F3'], 'titipan dihapus')
  assert.deepEqual(S.lihat(db, e.id).tayang.map(t => [t.kanal, t.jenis, t.status, t.url]), [['instagram', 'carousel', 'tayang', 'https://www.instagram.com/p/car/']])
  db.close()
})

test('server: Connect wajib token dan asal sah; kembalian dengan state salah tidak menyimpan apa pun', async () => {
  const { mulaiServer } = await import('../server.mjs')
  const sv = await mulaiServer({ port: 0 })
  try {
    const b = `http://127.0.0.1:${sv.port}`
    assert.equal((await fetch(`${b}/api/meta/connect?asal=http://127.0.0.1`)).status, 401)
    assert.equal((await fetch(`${b}/api/meta/connect?token=${sv.token}&asal=https://evil.example.com`)).status, 400)
    const r = await fetch(`${b}/api/meta/connect?token=${sv.token}&asal=https://kantor.tail49d9cb.ts.net`, { redirect: 'manual' })
    assert.equal(r.status, 302)
    assert.equal(new URL(r.headers.get('location')).searchParams.get('redirect_uri'), 'https://kantor.tail49d9cb.ts.net/oauth/meta')
    const t = await (await fetch(`${b}/oauth/meta?state=palsu&code=KODE`)).text()
    assert.match(t, /Not connected: This sign-in link expired/)
    const batal = await (await fetch(`${b}/oauth/meta?error=access_denied&error_description=%3Cb%3EUser%20denied%3C/b%3E`)).text()
    assert.match(batal, /Not connected: &#60;b&#62;User denied/)
  } finally { sv.tutup() }
})
