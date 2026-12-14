// Kanal publikasi + integrasi (kunci API) untuk ERP Unlayer.
// Data biasa di <DIR>/kanal.json; rahasia (token, secret, kunci) di <DIR>/rahasia/<id>.json atau file kunci
// tersendiri. Rahasia TIDAK PERNAH keluar dari modul ini: respons hanya berisi { ada, ujung, diubah },
// dan pesan galat tidak pernah memuat nilainya. <DIR> = KANTOR_DIR atau %USERPROFILE%\.kantor-ricko.
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

export const dirKantor = () => process.env.KANTOR_DIR ?? path.join(os.homedir(), '.kantor-ricko')
const k = (id, label, rahasia, bantuan) => ({ id, label, rahasia, bantuan })

// Urutan = urutan tampil. kolom = isian ID/kredensial per platform. Instagram + Facebook dipakai meta.mjs
// (tombol Connect mengisi page/IG ID dan token sendiri), YouTube dipakai youtube.mjs, TikTok dipakai tiktok.mjs.
export const PLATFORM = [
  { id: 'tiktok', nama: 'TikTok', jenis: 'sosial', kolom: [k('client_key', 'Client key', false, 'TikTok for Developers > your app > App details'), k('client_secret', 'Client secret', true, 'Same app'), k('open_id', 'Account ID', false, 'Filled in by Connect'), k('izin', 'Permissions granted', false, 'Filled in by Connect'), k('refresh_token', 'Refresh token', true, 'Filled in by Connect')] },
  { id: 'instagram', nama: 'Instagram', jenis: 'sosial', kolom: [k('ig_user_id', 'Instagram user ID', false, 'Filled in by Connect on the Facebook card'), k('access_token', 'Access token', true, 'Filled in by Connect on the Facebook card')] },
  { id: 'youtube', nama: 'YouTube', jenis: 'sosial', kolom: [k('client_id', 'Client ID', false, 'Google Cloud > APIs & Services > Clients'), k('client_secret', 'Client secret', true, 'Same OAuth client'), k('channel_id', 'Channel ID', false, 'Filled in by Connect'), k('refresh_token', 'Refresh token', true, 'Filled in by Connect')] },
  { id: 'facebook', nama: 'Facebook', jenis: 'sosial', kolom: [k('app_id', 'Meta App ID', false, 'developers.facebook.com > your app > App settings > Basic'), k('app_secret', 'Meta App secret', true, 'Same page, App secret > Show'), k('config_id', 'Login configuration ID', false, 'Facebook Login for Business > Configurations'), k('page_id', 'Page ID', false, 'Filled in by Connect'), k('page_access_token', 'Page access token', true, 'Filled in by Connect')] },
  { id: 'tiktok-shop', nama: 'TikTok Shop Affiliate', jenis: 'afiliasi', kolom: [k('creator_id', 'Creator ID', false, 'TikTok Shop creator ID')] },
  { id: 'shopee', nama: 'Shopee Affiliate', jenis: 'afiliasi', kolom: [k('affiliate_id', 'Affiliate ID', false, 'Shopee Affiliate account'), k('app_id', 'App ID', false, 'Shopee Affiliate Open API'), k('app_secret', 'App secret', true, 'Shopee Affiliate Open API')] },
]
export const INTEGRASI = [
  { id: 'gemini', nama: 'Gemini TTS', guna: 'Narration voice', berkas: 'gemini-key.txt' },   // persis yang dibaca produksi/suara.mjs
  { id: 'elevenlabs', nama: 'ElevenLabs', guna: 'Narration voice (later)', berkas: 'elevenlabs-key.txt' },
]
const STATUS = ['belum', 'akun', 'api'], MODE = ['manual', 'api']

const baca = (f, cadangan) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')) } catch { return cadangan } }
const tulis = (f, isi) => { // file sementara + ganti nama: pembaca tidak pernah melihat file setengah jadi
  fs.mkdirSync(path.dirname(f), { recursive: true })
  fs.writeFileSync(f + '.tmp', isi); fs.renameSync(f + '.tmp', f)
}
const topeng = (nilai, diubah) => nilai ? { ada: true, ujung: nilai.length >= 8 ? nilai.slice(-4) : '****', diubah } : { ada: false, ujung: null, diubah: null }   // nilai pendek: jangan bocorkan ujungnya
const fRahasia = id => path.join(dirKantor(), 'rahasia', `${id}.json`)

/** Teks isian rahasia: satu baris, dipangkas, maks 4096. Melempar tanpa menyebut nilainya. */
function teksRahasia(v, nama) {
  if (typeof v !== 'string') throw new Error(`${nama} must be text`)
  v = v.trim()
  if (!v || v.length > 4096 || /[\r\n\0]/.test(v)) throw new Error(`${nama} must be a single line of 1-4096 characters`)
  return v
}
const teksBiasa = (v, nama, maks) => {
  if (typeof v !== 'string' || v.length > maks || /\0/.test(v)) throw new Error(`${nama} must be text up to ${maks} characters`)
  return v.trim()
}

/** Satu kanal dalam bentuk kontrak (rahasia bertopeng). tayangan = baris tabel tayang kanal itu. */
function bentuk(p, simpan, tayangan) {
  const s = simpan[p.id] ?? {}, rh = baca(fRahasia(p.id), {})
  const tayang = tayangan.filter(t => t.status === 'tayang').sort((a, b) => String(b.waktu).localeCompare(String(a.waktu)))
  return {
    id: p.id, nama: p.nama, jenis: p.jenis,
    akun: { handle: '', url: '', catatan: '', ...s.akun },
    status: s.status ?? 'belum', mode: s.mode ?? 'manual',
    kolom: p.kolom,
    nilai: Object.fromEntries(p.kolom.filter(c => !c.rahasia).map(c => [c.id, s.nilai?.[c.id] ?? ''])),
    rahasia: Object.fromEntries(p.kolom.filter(c => c.rahasia).map(c => [c.id, topeng(rh[c.id]?.nilai, rh[c.id]?.diubah ?? null)])),
    tayang: p.jenis === 'sosial' ? { jumlah: tayang.length, terakhir: tayang[0] ? { episode: tayang[0].episode, url: tayang[0].url, waktu: tayang[0].waktu } : null } : { jumlah: 0, terakhir: null },
  }
}

/** tayang = semua baris tabel tayang (boleh kosong). */
export function daftarKanal(tayang = []) {
  const simpan = baca(path.join(dirKantor(), 'kanal.json'), {})
  return PLATFORM.map(p => bentuk(p, simpan, tayang.filter(t => t.kanal === p.id)))
}

/** Ubah satu kanal. Melempar Error (pesan Inggris, tanpa nilai rahasia) kalau masukan tidak sah. */
export function ubahKanal(id, b, tayang = []) {
  const p = PLATFORM.find(x => x.id === id)
  if (!p) throw new Error('Unknown channel')
  if (!b || typeof b !== 'object' || Array.isArray(b)) throw new Error('Invalid request')
  const kolom = (daftar, nama) => { if (daftar === undefined) return {}; if (!daftar || typeof daftar !== 'object' || Array.isArray(daftar)) throw new Error(`Invalid ${nama}`); return daftar }
  // validasi SEMUA dulu, baru tulis: permintaan separuh sah tidak mengubah apa-apa
  const simpan = baca(path.join(dirKantor(), 'kanal.json'), {}), s = simpan[id] ?? {}
  if (b.akun !== undefined) {
    const a = kolom(b.akun, 'akun'), baru = { ...s.akun }
    for (const [n, maks] of [['handle', 200], ['url', 500], ['catatan', 1000]]) if (a[n] !== undefined) baru[n] = teksBiasa(a[n], n, maks)
    for (const n of Object.keys(a)) if (!['handle', 'url', 'catatan'].includes(n)) throw new Error(`Unknown account field`)
    s.akun = baru
  }
  if (b.status !== undefined) { if (!STATUS.includes(b.status)) throw new Error('Invalid status'); s.status = b.status }
  if (b.mode !== undefined) { if (!MODE.includes(b.mode)) throw new Error('Invalid mode'); s.mode = b.mode }
  const nilai = kolom(b.nilai, 'nilai'), baruNilai = { ...s.nilai }
  for (const [n, v] of Object.entries(nilai)) {
    if (!p.kolom.some(c => c.id === n && !c.rahasia)) throw new Error(`Unknown field`)
    if (typeof v === 'string' && /[\r\n]/.test(v)) throw new Error('Invalid field value')
    baruNilai[n] = teksBiasa(v, 'field value', 4096)
  }
  if (b.nilai !== undefined) s.nilai = baruNilai
  const rahasia = kolom(b.rahasia, 'rahasia'), rh = baca(fRahasia(id), {})
  for (const [n, v] of Object.entries(rahasia)) {
    if (!p.kolom.some(c => c.id === n && c.rahasia)) throw new Error(`Unknown secret field`)
    if (v === null) delete rh[n]; else rh[n] = { nilai: teksRahasia(v, n), diubah: new Date().toISOString() }
  }
  simpan[id] = s
  tulis(path.join(dirKantor(), 'kanal.json'), JSON.stringify(simpan, null, 2))
  if (b.rahasia !== undefined) tulis(fRahasia(id), JSON.stringify(rh))
  return bentuk(p, simpan, tayang.filter(t => t.kanal === id))
}

/** Hanya untuk alat di PC ini (meta.mjs), TIDAK PERNAH lewat HTTP: nilai biasa + rahasia apa adanya. */
export function kredensial(id) {
  const s = baca(path.join(dirKantor(), 'kanal.json'), {})[id] ?? {}
  const rh = baca(fRahasia(id), {})
  return { ...s.nilai, ...Object.fromEntries(Object.entries(rh).map(([n, v]) => [n, v.nilai])) }
}

const fKunci = i => path.join(dirKantor(), i.berkas)
function bentukIntegrasi(i) {
  let nilai = '', diubah = null
  try { nilai = fs.readFileSync(fKunci(i), 'utf8').trim(); diubah = fs.statSync(fKunci(i)).mtime.toISOString() } catch {}
  return { id: i.id, nama: i.nama, guna: i.guna, ...topeng(nilai, diubah), berkas: fKunci(i) }
}
export const daftarIntegrasi = () => INTEGRASI.map(bentukIntegrasi)

/** kunci: teks = simpan, null = hapus. */
export function ubahIntegrasi(id, b) {
  const i = INTEGRASI.find(x => x.id === id)
  if (!i) throw new Error('Unknown integration')
  if (!b || typeof b !== 'object' || b.kunci === undefined) throw new Error('Invalid request')
  if (b.kunci === null) { try { fs.unlinkSync(fKunci(i)) } catch {} } else tulis(fKunci(i), teksRahasia(b.kunci, 'kunci'))
  return bentukIntegrasi(i)
}
