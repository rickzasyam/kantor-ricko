// Perkakas tampilan bersama halaman ERP Unlayer: pembuat elemen, ikon SVG (satu gaya garis), format
// waktu & angka, pil status, keadaan kosong/memuat/galat, tooltip, dan toast.
// Data dari server selalu masuk lewat textContent (h() tidak pernah memakai innerHTML).
import { PENAMPILAN } from '../tokoh.js'

/** h('div', 'kelas', anak...) atau h('a', { href, class, onclick, text }, anak...). */
export function h(tag, props, ...anak) {
  const e = document.createElement(tag)
  if (typeof props === 'string') e.className = props
  else if (props) for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false) continue
    if (k === 'class') e.className = v
    else if (k === 'text') e.textContent = v
    else if (k === 'data') Object.assign(e.dataset, v)
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v)
    else if (k === 'value' || k === 'checked') e[k] = v
    else e.setAttribute(k, v === true ? '' : v)
  }
  for (const a of anak.flat(Infinity)) if (a != null && a !== false) e.append(a instanceof Node ? a : String(a))
  return e
}

// Ikon garis 24x24 (gaya Lucide, digambar sendiri): string = path, ['c', x, y, r] = lingkaran, ['r', x, y, w, h, rx] = kotak.
const IKON = {
  home: ['M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z'],
  office: ['M12 2.8 20.5 7.4v9.2L12 21.2l-8.5-4.6V7.4z', 'M3.5 7.4 12 12l8.5-4.6', 'M12 12v9.2'],
  production: ['M4 10h16v9a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1z', 'M4 10V6a1 1 0 0 1 1-1h14a1 1 0 0 1 1 1v4', 'M8.5 5l3 5', 'M13.5 5l3 5'],
  content: ['M12 3 2.5 8 12 13l9.5-5z', 'M2.5 12.5 12 17.5l9.5-5', 'M2.5 17 12 22l9.5-5'],
  channels: ['M4.9 19.1a10 10 0 0 1 0-14.2', 'M19.1 4.9a10 10 0 0 1 0 14.2', 'M7.8 16.2a6 6 0 0 1 0-8.4', 'M16.2 7.8a6 6 0 0 1 0 8.4', ['c', 12, 12, 2]],
  analytics: ['M3 21h18', 'M7 17v-5', 'M12 17V6', 'M17 17V9'],
  expenses: ['M19 7V5a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4', 'M3 6v12a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-3', 'M21 12h-4a2 2 0 0 0 0 4h4z'],
  team: ['M16 21v-1.5a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4V21', ['c', 9, 7.5, 3.5], 'M22 21v-1.5a4 4 0 0 0-3-3.9', 'M16 4.1a4 4 0 0 1 0 7.8'],
  settings: ['M3 6h11', 'M18 6h3', 'M3 12h5', 'M12 12h9', 'M3 18h13', 'M20 18h1', ['c', 16, 6, 2], ['c', 10, 12, 2], ['c', 18, 18, 2]],
  search: [['c', 11, 11, 7], 'm20 20-3.8-3.8'],
  check: ['M20 6 9 17l-5-5'],
  x: ['M18 6 6 18', 'M6 6l12 12'],
  undo: ['M3 12a9 9 0 1 0 2.6-6.4L3 8', 'M3 3v5h5'],
  ban: [['c', 12, 12, 9], 'M5.7 5.7l12.6 12.6'],
  play: ['M7 4.5v15l12-7.5z'],
  file: ['M14 3H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8z', 'M14 3v5h5', 'M9 13h6', 'M9 17h4'],
  film: [['r', 3, 4, 18, 16, 2], 'M7 4v16', 'M17 4v16', 'M3 9h4', 'M3 15h4', 'M17 9h4', 'M17 15h4'],
  image: [['r', 3, 3, 18, 18, 2], ['c', 9, 9, 2], 'm21 15-5-5L5 21'],
  external: ['M15 3h6v6', 'M10 14 21 3', 'M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6'],
  copy: [['r', 9, 9, 12, 12, 2], 'M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1'],
  kanan: ['m9 6 6 6-6 6'],
  kiri: ['m15 6-6 6 6 6'],
  bawah: ['m6 9 6 6 6-6'],
  sisi: [['r', 3, 3, 18, 18, 2], 'M9 3v18'],
  putarKiri: ['M4 4v5h5', 'M4.6 9A8 8 0 1 1 4 13'],
  putarKanan: ['M20 4v5h-5', 'M19.4 9A8 8 0 1 0 20 13'],
  zoomMasuk: [['c', 11, 11, 7], 'm20 20-3.8-3.8', 'M11 8v6', 'M8 11h6'],
  zoomKeluar: [['c', 11, 11, 7], 'm20 20-3.8-3.8', 'M8 11h6'],
  bingkai: ['M3 8V5a2 2 0 0 1 2-2h3', 'M16 3h3a2 2 0 0 1 2 2v3', 'M21 16v3a2 2 0 0 1-2 2h-3', 'M8 21H5a2 2 0 0 1-2-2v-3'],
  jam: [['c', 12, 12, 9], 'M12 7v5l3 2'],
  awas: ['M10.3 3.9 2.4 18a2 2 0 0 0 1.7 3h15.8a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z', 'M12 9v4', 'M12 17h.01'],
  kunci: [['r', 4, 11, 16, 10, 2], 'M8 11V7a4 4 0 0 1 8 0v4'],
  pesan: ['M21 12a8 8 0 0 1-11.6 7.1L4 20.5l1.4-5.1A8 8 0 1 1 21 12z'],
  label: ['M3 12V4a1 1 0 0 1 1-1h8l9 9-9 9z', ['c', 7.5, 7.5, 1]],
  folder: ['M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z'],
  info: [['c', 12, 12, 9], 'M12 16v-4', 'M12 8h.01'],
  segar: ['M21 12a9 9 0 1 1-2.6-6.4L21 8', 'M21 3v5h-5'],
  daya: ['M12 3v8', 'M6.3 6.3a8 8 0 1 0 11.4 0'],
  ide: ['M9 18h6', 'M10 21h4', 'M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2V16h5v-.1c0-.8.4-1.5 1-2A6 6 0 0 0 12 3z'],
  tambah: ['M12 5v14', 'M5 12h14'],
  matahari: [['c', 12, 12, 4], 'M12 2v2', 'M12 20v2', 'M4.9 4.9l1.4 1.4', 'M17.7 17.7l1.4 1.4', 'M2 12h2', 'M20 12h2', 'M4.9 19.1l1.4-1.4', 'M17.7 6.3l1.4-1.4'],
  bulan: ['M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z'],
  kirim: ['M22 2 11 13', 'M22 2l-7 20-4-9-9-4z'],
  lonceng: ['M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9', 'M10.3 21a1.9 1.9 0 0 0 3.4 0'],
}
const NS = 'http://www.w3.org/2000/svg'
export function ikon(nama, ukuran = 16) {
  const s = document.createElementNS(NS, 'svg')
  for (const [k, v] of [['viewBox', '0 0 24 24'], ['width', ukuran], ['height', ukuran], ['aria-hidden', 'true'], ['class', 'ikon'], ['focusable', 'false']]) s.setAttribute(k, v)
  for (const b of IKON[nama] ?? []) {
    const e = document.createElementNS(NS, typeof b === 'string' ? 'path' : b[0] === 'c' ? 'circle' : 'rect')
    if (typeof b === 'string') e.setAttribute('d', b)
    else if (b[0] === 'c') { e.setAttribute('cx', b[1]); e.setAttribute('cy', b[2]); e.setAttribute('r', b[3]) }
    else { e.setAttribute('x', b[1]); e.setAttribute('y', b[2]); e.setAttribute('width', b[3]); e.setAttribute('height', b[4]); e.setAttribute('rx', b[5]) }
    s.append(e)
  }
  return s
}

// Tanda Unlayer SEMENTARA (sampai file logo final ada): kubus isometrik terbelah jadi 3 lapis dengan
// celah, monokrom (tiga tingkat abu per sisi, warna padat dari gaya.css supaya lapis yang tertutup tidak
// tembus). Geometri sama dengan favicon di index.html.
const LAPIS_KUBUS = [15, 8.5, 2]   // y puncak tiap lapis; digambar dari bawah supaya lapis atas menutupi
export function logo(ukuran = 22) {
  const s = document.createElementNS(NS, 'svg')
  for (const [k, v] of [['viewBox', '0 0 32 32'], ['width', ukuran], ['height', ukuran], ['aria-hidden', 'true'], ['class', 'logo'], ['focusable', 'false']]) s.setAttribute(k, v)
  for (const y of LAPIS_KUBUS) for (const [d, sisi] of [
    [`M16 ${y}L27 ${y + 5.5}L16 ${y + 11}L5 ${y + 5.5}Z`, 'atas'],
    [`M5 ${y + 5.5}L16 ${y + 11}L16 ${y + 15}L5 ${y + 9.5}Z`, 'kiri'],
    [`M27 ${y + 5.5}L16 ${y + 11}L16 ${y + 15}L27 ${y + 9.5}Z`, 'kanan'],
  ]) {
    const p = document.createElementNS(NS, 'path')
    p.setAttribute('d', d); p.setAttribute('class', sisi)
    s.append(p)
  }
  return s
}

// ---------- format ----------
const BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
export const HARI = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const dua = n => String(n).padStart(2, '0')
/** ISO / milidetik / 'YYYY-MM-DD' -> Date (tanggal saja dibaca sebagai tanggal lokal, bukan UTC). */
export function keTanggal(t) {
  if (t instanceof Date) return t
  if (typeof t === 'number') return new Date(t)
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(t ?? ''))
  const d = m ? new Date(+m[1], m[2] - 1, +m[3]) : new Date(t)
  return Number.isNaN(+d) ? null : d
}
export const jamMenit = d => `${dua(d.getHours())}:${dua(d.getMinutes())}`
export function tanggal(t) {
  const d = keTanggal(t)
  if (!d) return ''
  return `${BULAN[d.getMonth()]} ${d.getDate()}${d.getFullYear() !== new Date().getFullYear() ? ', ' + d.getFullYear() : ''}`
}
/** Waktu ringkas: hari ini "14:23", minggu ini "Mon 14:23", lebih lama "Jul 2". */
export function waktu(t) {
  const d = keTanggal(t)
  if (!d) return ''
  const kini = new Date(), selisih = (kini - d) / 86400000
  if (d.toDateString() === kini.toDateString()) return jamMenit(d)
  if (selisih > -6 && selisih < 6) return `${HARI[d.getDay()]} ${jamMenit(d)}`
  return tanggal(d)
}
export function lalu(t) {
  const d = keTanggal(t)
  if (!d) return ''
  const detik = (Date.now() - d) / 1000
  if (detik < 45) return 'just now'
  const m = Math.round(detik / 60)
  if (m < 60) return m + 'm ago'
  const j = Math.round(m / 60)
  if (j < 24) return j + 'h ago'
  const hr = Math.round(j / 24)
  return hr < 30 ? hr + 'd ago' : tanggal(d)
}
const fAngka = new Intl.NumberFormat('en-US'), fRingkas = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 })
export const angka = n => n == null || Number.isNaN(n) ? '–' : fAngka.format(n)
export const ringkas = n => n == null || Number.isNaN(n) ? '–' : fRingkas.format(n)
export const persen = (a, b) => b ? (a / b * 100).toFixed(1) + '%' : '–'
export function ukuranBerkas(b) {
  if (b == null) return ''
  const s = ['B', 'KB', 'MB', 'GB']
  let i = 0
  while (b >= 1024 && i < s.length - 1) { b /= 1024; i++ }
  return `${b < 10 && i ? b.toFixed(1) : Math.round(b)} ${s[i]}`
}
export const namaBerkas = p => String(p || '').split(/[\\/]/).pop()

// ---------- komponen kecil ----------
/** Pil status: nada = hijau | amber | merah | biru | abu | aksen | mati. */
export const pil = (teks, nada = 'abu', titik = true) => h('span', 'pil nada-' + nada, titik && h('i', { 'aria-hidden': 'true' }), teks)
export const lencana = (teks, kelas = '') => h('span', 'lencana ' + kelas, String(teks))

export function tombol(teks, { ikon: nama, kelas = '', label, onclick, tipe = 'button', tip } = {}) {
  const b = h('button', { type: tipe, class: 'tombol ' + kelas, 'aria-label': label, onclick, 'data-tip': tip })
  if (nama) b.append(ikon(nama))
  if (teks) b.append(h('span', '', teks))
  return b
}

/** Panel ber-judul. Mengembalikan { akar, isi, kanan } supaya halaman bisa mengisi bagian-bagiannya. */
export function panel(judul, { hitung, id, kelas = '', tautan } = {}) {
  const kanan = h('div', 'panel-aksi')
  const kepala = h('header', 'panel-kepala', h('h2', { id: id && id + '-judul' }, judul), hitung != null && lencana(hitung), kanan)
  if (tautan) kanan.append(h('a', { class: 'tautan-kecil', href: tautan[1] }, tautan[0], ikon('kanan', 14)))
  const isi = h('div', 'panel-isi')
  const akar = h('section', { class: 'panel ' + kelas, id, 'aria-labelledby': id && id + '-judul' }, kepala, isi)
  return { akar, isi, kanan, kepala }
}

export function kosong(judul, teks, { ikon: nama = 'info', aksi } = {}) {
  return h('div', 'kosong', h('span', 'kosong-ikon', ikon(nama, 18)), h('b', '', judul), teks && h('p', '', teks), aksi)
}
export function memuat(baris = 3) {
  return h('div', { class: 'memuat', 'aria-busy': 'true', 'aria-label': 'Loading' }, Array.from({ length: baris }, (_, i) => h('i', { style: `width:${92 - (i % 3) * 17}%` })))
}
export function galat(e, coba) {
  const tidakAda = e?.status === 404
  return h('div', { class: 'kosong galat', role: 'alert' }, h('span', 'kosong-ikon', ikon('awas', 18)),
    h('b', '', tidakAda ? 'Not available yet' : 'Could not load this'),
    h('p', '', tidakAda ? 'The office server does not offer this yet. Update Kantor, then reload.' : String(e?.message || e || 'Unknown error')),
    coba && tombol('Try again', { ikon: 'segar', kelas: 'kecil', onclick: coba }))
}

/** Avatar bulat berinisial, warnanya baju karakter 3D-nya (supaya mudah dikenali di kantor). */
export function avatar(id, nama, ukuran = 28) {
  const warna = PENAMPILAN[id]?.baju ?? '#6b625a'
  const [r, g, b] = [1, 3, 5].map(i => parseInt(warna.slice(i, i + 2), 16))
  const terang = 0.299 * r + 0.587 * g + 0.114 * b > 150
  const inisial = String(nama || id).replace(/^Pak /, '').slice(0, 1).toUpperCase()
  return h('span', { class: 'avatar', 'aria-hidden': 'true', style: `--av:${warna};--av-teks:${terang ? '#1d1916' : '#fbf6ef'};width:${ukuran}px;height:${ukuran}px;font-size:${Math.round(ukuran * 0.44)}px` }, inisial)
}

export function meter(nilai, { label, nada } = {}) {
  const p = Math.max(0, Math.min(100, nilai || 0))
  return h('div', { class: 'meter' + (nada ? ' nada-' + nada : ''), role: 'meter', 'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-valuenow': String(Math.round(p)), 'aria-label': label }, h('i', { style: `width:${p}%` }))
}

/** Kontrol segmen (radio): pilihan [[nilai, label]], dipanggil ubah(nilai). */
export function segmen(pilihan, nilai, ubah, label) {
  const g = h('div', { class: 'segmen', role: 'radiogroup', 'aria-label': label })
  const tombolSemua = pilihan.map(([v, teks]) => h('button', { type: 'button', role: 'radio', 'aria-checked': String(v === nilai), tabindex: v === nilai ? '0' : '-1', onclick: () => pilih(v) }, teks))
  function pilih(v, fokus) {
    pilihan.forEach(([x], i) => { tombolSemua[i].setAttribute('aria-checked', String(x === v)); tombolSemua[i].tabIndex = x === v ? 0 : -1 })
    if (fokus) tombolSemua[pilihan.findIndex(([x]) => x === v)].focus()
    ubah(v)
  }
  g.addEventListener('keydown', e => {
    const kini = tombolSemua.findIndex(t => t.getAttribute('aria-checked') === 'true')
    const arah = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]
    if (!arah) return
    e.preventDefault()
    pilih(pilihan[(kini + arah + pilihan.length) % pilihan.length][0], true)
  })
  g.append(...tombolSemua)
  return g
}

export function salin(teks) {
  if (!navigator.clipboard) return kabar('Could not copy', 'gagal')
  navigator.clipboard.writeText(teks).then(() => kabar('Copied to clipboard'), () => kabar('Could not copy', 'gagal'))
}
/** Baris path berkas: teks terpotong + tombol salin (path lengkap ada di tooltip). */
export const barisPath = (p, label = 'Copy path') => h('div', 'path', h('code', { 'data-tip': p }, p), h('button', { type: 'button', class: 'tombol ikon-saja kecil', 'aria-label': label, 'data-tip': label, onclick: () => salin(p) }, ikon('copy', 14)))

/** Gambar ulang, tapi tunda selama pengguna mengetik atau sedang memutar video di dalam wadah. */
export function gambarSaatAman(wadah, gambar) {
  wadah._tundaGambar = gambar
  const a = document.activeElement
  if (a && wadah.contains(a) && a.matches('input, textarea, select')) {
    if (!wadah._tunda) {
      wadah._tunda = e => { if (!wadah.contains(e.relatedTarget)) gambarSaatAman(wadah, wadah._tundaGambar) }
      wadah.addEventListener('focusout', wadah._tunda)
    }
    return
  }
  const putar = [...wadah.querySelectorAll('video')].find(v => !v.paused && !v.ended)
  if (putar) {
    if (!wadah._tundaVideo) {
      const lepas = () => {
        putar.removeEventListener('pause', lepas)
        putar.removeEventListener('ended', lepas)
        wadah._tundaVideo = null
        gambarSaatAman(wadah, wadah._tundaGambar)
      }
      wadah._tundaVideo = lepas
      putar.addEventListener('pause', lepas)
      putar.addEventListener('ended', lepas)
    }
    return
  }
  if (wadah._tunda) { wadah.removeEventListener('focusout', wadah._tunda); wadah._tunda = null }
  const fn = wadah._tundaGambar
  wadah._tundaGambar = null
  fn()
}

// ---------- toast & tooltip (satu elemen bersama di index.html) ----------
export function kabar(pesan, nada = 'baik') {
  const wadah = document.getElementById('toast')
  const t = h('div', 'toast nada-' + nada, ikon(nada === 'gagal' ? 'awas' : 'check'), h('span', '', pesan))
  wadah.append(t)
  setTimeout(() => { t.classList.add('pergi'); setTimeout(() => t.remove(), 250) }, nada === 'gagal' ? 6000 : 3200)
}

const tip = document.getElementById('tip')
let sasaranTip = null
function tampilTip(e) {
  const s = e.target.closest?.('[data-tip]')
  if (!s || s === sasaranTip) return
  // tooltip nama menu hanya perlu saat sidebar diciutkan (labelnya tersembunyi)
  if (s.hasAttribute('data-tip-ciut') && !document.documentElement.classList.contains('sisi-ciut') && !matchMedia('(max-width: 900px)').matches) return
  sasaranTip = s
  tip.textContent = s.dataset.tip
  tip.hidden = false
  const r = s.getBoundingClientRect(), w = tip.offsetWidth, t = tip.offsetHeight
  const x = Math.max(6, Math.min(innerWidth - w - 6, r.left + r.width / 2 - w / 2))
  const y = r.top - t - 8 < 4 ? r.bottom + 8 : r.top - t - 8
  tip.style.transform = `translate(${Math.round(x)}px,${Math.round(y)}px)`
}
function sembunyiTip(e) {
  if (!sasaranTip || (e.relatedTarget && sasaranTip.contains(e.relatedTarget))) return
  sasaranTip = null; tip.hidden = true
}
if (tip) {
  document.addEventListener('pointerover', tampilTip)
  document.addEventListener('pointerout', sembunyiTip)
  document.addEventListener('focusin', tampilTip)
  document.addEventListener('focusout', sembunyiTip)
  document.addEventListener('pointerdown', () => { sasaranTip = null; tip.hidden = true }, true)
  document.addEventListener('keydown', e => { if (e.key === 'Escape') { sasaranTip = null; tip.hidden = true } })
}
