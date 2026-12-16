// Radar riset sinyal nyata Unlayer (untuk Neneng & Pak Asep — gratis, legal, tanpa scraping anti-bot).
// Sumber resmi & publik:
//   1. Google & YouTube Autocomplete Indonesia (pertanyaan nyata yang diketik orang Indonesia hari ini)
//   2. Google Trends Indonesia RSS (topik hangat harian resmi)
//   3. YouTube Outlier Finder (memakai YouTube Data API v3 yang sudah tersambung: mencari video di
//      channel acuan yang tayangannya jauh melampaui median channel-nya = topik terbukti viral!)
//
// Pemakaian (dari folder karyawan/<id> atau root repo):
//   node tools/riset-sinyal.mjs tanya "cara kerja " "kenapa " [--sumber google|youtube|semua]
//   node tools/riset-sinyal.mjs tren [--batas 20]
//   node tools/riset-sinyal.mjs outlier [--kanal @kitabedah,@JaredOwen] [--hari 120] [--min-skor 2.0]
//   node tools/riset-sinyal.mjs paket [--keluar "<path.md>"]
//
// Env pengujian: KANTOR_SUGGEST_URL, KANTOR_TRENDS_RSS, KANTOR_GOOGLE_TOKEN, KANTOR_YOUTUBE_API.

import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(HERE, '..')

const SUGGEST_URL = () => process.env.KANTOR_SUGGEST_URL ?? 'https://suggestqueries.google.com/complete/search'
const TRENDS_RSS = () => process.env.KANTOR_TRENDS_RSS ?? 'https://trends.google.com/trending/rss?geo=ID'

/** Ambil saran pencarian Google / YouTube Indonesia (endpoint suggest publik, gratis, tanpa API key). */
export async function tarikSaran(kueri, { sumber = 'semua' } = {}) {
  const target = sumber === 'semua' ? ['google', 'youtube'] : [sumber]
  const hasil = []
  const sudah = new Set()
  for (const s of target) {
    const param = new URLSearchParams({ client: 'firefox', hl: 'id', gl: 'id', q: kueri })
    if (s === 'youtube') param.set('ds', 'yt')
    const res = await fetch(`${SUGGEST_URL()}?${param}`, {
      headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' },
    })
    if (!res.ok) throw new Error(`Suggest ${s} gagal (HTTP ${res.status})`)
    const data = await res.json()
    const daftar = Array.isArray(data?.[1]) ? data[1] : []
    for (const teks of daftar) {
      const bersih = String(teks ?? '').trim()
      const kunci = bersih.toLowerCase()
      if (!bersih || sudah.has(kunci)) continue
      sudah.add(kunci)
      hasil.push({ teks: bersih, sumber: s, pemicu: kueri })
    }
  }
  return hasil
}

const lepasXml = s => String(s ?? '')
  .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
  .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'")
  .replace(/\s+/g, ' ').trim()

/** Urai XML RSS Google Trends Indonesia menjadi daftar topik + perkiraan volume pencarian. */
export function uraiTrendsRss(xml, batas = 20) {
  const hasil = []
  const items = String(xml ?? '').match(/<item\b[\s\S]*?<\/item>/gi) ?? []
  for (const blok of items.slice(0, batas)) {
    const judul = lepasXml(blok.match(/<title>([\s\S]*?)<\/title>/i)?.[1] ?? '')
    if (!judul) continue
    const volume = lepasXml(blok.match(/<ht:approx_traffic>([\s\S]*?)<\/ht:approx_traffic>/i)?.[1] ?? '')
    const terbit = lepasXml(blok.match(/<pubDate>([\s\S]*?)<\/pubDate>/i)?.[1] ?? '')
    const berita = lepasXml(blok.match(/<ht:news_item_title>([\s\S]*?)<\/ht:news_item_title>/i)?.[1] ?? '')
    const link = lepasXml(blok.match(/<ht:news_item_url>([\s\S]*?)<\/ht:news_item_url>/i)?.[1] ?? '')
    hasil.push({ judul, volume, terbit, berita, link })
  }
  return hasil
}

/** Tarik Google Trends Indonesia harian lewat RSS resmi. */
export async function tarikTren({ batas = 20 } = {}) {
  const res = await fetch(TRENDS_RSS(), { headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' } })
  if (!res.ok) throw new Error(`Google Trends RSS gagal (HTTP ${res.status})`)
  return uraiTrendsRss(await res.text(), batas)
}

export function hitungMedian(angka) {
  const urut = angka.filter(n => Number.isFinite(n)).sort((a, b) => a - b)
  if (!urut.length) return 0
  const mid = Math.floor(urut.length / 2)
  return urut.length % 2 ? urut[mid] : (urut[mid - 1] + urut[mid]) / 2
}

/** Hitung skor outlier: rasio views terhadap median channel & jumlah subscriber. */
export function hitungOutlier(daftarVideo, { subscriber = 0, minSkor = 2.0 } = {}) {
  const median = hitungMedian(daftarVideo.map(v => v.views))
  const basisMedian = Math.max(median, 1000)
  const basisSub = Math.max(subscriber, 1000)
  return daftarVideo
    .map(v => {
      const skorMedian = Math.round((v.views / basisMedian) * 100) / 100
      const skorSub = Math.round((v.views / basisSub) * 100) / 100
      return { ...v, medianChannel: Math.round(median), skorMedian, skorSub }
    })
    .filter(v => v.skorMedian >= minSkor || v.skorSub >= minSkor)
    .sort((a, b) => b.skorMedian - a.skorMedian)
}

export function daftarKanalAcuan() {
  const f = path.join(ROOT, 'unlayer', 'kanal-acuan.json')
  try { return JSON.parse(fs.readFileSync(f, 'utf8')) } catch { return [] }
}

/** Pindai channel acuan di YouTube (memakai YouTube Data API v3 yang sudah tersambung) untuk menemukan video outlier. */
export async function cariOutlierYoutube({ kanalList = null, hari = 120, minSkor = 2.0, batasPerKanal = 25 } = {}) {
  const TM = await import(pathToFileURL(path.join(ROOT, 'kantor-3d', 'tarik-metrik.mjs')).href)
  const akses = await TM.aksesYoutube()
  const acuan = kanalList?.length
    ? kanalList.map(h => ({ nama: h, handle: h }))
    : daftarKanalAcuan()

  const sejakMs = Date.now() - hari * 86400_000
  const semuaOutlier = []
  const catatan = []

  for (const ch of acuan) {
    try {
      const param = ch.id ? `id=${encodeURIComponent(ch.id)}` : `forHandle=${encodeURIComponent(String(ch.handle || '').replace(/^@/, ''))}`
      const info = (await TM.apiYoutube(`channels?part=snippet,statistics,contentDetails&${param}`, akses)).items?.[0]
      if (!info) { catatan.push(`${ch.nama}: channel tidak ditemukan`); continue }
      const sub = Number(info.statistics?.subscriberCount ?? 0)
      const uploads = info.contentDetails?.relatedPlaylists?.uploads
      if (!uploads) continue

      const pl = await TM.apiYoutube(`playlistItems?part=snippet,contentDetails&playlistId=${encodeURIComponent(uploads)}&maxResults=${Math.min(50, batasPerKanal)}`, akses)
      const items = (pl.items ?? []).filter(x => {
        const t = Date.parse(x.contentDetails?.videoPublishedAt ?? x.snippet?.publishedAt ?? '')
        return !Number.isNaN(t) && t >= sejakMs
      })
      if (!items.length) continue

      const ids = items.map(x => x.contentDetails?.videoId ?? x.snippet?.resourceId?.videoId).filter(Boolean)
      const st = await TM.apiYoutube(`videos?part=snippet,statistics&id=${encodeURIComponent(ids.join(','))}`, akses)
      const daftar = (st.items ?? []).map(v => ({
        channel: info.snippet?.title ?? ch.nama,
        subscriber: sub,
        id: v.id,
        judul: v.snippet?.title ?? '',
        terbit: (v.snippet?.publishedAt ?? '').slice(0, 10),
        views: Number(v.statistics?.viewCount ?? 0),
        likes: Number(v.statistics?.likeCount ?? 0),
        komentar: Number(v.statistics?.commentCount ?? 0),
        url: `https://www.youtube.com/watch?v=${v.id}`,
      }))

      const out = hitungOutlier(daftar, { subscriber: sub, minSkor })
      semuaOutlier.push(...out)
    } catch (e) {
      catatan.push(`${ch.nama}: ${e.message}`)
    }
  }

  semuaOutlier.sort((a, b) => b.skorMedian - a.skorMedian)
  return { outlier: semuaOutlier, catatan }
}

function urai(argv) {
  const pos = [], opsi = {}
  for (let i = 0; i < argv.length; i++) {
    if (argv[i].startsWith('--')) {
      const k = argv[i].slice(2)
      const v = argv[i + 1]
      if (v === undefined || v.startsWith('--')) opsi[k] = true
      else { opsi[k] = v; i++ }
    } else pos.push(argv[i])
  }
  return { pos, opsi }
}

async function main() {
  const [perintah, ...sisa] = process.argv.slice(2)
  const { pos, opsi } = urai(sisa)

  if (perintah === 'tanya') {
    const kueri = pos.length ? pos : ['cara kerja ', 'kenapa ', 'apa isi dalam ']
    const sumber = opsi.sumber || 'semua'
    for (const q of kueri) {
      const daftar = await tarikSaran(q, { sumber })
      console.log(`\n=== Saran pencarian "${q}" (${daftar.length}) ===`)
      for (const s of daftar) console.log(`- [${s.sumber}] ${s.teks}`)
    }
    return
  }

  if (perintah === 'tren') {
    const batas = Number(opsi.batas) || 20
    const daftar = await tarikTren({ batas })
    console.log(`=== Google Trends Indonesia (${daftar.length} topik) ===`)
    for (const t of daftar) {
      console.log(`- ${t.judul}${t.volume ? ` (${t.volume})` : ''}${t.berita ? ` — ${t.berita}` : ''}`)
    }
    return
  }

  if (perintah === 'outlier') {
    const kanalList = opsi.kanal ? String(opsi.kanal).split(',').map(s => s.trim()).filter(Boolean) : null
    const hari = Number(opsi.hari) || 120
    const minSkor = Number(opsi['min-skor']) || 2.0
    const batas = Number(opsi.batas) || 20
    const { outlier, catatan } = await cariOutlierYoutube({ kanalList, hari, minSkor })
    console.log(`=== YouTube Outlier (${outlier.length} video >= ${minSkor}x median/sub dalam ${hari} hari) ===`)
    for (const v of outlier.slice(0, batas)) {
      console.log(`- [${v.skorMedian}x med | ${v.skorSub}x sub] ${v.channel}: "${v.judul}" (${v.views.toLocaleString('id-ID')} views, ${v.terbit}) ${v.url}`)
    }
    if (catatan.length) console.log('\nCatatan:\n' + catatan.map(c => `- ${c}`).join('\n'))
    return
  }

  if (perintah === 'paket') {
    const tgl = new Date().toISOString().slice(0, 10)
    const bagian = [`# Radar Sinyal Nyata Unlayer — ${tgl}`, '']
    try {
      const tren = await tarikTren({ batas: 15 })
      bagian.push('## 1. Google Trends Indonesia Hari Ini', '')
      for (const t of tren) bagian.push(`- **${t.judul}**${t.volume ? ` (${t.volume})` : ''}${t.berita ? ` — ${t.berita}` : ''}${t.link ? ` ([sumber](${t.link}))` : ''}`)
      bagian.push('')
    } catch (e) { bagian.push(`## 1. Google Trends Indonesia — GAGAL`, `- ${e.message}`, '') }

    bagian.push('## 2. Pertanyaan Nyata Orang Indonesia (Google & YouTube Autocomplete)', '')
    for (const q of ['cara kerja ', 'kenapa benda ', 'kenapa motor ', 'isi dalam ', 'apa jadinya kalau ']) {
      try {
        const s = await tarikSaran(q, { sumber: 'semua' })
        bagian.push(`### Pemicu: "${q.trim()}"`)
        for (const x of s.slice(0, 12)) bagian.push(`- [${x.sumber}] ${x.teks}`)
        bagian.push('')
      } catch (e) { bagian.push(`- Gagal "${q}": ${e.message}`) }
    }

    try {
      const { outlier, catatan } = await cariOutlierYoutube({ hari: 120, minSkor: 2.0 })
      bagian.push('## 3. Video Outlier Channel Acuan YouTube (Terbukti Meledak)', '')
      for (const v of outlier.slice(0, 15)) {
        bagian.push(`- **[${v.skorMedian}× median]** ${v.channel} — [${v.judul}](${v.url}) (${v.views.toLocaleString('id-ID')} views, ${v.terbit})`)
      }
      if (catatan.length) bagian.push('', '_Catatan:_ ' + catatan.join('; '))
      bagian.push('')
    } catch (e) { bagian.push(`## 3. Video Outlier YouTube — dilewati (${e.message})`, '') }

    const isi = bagian.join('\n')
    if (opsi.keluar) {
      fs.mkdirSync(path.dirname(path.resolve(opsi.keluar)), { recursive: true })
      fs.writeFileSync(opsi.keluar, isi, 'utf8')
      console.log(`Radar sinyal tersimpan: ${opsi.keluar}`)
    } else {
      console.log(isi)
    }
    return
  }

  console.error('Pakai: node tools/riset-sinyal.mjs tanya|tren|outlier|paket [opsi]')
  process.exit(2)
}

if (process.argv[1] && path.resolve(process.argv[1]).toLowerCase() === path.resolve(fileURLToPath(import.meta.url)).toLowerCase()) {
  main().catch(e => {
    console.error('Gagal:', e.message)
    process.exit(1)
  })
}
