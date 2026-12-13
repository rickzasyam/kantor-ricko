// Uji tautan affiliate Shopee (shopee.mjs + perintah tautan-shopee) terhadap Open API Shopee tiruan.
// Tidak ada yang menyentuh Shopee sungguhan. Jalankan: node --test uji/shopee.test.mjs
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import http from 'node:http'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'shp-uji-'))
process.env.KANTOR_DIR = path.join(tmp, 'kantor')
process.env.UNLAYER_DRIVE = path.join(tmp, 'drive')
process.env.UNLAYER_MEDIA = path.join(tmp, 'media')

// --- Shopee tiruan: memeriksa tanda tangan persis seperti aturan dokumentasi ---
const catat = []
let tolak = null
const tiruan = http.createServer(async (req, res) => {
  const potong = []
  for await (const c of req) potong.push(c)
  const isi = Buffer.concat(potong).toString()
  const kirim = d => { res.writeHead(200, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(d)) }
  const m = /^SHA256 Credential=(\w+), Timestamp=(\d+), Signature=([0-9a-f]{64})$/.exec(req.headers.authorization ?? '')
  const { tandaTangan } = await import('../shopee.mjs')
  if (!m || m[1] !== 'APP1' || m[3] !== tandaTangan('APP1', m[2], isi, 'RAHASIA')) return kirim({ errors: [{ message: 'auth', extensions: { code: 10020, message: 'Invalid Signature RAHASIA' } }] })
  catat.push(JSON.parse(isi).query)
  if (tolak) return kirim({ errors: [{ message: 'err', extensions: { code: 11000, message: tolak } }] })
  const sub = /subIds:(\[[^\]]*\])/.exec(JSON.parse(isi).query)
  kirim({ data: { generateShortLink: { shortLink: `https://s.shopee.co.id/${sub ? JSON.parse(sub[1]).join('-') : 'polos'}` } } })
})
await new Promise(r => tiruan.listen(0, '127.0.0.1', r))
process.env.KANTOR_SHOPEE_API = `http://127.0.0.1:${tiruan.address().port}/graphql`
test.after(() => tiruan.close())

const P = await import('../shopee.mjs')
const K = await import('../kanal.mjs')
const S = await import('../studio.mjs')
const PRODUK = 'https://shopee.co.id/Moka-Pot-Bialetti-i.123.456'

test('tanda tangan cocok dengan contoh dokumentasi Shopee', () => {
  const isi = '{"query":"{\\nbrandOffer{\\n    nodes{\\n        commissionRate\\n        offerName\\n    }\\n}\\n}"}'
  assert.equal(P.tandaTangan('123456', 1577836800, isi, 'demo'), 'dc88d72feea70c80c52c3399751a7d34966763f51a7f056aa070a5e9df645412')
})

test('tanpa kunci atau dengan link bukan Shopee: ditolak sebelum memanggil Shopee', async () => {
  await assert.rejects(P.tautanShopee(PRODUK), /Kunci Shopee belum diisi/)
  K.ubahKanal('shopee', { nilai: { app_id: 'APP1' }, rahasia: { app_secret: 'RAHASIA' } })
  await assert.rejects(P.tautanShopee('https://tokopedia.com/x'), /link Shopee Indonesia/)
  await assert.rejects(P.tautanShopee('bukan link'), /tidak sah/)
  assert.equal(catat.length, 0)
})

test('link pendek dibuat, sub ID dibersihkan, galat Shopee disensor', async () => {
  assert.equal(await P.tautanShopee(PRODUK, ['UNL-002', 'tiktok']), 'https://s.shopee.co.id/UNL002-tiktok')
  assert.match(catat.at(-1), /originUrl:"https:\/\/shopee\.co\.id\/Moka-Pot-Bialetti-i\.123\.456"/)
  assert.equal(await P.tautanShopee(PRODUK), 'https://s.shopee.co.id/polos')
  tolak = 'produk RAHASIA tidak ikut program'
  const g = await P.tautanShopee(PRODUK).catch(e => e)
  tolak = null
  assert.match(g.message, /kode 11000/); assert.ok(!g.message.includes('RAHASIA'), 'secret tidak bocor')
  K.ubahKanal('shopee', { rahasia: { app_secret: 'SALAH' } })
  await assert.rejects(P.tautanShopee(PRODUK), /kode 10020, tanda tangan ditolak/)
  K.ubahKanal('shopee', { rahasia: { app_secret: 'RAHASIA' } })
})

test('CLI tautan-shopee: satu link per kanal dan tercatat di riwayat episode', async () => {
  const db = S.buka()
  const e = S.baru(db, { judul: 'Moka Pot', oleh: 'pak-asep' })
  const jalankan = async (...a) => { try { const r = await promisify(execFile)(process.execPath, [path.resolve(import.meta.dirname, '..', '..', 'tools', 'unlayer.mjs'), 'tautan-shopee', e.id, ...a, '--oleh', 'kokom'], { env: process.env }); return { kode: 0, ...r } } catch (x) { return { kode: x.code, stdout: x.stdout, stderr: x.stderr } } }
  const r = await jalankan(PRODUK)
  assert.equal(r.kode, 0, r.stderr)
  const id = e.id.replace(/[^A-Za-z0-9]/g, '')
  for (const k of S.KANAL) assert.match(r.stdout, new RegExp(`${k}: https://s\\.shopee\\.co\\.id/${id}-${k}`))
  assert.match(S.lihat(db, e.id).log.map(x => JSON.stringify(x)).join('\n'), /tautan Shopee/)
  const satu = await jalankan(PRODUK, '--kanal', 'instagram')
  assert.equal(satu.stdout.trim().split('\n').filter(b => b.startsWith('instagram:')).length, 1)
  assert.equal((await jalankan(PRODUK, '--kanal', 'shopee')).kode, 2)
})
