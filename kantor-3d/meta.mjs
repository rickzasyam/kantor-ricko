// Sambungan Meta untuk Unlayer: tombol "Connect" (OAuth Facebook Login) dan unggah Reels ke Instagram dan
// Facebook Page lewat Graph API (unggah resumable ke rupload.facebook.com, tanpa perlu URL publik).
// Token hanya dibaca/ditulis lewat kanal.mjs (folder rahasia); tidak pernah dicetak, dikirim ke browser,
// atau masuk ke pesan galat. Alamat Meta bisa diganti env (KANTOR_META_GRAPH/_WWW/_RUPLOAD) untuk uji.
import fs from 'node:fs'
import crypto from 'node:crypto'
import { kredensial, ubahKanal } from './kanal.mjs'

const VERSI = 'v26.0'
const GRAPH = () => process.env.KANTOR_META_GRAPH ?? `https://graph.facebook.com/${VERSI}`
const WWW = () => process.env.KANTOR_META_WWW ?? `https://www.facebook.com/${VERSI}`
const RUPLOAD = () => process.env.KANTOR_META_RUPLOAD ?? 'https://rupload.facebook.com'
const JEDA = () => Number(process.env.KANTOR_META_JEDA ?? 5000)   // jeda cek status pemrosesan video
export const IZIN = ['pages_show_list', 'pages_read_engagement', 'pages_manage_posts', 'instagram_basic', 'instagram_content_publish', 'business_management', 'instagram_manage_insights', 'read_insights']
export const KANAL_META = ['instagram', 'facebook']

/** Panggil Graph API. Nilai rahasia yang dikirim disensor dari pesan galat. */
async function graf(jalur, { metode = 'GET', param = {}, token } = {}) {
  const p = new URLSearchParams({ ...param, ...(token ? { access_token: token } : {}) })
  const u = new URL(`${GRAPH()}/${jalur}`)
  const res = metode === 'GET' ? await fetch(u + '?' + p) : await fetch(u, { method: metode, body: p })
  const d = await res.json().catch(() => ({}))
  if (!res.ok || d.error) throw new Error(sensor(`Meta: ${d.error?.message ?? 'HTTP ' + res.status}`, token, param.client_secret, param.fb_exchange_token, param.code))
  return d
}
const sensor = (teks, ...rahasia) => rahasia.filter(Boolean).reduce((t, r) => t.split(r).join('***'), teks)

/** Kirim seluruh berkas video ke alamat unggah yang diberikan Meta (hanya ke host rupload, token tidak ke tempat lain). */
async function kirimBerkas(alamat, token, buf) {
  if (new URL(alamat).origin !== new URL(RUPLOAD()).origin) throw new Error('Meta: alamat unggah tidak dikenal')
  const res = await fetch(alamat, { method: 'POST', headers: { Authorization: `OAuth ${token}`, offset: '0', file_size: String(buf.length) }, body: buf })
  const d = await res.json().catch(() => ({}))
  if (!res.ok || d.error || d.success === false) throw new Error(sensor(`Meta (unggah): ${d.error?.message ?? d.debug_info?.message ?? 'HTTP ' + res.status}`, token))
}

/** Ulangi cek() sampai true; batas 15 menit (Meta memproses video beberapa detik sampai menit). */
async function tunggu(cek, batasMs = 15 * 60e3) {
  const sampai = Date.now() + batasMs
  while (!(await cek())) {
    if (Date.now() > sampai) throw new Error('Meta belum selesai memproses video setelah 15 menit. Cek di aplikasi sebelum mengulang, supaya tidak tayang dobel.')
    await new Promise(r => setTimeout(r, JEDA()))
  }
}

export async function unggahInstagram({ igUserId, token, video, caption }) {
  const buf = fs.readFileSync(video)
  const wadah = await graf(`${igUserId}/media`, { metode: 'POST', token, param: { media_type: 'REELS', upload_type: 'resumable', caption, share_to_feed: 'true' } })
  // Galat ini muncul untuk video 55 dtk (50 dtk lolos, diuji 14 Des 2026); Meta tidak menyebut alasannya.
  await kirimBerkas(wadah.uri, token, buf).catch(e => { throw /Request processing failed/.test(e.message) ? new Error(`${e.message}. Kemungkinan video lebih dari 50 detik: Instagram menolak video sepanjang itu lewat unggah otomatis. Unggah manual dari aplikasi Instagram, atau potong video ke maksimal 50 detik.`) : e })
  await tunggu(async () => {
    const s = await graf(wadah.id, { token, param: { fields: 'status_code,status' } })
    if (s.status_code === 'ERROR' || s.status_code === 'EXPIRED') throw new Error(`Instagram menolak video: ${s.status ?? s.status_code}`)
    return s.status_code === 'FINISHED'
  })
  const terbit = await graf(`${igUserId}/media_publish`, { metode: 'POST', token, param: { creation_id: wadah.id } })
  const media = await graf(terbit.id, { token, param: { fields: 'permalink' } })
  return { id: terbit.id, url: media.permalink ?? '' }
}

export async function unggahFacebook({ pageId, token, video, caption }) {
  const buf = fs.readFileSync(video)
  const awal = await graf(`${pageId}/video_reels`, { metode: 'POST', token, param: { upload_phase: 'start' } })
  await kirimBerkas(awal.upload_url, token, buf)
  await graf(`${pageId}/video_reels`, { metode: 'POST', token, param: { upload_phase: 'finish', video_id: awal.video_id, video_state: 'PUBLISHED', description: caption } })
  await tunggu(async () => {
    const st = (await graf(awal.video_id, { token, param: { fields: 'status' } })).status ?? {}
    const salah = [st.uploading_phase, st.processing_phase, st.publishing_phase].find(f => f?.status === 'error')
    if (salah || st.video_status === 'error') throw new Error(`Facebook menolak video: ${salah?.error?.message ?? st.video_status}`)
    return st.publishing_phase?.status === 'complete'
  })
  return { id: awal.video_id, url: `https://www.facebook.com/reel/${awal.video_id}` }
}

/** Unggah ke satu kanal Meta memakai kredensial yang disimpan tombol Connect. */
export async function unggahKe(kanal, { video, caption }) {
  if (kanal === 'instagram') {
    const k = kredensial('instagram')
    if (!k.ig_user_id || !k.access_token) throw new Error('Instagram belum tersambung: Pak Ricko perlu klik Connect di kartu Facebook, halaman Channels.')
    if ([...caption].length > 2200) throw new Error('Caption Instagram maksimal 2.200 karakter.')
    return unggahInstagram({ igUserId: k.ig_user_id, token: k.access_token, video, caption })
  }
  if (kanal === 'facebook') {
    const k = kredensial('facebook')
    if (!k.page_id || !k.page_access_token) throw new Error('Facebook belum tersambung: Pak Ricko perlu klik Connect di kartu Facebook, halaman Channels.')
    return unggahFacebook({ pageId: k.page_id, token: k.page_access_token, video, caption })
  }
  throw new Error(`Unggah otomatis belum tersedia untuk ${kanal}.`)
}

/** Caption kanal dari publish.md: bagian "## Instagram ..." / "## Facebook ...", baris Caption: (+ lanjutannya) dan Hashtag:. */
export function captionPublish(teks, kanal) {
  const bagian = teks.split(/^(?=## )/m).find(b => new RegExp(`^## +${kanal}`, 'i').test(b))
  if (!bagian) return ''
  const hasil = { caption: [], hashtag: [] }
  let kini = null
  for (const baris of bagian.split(/\r?\n/).slice(1)) {
    const m = /^([A-Za-z][A-Za-z ]{0,20}):\s*(.*)$/.exec(baris)
    if (m) { const kunci = m[1].trim().toLowerCase(); kini = kunci in hasil ? kunci : null; if (kini && m[2]) hasil[kini].push(m[2]); continue }
    if (kini) hasil[kini].push(baris)
  }
  const rapi = a => a.join('\n').trim()
  return [rapi(hasil.caption), rapi(hasil.hashtag)].filter(Boolean).join('\n\n')
}

// ---------- Connect (OAuth) ----------
const sesi = new Map()   // state -> { kembali, sampai }; sekali pakai, 15 menit

/** Alamat dialog izin Facebook. kembali = <asal ERP>/oauth/meta, harus terdaftar di Valid OAuth Redirect URIs aplikasi. */
export function mulaiConnect(kembali) {
  const { app_id, app_secret, config_id } = kredensial('facebook')
  if (!app_id || !app_secret) throw new Error('Save the Meta App ID and App secret on the Facebook card first.')
  for (const [s, v] of sesi) if (v.sampai < Date.now()) sesi.delete(s)
  const state = crypto.randomBytes(16).toString('hex')
  sesi.set(state, { kembali, sampai: Date.now() + 15 * 60e3 })
  return `${WWW()}/dialog/oauth?` + new URLSearchParams({ client_id: app_id, redirect_uri: kembali, state, response_type: 'code',
    // Aplikasi baru (Facebook Login for Business) memakai config_id; izinnya diatur di konfigurasi itu.
    ...(config_id ? { config_id, override_default_response_type: 'true' } : { scope: IZIN.join(',') }) })
}

/** Tukar kode izin jadi token halaman (tidak kedaluwarsa) lalu simpan ke kartu Facebook dan Instagram. */
export async function selesaiConnect(state, code) {
  const s = sesi.get(String(state)); sesi.delete(String(state))
  if (!s || s.sampai < Date.now()) throw new Error('This sign-in link expired or was already used. Start again from the Channels page.')
  if (!code) throw new Error('Facebook did not return a sign-in code.')
  const { app_id, app_secret, page_id } = kredensial('facebook')
  const pendek = await graf('oauth/access_token', { param: { client_id: app_id, client_secret: app_secret, redirect_uri: s.kembali, code } })
  // Token pengguna ditukar jadi jangka panjang; token system user (konfigurasi SUAT) sudah tidak kedaluwarsa.
  const panjang = await graf('oauth/access_token', { param: { grant_type: 'fb_exchange_token', client_id: app_id, client_secret: app_secret, fb_exchange_token: pendek.access_token } }).catch(e => { if (!config_id) throw e; return pendek })
  const halaman = (await graf('me/accounts', { token: panjang.access_token, param: { fields: 'id,name,access_token,instagram_business_account{id,username}', limit: '100' } })).data ?? []
  if (!halaman.length) throw new Error('No Facebook Page was shared. Start again and tick the Unlayer Page.')
  const p = halaman.find(x => x.id === page_id) ?? (halaman.length === 1 ? halaman[0] : halaman.find(x => /unlayer/i.test(x.name)))
  if (!p) throw new Error(`Several Pages were shared (${halaman.map(x => x.name).join(', ')}). Type the Unlayer Page ID on the Facebook card, then connect again.`)
  // Token halaman dari token pengguna jangka panjang tidak kedaluwarsa; dipakai juga untuk Instagram yang tertaut.
  ubahKanal('facebook', { status: 'api', nilai: { page_id: p.id }, rahasia: { page_access_token: p.access_token } })
  const ig = p.instagram_business_account
  if (ig) ubahKanal('instagram', { status: 'api', nilai: { ig_user_id: ig.id }, rahasia: { access_token: p.access_token } })
  return { halaman: p.name, instagram: ig?.username ?? null }
}
