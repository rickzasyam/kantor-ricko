// Uji otomatis sistem Self-Learning v1 Unlayer:
//   - migrasi DNA & kolom retensi SQLite + eksperimen + analitikPola + ringkasanPlaybook
//   - penarikan retensi Instagram (watch time ms->dtk, skip rate, reach, fallback carousel) & YouTube Analytics + tarikKomentar
//   - radar riset sinyal nyata (Google/YouTube Autocomplete, Google Trends RSS, YouTube Outlier Finder)
//   - suntikan otomatis PLAYBOOK-UNLAYER.md lewat tools/jobdesk.mjs
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import http from 'node:http'
import os from 'node:os'
import path from 'node:path'
import { execFileSync } from 'node:child_process'

import * as S from '../studio.mjs'
import { uraiTrendsRss, hitungOutlier, tarikSaran, tarikTren, cariOutlierYoutube } from '../../tools/riset-sinyal.mjs'

function buatEnvSementara() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'unl-selflearn-'))
  const dir = path.join(root, 'kantor')
  const drive = path.join(root, 'drive')
  const media = path.join(root, 'media')
  fs.mkdirSync(dir, { recursive: true })
  fs.mkdirSync(drive, { recursive: true })
  fs.mkdirSync(media, { recursive: true })
  return { root, dir, drive, media }
}

test('studio self-learning: DNA episode, metrik retensi, eksperimen, analitikPola, dan ringkasanPlaybook', () => {
  const { dir, drive, media } = buatEnvSementara()
  const envLama = { KANTOR_DIR: process.env.KANTOR_DIR, UNLAYER_DRIVE: process.env.UNLAYER_DRIVE, UNLAYER_MEDIA: process.env.UNLAYER_MEDIA }
  process.env.KANTOR_DIR = dir
  process.env.UNLAYER_DRIVE = drive
  process.env.UNLAYER_MEDIA = media

  try {
    const db = S.buka(path.join(dir, 'unlayer.db'))
    const e1 = S.baru(db, { judul: 'Regulator LPG', format: 'how-it-works', pilar: 'benda-harian', oleh: 'pak-asep' })
    const e2 = S.baru(db, { judul: 'BMKG Tsunami', oleh: 'pak-asep' })
    S.setDna(db, e2.id, { format: 'how-it-works', pilar: 'sains-alam', oleh: 'neneng' })
    assert.equal(S.lihat(db, e1.id).episode.pilar, 'benda-harian')
    assert.equal(S.lihat(db, e2.id).episode.pilar, 'sains-alam')

    for (const id of [e1.id, e2.id]) {
      S.mintaOke(db, id, 'final', { versi: 'v01', oleh: 'pak-asep' })
      S.putus(db, id, 'final', 'v01', 'setuju', { oleh: 'ricko' })
    }
    S.setTayang(db, e1.id, 'instagram', {
      status: 'tayang', url: 'https://instagram.com/reel/A1', durasi: 29,
      tipeHook: 'bahaya-tersembunyi', detikMekanisme: 1.5, polaPenutup: 'loop+teaser', hipotesis: 'durasi <35 dtk naikkan retensi',
    })
    S.setTayang(db, e2.id, 'instagram', {
      status: 'tayang', url: 'https://instagram.com/reel/A2', durasi: 46,
      tipeHook: 'pertanyaan-akrab', detikMekanisme: 3.0,
    })

    S.catatMetrik(db, e1.id, 'instagram', { tayangan: 4000, reach: 3500, suka: 200, bagikan: 35, simpan: 28, follower: 21, durasiTonton: 24.5, retensiPersen: 84.5, skip3dtk: 36 }, 'neneng')
    S.catatMetrik(db, e2.id, 'instagram', { tayangan: 500, reach: 480, suka: 10, bagikan: 1, simpan: 1, follower: 0, durasiTonton: 11.0, retensiPersen: 23.9, skip3dtk: 62 }, 'neneng')

    const expId = S.tambahEksperimen(db, { variabel: 'durasi-loop', hipotesis: 'Durasi 25-35 dtk + loop naikkan follow/1K', episodeUji: e1.id, oleh: 'neneng' })
    const a = S.analitikPola(db)
    assert.equal(a.jumlahPostingan, 2)
    assert.equal(a.perPilar[0].nilai, 'benda-harian')
    assert.equal(a.perPilar[0].rataHold3s, 64)
    assert.equal(a.perPilar[0].sendsPer1k, 10)
    assert.equal(a.perPilar[0].followsPer1k, 6)
    assert.equal(a.perDurasi[0].nilai, '<35 dtk')
    assert.equal(a.eksperimenAktif.length, 1)

    S.tutupEksperimen(db, expId, { status: 'terbukti', hasil: '4000 vs 500 views, hold 64%', pelajaran: 'Pertahankan durasi 25-35 dtk', oleh: 'neneng' })
    assert.equal(S.analitikPola(db).eksperimenAktif.length, 0)

    // Simpan komentar (penggantian ulang tidak mendobel) & ringkasan ikut membawa komentar + format persetujuan
    assert.equal(S.simpanKomentar(db, e1.id, 'instagram', { url: 'https://instagram.com/reel/A1', daftar: [{ penulis: '@budi', teks: 'Keren banget!', suka: 3, waktu: '2026-12-16T08:00:00Z' }] }), 1)
    assert.equal(S.simpanKomentar(db, e1.id, 'instagram', { url: 'https://instagram.com/reel/A1', daftar: [{ penulis: '@budi', teks: 'Keren banget!', suka: 4, waktu: '2026-12-16T08:00:00Z' }, { penulis: '-', teks: 'Next kulkas min', suka: 1, waktu: '2026-12-16T09:00:00Z' }] }), 2)
    const ring = S.ringkasan(db)
    assert.equal(ring.komentar.length, 2)
    assert.equal(ring.komentar[0].teks, 'Next kulkas min')
    assert.equal(ring.persetujuan.find(p => p.episode === e1.id)?.format, 'how-it-works')

    // Playbook hidup + suntikan otomatis lewat jobdesk.mjs
    const pbFile = path.join(drive, 'PLAYBOOK-UNLAYER.md')
    fs.writeFileSync(pbFile, '# Header\n<!-- RINGKASAN-SHIFT:MULAI -->\n- Aturan Emas: 80/20 benda harian\n<!-- RINGKASAN-SHIFT:SELESAI -->\nBagian bawah tidak ikut.')
    const ringkas = S.ringkasanPlaybook(pbFile)
    assert.match(ringkas, /Aturan Emas: 80\/20 benda harian/)
    assert.ok(!ringkas.includes('Bagian bawah tidak ikut'))

    const jobdeskOut = execFileSync(process.execPath, [path.resolve(import.meta.dirname, '..', '..', 'tools', 'jobdesk.mjs'), 'neneng'], {
      env: { ...process.env, KANTOR_DIR: dir, UNLAYER_DRIVE: drive },
      encoding: 'utf8',
    })
    assert.match(jobdeskOut, /Aturan Emas: 80\/20 benda harian/)
    db.close()
  } finally {
    for (const [k, v] of Object.entries(envLama)) {
      if (v === undefined) delete process.env[k]; else process.env[k] = v
    }
  }
})

test('tarik-metrik v2: retensi Instagram (watch time ms->dtk, skip rate, reach, fallback carousel), YouTube Analytics, dan tarikKomentar', async () => {
  const { dir } = buatEnvSementara()
  let modeCarousel = false
  let modeYtLag = false
  const srv = http.createServer((req, res) => {
    const u = new URL(req.url, 'http://x')
    const kirim = (d, k = 200) => { res.writeHead(k, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(d)) }
    if (u.pathname === '/token') return kirim({ access_token: 'AKSES_SL' })
    if (u.pathname === '/youtube/v3/videos') return kirim({ items: [{ statistics: { viewCount: '1320', likeCount: '45', commentCount: '8' } }] })
    if (u.pathname === '/v2/reports') return kirim({
      columnHeaders: ['views', 'engagedViews', 'averageViewDuration', 'averageViewPercentage', 'subscribersGained'].map(name => ({ name })),
      rows: [modeYtLag ? [0, 0, 0, 0, 0] : [1320, 964, 26.4, 91.2, 7]],
    })
    if (u.pathname === '/youtube/v3/commentThreads') return kirim({ items: [{ snippet: { topLevelComment: { snippet: { authorDisplayName: 'Budi', textOriginal: 'Bongkar isi kulkas dong!', likeCount: 12, publishedAt: '2026-12-15T10:00:00Z' } } } }] })
    if (u.pathname === '/IG1/media') return kirim({ data: [{ id: 'M9', permalink: 'https://www.instagram.com/reel/REEL9/', like_count: 88, comments_count: 5 }] })
    if (u.pathname === '/M9/insights') {
      const m = u.searchParams.get('metric') || ''
      if (modeCarousel && m.includes('ig_reels_avg_watch_time')) return kirim({ error: { message: '(#100) Invalid metric for carousel' } }, 400)
      return kirim({
        data: [
          { name: 'views', values: [{ value: 2400 }] },
          { name: 'saved', values: [{ value: 19 }] },
          { name: 'shares', total_value: { value: 14 } },
          { name: 'reach', values: [{ value: 2100 }] },
          ...(modeCarousel ? [] : [
            { name: 'ig_reels_avg_watch_time', values: [{ value: 21450 }] },
            { name: 'reels_skip_rate', values: [{ value: 0.38 }] },
          ]),
        ],
      })
    }
    if (u.pathname === '/M9/comments') return kirim({ data: [{ username: 'siti', text: 'Next rem cakram motor min!', like_count: 9, timestamp: '2026-12-15T11:00:00Z' }] })
    if (u.pathname === '/FB1/comments') return kirim({ data: [{ from: { name: 'Andi' }, message: 'Keren banget animasinya', like_count: 3, created_time: '2026-12-15T12:00:00Z' }] })
    kirim({ error: { message: 'not found ' + u.pathname } }, 404)
  })
  await new Promise(r => srv.listen(0, '127.0.0.1', r))
  const base = `http://127.0.0.1:${srv.address().port}`

  const envLama = {
    KANTOR_DIR: process.env.KANTOR_DIR,
    KANTOR_GOOGLE_TOKEN: process.env.KANTOR_GOOGLE_TOKEN,
    KANTOR_YOUTUBE_API: process.env.KANTOR_YOUTUBE_API,
    KANTOR_YOUTUBE_ANALYTICS_API: process.env.KANTOR_YOUTUBE_ANALYTICS_API,
    KANTOR_META_GRAPH: process.env.KANTOR_META_GRAPH,
  }
  process.env.KANTOR_DIR = dir
  process.env.KANTOR_GOOGLE_TOKEN = `${base}/token`
  process.env.KANTOR_YOUTUBE_API = base
  process.env.KANTOR_YOUTUBE_ANALYTICS_API = base
  process.env.KANTOR_META_GRAPH = base

  try {
    fs.writeFileSync(path.join(dir, 'kanal.json'), JSON.stringify({ instagram: { nilai: { ig_user_id: 'IG1' } }, youtube: { nilai: { client_id: 'C1' } }, facebook: { nilai: { page_id: 'PG1' } } }))
    const { ubahKanal } = await import('../kanal.mjs')
    ubahKanal('youtube', { rahasia: { client_secret: 'S1', refresh_token: 'R1' } })
    ubahKanal('instagram', { rahasia: { access_token: 'T1' } })
    ubahKanal('facebook', { rahasia: { page_access_token: 'F1' } })

    const { tarik, tarikKomentar } = await import('../tarik-metrik.mjs')
    const yt = await tarik('youtube', 'https://www.youtube.com/shorts/SH1')
    assert.deepEqual(yt, { tayangan: 1320, suka: 45, komentar: 8, durasiTonton: 26.4, retensiPersen: 91.2, follower: 7, skip3dtk: 27 })

    modeYtLag = true
    const ytLag = await tarik('youtube', 'https://www.youtube.com/shorts/SH2')
    assert.deepEqual(ytLag, { tayangan: 1320, suka: 45, komentar: 8 })
    modeYtLag = false

    const ig = await tarik('instagram', 'https://www.instagram.com/reel/REEL9/')
    assert.deepEqual(ig, { suka: 88, komentar: 5, tayangan: 2400, simpan: 19, bagikan: 14, reach: 2100, durasiTonton: 21.5, skip3dtk: 38 })

    modeCarousel = true
    const igCar = await tarik('instagram', 'https://www.instagram.com/reel/REEL9/')
    assert.deepEqual(igCar, { suka: 88, komentar: 5, tayangan: 2400, simpan: 19, bagikan: 14, reach: 2100 })

    const komYt = await tarikKomentar('youtube', 'https://www.youtube.com/shorts/SH1')
    assert.equal(komYt[0].teks, 'Bongkar isi kulkas dong!')
    const komIg = await tarikKomentar('instagram', 'https://www.instagram.com/reel/REEL9/')
    assert.equal(komIg[0].penulis, '@siti')
    const komFb = await tarikKomentar('facebook', 'https://www.facebook.com/reel/FB1')
    assert.equal(komFb[0].penulis, 'Andi')
  } finally {
    srv.close()
    for (const [k, v] of Object.entries(envLama)) {
      if (v === undefined) delete process.env[k]; else process.env[k] = v
    }
  }
})

test('riset-sinyal: Autocomplete Google/YT, Google Trends RSS, dan YouTube Outlier Finder', async () => {
  const { dir } = buatEnvSementara()
  const rssContoh = `<rss><channel><item><title><![CDATA[Regulator Gas]]></title><ht:approx_traffic>50K+</ht:approx_traffic><ht:news_item_title>Tips aman gas LPG</ht:news_item_title><ht:news_item_url>https://contoh.id/lpg</ht:news_item_url></item></channel></rss>`
  assert.equal(uraiTrendsRss(rssContoh)[0].judul, 'Regulator Gas')
  assert.equal(uraiTrendsRss(rssContoh)[0].volume, '50K+')

  const out = hitungOutlier([
    { judul: 'Biasa 1', views: 10000 },
    { judul: 'Biasa 2', views: 12000 },
    { judul: 'Biasa 3', views: 11000 },
    { judul: 'MELEDAK', views: 95000 },
  ], { subscriber: 20000, minSkor: 3.0 })
  assert.equal(out.length, 1)
  assert.equal(out[0].judul, 'MELEDAK')
  assert.ok(out[0].skorMedian > 8)

  const srv = http.createServer((req, res) => {
    const u = new URL(req.url, 'http://x')
    if (u.pathname === '/suggest') {
      res.writeHead(200, { 'Content-Type': 'application/json' })
      const ds = u.searchParams.get('ds')
      return res.end(JSON.stringify([u.searchParams.get('q'), ds === 'yt' ? ['cara kerja rem cakram', 'cara kerja ac'] : ['cara kerja ac', 'cara kerja kulkas']]))
    }
    if (u.pathname === '/trends') {
      res.writeHead(200, { 'Content-Type': 'application/xml' })
      return res.end(rssContoh)
    }
    if (u.pathname === '/token') { res.writeHead(200, { 'Content-Type': 'application/json' }); return res.end(JSON.stringify({ access_token: 'T_OUT' })) }
    if (u.pathname === '/youtube/v3/channels') {
      res.writeHead(200, { 'Content-Type': 'application/json' })
      return res.end(JSON.stringify({ items: [{ snippet: { title: 'Kitabedah' }, statistics: { subscriberCount: '50000' }, contentDetails: { relatedPlaylists: { uploads: 'UU1' } } }] }))
    }
    if (u.pathname === '/youtube/v3/playlistItems') {
      const baru = new Date().toISOString()
      res.writeHead(200, { 'Content-Type': 'application/json' })
      return res.end(JSON.stringify({ items: [{ contentDetails: { videoId: 'V1', videoPublishedAt: baru } }, { contentDetails: { videoId: 'V2', videoPublishedAt: baru } }, { contentDetails: { videoId: 'V3', videoPublishedAt: baru } }] }))
    }
    if (u.pathname === '/youtube/v3/videos') {
      const baru = new Date().toISOString()
      res.writeHead(200, { 'Content-Type': 'application/json' })
      return res.end(JSON.stringify({
        items: [
          { id: 'V1', snippet: { title: 'Normal A', publishedAt: baru }, statistics: { viewCount: '20000', likeCount: '500', commentCount: '20' } },
          { id: 'V2', snippet: { title: 'Normal B', publishedAt: baru }, statistics: { viewCount: '22000', likeCount: '600', commentCount: '25' } },
          { id: 'V3', snippet: { title: 'Cara Kerja Meteran Air', publishedAt: baru }, statistics: { viewCount: '450000', likeCount: '18000', commentCount: '420' } },
        ],
      }))
    }
    res.writeHead(404).end('not found')
  })
  await new Promise(r => srv.listen(0, '127.0.0.1', r))
  const base = `http://127.0.0.1:${srv.address().port}`

  const envLama = {
    KANTOR_DIR: process.env.KANTOR_DIR,
    KANTOR_SUGGEST_URL: process.env.KANTOR_SUGGEST_URL,
    KANTOR_TRENDS_RSS: process.env.KANTOR_TRENDS_RSS,
    KANTOR_GOOGLE_TOKEN: process.env.KANTOR_GOOGLE_TOKEN,
    KANTOR_YOUTUBE_API: process.env.KANTOR_YOUTUBE_API,
  }
  process.env.KANTOR_DIR = dir
  process.env.KANTOR_SUGGEST_URL = `${base}/suggest`
  process.env.KANTOR_TRENDS_RSS = `${base}/trends`
  process.env.KANTOR_GOOGLE_TOKEN = `${base}/token`
  process.env.KANTOR_YOUTUBE_API = base

  try {
    fs.writeFileSync(path.join(dir, 'kanal.json'), JSON.stringify({ youtube: { nilai: { client_id: 'C1' } } }))
    const { ubahKanal } = await import('../kanal.mjs')
    ubahKanal('youtube', { rahasia: { client_secret: 'S1', refresh_token: 'R1' } })

    const saran = await tarikSaran('cara kerja ', { sumber: 'semua' })
    assert.deepEqual(saran.map(x => x.teks), ['cara kerja ac', 'cara kerja kulkas', 'cara kerja rem cakram'])

    const tren = await tarikTren()
    assert.equal(tren[0].judul, 'Regulator Gas')

    const { outlier } = await cariOutlierYoutube({ kanalList: ['@kitabedah'], hari: 30, minSkor: 3.0 })
    assert.equal(outlier.length, 1)
    assert.equal(outlier[0].judul, 'Cara Kerja Meteran Air')
    assert.ok(outlier[0].skorMedian >= 10)
  } finally {
    srv.close()
    for (const [k, v] of Object.entries(envLama)) {
      if (v === undefined) delete process.env[k]; else process.env[k] = v
    }
  }
})
