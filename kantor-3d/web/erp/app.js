// Kerangka ERP Unlayer Studio: sidebar (bagian + hitungan langsung + kuota), bilah atas (judul, cari
// Ctrl+K, status sambungan, "perlu kamu"), dan perute hash (#/home, #/production/UNL-002?tahap=qc, ...).
// Halaman terakhir diingat. Tiap halaman = modul dengan pasang(wadah, rute, ctx) -> { rute?, lepas? }.
import { h, ikon, logo, meter } from './ui.js'
import { toko, dengar, perluKamu, ambil, muatKantor } from './data.js'
import { kuotaHabis } from '../antarmuka.js'
import * as beranda from './beranda.js'
import * as kantor from './kantor.js'
import * as produksi from './produksi.js'
import * as konten from './konten.js'
import * as kanal from './kanal.js'
import * as analitik from './analitik.js'
import * as pengeluaran from './pengeluaran.js'
import * as tim from './tim.js'
import * as pengaturan from './pengaturan.js'

export const HALAMAN = [
  { id: 'home', judul: 'Home', ikon: 'home', modul: beranda, grup: '' },
  { id: 'office', judul: 'Office', ikon: 'office', modul: kantor, grup: '' },
  { id: 'production', judul: 'Production', ikon: 'production', modul: produksi, grup: 'Studio' },
  { id: 'content', judul: 'Content', ikon: 'content', modul: konten, grup: 'Studio' },
  { id: 'channels', judul: 'Channels', ikon: 'channels', modul: kanal, grup: 'Studio' },
  { id: 'analytics', judul: 'Analytics', ikon: 'analytics', modul: analitik, grup: 'Studio' },
  { id: 'expenses', judul: 'Expenses', ikon: 'expenses', modul: pengeluaran, grup: 'Studio' },
  { id: 'team', judul: 'Team', ikon: 'team', modul: tim, grup: 'Workspace' },
  { id: 'settings', judul: 'Settings', ikon: 'settings', modul: pengaturan, grup: 'Workspace' },
]
const $ = id => document.getElementById(id)
const simpan = (k, v) => { try { localStorage.setItem(k, v) } catch {} }
const muatSimpan = k => { try { return localStorage.getItem(k) } catch { return null } }

// ---------- sidebar ----------
$('logo').append(logo(22))
const tombolCiut = $('ciutkan')
tombolCiut.append(ikon('sisi'))
function aturCiut(ciut) {
  document.documentElement.classList.toggle('sisi-ciut', ciut)
  tombolCiut.setAttribute('aria-expanded', String(!ciut))
  const t = ciut ? 'Expand sidebar' : 'Collapse sidebar'
  tombolCiut.setAttribute('aria-label', t); tombolCiut.dataset.tip = t
}
aturCiut(document.documentElement.classList.contains('sisi-ciut'))
tombolCiut.onclick = () => { const ciut = !document.documentElement.classList.contains('sisi-ciut'); aturCiut(ciut); simpan('erp-sisi', ciut ? 'ciut' : 'lebar') }

const navItem = new Map()
let grupLalu = null
for (const p of HALAMAN) {
  if (p.grup !== grupLalu) { grupLalu = p.grup; if (p.grup) $('nav').append(h('div', 'nav-grup', p.grup)) }
  const hitung = h('span', 'nav-hitung')
  const a = h('a', { class: 'nav-item', href: '#/' + p.id, 'data-tip': p.judul, 'data-tip-ciut': '' }, ikon(p.ikon), h('span', 'nav-teks', p.judul), hitung)
  navItem.set(p.id, { a, hitung })
  $('nav').append(a)
}
let kanalSiap = null
function segarkanKanal() { ambil('kanal').then(d => { kanalSiap = d.kanal.filter(k => k.status !== 'belum').length + '/' + d.kanal.length; gambarHitung() }).catch(() => { kanalSiap = null; gambarHitung() }) }
function aturHitung(id, teks, aksen = false, label = '') {
  const { hitung } = navItem.get(id)
  hitung.textContent = teks ?? ''
  hitung.hidden = teks == null || teks === ''
  hitung.classList.toggle('aksen', aksen)
  if (label) hitung.setAttribute('aria-label', label); else hitung.removeAttribute('aria-label')
}
function gambarHitung() {
  const n = perluKamu()
  aturHitung('home', n || null, true, n ? `${n} need you` : '')
  const aktif = (toko.studio?.episode ?? []).filter(e => !['batal', 'evaluasi'].includes(e.tahap)).length
  aturHitung('production', toko.studio ? aktif : null, false, `${aktif} active episodes`)
  aturHitung('channels', kanalSiap, false, kanalSiap && `${kanalSiap} channels set up`)
  const staf = toko.keadaan.karyawan.filter(k => k.id !== 'ricko')
  aturHitung('team', staf.length ? `${staf.filter(k => k.hadir).length}/${staf.length}` : null, false, 'online')

  const perlu = $('perlu')
  perlu.hidden = !n
  perlu.textContent = ''
  if (n) perlu.append(ikon('lonceng', 15), h('span', '', `${n} need${n === 1 ? 's' : ''} you`))
  document.title = `${n ? `(${n}) ` : ''}${halamanAktif?.judul ?? 'Home'} · Unlayer Studio`
}

// Kuota Claude di kaki sidebar: selalu terlihat di semua halaman.
function gambarKuota() {
  const w = $('ruang-kerja'), k = toko.keadaan.kuota
  w.textContent = ''
  const baris = (judul, j) => {
    if (!j) return null
    const lewat = j.reset && j.reset * 1000 < Date.now(), p = lewat ? 0 : Math.max(0, Math.min(100, j.persen))
    return h('div', 'kuota-baris', h('div', 'kuota-label', h('span', '', judul), h('b', '', Math.round(p) + '%')),
      meter(p, { label: `${judul} quota used`, nada: p >= 85 ? 'merah' : p >= 60 ? 'amber' : '' }))
  }
  const habis = kuotaHabis(k)
  const lima = k?.limaJam && !(k.limaJam.reset * 1000 < Date.now()) ? Math.round(k.limaJam.persen) : 0
  w.append(h('div', 'ruang-nama', h('b', '', 'Unlayer Studio'), h('span', '', k?.akun || 'Claude')),
    k && (k.limaJam || k.mingguan)
      ? h('div', { class: 'kuota-mini', 'data-tip': habis ? 'Out of quota' : `5-hour quota ${lima}% used` }, baris('5-hour', k.limaJam), baris('Weekly', k.mingguan),
        h('div', 'kuota-ket', habis ? 'Out of quota, staff asleep' : k.limaJam?.reset ? 'Resets ' + new Date(k.limaJam.reset * 1000).toTimeString().slice(0, 5) : ''),
        h('span', 'kuota-ciut', habis ? 'zzz' : lima + '%'))
      : h('div', 'kuota-ket', 'Quota not reported yet'))
}

// ---------- bilah atas ----------
$('btn-cari').append(ikon('search', 15), h('span', 'cari-teks', 'Search episodes, people'), h('kbd', '', 'Ctrl K'))
function gambarSambung() {
  const s = $('sambung')
  s.dataset.ok = toko.terhubung ? '1' : '0'
  s.textContent = ''
  s.append(h('i', { 'aria-hidden': 'true' }), toko.terhubung ? 'Live' : toko.ditolak ? 'Not authorized' : 'Reconnecting…')
  s.dataset.tip = toko.terhubung ? 'Live updates from the office server' : toko.ditolak ? 'Open the office from its own link (with the token).' : 'Lost the connection to the office server. Retrying…'
}

// ---------- perute ----------
let halamanAktif = null, kendali = null, lepasan = []
export function bacaRute() {
  const [jalur, kueri] = location.hash.replace(/^#\/?/, '').split('?')
  const bagian = jalur.split('/').filter(Boolean).map(s => { try { return decodeURIComponent(s) } catch { return s } })
  return { id: bagian[0], sisa: bagian.slice(1), kueri: new URLSearchParams(kueri || '') }
}
function aturJudul(sub) {
  $('judul').textContent = halamanAktif.judul
  $('subjudul').textContent = sub || ''
  $('subjudul').hidden = !sub
  gambarHitung()
}
function arahkan() {
  const r = bacaRute()
  const hal = HALAMAN.find(p => p.id === r.id)
  if (!hal) {
    const lama = muatSimpan('erp-rute')
    location.replace(lama && HALAMAN.some(p => lama.startsWith('#/' + p.id)) ? lama : '#/home')
    return
  }
  simpan('erp-rute', location.hash)
  if (halamanAktif === hal) { kendali?.rute?.(r); return }

  lepasan.forEach(f => f()); lepasan = []
  kendali?.lepas?.()
  halamanAktif = hal
  const penuh = hal.id === 'office'
  $('isi').classList.toggle('penuh', penuh)
  $('hal-office').hidden = !penuh
  $('halaman').hidden = penuh
  $('halaman').textContent = ''
  $('isi').scrollTop = 0
  for (const [id, { a }] of navItem) { if (id === hal.id) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current') }
  const ctx = {
    dengar(acara, fn) { lepasan.push(dengar(acara, fn)) },
    subjudul: aturJudul,
    setiap(ms, fn) { const t = setInterval(fn, ms); lepasan.push(() => clearInterval(t)) },
  }
  aturJudul('')
  kendali = hal.modul.pasang(penuh ? $('kantor-kontrol') : $('halaman'), r, ctx) ?? null
  if (document.activeElement?.closest?.('#nav')) $('isi').focus({ preventScroll: true })
}

// ---------- cari (Ctrl+K) ----------
function bukaCari() {
  if (document.querySelector('dialog.cari')) return
  const masuk = h('input', { type: 'search', class: 'cari-masuk', placeholder: 'Search episodes, people, pages', 'aria-label': 'Search', role: 'combobox', 'aria-expanded': 'true', 'aria-controls': 'cari-hasil', autocomplete: 'off', spellcheck: 'false' })
  const daftar = h('ul', { id: 'cari-hasil', class: 'cari-hasil', role: 'listbox', 'aria-label': 'Results' })
  const dlg = h('dialog', { class: 'cari', 'aria-label': 'Search' }, h('div', 'cari-kepala', ikon('search', 16), masuk, h('kbd', '', 'Esc')), daftar)
  let hasil = [], pilih = 0
  function semua() {
    const s = toko.studio, k = toko.keadaan.karyawan.filter(x => x.id !== 'ricko')
    return [
      ...(s?.episode ?? []).map(e => ({ jenis: 'Episode', ikon: 'production', judul: `${e.id} ${e.judul}`, ket: s.tahap.find(t => t.id === e.tahap)?.label ?? e.tahap, cari: `${e.id} ${e.judul} ${e.topik}`, ke: '#/production/' + e.id })),
      ...k.map(x => ({ jenis: 'Team', ikon: 'team', judul: x.nama, ket: x.jabatan, cari: `${x.nama} ${x.jabatan} ${x.id}`, ke: '#/team/' + x.id })),
      ...HALAMAN.map(p => ({ jenis: 'Page', ikon: p.ikon, judul: p.judul, ket: 'Page', cari: p.judul, ke: '#/' + p.id })),
    ]
  }
  function gambar() {
    const q = masuk.value.trim().toLowerCase()
    hasil = semua().filter(x => !q || x.cari.toLowerCase().includes(q)).slice(0, 12)
    pilih = Math.min(pilih, Math.max(0, hasil.length - 1))
    daftar.textContent = ''
    if (!hasil.length) daftar.append(h('li', 'cari-kosong', `No match for "${masuk.value.trim()}"`))
    hasil.forEach((x, i) => daftar.append(h('li', { id: 'cari-' + i, role: 'option', class: 'cari-item', 'aria-selected': String(i === pilih), onclick: () => buka(x), onpointermove: () => { if (pilih !== i) { pilih = i; tandai() } } },
      ikon(x.ikon), h('span', 'cari-judul', x.judul), h('span', 'cari-ket', x.ket), h('span', 'cari-jenis', x.jenis))))
    tandai()
  }
  function tandai() {
    daftar.querySelectorAll('[role=option]').forEach((li, i) => li.setAttribute('aria-selected', String(i === pilih)))
    if (hasil.length) { masuk.setAttribute('aria-activedescendant', 'cari-' + pilih); daftar.children[pilih]?.scrollIntoView({ block: 'nearest' }) } else masuk.removeAttribute('aria-activedescendant')
  }
  function buka(x) { dlg.close(); location.hash = x.ke }
  masuk.oninput = () => { pilih = 0; gambar() }
  masuk.onkeydown = e => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); pilih = (pilih + (e.key === 'ArrowDown' ? 1 : -1) + hasil.length) % Math.max(1, hasil.length); tandai() }
    if (e.key === 'Enter' && hasil[pilih]) { e.preventDefault(); buka(hasil[pilih]) }
  }
  dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close() })
  dlg.addEventListener('close', () => dlg.remove())
  document.body.append(dlg)
  gambar()
  dlg.showModal()
  masuk.focus()
}
$('btn-cari').onclick = bukaCari
document.addEventListener('keydown', e => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); bukaCari() }
  else if (e.key === '/' && !e.target.closest('input, textarea, select, [contenteditable]') && !document.querySelector('dialog[open]')) { e.preventDefault(); bukaCari() }
})

// ---------- data hidup ----------
dengar('state', () => { gambarHitung(); gambarKuota() })
dengar('studio', gambarHitung)
dengar('kanal', segarkanKanal)
dengar('sambung', gambarSambung)
setInterval(gambarKuota, 30000)
gambarSambung(); gambarKuota(); segarkanKanal()

window.addEventListener('hashchange', arahkan)
arahkan()
// Kantor 3D dimuat setelah halaman pertama tergambar: simulasi butuh jalan dari awal, tapi tidak boleh memperlambat Home.
setTimeout(() => muatKantor().catch(e => { console.error('Kantor 3D gagal dimuat:', e); toko.kantorGalat = e; kantor.gagal?.(e) }), 400)
