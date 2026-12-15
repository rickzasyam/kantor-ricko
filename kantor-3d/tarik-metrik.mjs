// Tarik angka postingan dan jumlah follower akun dari kanal, BACA SAJA (tidak mengunggah apa pun). Kunci lewat kanal.mjs; tidak pernah dicetak.
// YouTube: tayangan+suka+komentar. Instagram/Facebook: suka+komentar selalu; tayangan/simpan/bagikan hanya kalau izin
// instagram_manage_insights / read_insights sudah diberikan saat Connect (kalau belum, angka itu dilewati dengan catatan).
// TikTok: tayangan+suka+komentar+bagikan (video.list) dan follower (user.info.stats), lewat token dari tiktok.mjs.
import { kredensial } from './kanal.mjs'
import { aksesTiktok, jsonAtauGalat } from './tiktok.mjs'

const TOKEN = () => process.env.KANTOR_GOOGLE_TOKEN ?? 'https://oauth2.googleapis.com/token'
const YT = () => process.env.KANTOR_YOUTUBE_API ?? 'https://www.googleapis.com'
const GRAPH = () => process.env.KANTOR_META_GRAPH ?? 'https://graph.facebook.com/v26.0'
export const KANAL_TARIK = ['youtube', 'instagram', 'facebook', 'tiktok']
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

async function aksesYoutube() {
  const k = kredensial('youtube')
  if (!k.client_id || !k.client_secret || !k.refresh_token) throw new Error('YouTube belum tersambung (Channels).')
  const t = await json(await fetch(TOKEN(), { method: 'POST', body: new URLSearchParams({ grant_type: 'refresh_token', client_id: k.client_id, client_secret: k.client_secret, refresh_token: k.refresh_token }) }), 'Google', k.client_secret, k.refresh_token)
  return t.access_token
}
const apiYoutube = async (jalur, akses) => json(await fetch(`${YT()}/youtube/v3/${jalur}`, { headers: { Authorization: `Bearer ${akses}` } }), 'YouTube', akses)

async function youtube(url) {
  const id = segmen(url).pop()
  const s = (await apiYoutube(`videos?part=statistics&id=${encodeURIComponent(id)}`, await aksesYoutube())).items?.[0]?.statistics
  if (!s) throw new Error(`YouTube: video ${id} tidak ditemukan (privat atau URL salah).`)
  return { tayangan: Number(s.viewCount), suka: Number(s.likeCount), komentar: Number(s.commentCount) }
}

const nilaiInsight = x => x.values?.[0]?.value ?? x.total_value?.value

async function instagram(url) {
  const kode = segmen(url)[1]
  const k = kredensial('instagram')
  if (!k.ig_user_id || !k.access_token) throw new Error('Instagram belum tersambung (Channels).')
  let alamat = `${GRAPH()}/${k.ig_user_id}/media?${new URLSearchParams({ fields: 'id,permalink,like_count,comments_count', limit: '50', access_token: k.access_token })}`
  let m
  for (let i = 0; i < 6 && alamat && !m; i++) {   // shortcut: maks 300 posting terakhir, naikkan kalau akun sudah lebih banyak
    const d = await json(await fetch(alamat), 'Instagram', k.access_token)
    m = d.data?.find(x => segmen(x.permalink)[1] === kode)
    alamat = d.paging?.next
  }
  if (!m) throw new Error(`Instagram: posting ${kode} tidak ditemukan di akun.`)
  const hasil = { suka: m.like_count ?? 0, komentar: m.comments_count ?? 0 }
  try {
    const d = await graf(`${m.id}/insights`, { metric: 'views,saved,shares' }, k.access_token)
    const ambil = n => nilaiInsight(d.data?.find(x => x.name === n) ?? {})
    Object.assign(hasil, { tayangan: ambil('views'), simpan: ambil('saved'), bagikan: ambil('shares') })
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
