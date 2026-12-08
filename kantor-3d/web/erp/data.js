// Sumber data bersama ERP Unlayer: token, panggilan API, SATU koneksi Server-Sent Events untuk semua
// halaman dan kantor 3D, plus cache kecil per rute. Halaman berlangganan lewat dengar(acara, fn).
//   acara: 'state' (karyawan, kuota, rapat), 'interkom', 'studio', 'kanal', 'sambung' (true/false), 'kantor' (3D siap)
export const token = new URLSearchParams(location.search).get('token') || ''

/** GET (tanpa isi) atau POST JSON. Galat membawa .status; pesan dari server ({galat} atau {error}). */
export async function api(jalur, isi) {
  let r
  try {
    r = await fetch('/api/' + jalur, {
      method: isi ? 'POST' : 'GET',
      headers: { Authorization: 'Bearer ' + token, ...(isi ? { 'Content-Type': 'application/json' } : {}) },
      body: isi ? JSON.stringify(isi) : undefined,
    })
  } catch { throw Object.assign(new Error('Cannot reach the office server.'), { status: 0 }) }
  const j = await r.json().catch(() => ({}))
  if (!r.ok) throw Object.assign(new Error(j.galat || j.error || `Server error ${r.status}`), { status: r.status })
  return j
}
/** Alamat berkas untuk <video>/<img>/<iframe> (token lewat query karena elemen itu tidak bisa memberi header). */
export const urlBerkas = p => `/api/berkas?path=${encodeURIComponent(p)}&token=${encodeURIComponent(token)}`

export const toko = {
  keadaan: { karyawan: [], kuota: null, rapat: null },
  studio: null, studioGalat: null,
  interkom: [],              // pesan interkom sejak halaman dibuka (server tidak menyimpan riwayatnya)
  terhubung: false, ditolak: false,
}

const pendengar = new Map()
export function dengar(acara, fn) {
  if (!pendengar.has(acara)) pendengar.set(acara, new Set())
  pendengar.get(acara).add(fn)
  return () => pendengar.get(acara).delete(fn)
}
export function kabari(acara, isi) {
  for (const fn of [...(pendengar.get(acara) ?? [])]) { try { fn(isi) } catch (e) { console.error(e) } }
}

// Cache janji per rute: beberapa halaman memakai data yang sama (konten, kanal, karyawan) tanpa meminta ulang.
const cache = new Map()
export function ambil(jalur, segar = false) {
  if (!segar && cache.has(jalur)) return cache.get(jalur)
  const janji = api(jalur)
  cache.set(jalur, janji)
  janji.catch(() => { if (cache.get(jalur) === janji) cache.delete(jalur) })
  return janji
}
export const lupakan = jalur => cache.delete(jalur)

export function segarkanStudio() {
  return api('studio')
    .then(d => { toko.studio = d; toko.studioGalat = null })
    .catch(e => { toko.studioGalat = e })
    .finally(() => kabari('studio', toko.studio))
}

const es = new EventSource('/api/events?token=' + encodeURIComponent(token))
es.addEventListener('state', e => { toko.keadaan = JSON.parse(e.data); kabari('state', toko.keadaan) })
es.addEventListener('interkom', e => {
  const p = JSON.parse(e.data)
  toko.interkom.unshift({ ...p, waktu: p.waktu ?? Date.now() })
  toko.interkom.length = Math.min(toko.interkom.length, 80)
  kabari('interkom', p)
})
es.addEventListener('studio', e => { try { toko.studio = JSON.parse(e.data); toko.studioGalat = null; kabari('studio', toko.studio) } catch {} })
es.addEventListener('kanal', () => { lupakan('kanal'); kabari('kanal') })
let pernahTerhubung = false
// tersambung lagi setelah putus: data studio mungkin berubah selama putus
es.onopen = () => { toko.terhubung = true; toko.ditolak = false; kabari('sambung', true); if (pernahTerhubung) segarkanStudio(); pernahTerhubung = true }
es.onerror = () => {
  toko.terhubung = false
  // CLOSED = server menolak (token salah); browser tidak akan mencoba lagi sendiri
  toko.ditolak = es.readyState === EventSource.CLOSED
  kabari('sambung', false)
}
segarkanStudio()

/** Kantor 3D (utama.js) dimuat sekali; gagal (mis. tanpa WebGL) tidak menjatuhkan halaman lain. */
let janjiKantor = null
export const muatKantor = () => janjiKantor ??= import('../utama.js').then(m => { toko.kantor = m.kantor; kabari('kantor', m.kantor); return m.kantor })

// ---------- turunan yang dipakai beberapa halaman ----------
export const TAHAP_AKTIF = ['riset', 'naskah', 'storyboard', 'produksi', 'qc']
export const namaOrang = id => id === 'ricko' ? 'Pak Ricko' : toko.keadaan.karyawan.find(k => k.id === id)?.nama ?? toko.studio?.karyawan.find(k => k.id === id)?.nama ?? (id || '–')
export const menunggu = () => (toko.studio?.persetujuan ?? []).filter(p => p.status === 'menunggu')
/** Karyawan yang tertahan di terminal: menunggu izin (approval) atau menunggu masukan (waiting). */
export const tertahan = () => toko.keadaan.karyawan.filter(k => k.id !== 'ricko' && k.hadir && (k.status === 'approval' || k.status === 'waiting'))
export const perluKamu = () => menunggu().length + tertahan().length
