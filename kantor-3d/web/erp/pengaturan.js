// Halaman Settings: tampilan (tema gelap/terang), kantor 3D (kualitas, label), kunci integrasi
// (Gemini, ElevenLabs; hanya ujung kunci yang pernah terlihat), folder kerja (baca saja), dan tentang.
import { h, ikon, pil, panel, segmen, tombol, kabar, galat, memuat, lalu, barisPath } from './ui.js'
import { toko, api, ambil, lupakan } from './data.js'
import { KUALITAS, pengaturan as kantorAtur } from './kantor.js'

const tulis = (k, v) => { try { localStorage.setItem(k, v) } catch {} }
const induk = p => String(p || '').replace(/[\\/][^\\/]*$/, '')

/** Baris pengaturan: label + keterangan di kiri, kontrol di kanan. */
const baris = (judul, ket, kontrol, id) => h('div', 'atur-baris', h('div', 'atur-teks', h('b', { id }, judul), ket && h('p', 'bantuan', ket)), h('div', 'atur-kontrol', kontrol))

export function pasang(wadah, _rute, ctx) {
  const akar = h('div', 'halaman-isi atur')
  wadah.append(akar)
  ctx.subjudul('This browser and the office server')

  // --- tampilan ---
  const tampilan = panel('Appearance', { id: 'atur-tampilan' })
  tampilan.isi.append(baris('Theme', 'Dark is easier on the eyes for long sessions.',
    segmen([['gelap', 'Dark'], ['terang', 'Light']], document.documentElement.dataset.tema === 'terang' ? 'terang' : 'gelap', v => {
      document.documentElement.dataset.tema = v; tulis('erp-tema', v)
    }, 'Theme')))

  // --- kantor 3D ---
  const kantor = panel('Office', { id: 'atur-kantor' })
  const sakelarLabel = h('button', { type: 'button', role: 'switch', class: 'sakelar', 'aria-checked': String(kantorAtur.label), 'aria-labelledby': 'atur-label-judul', onclick: () => {
    const ya = sakelarLabel.getAttribute('aria-checked') !== 'true'
    kantorAtur.label = ya; sakelarLabel.setAttribute('aria-checked', String(ya))
  } }, h('i'))
  kantor.isi.append(
    baris('Render quality', 'Lower quality is lighter on the PC. The office only draws while the Office page is open.',
      segmen(KUALITAS, kantorAtur.kualitas, v => { kantorAtur.kualitas = v }, 'Render quality')),
    baris('Name labels', 'Names and status above each person in the 3D office.', sakelarLabel, 'atur-label-judul'))

  // --- integrasi ---
  const integrasi = panel('Integrations', { id: 'atur-integrasi' })
  integrasi.isi.append(h('p', 'bantuan atur-catatan', ikon('kunci', 14), 'Keys are stored on this PC only. After saving, a key is never shown again, only its last 4 characters.'))
  const daftarInt = h('div', 'int-daftar')
  integrasi.isi.append(daftarInt)
  const sunting = new Set()

  function kartuInt(x) {
    const status = x.ada ? pil(`Saved, ends ${x.ujung}`, 'hijau') : pil('Not set', 'mati')
    const el = h('div', 'int-baris')
    const info = h('div', 'atur-teks', h('b', '', x.nama), h('p', 'bantuan', x.guna + (x.diubah ? ` · changed ${lalu(x.diubah)}` : '')))
    if (!sunting.has(x.id)) {
      const hapus = x.ada && tombol('Remove', { kelas: 'hantu bahaya', onclick: () => {
        // klik kedua dalam 4 detik = yakin (kunci yang dihapus harus dimasukkan ulang dari sumbernya)
        if (!hapus.dataset.yakin) { hapus.dataset.yakin = '1'; hapus.querySelector('span').textContent = 'Click again to remove'; setTimeout(() => { if (hapus.isConnected) { delete hapus.dataset.yakin; hapus.querySelector('span').textContent = 'Remove' } }, 4000); return }
        simpanKunci(x, null, hapus)
      } })
      el.append(info, h('div', 'atur-kontrol', status, tombol(x.ada ? 'Replace' : 'Add key', { kelas: 'kecil', onclick: () => { sunting.add(x.id); gambarInt(); daftarInt.querySelector(`#int-${x.id}`)?.focus() } }), hapus))
      return el
    }
    const masuk = h('input', { type: 'password', id: 'int-' + x.id, class: 'masuk', autocomplete: 'new-password', spellcheck: 'false', placeholder: `Paste the ${x.nama} key`, 'aria-label': `${x.nama} key` })
    const kirim = tombol('Save key', { kelas: 'utama kecil', tipe: 'submit' })
    const form = h('form', { class: 'int-form', onsubmit: e => {
      e.preventDefault()
      const kunci = masuk.value.trim()
      if (!kunci) return masuk.focus()
      simpanKunci(x, kunci, kirim, () => { masuk.value = '' })
    } }, masuk, kirim, tombol('Cancel', { kelas: 'hantu kecil', onclick: () => { sunting.delete(x.id); gambarInt() } }))
    form.addEventListener('keydown', e => { if (e.key === 'Escape') { sunting.delete(x.id); gambarInt() } })
    el.append(info, form)
    return el
  }
  function simpanKunci(x, kunci, tombolnya, bersihkan) {
    tombolnya.disabled = true
    api('integrasi/' + x.id, { kunci })
      .then(() => { bersihkan?.(); sunting.delete(x.id); lupakan('integrasi'); kabar(kunci ? `${x.nama} key saved` : `${x.nama} key removed`); muatInt(true) })
      .catch(e => { tombolnya.disabled = false; kabar(String(e.message || e), 'gagal') })
  }
  let dataInt = null
  function gambarInt() {
    daftarInt.textContent = ''
    daftarInt.append(...dataInt.map(kartuInt))
    gambarFolder()
  }
  function muatInt(segar) {
    if (!dataInt) daftarInt.append(memuat(2))
    ambil('integrasi', segar).then(d => { dataInt = d; gambarInt() })
      .catch(e => { daftarInt.textContent = ''; daftarInt.append(galat(e, () => muatInt(true))) })
  }

  // --- folder (baca saja; diturunkan dari path yang diberikan server) ---
  const folder = panel('Folders', { id: 'atur-folder' })
  let konten = null
  function gambarFolder() {
    folder.isi.textContent = ''
    const ep = konten?.episode ?? []
    const sering = arr => Object.entries(arr.filter(Boolean).reduce((a, p) => (a[p] = (a[p] || 0) + 1, a), {})).sort((a, b) => b[1] - a[1])[0]?.[0]
    const isi = [
      ['Production files', 'Episode folders with briefs, scripts and reviews (Google Drive).', sering(ep.map(e => induk(e.folder)))],
      ['Media', 'Renders and large files, kept off Drive.', sering(ep.map(e => induk(e.media)))],
      ['Office data', 'Settings, quota and integration keys for this office.', dataInt?.[0] && induk(dataInt[0].berkas)],
    ]
    folder.isi.append(h('p', 'bantuan atur-catatan', 'Read-only. These are set when the office is installed.'),
      ...isi.map(([judul, ket, p]) => baris(judul, ket, p ? barisPath(p, `Copy ${judul.toLowerCase()} path`) : h('span', 'redup', konten || dataInt ? 'Not found' : 'Loading…'))))
  }
  ambil('konten').then(d => { konten = d; gambarFolder() }).catch(() => { konten = { episode: [] }; gambarFolder() })

  // --- tentang ---
  const tentang = panel('About', { id: 'atur-tentang' })
  const pintasan = [['Ctrl K', 'Search episodes, people and pages'], ['/', 'Search'], ['Q  E', 'Rotate the 3D office'], ['Esc', 'Close a dialog']]
  tentang.isi.append(
    baris('Unlayer Studio', 'Studio ERP on top of Kantor 3D. Runs on this PC only (127.0.0.1) and works offline.', h('span', { class: 'sambung', 'data-ok': toko.terhubung ? '1' : '0' }, h('i', { 'aria-hidden': 'true' }), toko.terhubung ? 'Server live' : 'Server offline')),
    h('div', 'atur-baris', h('div', 'atur-teks', h('b', '', 'Keyboard shortcuts')),
      h('dl', 'pintasan', pintasan.map(([k, t]) => [h('dt', '', ...k.split('  ').map(x => h('kbd', '', x))), h('dd', '', t)]))),
    baris('Typeface', 'Inter, SIL Open Font License 1.1. Bundled, nothing loads from the internet.', null))

  akar.append(h('div', 'kolom', tampilan.akar, kantor.akar, tentang.akar), h('div', 'kolom', integrasi.akar, folder.akar))
  gambarFolder()
  muatInt()
}
