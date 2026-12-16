// Uji otomatis integrasi Antigravity: interkom hybrid (Claude <-> Antigravity),
// pengiriman Discord proaktif, jembatan-agy (dengan agy tiruan), dan deteksi sesi-agy di Kantor 3D.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import http from 'node:http'
import os from 'node:os'
import path from 'node:path'

import { kirimInterkom, ambilPesanBaru, tungguInterkom } from '../../tools/interkom.mjs'
import { kirimDiscord, potongPesan, resolusiChannel } from '../../tools/kirim-discord.mjs'
import { bolehProsesPesanDiscord, kegiatanDariEvent, mulaiJembatan } from '../../tools/jembatan-agy.mjs'

function buatHomeSementara() {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'kantor-agy-uji-'))
  const dir = path.join(home, '.kantor-ricko')
  fs.mkdirSync(dir, { recursive: true })
  return { home, dir }
}

test('interkom hybrid: kirim menulis inbox, animasi Kantor 3D, webhook #ruang-rapat, dan tunggu terbangun', async () => {
  const { home, dir } = buatHomeSementara()
  const webhookDiterima = []
  const srv = http.createServer((req, res) => {
    let isi = ''
    req.on('data', d => { isi += d })
    req.on('end', () => {
      webhookDiterima.push(JSON.parse(isi))
      res.writeHead(200, { 'Content-Type': 'application/json' }).end('{"id":"w1"}')
    })
  })
  await new Promise(r => srv.listen(0, '127.0.0.1', r))
  const whFile = path.join(home, 'webhook.txt')
  fs.writeFileSync(whFile, `http://127.0.0.1:${srv.address().port}/hook`)

  const envLama = { KANTOR_DIR: process.env.KANTOR_DIR, INTERKOM_WEBHOOK_FILE: process.env.INTERKOM_WEBHOOK_FILE }
  process.env.KANTOR_DIR = dir
  process.env.INTERKOM_WEBHOOK_FILE = whFile
  try {
    // Mulai penjaga interkom untuk ujang (karyawan Claude) di latar
    const janjiTunggu = tungguInterkom('ujang', { maksJam: 0.01, intervalMs: 100 })
    await new Promise(r => setTimeout(r, 150))

    // Joko (Antigravity) mengirim pesan ke Ujang (Claude)
    await kirimInterkom({ dari: 'joko', ke: 'ujang', pesan: 'Kang Ujang, timing UNL-005 wis siap?' })

    const kabar = await janjiTunggu
    assert.match(kabar, /INTERKOM MASUK.*Joko \(joko\)/)
    assert.match(kabar, /timing UNL-005 wis siap/)

    // Pesan yang sudah terbaca tidak dikirim dua kali
    assert.deepEqual(ambilPesanBaru('ujang'), [])

    // Ringkasan animasi Kantor 3D tercatat
    const anim = JSON.parse(fs.readFileSync(path.join(dir, 'kantor-interkom.jsonl'), 'utf8').trim())
    assert.deepEqual([anim.dari, anim.ke], ['joko', 'ujang'])

    // Salinan masuk ke webhook #ruang-rapat
    assert.equal(webhookDiterima.length, 1)
    assert.equal(webhookDiterima[0].username, 'Interkom · Joko')
    assert.match(webhookDiterima[0].content, /Joko → Ujang/)
  } finally {
    srv.close()
    if (envLama.KANTOR_DIR === undefined) delete process.env.KANTOR_DIR; else process.env.KANTOR_DIR = envLama.KANTOR_DIR
    if (envLama.INTERKOM_WEBHOOK_FILE === undefined) delete process.env.INTERKOM_WEBHOOK_FILE; else process.env.INTERKOM_WEBHOOK_FILE = envLama.INTERKOM_WEBHOOK_FILE
  }
})

test('kirim-discord: resolusi nama channel, pemotongan >2000 huruf, dan penghormatan access.json', async () => {
  const { home } = buatHomeSementara()
  const state = path.join(home, '.claude', 'channels', 'kantor-ricko', 'pak-asep')
  fs.mkdirSync(state, { recursive: true })
  fs.writeFileSync(path.join(state, '.env'), 'DISCORD_BOT_TOKEN=token-uji-palsu')
  const produksiId = resolusiChannel('produksi')
  assert.match(produksiId, /^\d{10,25}$/)
  fs.writeFileSync(path.join(state, 'access.json'), JSON.stringify({ allowFrom: ['111'], groups: { [produksiId]: { requireMention: true } } }))

  const terkirim = []
  const srv = http.createServer((req, res) => {
    let isi = ''
    req.on('data', d => { isi += d })
    req.on('end', () => {
      terkirim.push({ url: req.url, auth: req.headers.authorization, body: JSON.parse(isi) })
      res.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify({ id: String(terkirim.length) }))
    })
  })
  await new Promise(r => srv.listen(0, '127.0.0.1', r))

  const envLama = { USERPROFILE: process.env.USERPROFILE, HOME: process.env.HOME, KANTOR_DISCORD_API: process.env.KANTOR_DISCORD_API }
  process.env.USERPROFILE = process.env.HOME = home
  process.env.KANTOR_DISCORD_API = `http://127.0.0.1:${srv.address().port}`
  try {
    const panjang = 'Baris uji.\n'.repeat(250) // > 2000 huruf
    assert.ok(potongPesan(panjang).length >= 2)
    const r = await kirimDiscord('pak-asep', '#produksi', panjang)
    assert.equal(r.channelId, produksiId)
    assert.ok(terkirim.length >= 2)
    assert.equal(terkirim[0].auth, 'Bot token-uji-palsu')

    // Channel yang tidak ada di access.json ditolak
    await assert.rejects(() => kirimDiscord('pak-asep', '999999999999999999', 'tes'), /tidak terdaftar/)
  } finally {
    srv.close()
    process.env.USERPROFILE = envLama.USERPROFILE
    process.env.HOME = envLama.HOME
    if (envLama.KANTOR_DISCORD_API === undefined) delete process.env.KANTOR_DISCORD_API; else process.env.KANTOR_DISCORD_API = envLama.KANTOR_DISCORD_API
  }
})

test('jembatan-agy: filter akses Discord, pemetaan status, dan giliran agy tiruan + lanjut conversation_id', async () => {
  // 1. Filter akses Discord
  const akses = { allowFrom: ['100', '200'], groups: { ch1: { requireMention: true, allowFrom: ['100'] } } }
  assert.equal(bolehProsesPesanDiscord({ author: { id: '100', bot: false }, channel_id: 'ch1', guild_id: 'g1', content: 'halo <@999>', mentions: [{ id: '999' }] }, '999', akses), true)
  assert.equal(bolehProsesPesanDiscord({ author: { id: '100', bot: false }, channel_id: 'ch1', guild_id: 'g1', content: 'tanpa tag', mentions: [] }, '999', akses), false)
  assert.equal(bolehProsesPesanDiscord({ author: { id: '300', bot: false }, channel_id: 'ch1', guild_id: 'g1', content: '<@999>', mentions: [{ id: '999' }] }, '999', akses), false)
  assert.equal(bolehProsesPesanDiscord({ author: { id: '100', bot: true }, channel_id: 'ch1', guild_id: 'g1', content: '<@999>', mentions: [{ id: '999' }] }, '999', akses), false)
  assert.equal(bolehProsesPesanDiscord({ author: { id: '200', bot: false }, channel_id: 'dm1', content: 'hai DM' }, '999', akses), true)

  // 2. Pemetaan kegiatan stream-json agy
  assert.equal(kegiatanDariEvent({ step_update: { step_type: 'tool', tool_name: 'sculta_mesh' } }), 'Modeling 3D (sculta)')
  assert.equal(kegiatanDariEvent({ step_update: { step_type: 'tool', tool_name: 'replace_file_content' } }), 'Editing a file')

  // 3. Uji jembatan penuh dengan agy tiruan (tanpa internet & tanpa kuota)
  const { home, dir } = buatHomeSementara()
  const logPanggilan = path.join(home, 'agy-calls.jsonl')
  const skripPalsu = path.join(home, 'agy-mock.mjs')
  fs.writeFileSync(skripPalsu, `
import fs from 'node:fs'
const args = process.argv.slice(2)
fs.appendFileSync(${JSON.stringify(logPanggilan)}, JSON.stringify(args) + '\\n')
const idx = args.indexOf('--conversation')
const cid = idx >= 0 ? args[idx + 1] : 'conv-uji-001'
console.log(JSON.stringify({ event: 'init', conversation_id: cid }))
console.log(JSON.stringify({ event: 'step_update', step_update: { step_type: 'tool', tool_name: 'sculta_create', usage: { input_tokens: 120000 } } }))
console.log(JSON.stringify({ event: 'result', result: { conversation_id: cid, status: 'SUCCESS', response: 'Siap, beres.', usage: { input_tokens: 120000 } } }))
`)
  const envLama = {
    USERPROFILE: process.env.USERPROFILE,
    HOME: process.env.HOME,
    KANTOR_DIR: process.env.KANTOR_DIR,
    KANTOR_TANPA_DISCORD: process.env.KANTOR_TANPA_DISCORD,
    KANTOR_AGY_BIN: process.env.KANTOR_AGY_BIN,
    KANTOR_INTERKOM_POLL_MS: process.env.KANTOR_INTERKOM_POLL_MS,
    INTERKOM_WEBHOOK_FILE: process.env.INTERKOM_WEBHOOK_FILE,
  }
  process.env.USERPROFILE = process.env.HOME = home
  process.env.KANTOR_DIR = dir
  process.env.KANTOR_TANPA_DISCORD = '1'
  process.env.KANTOR_AGY_BIN = skripPalsu
  process.env.KANTOR_INTERKOM_POLL_MS = '150'
  process.env.INTERKOM_WEBHOOK_FILE = path.join(home, 'tidak-ada.txt')

  let jembatan
  try {
    jembatan = await mulaiJembatan({ id: 'joko', model: 'gemini-4-neon-high', baru: true })
    await kirimInterkom({ dari: 'pak-asep', ke: 'joko', pesan: 'Mas Joko, cek model v01 ya.' })
    // Tunggu giliran pertama selesai
    for (let i = 0; i < 40 && !fs.existsSync(logPanggilan); i++) await new Promise(r => setTimeout(r, 100))
    await new Promise(r => setTimeout(r, 300))

    // Kirim pesan kedua untuk memastikan --conversation conv-uji-001 dipakai ulang
    await kirimInterkom({ dari: 'ayu', ke: 'joko', pesan: 'Tambah cahaya hangat di pojok dapur.' })
    for (let i = 0; i < 40; i++) {
      const lines = fs.existsSync(logPanggilan) ? fs.readFileSync(logPanggilan, 'utf8').trim().split('\n') : []
      if (lines.length >= 2) break
      await new Promise(r => setTimeout(r, 100))
    }
    await new Promise(r => setTimeout(r, 300))

    const panggilan = fs.readFileSync(logPanggilan, 'utf8').trim().split('\n').map(l => JSON.parse(l))
    assert.equal(panggilan.length, 2)
    assert.ok(!panggilan[0].includes('--conversation'), 'giliran pertama mulai percakapan baru')
    assert.ok(panggilan[1].includes('--conversation') && panggilan[1].includes('conv-uji-001'), 'giliran kedua melanjutkan percakapan')

    const sesi = JSON.parse(fs.readFileSync(path.join(dir, 'sesi-agy', 'joko.json'), 'utf8'))
    assert.equal(sesi.conversationId, 'conv-uji-001')
    assert.equal(sesi.status, 'idle')
    assert.equal(sesi.konteks, 12)
  } finally {
    jembatan?.tutup()
    for (const [k, v] of Object.entries(envLama)) {
      if (v === undefined) delete process.env[k]; else process.env[k] = v
    }
  }
})

test('server Kantor 3D: membaca sesi Antigravity (sesi-agy), daftar model Gemini 4, dan penjaga interkom Claude', async () => {
  const { home, dir } = buatHomeSementara()
  const envLama = { USERPROFILE: process.env.USERPROFILE, HOME: process.env.HOME, KANTOR_DIR: process.env.KANTOR_DIR }
  process.env.USERPROFILE = process.env.HOME = home
  process.env.KANTOR_DIR = dir

  fs.mkdirSync(path.join(dir, 'sesi-agy'), { recursive: true })
  fs.writeFileSync(path.join(dir, 'sesi-agy', 'joko.json'), JSON.stringify({
    pid: process.pid, id: 'joko', mesin: 'agy', model: 'gemini-4-neon-high',
    status: 'working', kegiatan: 'Modeling 3D (sculta)', konteks: 14, startedAt: Date.now(),
  }))
  fs.writeFileSync(path.join(dir, 'sesi-agy', 'pak-asep.json'), JSON.stringify({
    pid: 999999, id: 'pak-asep', mesin: 'agy', status: 'working', startedAt: Date.now(),
  }))

  const { bangunKeadaan, daftarModel } = await import('../server.mjs')
  try {
    const k = bangunKeadaan()
    const joko = k.karyawan.find(a => a.id === 'joko')
    const asep = k.karyawan.find(a => a.id === 'pak-asep')
    assert.deepEqual([joko.hadir, joko.status, joko.kegiatan, joko.konteks], [true, 'working', 'Modeling 3D (sculta)', 14])
    assert.equal(asep.hadir, false, 'proses sesi-agy yang sudah mati tidak dianggap hadir')

    const model = daftarModel()
    assert.ok(model.some(m => m.nilai === 'gemini-4-neon-high'), 'Gemini 4 Neon tersedia di pilihan model Staff')
    assert.ok(model.some(m => m.nilai === 'sonnet'), 'Claude Sonnet tetap tersedia')
  } finally {
    process.env.USERPROFILE = envLama.USERPROFILE
    process.env.HOME = envLama.HOME
    if (envLama.KANTOR_DIR === undefined) delete process.env.KANTOR_DIR; else process.env.KANTOR_DIR = envLama.KANTOR_DIR
  }
})
