// Sambungan TikTok untuk Unlayer: tombol "Connect" (Login Kit) dan kirim video ke DRAF/inbox TikTok lewat
// Content Posting API (upload to inbox, izin video.upload). Bukan Direct Post: klien yang belum diaudit TikTok
// hanya boleh posting "Only me", dan audit menolak alat internal. Pak Ricko menekan Post sendiri di aplikasi.
// Alamat TikTok bisa diganti env (KANTOR_TIKTOK_AUTH, KANTOR_TIKTOK_API) untuk uji.
import fs from 'node:fs'
import crypto from 'node:crypto'
import { kredensial, ubahKanal } from './kanal.mjs'

const AUTH = () => process.env.KANTOR_TIKTOK_AUTH ?? 'https://www.tiktok.com/v2/auth/authorize/'
const API = () => process.env.KANTOR_TIKTOK_API ?? 'https://open.tiktokapis.com'
// user.info.stats + video.list hanya untuk membaca angka (tarik-metrik); keduanya harus sudah ditambahkan di aplikasi TikTok
export const IZIN = ['user.info.basic', 'user.info.stats', 'video.upload', 'video.list']
const MB = 1024 * 1024
const JEDA = () => Number(process.env.KANTOR_TIKTOK_JEDA ?? 5000)

const sensor = (teks, ...rahasia) => rahasia.filter(Boolean).reduce((t, r) => t.split(r).join('***'), teks)
async function jsonAtauGalat(res, awalan, ...rahasia) {
  const d = await res.json().catch(() => ({}))
  // OAuth membalas { error, error_description }; API konten membalas { error: { code, message } } dengan code "ok" saat sukses
  const galat = typeof d.error === 'string' ? `${d.error}${d.error_description ? ': ' + d.error_description : ''}`
    : d.error && d.error.code !== 'ok' ? `${d.error.code}: ${d.error.message ?? ''}` : null
  if (!res.ok || galat) throw new Error(sensor(`${awalan}: ${galat ?? 'HTTP ' + res.status}`, ...rahasia))
  return d
}
async function tukarToken(param) {
  const res = await fetch(`${API()}/v2/oauth/token/`, { method: 'POST', body: new URLSearchParams(param), headers: { 'Content-Type': 'application/x-www-form-urlencoded' } })
  return jsonAtauGalat(res, 'TikTok', param.client_secret, param.refresh_token, param.code)
}
/** Token akses dari refresh token (dipakai ulang selama proses ini hidup). TikTok memutar refresh token tiap dipakai. */
let akses = null
export async function aksesTiktok() {
  if (akses && akses.sampai > Date.now()) return akses.token
  const k = kredensial('tiktok')
  if (!k.client_key || !k.client_secret || !k.refresh_token) throw new Error('TikTok belum tersambung: Pak Ricko perlu klik Connect di kartu TikTok, halaman Channels.')
  const t = await tukarToken({ client_key: k.client_key, client_secret: k.client_secret, grant_type: 'refresh_token', refresh_token: k.refresh_token })
  // yang lama langsung tidak berlaku, jadi simpan yang baru dulu
  if (t.refresh_token && t.refresh_token !== k.refresh_token) ubahKanal('tiktok', { rahasia: { refresh_token: t.refresh_token } })
  akses = { token: t.access_token, sampai: Date.now() + Math.max(0, (Number(t.expires_in) || 0) - 300) * 1000 }
  return akses.token
}
export { jsonAtauGalat }
const api = (jalur, token, isi) => fetch(`${API()}${jalur}`, { method: 'POST', body: JSON.stringify(isi ?? {}), headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json; charset=UTF-8' } })

/** Potongan unggah aturan TikTok: <= 64 MB satu potong; lebih besar dipotong 10 MB, sisa ikut potongan terakhir. */
// Link pendek (vt./vm.tiktok.com, dari tombol Share aplikasi) tidak memuat nomor video, padahal
// tarik metrik membaca nomor itu dari link. Ikuti redirect-nya sampai ketemu /@akun/video/<nomor>.
export async function linkLengkap(url, ambil = fetch) {
  const POS = /\/(video|photo)\/\d+/
  let u = new URL(url)
  for (let i = 0; i < 5 && !POS.test(u.pathname); i++) {
    let ke = null
    try { ke = (await ambil(u.href, { redirect: 'manual', signal: AbortSignal.timeout(8000) })).headers.get('location') } catch {}
    if (!ke) break
    u = new URL(ke, u)
  }
  if (!/(^|\.)tiktok\.com$/.test(u.hostname) || !POS.test(u.pathname)) throw new Error("Couldn't open that TikTok link. Open the post in a browser and paste the full link (tiktok.com/@.../video/...).")
  return 'https://www.tiktok.com' + u.pathname.match(/^.*?\/(video|photo)\/\d+/)[0]
}

export function potongan(ukuran) {
  if (ukuran <= 64 * MB) return { chunk_size: ukuran, total_chunk_count: 1 }
  return { chunk_size: 10 * MB, total_chunk_count: Math.floor(ukuran / (10 * MB)) }
}

/** Kirim satu video ke draf TikTok. Hasil: { id, url: '', draf: true }. Caption ditulis Pak Ricko saat menekan Post. */
export async function unggahKe(kanal, { video, terbit = () => {} }) {
  if (kanal !== 'tiktok') throw new Error(`Unggah otomatis belum tersedia untuk ${kanal}.`)
  const token = await aksesTiktok()
  const buf = fs.readFileSync(video)
  const { chunk_size, total_chunk_count } = potongan(buf.length)
  const { data } = await jsonAtauGalat(await api('/v2/post/publish/inbox/video/init/', token, { source_info: { source: 'FILE_UPLOAD', video_size: buf.length, chunk_size, total_chunk_count } }), 'TikTok', token)
  if (!data?.upload_url || new URL(data.upload_url).protocol !== 'https:' && !process.env.KANTOR_TIKTOK_API) throw new Error('TikTok: alamat unggah tidak dikenal')
  for (let i = 0; i < total_chunk_count; i++) {
    const awal = i * chunk_size, akhir = i === total_chunk_count - 1 ? buf.length : awal + chunk_size
    const res = await fetch(data.upload_url, { method: 'PUT', body: buf.subarray(awal, akhir), headers: { 'Content-Type': 'video/mp4', 'Content-Range': `bytes ${awal}-${akhir - 1}/${buf.length}` } })
    if (res.status !== 201 && res.status !== 206) throw new Error(`TikTok (unggah potongan ${i + 1}/${total_chunk_count}): HTTP ${res.status}`)
  }
  terbit()   // berkas lengkap di TikTok; draf yang tidak lengkap tidak pernah masuk inbox
  // Tunggu TikTok selesai memproses sampai video masuk inbox (maks. 10 menit)
  for (let n = 0; n < 120; n++) {
    const s = (await jsonAtauGalat(await api('/v2/post/publish/status/fetch/', token, { publish_id: data.publish_id }), 'TikTok (status)', token)).data ?? {}
    if (s.status === 'SEND_TO_USER_INBOX' || s.status === 'PUBLISH_COMPLETE') return { id: data.publish_id, url: '', draf: true }
    if (s.status === 'FAILED') throw Object.assign(new Error(`TikTok menolak video: ${s.fail_reason ?? 'tanpa alasan'}`), { ditolak: true })
    await new Promise(r => setTimeout(r, JEDA()))
  }
  throw new Error('TikTok: video belum selesai diproses setelah 10 menit. Cek inbox TikTok sebelum mencoba lagi.')
}

// ---------- Connect (Login Kit) ----------
const sesi = new Map()   // state -> { kembali, sampai }; sekali pakai, 15 menit

export function mulaiConnect(kembali) {
  const { client_key, client_secret } = kredensial('tiktok')
  if (!client_key || !client_secret) throw new Error('Save the Client key and Client secret on the TikTok card first.')
  for (const [s, v] of sesi) if (v.sampai < Date.now()) sesi.delete(s)
  const state = crypto.randomBytes(16).toString('hex')
  sesi.set(state, { kembali, sampai: Date.now() + 15 * 60e3 })
  return `${AUTH()}?` + new URLSearchParams({ client_key, response_type: 'code', scope: IZIN.join(','), redirect_uri: kembali, state })
}

export async function selesaiConnect(state, code) {
  const s = sesi.get(String(state)); sesi.delete(String(state))
  if (!s || s.sampai < Date.now()) throw new Error('This sign-in link expired or was already used. Start again from the Channels page.')
  if (!code) throw new Error('TikTok did not return a sign-in code.')
  const { client_key, client_secret } = kredensial('tiktok')
  const t = await tukarToken({ client_key, client_secret, code, grant_type: 'authorization_code', redirect_uri: s.kembali })
  if (!t.refresh_token) throw new Error('TikTok did not give a long-term key. Try Connect again.')
  if (!String(t.scope ?? '').split(',').includes('video.upload')) throw new Error('TikTok did not grant "Upload videos". Connect again and allow every permission.')
  const u = await jsonAtauGalat(await fetch(`${API()}/v2/user/info/?fields=open_id,display_name`, { headers: { Authorization: `Bearer ${t.access_token}` } }), 'TikTok', t.access_token)
  akses = null
  ubahKanal('tiktok', { status: 'api', nilai: { open_id: t.open_id, izin: String(t.scope ?? '') }, rahasia: { refresh_token: t.refresh_token } })
  return { akun: u.data?.user?.display_name ?? t.open_id }
}
