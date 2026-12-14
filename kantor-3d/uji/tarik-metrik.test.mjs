// Uji tarik-metrik terhadap Google & Meta tiruan. Tidak menyentuh kanal sungguhan. Jalankan: node --test uji/tarik-metrik.test.mjs
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import http from 'node:http'

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'tm-uji-'))
process.env.KANTOR_DIR = tmp
fs.writeFileSync(path.join(tmp, 'kanal.json'), JSON.stringify({ instagram: { nilai: { ig_user_id: 'IG1' } }, youtube: { nilai: { client_id: 'CID' } }, facebook: { nilai: { page_id: 'PG1' } } }))
const { ubahKanal } = await import('../kanal.mjs')
ubahKanal('youtube', { rahasia: { client_secret: 'RAHASIA', refresh_token: 'SEGAR' } })
ubahKanal('instagram', { rahasia: { access_token: 'TOK' } })
ubahKanal('facebook', { rahasia: { page_access_token: 'PTOK' } })
let izinInsight = false   // false = Meta menolak insights seperti sebelum Connect ulang

const metode = []
const tiruan = http.createServer((req, res) => {
  const u = new URL(req.url, 'http://x'); metode.push(req.method)
  const kirim = (d, k = 200) => { res.writeHead(k, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(d)) }
  if (u.pathname === '/token') return kirim({ access_token: 'AKSES' })
  if (u.pathname === '/youtube/v3/videos') return req.headers.authorization === 'Bearer AKSES' ? kirim({ items: u.searchParams.get('id') === 'VID1' ? [{ statistics: { viewCount: '8', likeCount: '2', commentCount: '1' } }] : [] }) : kirim({ error: { message: 'auth' } }, 401)
  if (u.pathname === '/youtube/v3/channels') return kirim({ items: [{ statistics: { subscriberCount: '41' } }] })
  if (u.pathname === '/IG1/media') return u.searchParams.get('after') ? kirim({ data: [{ id: 'M2', permalink: 'https://www.instagram.com/reel/KODE2/', like_count: 51, comments_count: 3 }] }) : kirim({ data: [{ id: 'M1', permalink: 'https://www.instagram.com/reel/LAIN/', like_count: 1 }], paging: { next: `${base}/IG1/media?after=1` } })
  const tolak = () => kirim({ error: { message: '(#200) read_insights permission missing' } }, 400)
  if (u.pathname === '/M2/insights') return izinInsight ? kirim({ data: [{ name: 'views', values: [{ value: 800 }] }, { name: 'saved', values: [{ value: 7 }] }, { name: 'shares', total_value: { value: 2 } }] }) : tolak()
  if (u.pathname === '/IG1') return kirim({ followers_count: 342 })
  if (u.pathname === '/PG1') return u.searchParams.get('access_token') === 'PTOK' ? kirim({ followers_count: 12 }) : kirim({ error: { message: 'token' } }, 400)
  if (u.pathname === '/V9') return kirim({ likes: { summary: { total_count: 4 } }, comments: { summary: { total_count: 1 } } })
  if (u.pathname === '/V9/video_insights') return izinInsight ? kirim({ data: [{ name: 'fb_reels_total_plays', values: [{ value: 320 }] }] }) : tolak()
  kirim({ error: { message: 'unknown ' + u.pathname } }, 404)
})
await new Promise(r => tiruan.listen(0, r))
const base = `http://127.0.0.1:${tiruan.address().port}`
Object.assign(process.env, { KANTOR_GOOGLE_TOKEN: `${base}/token`, KANTOR_YOUTUBE_API: base, KANTOR_META_GRAPH: base })
const { tarik, tarikFollower } = await import('../tarik-metrik.mjs')
test.after(() => tiruan.close())

test('YouTube: tayangan, suka, komentar', async () => {
  assert.deepEqual(await tarik('youtube', 'https://www.youtube.com/shorts/VID1'), { tayangan: 8, suka: 2, komentar: 1 })
  await assert.rejects(tarik('youtube', 'https://www.youtube.com/shorts/NONE'), /tidak ditemukan/)
})
test('Instagram: cari posting di halaman kedua; tanpa izin insights tetap suka + komentar dengan catatan', async () => {
  const r = await tarik('instagram', 'https://www.instagram.com/reel/KODE2/')
  assert.deepEqual([r.suka, r.komentar, r.tayangan], [51, 3, undefined]); assert.match(r.catatan, /instagram_manage_insights/)
  izinInsight = true
  assert.deepEqual(await tarik('instagram', 'https://www.instagram.com/reel/KODE2/'), { suka: 51, komentar: 3, tayangan: 800, simpan: 7, bagikan: 2 })
  izinInsight = false
  await assert.rejects(tarik('instagram', 'https://www.instagram.com/reel/HILANG/'), /tidak ditemukan/)
})
test('Facebook Reel: suka + komentar, tayangan kalau read_insights ada', async () => {
  assert.match((await tarik('facebook', 'https://www.facebook.com/reel/V9')).catatan, /read_insights/)
  izinInsight = true
  assert.deepEqual(await tarik('facebook', 'https://www.facebook.com/reel/V9'), { suka: 4, komentar: 1, tayangan: 320 })
  izinInsight = false
})
test('follower akun: YouTube, Instagram, Facebook; TikTok ditolak jelas', async () => {
  assert.deepEqual([await tarikFollower('youtube'), await tarikFollower('instagram'), await tarikFollower('facebook')], [41, 342, 12])
  await assert.rejects(tarikFollower('tiktok'), /belum bisa/)
})
test('hanya membaca (GET/token POST), tidak ada unggah', () => {
  assert.ok(metode.every(m => m === 'GET' || m === 'POST'))
  assert.equal(metode.filter(m => m === 'POST').length, 3)   // tiga kali tukar token YouTube (2 video + 1 follower)
})
