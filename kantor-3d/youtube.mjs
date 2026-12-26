// Sambungan YouTube untuk Unlayer: tombol "Connect" (OAuth Google) dan unggah Shorts lewat YouTube Data API v3
// (unggah resumable). Kunci dibaca/ditulis lewat kanal.mjs (folder rahasia); tidak pernah dicetak atau masuk
// pesan galat. Alamat Google bisa diganti env (KANTOR_GOOGLE_AUTH/_TOKEN, KANTOR_YOUTUBE_API) untuk uji.
// Catatan: proyek Google Cloud yang belum lolos audit YouTube hanya boleh mengunggah sebagai PRIVATE.
import fs from 'node:fs'
import crypto from 'node:crypto'
import { kredensial, ubahKanal } from './kanal.mjs'

const AUTH = () => process.env.KANTOR_GOOGLE_AUTH ?? 'https://accounts.google.com/o/oauth2/v2/auth'
const TOKEN = () => process.env.KANTOR_GOOGLE_TOKEN ?? 'https://oauth2.googleapis.com/token'
const API = () => process.env.KANTOR_YOUTUBE_API ?? 'https://www.googleapis.com'
export const IZIN = [
  'https://www.googleapis.com/auth/youtube.upload',
  'https://www.googleapis.com/auth/youtube.readonly',
  'https://www.googleapis.com/auth/youtube.force-ssl',
  'https://www.googleapis.com/auth/yt-analytics.readonly',
]
const KATEGORI = '27'   // Education: paling dekat dengan video penjelas Unlayer

const sensor = (teks, ...rahasia) => rahasia.filter(Boolean).reduce((t, r) => t.split(r).join('***'), teks)
async function jsonAtauGalat(res, awalan, ...rahasia) {
  const d = await res.json().catch(() => ({}))
  if (!res.ok || d.error) throw new Error(sensor(`${awalan}: ${d.error?.message ?? d.error_description ?? d.error ?? 'HTTP ' + res.status}`, ...rahasia))
  return d
}
async function tukarToken(param) {
  const res = await fetch(TOKEN(), { method: 'POST', body: new URLSearchParams(param) })
  return jsonAtauGalat(res, 'Google', param.client_secret, param.refresh_token, param.code)
}

/** Judul (<= 100 karakter, tanpa < >) = baris pertama caption; deskripsi = seluruh caption. */
export function judulDari(caption) {
  return ([...caption.split('\n')[0].replace(/[<>]/g, '').trim()].slice(0, 100).join('') || 'Unlayer')
}

/** Unggah satu Short. Hasil: { id, url, privat } - privat = YouTube menahan video sebagai private (belum audit). */
export async function unggahKe(kanal, { video, caption }) {
  if (kanal !== 'youtube') throw new Error(`Unggah otomatis belum tersedia untuk ${kanal}.`)
  const k = kredensial('youtube')
  if (!k.client_id || !k.client_secret || !k.refresh_token) throw new Error('YouTube belum tersambung: Pak Ricko perlu klik Connect di kartu YouTube, halaman Channels.')
  const { access_token: token } = await tukarToken({ grant_type: 'refresh_token', client_id: k.client_id, client_secret: k.client_secret, refresh_token: k.refresh_token })
  const buf = fs.readFileSync(video)
  const meta = {
    snippet: { title: judulDari(caption), description: caption.replace(/[<>]/g, ''), categoryId: KATEGORI },
    // containsSyntheticMedia = penanda 'konten diubah/sintetis' bawaan YouTube (narasi Unlayer memakai suara TTS)
    status: { privacyStatus: 'public', selfDeclaredMadeForKids: false, containsSyntheticMedia: true },
  }
  const mulai = await fetch(`${API()}/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status`, {
    method: 'POST', body: JSON.stringify(meta),
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json; charset=UTF-8', 'X-Upload-Content-Type': 'video/mp4', 'X-Upload-Content-Length': String(buf.length) },
  })
  if (!mulai.ok) await jsonAtauGalat(mulai, 'YouTube', token)
  const alamat = mulai.headers.get('location')
  if (!alamat || new URL(alamat).origin !== new URL(API()).origin) throw new Error('YouTube: alamat unggah tidak dikenal')
  const hasil = await jsonAtauGalat(await fetch(alamat, { method: 'PUT', body: buf, headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'video/mp4' } }), 'YouTube (unggah)', token)
  return { id: hasil.id, url: `https://www.youtube.com/shorts/${hasil.id}`, privat: hasil.status?.privacyStatus !== 'public' }
}

// ---------- Connect (OAuth) ----------
const sesi = new Map()   // state -> { kembali, sampai }; sekali pakai, 15 menit

export function mulaiConnect(kembali) {
  const { client_id, client_secret } = kredensial('youtube')
  if (!client_id || !client_secret) throw new Error('Save the Client ID and Client secret on the YouTube card first.')
  for (const [s, v] of sesi) if (v.sampai < Date.now()) sesi.delete(s)
  const state = crypto.randomBytes(16).toString('hex')
  sesi.set(state, { kembali, sampai: Date.now() + 15 * 60e3 })
  // access_type=offline + prompt=consent: Google hanya memberi refresh token di persetujuan pertama tanpa ini
  return `${AUTH()}?` + new URLSearchParams({ client_id, redirect_uri: kembali, response_type: 'code', scope: IZIN.join(' '), access_type: 'offline', prompt: 'consent', include_granted_scopes: 'true', state })
}

export async function selesaiConnect(state, code) {
  const s = sesi.get(String(state)); sesi.delete(String(state))
  if (!s || s.sampai < Date.now()) throw new Error('This sign-in link expired or was already used. Start again from the Channels page.')
  if (!code) throw new Error('Google did not return a sign-in code.')
  const { client_id, client_secret } = kredensial('youtube')
  const t = await tukarToken({ grant_type: 'authorization_code', client_id, client_secret, redirect_uri: s.kembali, code })
  if (!t.refresh_token) throw new Error('Google did not give a long-term key. Remove "Unlayer Studio" at myaccount.google.com/permissions, then connect again.')
  const d = await jsonAtauGalat(await fetch(`${API()}/youtube/v3/channels?part=snippet&mine=true`, { headers: { Authorization: `Bearer ${t.access_token}` } }), 'YouTube', t.access_token)
  const kanal = d.items?.[0]
  if (!kanal) throw new Error('This Google account has no YouTube channel. Sign in with the account that owns the Unlayer channel.')
  ubahKanal('youtube', { status: 'api', nilai: { channel_id: kanal.id }, rahasia: { refresh_token: t.refresh_token } })
  return { kanal: kanal.snippet?.title ?? kanal.id }
}
