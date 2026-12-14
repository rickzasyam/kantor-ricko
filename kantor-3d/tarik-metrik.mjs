// Tarik angka tayangan/suka/komentar dari kanal, BACA SAJA (tidak mengunggah apa pun). Kunci lewat kanal.mjs; tidak pernah dicetak.
// Tersedia: YouTube (tayangan+suka+komentar), Instagram (suka+komentar). Instagram tayangan/simpan butuh izin instagram_manage_insights,
// Facebook butuh read_insights, TikTok butuh video.list: belum ada, jadi sengaja tidak ditarik (TikTok juga memutar token tiap dipakai).
import { kredensial } from './kanal.mjs'

const TOKEN = () => process.env.KANTOR_GOOGLE_TOKEN ?? 'https://oauth2.googleapis.com/token'
const YT = () => process.env.KANTOR_YOUTUBE_API ?? 'https://www.googleapis.com'
const GRAPH = () => process.env.KANTOR_META_GRAPH ?? 'https://graph.facebook.com/v26.0'
export const KANAL_TARIK = ['youtube', 'instagram']

async function json(res, awalan, ...rahasia) {
  const d = await res.json().catch(() => ({}))
  if (!res.ok || d.error) throw new Error(`${awalan}: ${rahasia.filter(Boolean).reduce((t, r) => t.split(r).join('***'), String(d.error?.message ?? d.error_description ?? d.error ?? 'HTTP ' + res.status))}`)
  return d
}

async function youtube(url) {
  const id = new URL(url).pathname.split('/').filter(Boolean).pop()
  const k = kredensial('youtube')
  if (!k.client_id || !k.client_secret || !k.refresh_token) throw new Error('YouTube belum tersambung (Channels).')
  const t = await json(await fetch(TOKEN(), { method: 'POST', body: new URLSearchParams({ grant_type: 'refresh_token', client_id: k.client_id, client_secret: k.client_secret, refresh_token: k.refresh_token }) }), 'Google', k.client_secret, k.refresh_token)
  const d = await json(await fetch(`${YT()}/youtube/v3/videos?part=statistics&id=${encodeURIComponent(id)}`, { headers: { Authorization: `Bearer ${t.access_token}` } }), 'YouTube', t.access_token)
  const s = d.items?.[0]?.statistics
  if (!s) throw new Error(`YouTube: video ${id} tidak ditemukan (privat atau URL salah).`)
  return { tayangan: Number(s.viewCount), suka: Number(s.likeCount), komentar: Number(s.commentCount) }
}

async function instagram(url) {
  const kode = new URL(url).pathname.split('/').filter(Boolean)[1]
  const k = kredensial('instagram')
  if (!k.ig_user_id || !k.access_token) throw new Error('Instagram belum tersambung (Channels).')
  let alamat = `${GRAPH()}/${k.ig_user_id}/media?${new URLSearchParams({ fields: 'permalink,like_count,comments_count', limit: '50', access_token: k.access_token })}`
  for (let i = 0; i < 6 && alamat; i++) {   // shortcut: maks 300 posting terakhir, naikkan kalau akun sudah lebih banyak
    const d = await json(await fetch(alamat), 'Instagram', k.access_token)
    const m = d.data?.find(x => new URL(x.permalink).pathname.split('/').filter(Boolean)[1] === kode)
    if (m) return { suka: m.like_count ?? 0, komentar: m.comments_count ?? 0 }
    alamat = d.paging?.next
  }
  throw new Error(`Instagram: posting ${kode} tidak ditemukan di akun.`)
}

const TARIK = { youtube, instagram }
export const tarik = (kanal, url) => TARIK[kanal](url)
