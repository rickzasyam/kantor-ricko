// Halaman Office: kendali di atas kantor 3D (kanvas sendiri ada di index.html, digerakkan utama.js).
// Kamera, kualitas gambar, label nama, status rapat/kuota, dan deretan staf (klik = kamera menyorot).
// Pengaturan kualitas & label disimpan di localStorage dan juga diubah dari halaman Settings.
import { h, ikon, avatar, pil, segmen, galat, memuat } from './ui.js'
import { toko, dengar } from './data.js'
import { statusOrang } from './bersama.js'
import { kuotaHabis } from '../antarmuka.js'
import { namaWaktu } from '../dunia.js'

// ---------- pengaturan tampilan kantor (dipakai juga oleh Settings) ----------
export const KUALITAS = [['rendah', 'Low'], ['sedang', 'Balanced'], ['tinggi', 'High']]
const BATAS = { rendah: 1, sedang: 1.5, tinggi: 2 }   // batas rasio piksel: makin rendah makin ringan untuk PC
const baca = (k, b) => { try { return localStorage.getItem(k) ?? b } catch { return b } }
const tulis = (k, v) => { try { localStorage.setItem(k, v) } catch {} }
export const pengaturan = {
  get kualitas() { const v = baca('erp-kualitas', 'sedang'); return BATAS[v] ? v : 'sedang' },
  set kualitas(v) { tulis('erp-kualitas', v); toko.kantor?.kualitas(BATAS[v]) },
  get label() { return baca('erp-label', '1') !== '0' },
  set label(ya) { tulis('erp-label', ya ? '1' : '0'); toko.kantor?.label(ya) },
}
// Begitu kantor 3D selesai dimuat, pakai pengaturan tersimpan.
dengar('kantor', k => { k.kualitas(BATAS[pengaturan.kualitas]); k.label(pengaturan.label) })

const TEKS_WAKTU = { pagi: 'Morning', siang: 'Daytime', sore: 'Evening', malam: 'Night' }

let wadahAktif = null
/** Dipanggil app.js kalau kantor 3D gagal dimuat (mis. browser tanpa WebGL). */
export function gagal(e) { if (wadahAktif) gambarGagal(wadahAktif, e) }
function gambarGagal(wadah, e) {
  wadah.textContent = ''
  wadah.append(h('div', 'kantor-gagal', galat({ message: `The 3D office could not start (${e?.message || e}). Every other page still works.` })))
}

export function pasang(wadah, _rute, ctx) {
  wadahAktif = wadah
  wadah.textContent = ''
  if (toko.kantorGalat) { gambarGagal(wadah, toko.kantorGalat); return { lepas() { wadahAktif = null } } }

  const memuatKantor = toko.kantor ? null : h('div', 'kantor-memuat', memuat(2), h('span', '', 'Loading the office…'))
  const info = h('div', { class: 'kantor-info', 'aria-live': 'polite' })
  const roster = h('div', { class: 'kantor-roster', role: 'group', 'aria-label': 'Find a person in the office' })
  const dunia = () => toko.kantor?.dunia

  const tKamera = (nama, label, fn) => h('button', { type: 'button', class: 'tombol ikon-saja', 'aria-label': label, 'data-tip': label, onclick: () => dunia() && fn(dunia()) }, ikon(nama))
  const tLabel = h('button', { type: 'button', class: 'tombol ikon-saja', 'aria-pressed': String(pengaturan.label), 'aria-label': 'Name labels', 'data-tip': 'Show name labels', onclick: () => {
    const ya = tLabel.getAttribute('aria-pressed') !== 'true'
    pengaturan.label = ya; tLabel.setAttribute('aria-pressed', String(ya))
  } }, ikon('label'))
  const alat = h('div', { class: 'kantor-alat', role: 'toolbar', 'aria-label': 'Office view' },
    h('div', 'kelompok', tKamera('putarKiri', 'Rotate left (Q)', d => d.putar(-15)), tKamera('putarKanan', 'Rotate right (E)', d => d.putar(15))),
    h('div', 'kelompok', tKamera('zoomKeluar', 'Zoom out', d => d.zoom(1.25)), tKamera('zoomMasuk', 'Zoom in', d => d.zoom(0.8)), tKamera('bingkai', 'Fit whole office', d => d.setel())),
    h('div', 'kelompok', tLabel),
    h('div', { class: 'kelompok', 'data-tip': 'Render quality. Lower is lighter on the PC.' }, segmen(KUALITAS, pengaturan.kualitas, v => { pengaturan.kualitas = v }, 'Render quality')))
  wadah.append(info, alat, roster)
  if (memuatKantor) wadah.append(memuatKantor)

  function gambarInfo() {
    const k = toko.keadaan, staf = k.karyawan.filter(x => x.id !== 'ricko')
    const d = new Date(), habis = kuotaHabis(k.kuota)
    info.textContent = ''
    info.append(...[
      h('span', 'kantor-pil', ikon('jam', 14), `${TEKS_WAKTU[namaWaktu()]} · ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`),
      h('span', 'kantor-pil', `${staf.filter(x => x.hadir).length} of ${staf.length} online`),
      k.rapat && h('span', 'kantor-pil nada-biru', ikon('pesan', 14), 'Meeting in progress', k.rapat.topik && h('b', '', ' · ' + k.rapat.topik)),
      habis && h('span', 'kantor-pil nada-amber', ikon('awas', 14), 'Out of quota, staff asleep')].filter(Boolean))
  }

  const chip = new Map()
  function gambarRoster() {
    for (const k of toko.keadaan.karyawan) {
      if (k.id === 'ricko') continue
      let c = chip.get(k.id)
      if (!c) {
        c = h('button', { type: 'button', class: 'kantor-chip', onclick: () => {
          const o = toko.kantor?.sim.orang.get(k.id)
          if (o) dunia().sorot(o.x, o.z)
        } }, avatar(k.id, k.nama, 22), h('span', 'kantor-chip-teks', h('b', '', k.nama), h('small')))
        chip.set(k.id, c); roster.append(c)
      }
      const [kode, label, nada, kegiatan] = statusOrang(k)
      const kecil = c.querySelector('small'), teks = kegiatan || label
      if (kecil.textContent !== teks) { kecil.textContent = ''; kecil.append(h('i', { class: 'titik nada-' + nada, 'aria-hidden': 'true' }), teks) }
      c.dataset.status = kode
      c.setAttribute('aria-label', `${k.nama}, ${teks}. Show in office`)
    }
  }

  function siap() { memuatKantor?.remove(); toko.kantor.tampilkan(true); gambarRoster() }
  if (toko.kantor) siap()
  ctx.dengar('kantor', siap)
  ctx.dengar('state', () => { gambarInfo(); gambarRoster() })
  ctx.setiap(1000, () => { gambarInfo(); gambarRoster() })   // teks kegiatan santai berubah dari simulasi, bukan dari server
  gambarInfo(); gambarRoster()

  const tombolQE = e => {
    if (e.target.closest('input, textarea, select, [contenteditable]') || e.ctrlKey || e.metaKey || e.altKey || document.querySelector('dialog[open]')) return
    if (e.key === 'q' || e.key === 'Q') dunia()?.putar(-15)
    if (e.key === 'e' || e.key === 'E') dunia()?.putar(15)
  }
  document.addEventListener('keydown', tombolQE)
  ctx.subjudul('Live view of the studio floor')

  return { lepas() { wadahAktif = null; toko.kantor?.tampilkan(false); document.removeEventListener('keydown', tombolQE) } }
}
