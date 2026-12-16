// Uji kanal + integrasi: bentuk data, validasi, dan yang terpenting RAHASIA tidak pernah bocor
// (GET, respons POST, SSE, galat) serta kunci Gemini ditulis ke file yang dibaca produksi/suara.mjs.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'kanal-uji-'))
const KANTOR = path.join(tmp, 'kantor')
Object.assign(process.env, { KANTOR_DIR: KANTOR, UNLAYER_DRIVE: path.join(tmp, 'drive'), UNLAYER_MEDIA: path.join(tmp, 'media') })
const { mulaiServer } = await import('../server.mjs')
const { FILE_KUNCI } = await import('../../produksi/suara.mjs')
const S = await import('../studio.mjs')

const RAHASIA = 'SECRET-abcdef-1234567890-XYZ', KUNCI = 'AIza-gemini-rahasia-9876'

test('kanal: daftar, ubah, topeng rahasia, validasi, SSE, tayang', async () => {
  const db = S.buka()
  S.baru(db, { judul: 'Satu', oleh: 'ricko' })
  S.mintaOke(db, 'UNL-001', 'final', { versi: 'v01', oleh: 'ricko' }); S.putus(db, 'UNL-001', 'final', 'v01', 'setuju', { oleh: 'ricko' })
  S.setTayang(db, 'UNL-001', 'tiktok', { status: 'tayang', url: 'https://t.example/1', waktu: '2026-07-01T10:00:00Z', oleh: 'ricko' })
  S.catatMetrik(db, 'UNL-001', 'tiktok', { tayangan: 10 }, 'ricko'); S.catatMetrik(db, 'UNL-001', 'tiktok', { tayangan: 99, komisi: 1.5 }, 'ricko')
  db.close()

  const s = await mulaiServer({ port: 0 })
  try {
    const dasar = `http://127.0.0.1:${s.port}`, kunci = { Authorization: `Bearer ${s.token}` }
    const ambil = async j => (await fetch(dasar + j, { headers: kunci })).json()
    const pos = (j, isi) => fetch(dasar + j, { method: 'POST', headers: { ...kunci, 'Content-Type': 'application/json' }, body: JSON.stringify(isi) })

    assert.equal((await fetch(dasar + '/api/kanal')).status, 401)
    assert.equal((await fetch(dasar + '/api/integrasi')).status, 401)
    const awal = (await ambil('/api/kanal')).kanal
    assert.deepEqual(awal.map(k => k.id), ['tiktok', 'instagram', 'youtube', 'facebook', 'tiktok-shop', 'shopee'])
    assert.equal(awal[0].status, 'belum'); assert.equal(awal[0].mode, 'manual')
    assert.deepEqual(awal[0].rahasia.client_secret, { ada: false, ujung: null, diubah: null })
    assert.deepEqual(awal[0].tayang, { jumlah: 1, terakhir: { episode: 'UNL-001', url: 'https://t.example/1', waktu: '2026-07-01T10:00:00Z' } })
    assert.deepEqual(awal[4].kolom.map(c => c.id), ['creator_id'])

    // SSE: sambungkan dulu, lalu ubah
    const sse = await fetch(`${dasar}/api/events?token=${s.token}`), pembaca = sse.body.getReader()
    let teksSse = ''; const dec = new TextDecoder()
    const baca = (async () => { for (;;) { const { value, done } = await pembaca.read(); if (done) return; teksSse += dec.decode(value) } })()

    const r = await pos('/api/kanal/tiktok', { status: 'akun', akun: { handle: '@unlayer', url: 'https://tt/@unlayer' }, rahasia: { client_secret: RAHASIA } })
    assert.equal(r.status, 200)
    const teks = await r.text(), k = JSON.parse(teks)
    assert.ok(!teks.includes(RAHASIA), 'respons POST tidak boleh memuat rahasia')
    assert.equal(k.status, 'akun'); assert.equal(k.akun.handle, '@unlayer'); assert.equal(k.akun.catatan, '')
    assert.equal(k.rahasia.client_secret.ada, true); assert.equal(k.rahasia.client_secret.ujung, '-XYZ'.slice(-4))
    assert.ok(k.rahasia.client_secret.diubah)

    const get = await (await fetch(dasar + '/api/kanal', { headers: kunci })).text()
    assert.ok(!get.includes(RAHASIA), 'GET tidak boleh memuat rahasia')
    assert.ok(!fs.readFileSync(path.join(KANTOR, 'kanal.json'), 'utf8').includes(RAHASIA), 'kanal.json bukan tempat rahasia')
    assert.ok(fs.readFileSync(path.join(KANTOR, 'rahasia', 'tiktok.json'), 'utf8').includes(RAHASIA))

    await new Promise(r => setTimeout(r, 300))
    assert.match(teksSse, /event: kanal/)
    assert.ok(!teksSse.includes(RAHASIA), 'SSE tidak boleh memuat rahasia')

    // nilai biasa, hapus rahasia
    const ig = await (await pos('/api/kanal/instagram', { nilai: { ig_user_id: '1784' }, mode: 'api' })).json()
    assert.equal(ig.nilai.ig_user_id, '1784'); assert.equal(ig.mode, 'api')
    const dihapus = await (await pos('/api/kanal/tiktok', { rahasia: { client_secret: null } })).json()
    assert.equal(dihapus.rahasia.client_secret.ada, false)

    // validasi: semua 400/404, pesan tidak memuat rahasia, dan tidak ada yang berubah separuh
    const buruk = [['/api/kanal/tiktok', { status: 'x' }], ['/api/kanal/tiktok', { mode: 'x' }], ['/api/kanal/tiktok', { nilai: { client_secret: 'a' } }],
      ['/api/kanal/tiktok', { rahasia: { handle: 'a' } }], ['/api/kanal/instagram', { rahasia: { ig_user_id: 'a' } }], ['/api/kanal/tiktok', { rahasia: { client_secret: 'a\nb' } }],
      ['/api/kanal/tiktok', { rahasia: { client_secret: 'x'.repeat(4097) } }], ['/api/kanal/tiktok', { rahasia: { client_secret: 123 } }], ['/api/kanal/tiktok', { akun: { aneh: 'a' } }],
      ['/api/kanal/tiktok', { akun: 'x' }], ['/api/kanal/tiktok', { status: 'api', rahasia: { client_secret: RAHASIA + '\nx' } }]]
    for (const [j, b] of buruk) { const x = await pos(j, b); assert.equal(x.status, 400, JSON.stringify(b).slice(0, 60)); const t = await x.text(); assert.ok(JSON.parse(t).galat); assert.ok(!t.includes(RAHASIA)) }
    assert.equal((await pos('/api/kanal/mastodon', {})).status, 404)
    assert.equal((await ambil('/api/kanal')).kanal[0].status, 'akun', 'permintaan gagal tidak mengubah status')
    assert.equal((await pos('/api/kanal/tiktok', { rahasia: { client_secret: RAHASIA + '\nx' } })).status, 400)
    const kc = (await ambil('/api/kanal')).kanal[0]
    assert.equal(kc.rahasia.client_secret.ada, false)

    // integrasi: file kunci persis yang dibaca suara.mjs
    assert.equal(FILE_KUNCI, path.join(os.homedir(), '.kantor-ricko', 'gemini-key.txt'))
    const daftar = await ambil('/api/integrasi')
    assert.deepEqual(daftar.map(i => i.id), ['gemini', 'elevenlabs'])
    assert.equal(daftar[0].berkas, path.join(KANTOR, 'gemini-key.txt'))
    assert.equal(daftar[0].ada, false)
    const g = await pos('/api/integrasi/gemini', { kunci: KUNCI })
    const gt = await g.text(); assert.equal(g.status, 200); assert.ok(!gt.includes(KUNCI))
    assert.equal(fs.readFileSync(path.join(KANTOR, 'gemini-key.txt'), 'utf8').trim(), KUNCI)
    const g2 = await (await fetch(dasar + '/api/integrasi', { headers: kunci })).text()
    assert.ok(!g2.includes(KUNCI)); assert.equal(JSON.parse(g2)[0].ujung, KUNCI.slice(-4))
    assert.equal((await pos('/api/integrasi/gemini', { kunci: 'a\nb' })).status, 400)
    assert.equal((await pos('/api/integrasi/lain', { kunci: 'a' })).status, 404)
    await pos('/api/integrasi/gemini', { kunci: null })
    assert.ok(!fs.existsSync(path.join(KANTOR, 'gemini-key.txt')))
    assert.ok(!teksSse.includes(KUNCI))
    await pembaca.cancel().catch(() => {}); await baca.catch(() => {})
  } finally { await s.tutup() }
})

test('studio.ringkasan: metrik = baris terbaru per postingan (episode+kanal+jenis)', () => {
  const db = S.buka(), m = S.ringkasan(db).metrik
  db.close()
  assert.equal(m.length, 1)
  assert.deepEqual({ ...m[0], diambil: 0 }, { episode: 'UNL-001', kanal: 'tiktok', jenis: 'utama', diambil: 0, tayangan: 99, suka: null, komentar: null, bagikan: null, simpan: null, klik: null, komisi: 1.5, follower: null, reach: null, durasi_tonton: null, retensi_persen: null, skip_3dtk_persen: null })
})
