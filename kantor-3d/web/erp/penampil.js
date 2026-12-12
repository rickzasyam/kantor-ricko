// Penampil berkas di dalam aplikasi (lewat /api/berkas): video dengan pemutar, gambar, PDF, dan teks
// (Markdown sederhana, CSV jadi tabel). Berkas di luar folder Unlayer ditolak server (403): tampil pesan jelas.
import { h, ikon, tombol, barisPath, namaBerkas, kosong, memuat } from './ui.js'
import { token, urlBerkas } from './data.js'

const VIDEO = ['.mp4', '.webm', '.mov'], GAMBAR = ['.png', '.jpg', '.jpeg', '.webp'], TEKS = ['.md', '.txt', '.csv', '.srt', '.ass', '.json']
export const ekstensi = p => (/\.[a-z0-9]+$/i.exec(String(p)) ?? [''])[0].toLowerCase()
export const ikonBerkas = p => VIDEO.includes(ekstensi(p)) ? 'film' : GAMBAR.includes(ekstensi(p)) ? 'image' : 'file'
export const bisaDibuka = p => [...VIDEO, ...GAMBAR, ...TEKS, '.pdf'].includes(ekstensi(p))

function pesanGagal(status) {
  if (status === 403) return ['Outside the Unlayer folders', 'For safety the office only opens files inside the Unlayer Drive and media folders. Copy the path to open it in Explorer.']
  if (status === 404) return ['File not found', 'It may have been moved, renamed, or not synced from Drive yet.']
  return ['Could not open this file', status ? `The server answered ${status}.` : 'The office server did not answer.']
}

/** Isi pemutar video untuk dipasang di mana saja (penampil, halaman Content). */
export function pemutar(path) {
  const v = h('video', { class: 'pemutar', controls: true, playsinline: true, preload: 'metadata', src: urlBerkas(path), 'aria-label': namaBerkas(path) })
  v.addEventListener('error', () => {
    fetch(urlBerkas(path), { headers: { Range: 'bytes=0-0' } }).then(r => r.status, () => 0).then(status => {
      const [judul, teks] = pesanGagal(status < 300 ? 0 : status)
      v.replaceWith(kosong(judul, status < 300 ? 'This video format cannot be played in the browser.' : teks, { ikon: 'awas' }))
    })
  }, { once: true })
  return v
}

// Markdown sederhana -> elemen (judul, daftar, paragraf, **tebal**, `kode`); selalu lewat textContent.
function sebaris(teks) {
  const hasil = []
  for (const [i, bagian] of teks.split(/(\*\*[^*]+\*\*|`[^`]+`)/).entries()) {
    if (!bagian) continue
    if (i % 2) hasil.push(bagian.startsWith('**') ? h('strong', '', bagian.slice(2, -2)) : h('code', '', bagian.slice(1, -1)))
    else hasil.push(bagian)
  }
  return hasil
}
export function markdown(teks) {
  const akar = h('div', 'md')
  let daftar = null, para = []
  const tutupPara = () => { if (para.length) akar.append(h('p', '', sebaris(para.join(' ')))); para = [] }
  for (const baris of teks.replace(/\r/g, '').split('\n')) {
    const judul = /^(#{1,4})\s+(.*)/.exec(baris), butir = /^\s*(?:[-*]|\d+[.)])\s+(.*)/.exec(baris)
    if (judul) { tutupPara(); daftar = null; akar.append(h('h' + Math.min(6, judul[1].length + 2), '', sebaris(judul[2]))) }
    else if (butir) { tutupPara(); if (!daftar) { daftar = h(/^\s*\d/.test(baris) ? 'ol' : 'ul'); akar.append(daftar) } daftar.append(h('li', '', sebaris(butir[1]))) }
    else if (!baris.trim()) { tutupPara(); daftar = null }
    else { daftar = null; para.push(baris.trim()) }
  }
  tutupPara()
  return akar
}
/** CSV (dengan tanda kutip) -> baris-baris sel. */
export function bacaCsv(teks) {
  const baris = [[]]
  let sel = '', kutip = false
  for (let i = 0; i < teks.length; i++) {
    const c = teks[i]
    if (kutip) { if (c === '"' && teks[i + 1] === '"') { sel += '"'; i++ } else if (c === '"') kutip = false; else sel += c }
    else if (c === '"') kutip = true
    else if (c === ',') { baris.at(-1).push(sel); sel = '' }
    else if (c === '\n') { baris.at(-1).push(sel.replace(/\r$/, '')); sel = ''; baris.push([]) }
    else sel += c
  }
  if (sel || baris.at(-1).length) baris.at(-1).push(sel)
  return baris.filter(b => b.some(s => s.trim()))
}
function tabelCsv(teks) {
  const [kepala = [], ...isi] = bacaCsv(teks)
  return h('div', 'tabel-gulir', h('table', 'tabel', h('thead', '', h('tr', '', kepala.map(k => h('th', { scope: 'col' }, k)))), h('tbody', '', isi.map(b => h('tr', '', kepala.map((_, i) => h('td', '', b[i] ?? '')))))))
}

/** Buka berkas di jendela penampil (dialog modal: fokus terjaga, Esc menutup). */
export function bukaBerkas(path, judul) {
  const isi = h('div', 'penampil-isi', memuat(6))
  const tutup = h('button', { type: 'button', class: 'tombol ikon-saja hantu', 'aria-label': 'Close viewer', 'data-tip': 'Close (Esc)' }, ikon('x'))
  const dlg = h('dialog', { class: 'penampil', 'aria-label': judul || namaBerkas(path) },
    h('header', 'penampil-kepala', ikon(ikonBerkas(path)), h('div', 'penampil-judul', h('b', '', judul || namaBerkas(path)), barisPath(path)), tutup), isi)
  tutup.onclick = () => dlg.close()
  dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close() })
  dlg.addEventListener('close', () => { dlg.querySelector('video')?.pause(); dlg.remove() })
  document.body.append(dlg)
  dlg.showModal()
  tutup.focus()

  const ext = ekstensi(path)
  const tampil = (...anak) => { isi.textContent = ''; isi.append(...anak) }
  if (!bisaDibuka(path)) return tampil(kosong('This file type cannot be previewed', 'Copy the path and open it in Explorer.', { ikon: 'file' }))
  if (VIDEO.includes(ext)) { isi.classList.add('gelap'); return tampil(pemutar(path)) }
  // gambar/PDF/teks: periksa dulu supaya 403/404 tampil sebagai pesan, bukan bingkai kosong
  fetch(urlBerkas(path), { headers: { Authorization: 'Bearer ' + token, ...(TEKS.includes(ext) ? {} : { Range: 'bytes=0-0' }) } })
    .then(async r => {
      if (!r.ok) { const [j, t] = pesanGagal(r.status); return tampil(kosong(j, t, { ikon: 'awas' })) }
      if (GAMBAR.includes(ext)) return tampil(h('img', { class: 'penampil-gambar', src: urlBerkas(path), alt: judul || namaBerkas(path) }))
      if (ext === '.pdf') return tampil(h('iframe', { class: 'penampil-pdf', src: urlBerkas(path), title: judul || namaBerkas(path) }))
      const teks = await r.text()
      if (!teks.trim()) return tampil(kosong('This file is empty', '', { ikon: 'file' }))
      tampil(ext === '.md' ? markdown(teks) : ext === '.csv' ? tabelCsv(teks) : h('pre', 'teks-mentah', teks))
    })
    .catch(() => { const [j, t] = pesanGagal(0); tampil(kosong(j, t, { ikon: 'awas' })) })
}

/** Tombol "buka berkas" kecil dengan ikon sesuai jenisnya. */
export const tombolBerkas = (path, teks, kelas = 'kecil') => tombol(teks ?? namaBerkas(path), { ikon: ikonBerkas(path), kelas, onclick: () => bukaBerkas(path), tip: path })
