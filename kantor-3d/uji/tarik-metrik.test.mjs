// Uji tarik-metrik terhadap Google & Meta tiruan. Tidak menyentuh kanal sungguhan. Jalankan: node --test uji/tarik-metrik.test.mjs
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import http from 'node:http'

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'tm-uji-'))
process.env.KANTOR_DIR = tmp
fs.writeFileSync(path.join(tmp, 'kanal.json'), JSON.stringify({ instagram: { nilai: { ig_user_id: 'IG1' } }, youtube: { nilai: { client_id: 'CID' } } }))
const { ubahKanal } = await import('../kanal.mjs')
ubahKanal('youtube', { rahasia: { client_secret: 'RAHASIA', refresh_token: 'SEGAR' } })
ubahKanal('instagram', { rahasia: { access_token: 'TOK' } })

const metode = []
const tiruan = http.createServer((req, res) => {
  const u = new URL(req.url, 'http://x'); metode.push(req.method)
  const kirim = (d, k = 200) => { res.writeHead(k, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(d)) }
  if (u.pathname === '/token') return kirim({ access_token: 'AKSES' })
  if (u.pathname === '/youtube/v3/videos') return req.headers.authorization === 'Bearer AKSES' ? kirim({ items: u.searchParams.get('id') === 'VID1' ? [{ statistics: { viewCount: '8', likeCount: '2', commentCount: '1' } }] : [] }) : kirim({ error: { message: 'auth' } }, 401)
  if (u.pathname === '/IG1/media') return u.searchParams.get('after') ? kirim({ data: [{ permalink: 'https://www.instagram.com/reel/KODE2/', like_count: 51, comments_count: 3 }] }) : kirim({ data: [{ permalink: 'https://www.instagram.com/reel/LAIN/', like_count: 1 }], paging: { next: `${base}/IG1/media?after=1` } })
  kirim({ error: { message: 'unknown ' + u.pathname } }, 404)
})
await new Promise(r => tiruan.listen(0, r))
const base = `http://127.0.0.1:${tiruan.address().port}`
Object.assign(process.env, { KANTOR_GOOGLE_TOKEN: `${base}/token`, KANTOR_YOUTUBE_API: base, KANTOR_META_GRAPH: base })
const { tarik } = await import('../tarik-metrik.mjs')
test.after(() => tiruan.close())

test('YouTube: tayangan, suka, komentar', async () => {
  assert.deepEqual(await tarik('youtube', 'https://www.youtube.com/shorts/VID1'), { tayangan: 8, suka: 2, komentar: 1 })
  await assert.rejects(tarik('youtube', 'https://www.youtube.com/shorts/NONE'), /tidak ditemukan/)
})
test('Instagram: cari posting di halaman kedua, suka + komentar', async () => {
  assert.deepEqual(await tarik('instagram', 'https://www.instagram.com/reel/KODE2/'), { suka: 51, komentar: 3 })
  await assert.rejects(tarik('instagram', 'https://www.instagram.com/reel/HILANG/'), /tidak ditemukan/)
})
test('hanya membaca (GET/token POST), tidak ada unggah', () => {
  assert.ok(metode.every(m => m === 'GET' || m === 'POST'))
  assert.equal(metode.filter(m => m === 'POST').length, 2)   // dua kali tukar token YouTube
})
