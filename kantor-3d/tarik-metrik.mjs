// Tarik angka postingan, retensi, komentar, dan jumlah follower akun dari kanal, BACA SAJA (tidak mengunggah apa pun).
// Kunci lewat kanal.mjs; tidak pernah dicetak.
// YouTube: tayangan+suka+komentar (+ durasiTonton, retensiPersen, follower lewat YouTube Analytics API bila izin aktif).
// Instagram/Facebook: suka+komentar selalu; tayangan/simpan/bagikan/reach/durasiTonton/skip3dtk kalau izin insights aktif.
// TikTok: tayangan+suka+komentar+bagikan (video.list) dan follower (user.info.stats), lewat token dari tiktok.mjs.
import { kredensial } from './kanal.mjs'
import { aksesTiktok, jsonAtauGalat } from './tiktok.mjs'

const TOKEN = () => process.env.KANTOR_GOOGLE_TOKEN ?? 'https://oauth2.googleapis.com/token'
const YT = () => process.env.KANTOR_YOUTUBE_API ?? 'https://www.googleapis.com'
const YT_ANALYTICS = () => process.env.KANTOR_YOUTUBE_ANALYTICS_API ?? 'https://youtubeanalytics.googleapis.com'
const GRAPH = () => process.env.KANTOR_META_GRAPH ?? 'https://graph.facebook.com/v26.0'
export const KANAL_TARIK = ['youtube', 'instagram', 'facebook', 'tiktok']
export const KANAL_KOMENTAR = ['youtube', 'instagram', 'facebook']
const TT = () => process.env.KANTOR_TIKTOK_API ?? 'https://open.tiktokapis.com'

async function json(res, awalan, ...rahasia) {
  const d = await res.json().catch(() => ({}))
  if (!res.ok || d.error) throw new Error(`${awalan}: ${rahasia.filter(Boolean).reduce((t, r) => t.split(r).join('***'), String(d.error?.message ?? d.error_description ?? d.error ?? 'HTTP ' + res.status))}`)
  return d
}
const segmen = url => new URL(url).pathname.split('/').filter(Boolean)
const graf = (jalur, param, token) => fetch(`${GRAPH()}/${jalur}?${new URLSearchParams({ ...param, access_token: token })}`).then(r => json(r, 'Meta', token))
// izin insights belum diberikan: angka dasar tetap dicatat, sisanya diberi catatan supaya kelihatan apa yang kurang
const tanpaIzin = e => /permission|#10\b|#200\b/i.test(e.message)
const metrikTakDidukung = e => /#100\b|invalid metric|metric.*not supported|does not support/i.test(e.message)

export async function aksesYoutube() {
  const k = kredensial('youtube')
  if (!k.client_id || !k.client_secret || !k.refresh_token) throw new Error('YouTube belum tersambung (Channels).')
  const t = await json(await fetch(TOKEN(), { method: 'POST', body: new URLSearchParams({ grant_type: 'refresh_token', client_id: k.client_id, client_secret: k.client_secret, refresh_token: k.refresh_token }) }), 'Google', k.client_secret, k.refresh_token)
  return t.access_token
}
export const apiYoutube = async (jalur, akses) => json(await fetch(`${YT()}/youtube/v3/${jalur}`, { headers: { Authorization: `Bearer ${akses}` } }), 'YouTube', akses)

async function youtube(url) {
  const id = segmen(url).pop()
  const akses = await aksesYoutube()
  const s = (await apiYoutube(`videos?part=statistics&id=${encodeURIComponent(id)}`, akses)).items?.[0]?.statistics
  if (!s) throw new Error(`YouTube: video ${id} tidak ditemukan (privat atau URL salah).`)
  const hasil = { tayangan: Number(s.viewCount), suka: Number(s.likeCount), komentar: Number(s.commentCount) }
  // Tarik retensi, engagedViews (Hook Rate Shorts), & subscriber baru lewat YouTube Analytics API bila sudah diizinkan.
  try {
    const hariIni = new Date().toISOString().slice(0, 10)
    const metrikYt = ['views', 'engagedViews', 'averageViewDuration', 'averageViewPercentage', 'subscribersGained']
    const q = new URLSearchParams({
      ids: 'channel==MINE',
      startDate: '2024-01-01',
      endDate: hariIni,
      metrics: metrikYt.join(','),
      filters: `video==${id}`,
    })
    const res = await fetch(`${YT_ANALYTICS()}/v2/reports?${q}`, { headers: { Authorization: `Bearer ${akses}` } })
    if (res.ok) {
      const d = await res.json().catch(() => ({}))
      const baris = d.rows?.[0]
      if (Array.isArray(baris) && baris.length) {
        const kolom = Array.isArray(d.columnHeaders) && d.columnHeaders.length === baris.length
          ? d.columnHeaders.map(h => h.name) : metrikYt
        const nilai = nama => {
          const idx = kolom.indexOf(nama)
          return idx >= 0 ? Number(baris[idx]) : NaN
        }
        const viewsAn = nilai('views')
        // YouTube Analytics punya jeda olah data 24-48 jam: selama views Analytics masih 0, jangan tulis 0 palsu ke DB.
        if (Number.isFinite(viewsAn) && viewsAn > 0) {
          const avgDur = nilai('averageViewDuration')
          const avgPct = nilai('averageViewPercentage')
          const subs = nilai('subscribersGained')
          const engaged = nilai('engagedViews')
          if (Number.isFinite(avgDur)) hasil.durasiTonton = Math.round(avgDur * 10) / 10
          if (Number.isFinite(avgPct)) hasil.retensiPersen = Math.round(avgPct * 10) / 10
          if (Number.isFinite(subs)) hasil.follower = subs
          // Untuk Shorts dengan sampel feed memadai (>=30 views), engagedViews/views = proksi Stayed-to-Watch (Hook Rate).
          if (/\/shorts\//i.test(url) && viewsAn >= 30 && Number.isFinite(engaged) && engaged >= 0 && engaged <= viewsAn) {
            hasil.skip3dtk = Math.round((1 - engaged / viewsAn) * 1000) / 10
          }
        }
      }
    }
  } catch {
    // Izin yt-analytics.readonly belum aktif atau offline: angka dasar tetap dipakai tanpa gagal.
  }
  return hasil
}

const nilaiInsight = x => x.values?.[0]?.value ?? x.total_value?.value

async function cariMediaInstagram(kode, k) {
  let alamat = `${GRAPH()}/${k.ig_user_id}/media?${new URLSearchParams({ fields: 'id,permalink,like_count,comments_count', limit: '50', access_token: k.access_token })}`
  for (let i = 0; i < 6 && alamat; i++) {   // shortcut: maks 300 posting terakhir, naikkan kalau akun sudah lebih banyak
    const d = await json(await fetch(alamat), 'Instagram', k.access_token)
    const cocok = d.data?.find(x => segmen(x.permalink)[1] === kode)
    if (cocok) return cocok
    alamat = d.paging?.next
  }
  return null
}

async function instagram(url) {
  const kode = segmen(url)[1]
  const k = kredensial('instagram')
  if (!k.ig_user_id || !k.access_token) throw new Error('Instagram belum tersambung (Channels).')
  const m = await cariMediaInstagram(kode, k)
  if (!m) throw new Error(`Instagram: posting ${kode} tidak ditemukan di akun.`)
  const hasil = { suka: m.like_count ?? 0, komentar: m.comments_count ?? 0 }
  try {
    // Coba tarik metrik lengkap Reels (termasuk reach, avg watch time, dan 3-second skip rate).
    // Untuk carousel/gambar, Meta bisa menolak metrik khusus Reels -> otomatis turun ke metrik dasar.
    let d
    try {
      d = await graf(`${m.id}/insights`, { metric: 'views,saved,shares,reach,ig_reels_avg_watch_time,reels_skip_rate' }, k.access_token)
    } catch (e) {
      if (!metrikTakDidukung(e)) throw e
      try { d = await graf(`${m.id}/insights`, { metric: 'views,saved,shares,reach' }, k.access_token) }
      catch (e2) { if (!metrikTakDidukung(e2)) throw e2; d = await graf(`${m.id}/insights`, { metric: 'views,saved,shares' }, k.access_token) }
    }
    const ambil = n => nilaiInsight(d.data?.find(x => x.name === n) ?? {})
    const tambah = (kunci, val) => { if (val !== undefined && val !== null && Number.isFinite(Number(val))) hasil[kunci] = Number(val) }
    tambah('tayangan', ambil('views'))
    tambah('simpan', ambil('saved'))
    tambah('bagikan', ambil('shares'))
    tambah('reach', ambil('reach'))
    const wt = ambil('ig_reels_avg_watch_time')
    if (wt !== undefined && wt !== null && Number.isFinite(Number(wt))) {
      // Meta mengembalikan ig_reels_avg_watch_time dalam milidetik (mis. 18400 ms = 18.4 detik).
      const n = Number(wt)
      hasil.durasiTonton = Math.round((n > 300 ? n / 1000 : n) * 10) / 10
    }
    const skip = ambil('reels_skip_rate')
    if (skip !== undefined && skip !== null && Number.isFinite(Number(skip))) {
      const n = Number(skip)
      hasil.skip3dtk = Math.round((n > 0 && n <= 1 ? n * 100 : n) * 10) / 10
    }
  } catch (e) { if (!tanpaIzin(e)) throw e; hasil.catatan = 'tayangan/simpan/bagikan butuh izin instagram_manage_insights: Connect ulang Facebook & Instagram' }
  return hasil
}

async function facebook(url) {
  const id = segmen(url).pop()
  const k = kredensial('facebook')
  if (!k.page_access_token) throw new Error('Facebook belum tersambung (Channels).')
  const d = await graf(id, { fields: 'likes.summary(true).limit(0),comments.summary(true).limit(0)' }, k.page_access_token)
  const hasil = { suka: d.likes?.summary?.total_count ?? 0, komentar: d.comments?.summary?.total_count ?? 0 }
  try {
    const ins = (await graf(`${id}/video_insights`, {}, k.page_access_token)).data ?? []
    // nama metrik putar Reels berbeda-beda antar versi API; ambil yang pertama ada
    const putar = ['blue_reels_play_count', 'fb_reels_total_plays', 'total_video_views'].map(n => ins.find(x => x.name === n)).find(Boolean)
    if (putar) hasil.tayangan = nilaiInsight(putar)
  } catch (e) { if (!tanpaIzin(e)) throw e; hasil.catatan = 'tayangan butuh izin read_insights: Connect ulang Facebook & Instagram' }
  return hasil
}

// Connect lama hanya memberi izin unggah: beri tahu apa yang harus diklik, bukan galat API mentah
function izinTiktok(perlu) {
  const izin = kredensial('tiktok').izin
  if (izin !== undefined && !String(izin).split(',').includes(perlu)) throw new Error(`izin ${perlu} belum diberikan: Pak Ricko klik Connect ulang di kartu TikTok (Channels)`)
}
async function apiTiktok(jalur, isi) {
  const token = await aksesTiktok()
  const res = await fetch(`${TT()}${jalur}`, isi ? { method: 'POST', body: JSON.stringify(isi), headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json; charset=UTF-8' } } : { headers: { Authorization: `Bearer ${token}` } })
  return (await jsonAtauGalat(res, 'TikTok', token)).data ?? {}
}
async function tiktok(url) {
  izinTiktok('video.list')
  const id = segmen(url).pop()
  const v = (await apiTiktok('/v2/video/query/?fields=id,view_count,like_count,comment_count,share_count', { filters: { video_ids: [id] } })).videos?.find(x => x.id === id)
  if (!v) throw new Error(`TikTok: video ${id} tidak ditemukan di akun yang tersambung.`)
  return { tayangan: v.view_count, suka: v.like_count, komentar: v.comment_count, bagikan: v.share_count }
}

/** 20 video terbaru di akun TikTok (baca saja), untuk mencocokkan draf yang sudah di-Post Pak Ricko. */
export async function videoTiktokTerbaru() {
  izinTiktok('video.list')
  return (await apiTiktok('/v2/video/list/?fields=id,title,video_description,create_time,share_url,duration', { max_count: 20 })).videos ?? []
}

const TARIK = { youtube, instagram, facebook, tiktok }
export const tarik = (kanal, url) => TARIK[kanal](url)

/** Tarik komentar terbaru dari satu postingan YouTube/Instagram/Facebook (baca saja, untuk panen ide penonton). */
export async function tarikKomentar(kanal, url, { batas = 30 } = {}) {
  const maks = Math.min(100, Math.max(1, Number(batas) || 30))
  if (kanal === 'youtube') {
    const id = segmen(url).pop()
    const akses = await aksesYoutube()
    const d = await apiYoutube(`commentThreads?part=snippet&videoId=${encodeURIComponent(id)}&maxResults=${maks}&order=relevance`, akses)
    return (d.items ?? []).map(x => {
      const s = x.snippet?.topLevelComment?.snippet ?? {}
      return { penulis: s.authorDisplayName || '-', teks: String(s.textOriginal ?? s.textDisplay ?? '').trim(), suka: Number(s.likeCount ?? 0), waktu: s.publishedAt || '' }
    }).filter(c => c.teks)
  }
  if (kanal === 'instagram') {
    const kode = segmen(url)[1]
    const k = kredensial('instagram')
    if (!k.ig_user_id || !k.access_token) throw new Error('Instagram belum tersambung (Channels).')
    const m = await cariMediaInstagram(kode, k)
    if (!m) throw new Error(`Instagram: posting ${kode} tidak ditemukan di akun.`)
    const d = await graf(`${m.id}/comments`, { fields: 'id,text,username,timestamp,like_count', limit: String(maks) }, k.access_token)
    return (d.data ?? []).map(c => ({ penulis: c.username ? '@' + c.username : '-', teks: String(c.text ?? '').trim(), suka: Number(c.like_count ?? 0), waktu: c.timestamp || '' })).filter(c => c.teks)
  }
  if (kanal === 'facebook') {
    const id = segmen(url).pop()
    const k = kredensial('facebook')
    if (!k.page_access_token) throw new Error('Facebook belum tersambung (Channels).')
    const d = await graf(`${id}/comments`, { fields: 'from,message,created_time,like_count', limit: String(maks), order: 'reverse_chronological' }, k.page_access_token)
    return (d.data ?? []).map(c => ({ penulis: c.from?.name || '-', teks: String(c.message ?? '').trim(), suka: Number(c.like_count ?? 0), waktu: c.created_time || '' })).filter(c => c.teks)
  }
  throw new Error(`Tarik komentar otomatis tersedia untuk: ${KANAL_KOMENTAR.join(', ')}.`)
}

/** Jumlah follower/subscriber akun sekarang. */
export async function tarikFollower(kanal) {
  if (kanal === 'youtube') {
    const s = (await apiYoutube('channels?part=statistics&mine=true', await aksesYoutube())).items?.[0]?.statistics
    if (!s) throw new Error('YouTube: kanal tidak ditemukan.')
    return Number(s.subscriberCount)
  }
  if (kanal === 'instagram') {
    const k = kredensial('instagram')
    if (!k.ig_user_id || !k.access_token) throw new Error('Instagram belum tersambung (Channels).')
    return (await graf(k.ig_user_id, { fields: 'followers_count' }, k.access_token)).followers_count
  }
  if (kanal === 'facebook') {
    const k = kredensial('facebook')
    if (!k.page_id || !k.page_access_token) throw new Error('Facebook belum tersambung (Channels).')
    return (await graf(k.page_id, { fields: 'followers_count' }, k.page_access_token)).followers_count
  }
  if (kanal === 'tiktok') {
    izinTiktok('user.info.stats')
    const n = (await apiTiktok('/v2/user/info/?fields=follower_count')).user?.follower_count
    if (n === undefined) throw new Error('TikTok: jumlah follower tidak diberikan.')
    return n
  }
  throw new Error(`Follower ${kanal} belum bisa ditarik otomatis.`)
}
