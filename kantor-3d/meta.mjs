// Sambungan Meta untuk Unlayer: tombol "Connect" (OAuth Facebook Login) dan unggah Reels ke Instagram dan
// Facebook Page lewat Graph API (unggah resumable ke rupload.facebook.com, tanpa perlu URL publik).
// Token hanya dibaca/ditulis lewat kanal.mjs (folder rahasia); tidak pernah dicetak, dikirim ke browser,
// atau masuk ke pesan galat. Alamat Meta bisa diganti env (KANTOR_META_GRAPH/_WWW/_RUPLOAD) untuk uji.
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import crypto from 'node:crypto'
import { spawnSync } from 'node:child_process'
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

const COBA_IG = 5, COBA_ASLI = 2

/** Salinan 720p: isi, durasi, dan suara sama, lebih sedikit piksel untuk diproses Instagram. */
function versiRingan(video, keluar) {
  const r = spawnSync('ffmpeg', ['-v', 'error', '-y', '-i', video, '-vf', "scale='min(720,iw)':-2:flags=lanczos", '-c:v', 'libx264', '-preset', 'medium', '-crf', '15',
    '-maxrate', '10M', '-bufsize', '12M', '-g', '60', '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-c:a', 'copy', '-movflags', '+faststart', keluar], { encoding: 'utf8', windowsHide: true })
  if (r.status !== 0) throw new Error(`Instagram menolak video ukuran penuh, dan versi 720p gagal dibuat: ${(r.stderr || r.error?.message || '').trim()}`)
}

export async function unggahInstagram({ igUserId, token, video, caption, terbit }) {
  let buf = fs.readFileSync(video), wadah, ringan = false, ditolak = 0
  // rupload Instagram memproses video sebelum menjawab dan menyerah ("Request processing failed") kalau terlalu berat:
  // piksel x durasi, bukan ukuran berkas. Uji 24 Des 2026 (1080p): 31 dtk lolos, 48 dtk di ambang (kadang lolos),
  // 57 dtk selalu ditolak walau 5 Mbps; 57 dtk 720p selalu lolos. Jadi ukuran penuh dicoba dulu, lalu 720p.
  // Wadah yang ditolak tidak bisa dipakai lagi: tiap percobaan membuat wadah baru (yang tak terbit hangus dalam 24 jam).
  for (let ke = 1; ; ke++) {
    try {
      wadah = await graf(`${igUserId}/media`, { metode: 'POST', token, param: { media_type: 'REELS', upload_type: 'resumable', caption, share_to_feed: 'true' } })
      await kirimBerkas(wadah.uri, token, buf); break
    } catch (e) {
      // HTTP 5xx / sambungan putus = gangguan sesaat, bukan tanda video terlalu berat. Belum ada yang terbit di tahap ini, jadi aman diulang.
      const tolak = /Request processing failed/.test(e.message)
      if (!tolak && !/HTTP 5\d\d|fetch failed/.test(e.message)) throw e
      if (ke === COBA_IG) throw new Error(`${e.message} (${COBA_IG} kali berturut-turut${ringan ? ', termasuk versi 720p' : ''}). Jalankan unggah lagi 15-30 menit kemudian; kalau tetap gagal, Ujang memeriksa penyebabnya. Jangan minta Pak Ricko mengunggah manual.`)
      if (tolak && ++ditolak === COBA_ASLI) {
        const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ig-720p-'))
        try { versiRingan(video, path.join(dir, 'v.mp4')); buf = fs.readFileSync(path.join(dir, 'v.mp4')); ringan = true } finally { fs.rmSync(dir, { recursive: true, force: true }) }
      } else await new Promise(r => setTimeout(r, JEDA() * 6))
    }
  }
  await tungguWadah(wadah.id, token)
  terbit()
  return { ...await terbitkan(igUserId, token, wadah.id), ringan }
}

async function tungguWadah(id, token) {
  await tunggu(async () => {
    const s = await graf(id, { token, param: { fields: 'status_code,status' } })
    if (s.status_code === 'ERROR' || s.status_code === 'EXPIRED') throw new Error(`Instagram menolak postingan: ${s.status ?? s.status_code}`)
    return s.status_code === 'FINISHED'
  })
}

async function terbitkan(igUserId, token, wadahId) {
  const terbit = await graf(`${igUserId}/media_publish`, { metode: 'POST', token, param: { creation_id: wadahId } })
  const media = await graf(terbit.id, { token, param: { fields: 'permalink' } })
  return { id: terbit.id, url: media.permalink ?? '' }
}

/** Foto Page yang tidak diterbitkan (published=false: tidak tampil di Page), hanya untuk dititipkan sebentar. */
async function fotoTitipan(pageId, token, file) {
  const fd = new FormData()
  for (const [k, v] of Object.entries({ published: 'false', temporary: 'true', access_token: token })) fd.set(k, v)
  fd.set('source', new Blob([fs.readFileSync(file)], { type: /\.png$/i.test(file) ? 'image/png' : 'image/jpeg' }), path.basename(file))
  const res = await fetch(`${GRAPH()}/${pageId}/photos`, { method: 'POST', body: fd })
  const d = await res.json().catch(() => ({}))
  if (!res.ok || d.error || !d.id) throw new Error(sensor(`Meta (foto): ${d.error?.message ?? 'HTTP ' + res.status}`, token))
  const besar = (await graf(d.id, { token, param: { fields: 'images' } })).images?.sort((a, b) => b.width - a.width)[0]
  return { id: d.id, url: besar?.source }
}

// Instagram hanya menerima gambar lewat alamat internet umum (image_url) dan menjemputnya sendiri; gambar tidak bisa
// dikirim dari PC seperti video. Kantor sengaja tertutup, jadi slide dititipkan dulu sebagai foto Page yang tidak
// diterbitkan, Instagram menjemputnya dari CDN Facebook, lalu titipan dihapus (diuji 15 Des 2026, PNG 1080x1350).
export async function unggahCarouselInstagram({ igUserId, token, pageId, pageToken, gambar, caption, terbit }) {
  if (gambar.length < 2 || gambar.length > 10) throw new Error('Carousel Instagram butuh 2-10 gambar.')
  const titipan = []
  try {
    const anak = []
    for (const f of gambar) {
      const foto = await fotoTitipan(pageId, pageToken, f)
      titipan.push(foto.id)
      if (!foto.url) throw new Error('Meta: alamat foto titipan tidak ditemukan.')
      anak.push((await graf(`${igUserId}/media`, { metode: 'POST', token, param: { image_url: foto.url, is_carousel_item: 'true' } })).id)
    }
    for (const id of anak) await tungguWadah(id, token)
    const wadah = await graf(`${igUserId}/media`, { metode: 'POST', token, param: { media_type: 'CAROUSEL', children: anak.join(','), caption } })
    await tungguWadah(wadah.id, token)
    terbit()
    return await terbitkan(igUserId, token, wadah.id)
  } finally {
    for (const id of titipan) await graf(id, { metode: 'DELETE', token: pageToken }).catch(() => {})   // titipan tidak dibutuhkan lagi
  }
}

export async function unggahFacebook({ pageId, token, video, caption, terbit }) {
  const buf = fs.readFileSync(video)
  const awal = await graf(`${pageId}/video_reels`, { metode: 'POST', token, param: { upload_phase: 'start' } })
  await kirimBerkas(awal.upload_url, token, buf)
  terbit()
  await graf(`${pageId}/video_reels`, { metode: 'POST', token, param: { upload_phase: 'finish', video_id: awal.video_id, video_state: 'PUBLISHED', description: caption } })
  await tunggu(async () => {
    const st = (await graf(awal.video_id, { token, param: { fields: 'status' } })).status ?? {}
    const salah = [st.uploading_phase, st.processing_phase, st.publishing_phase].find(f => f?.status === 'error')
    if (salah || st.video_status === 'error') throw Object.assign(new Error(`Facebook menolak video: ${salah?.error?.message ?? st.video_status}`), { ditolak: true })
    return st.publishing_phase?.status === 'complete'
  })
  return { id: awal.video_id, url: `https://www.facebook.com/reel/${awal.video_id}` }
}

/** Unggah ke satu kanal Meta memakai kredensial yang disimpan tombol Connect.
 *  terbit() dipanggil tepat sebelum perintah yang membuat postingan publik (sama di youtube.mjs dan tiktok.mjs): galat sesudahnya
 *  berarti "mungkin sudah tayang", kecuali galat bertanda ditolak (kanal menjawab tegas bahwa videonya ditolak). */
export async function unggahKe(kanal, { video, caption, gambar, terbit = () => {} }) {
  if (kanal === 'instagram') {
    const k = kredensial('instagram')
    if (!k.ig_user_id || !k.access_token) throw new Error('Instagram belum tersambung: Pak Ricko perlu klik Connect di kartu Facebook, halaman Channels.')
    if ([...caption].length > 2200) throw new Error('Caption Instagram maksimal 2.200 karakter.')
    if (gambar) {
      const f = kredensial('facebook')
      if (!f.page_id || !f.page_access_token) throw new Error('Carousel butuh Page Facebook tersambung (tempat titipan foto): Pak Ricko perlu klik Connect di kartu Facebook, halaman Channels.')
      return unggahCarouselInstagram({ igUserId: k.ig_user_id, token: k.access_token, pageId: f.page_id, pageToken: f.page_access_token, gambar, caption, terbit })
    }
    return unggahInstagram({ igUserId: k.ig_user_id, token: k.access_token, video, caption, terbit })
  }
  if (kanal === 'facebook') {
    const k = kredensial('facebook')
    if (!k.page_id || !k.page_access_token) throw new Error('Facebook belum tersambung: Pak Ricko perlu klik Connect di kartu Facebook, halaman Channels.')
    return unggahFacebook({ pageId: k.page_id, token: k.page_access_token, video, caption, terbit })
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
    // "Rujukan:"/"Sumber:" di dalam caption adalah isi caption, bukan isian baru
    if (m && !(kini === 'caption' && /^(rujukan|sumber)$/i.test(m[1].trim()))) { const kunci = m[1].trim().toLowerCase(); kini = kunci in hasil ? kunci : null; if (kini && m[2]) hasil[kini].push(m[2]); continue }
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
  const { app_id, app_secret, page_id, config_id } = kredensial('facebook')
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
