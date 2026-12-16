// Halaman Content (bank konten): Videos (dropdown per episode agar versi render tidak menumpuk + pemutar),
// Ideas (episode di tahap ide/batal lengkap dengan label 5 kategori format), Assets (assets.csv semua episode).
// Rute: #/content | #/content/ideas | #/content/assets   (video terpilih: #/content?v=<path>)
import { h, ikon, pil, lalu, tanggal, panel, kosong, memuat, galat, tombol, barisPath, ukuranBerkas, avatar } from './ui.js'
import { toko, ambil, namaOrang } from './data.js'
import { pemutar } from './penampil.js'
import { NADA_TAHAP, labelTahap, FORMAT_EPISODE, pilFormat, labelPilar } from './bersama.js'
import { GERBANG } from './persetujuan.js'

const TAB = [['', 'Videos'], ['ideas', 'Ideas'], ['assets', 'Assets']]
const namaHost = l => { try { return new URL(l).hostname.replace(/^www\./, '') } catch { return l } }
const MAKS_TERBARU = 3   // tampilkan 3 render terbaru langsung; versi lebih lama dilipat rapi di bawahnya

export function pasang(wadah, rute, ctx) {
  const tab = h('nav', { class: 'tab', 'aria-label': 'Content views' })
  const isi = h('div')
  wadah.append(tab, isi)
  let r = rute, data = null, gagal = null, saringFormat = ''
  const terbukaEp = new Set()    // episode dropdown yang dibuka user (tetap terbuka saat memilih video)
  const terbukaLama = new Set()  // dropdown "Older versions" per episode
  let inisialBuka = false

  function muat(segar = false) {
    data = null; gagal = null; gambar()
    ambil('konten', segar).then(d => { data = d }).catch(e => { gagal = e }).finally(gambar)
  }
  const bagian = () => TAB.some(([id]) => id && id === r.sisa[0]) ? r.sisa[0] : ''

  function gambar() {
    const b = bagian()
    tab.textContent = ''
    for (const [id, teks] of TAB) tab.append(h('a', { href: '#/content' + (id ? '/' + id : ''), 'aria-current': id === b ? 'page' : null }, teks))
    tab.append(h('span', 'tab-isi'), tombol('Refresh', { ikon: 'segar', kelas: 'kecil hantu', onclick: () => muat(true), tip: 'Scan the episode folders again' }))
    isi.textContent = ''
    if (b === 'ideas') return gambarIde()
    if (gagal) return isi.append(galat(gagal, () => muat(true)))
    if (!data) return isi.append(memuat(6))
    if (b === 'assets') return gambarAset()
    gambarVideo()
  }

  function tabelRender(daftarRender, dipilih, tandaiTerbaru = false) {
    return h('div', 'tabel-gulir', h('table', { class: 'tabel rapat', 'aria-label': 'Episode renders' },
      h('thead', '', h('tr', '', ['File', 'Size', 'Saved'].map((k, i) => h('th', { scope: 'col', class: i === 1 ? 'angka' : '' }, k)))),
      h('tbody', '', daftarRender.map((v, idx) => h('tr', {
        class: 'baris-klik',
        'aria-selected': String(v.path === dipilih.path),
        onclick: ev => { if (!ev.target.closest('a')) pilih(v) },
      },
        h('td', '',
          h('a', { class: 'berkas-tautan', href: '#/content?v=' + encodeURIComponent(v.path), 'aria-label': 'Play ' + v.nama }, ikon('play', 14), v.nama),
          tandaiTerbaru && idx === 0 && [' ', pil('Latest', 'hijau', false)]),
        h('td', 'angka', ukuranBerkas(v.ukuran)),
        h('td', { 'data-tip': new Date(v.diubah).toLocaleString('en-GB') }, lalu(v.diubah)))))))
  }

  function gambarVideo() {
    // Kelompokkan render per episode, urutkan episode dari render terbaru dulu
    const grup = data.episode
      .map(e => ({ ...e, render: [...e.render].sort((a, b) => Date.parse(b.diubah) - Date.parse(a.diubah)) }))
      .filter(e => e.render.length > 0)
      .sort((a, b) => Date.parse(b.render[0].diubah) - Date.parse(a.render[0].diubah))
    const semua = grup.flatMap(e => e.render.map(v => ({ ...v, ep: e })))
    if (!semua.length) {
      const p = panel('Videos')
      p.isi.append(kosong('No renders yet', 'MP4 files saved in an episode\'s renders folder (Drive or media drive) appear here.', { ikon: 'film' }))
      return isi.append(p.akar)
    }
    const dipilih = semua.find(v => v.path === r.kueri.get('v')) ?? semua[0]
    // Saat halaman baru dibuka, hanya buka dropdown episode milik video terpilih agar rapi tidak menumpuk
    if (!inisialBuka) {
      terbukaEp.add(dipilih.ep.id)
      inisialBuka = true
    } else if (r.kueri.get('v')) {
      terbukaEp.add(dipilih.ep.id)
    }
    const idxDipilih = dipilih.ep.render.findIndex(v => v.path === dipilih.path)
    if (idxDipilih >= MAKS_TERBARU) terbukaLama.add(dipilih.ep.id)

    const daftar = panel('Episodes', { hitung: `${grup.length} · ${semua.length} files` })
    const semuaTerbuka = grup.every(e => terbukaEp.has(e.id))
    daftar.kanan.append(tombol(semuaTerbuka ? 'Collapse all' : 'Expand all', {
      kelas: 'kecil hantu',
      onclick: () => {
        if (semuaTerbuka) terbukaEp.clear()
        else for (const e of grup) terbukaEp.add(e.id)
        gambar()
      },
    }))

    const wadahGrup = h('div', 'konten-grup')
    for (const ep of grup) {
      const terbaru = ep.render.slice(0, MAKS_TERBARU)
      const lama = ep.render.slice(MAKS_TERBARU)
      const det = h('details', { class: 'konten-ep' })
      det.open = terbukaEp.has(ep.id)
      det.addEventListener('toggle', () => det.open ? terbukaEp.add(ep.id) : terbukaEp.delete(ep.id))

      const epTautan = h('a', { class: 'ep-id', href: '#/production/' + ep.id, onclick: ev => ev.stopPropagation() }, ep.id)
      det.append(h('summary', '',
        epTautan,
        h('b', 'konten-ep-judul', ep.judul),
        pilFormat(ep.format),
        pil(labelTahap(ep.tahap), NADA_TAHAP[ep.tahap]),
        h('span', 'konten-ep-meta', `${ep.render.length} render${ep.render.length === 1 ? '' : 's'} · ${lalu(ep.render[0].diubah)}`)))

      const badan = h('div', 'konten-ep-isi', tabelRender(terbaru, dipilih, true))
      if (lama.length) {
        const detLama = h('details', { class: 'konten-lama' })
        detLama.open = terbukaLama.has(ep.id)
        detLama.addEventListener('toggle', () => detLama.open ? terbukaLama.add(ep.id) : terbukaLama.delete(ep.id))
        detLama.append(h('summary', '', `Older versions (${lama.length})`), tabelRender(lama, dipilih, false))
        badan.append(detLama)
      }
      det.append(badan)
      wadahGrup.append(det)
    }
    daftar.isi.append(wadahGrup)

    const putar = h('section', { class: 'panel pemutar-panel', 'aria-label': 'Player' },
      h('div', 'pemutar-bingkai', pemutar(dipilih.path)),
      h('div', 'pemutar-info',
        h('div', 'pil-baris', h('b', '', dipilih.nama), pilFormat(dipilih.ep.format)),
        h('div', 'redup kecil', `${dipilih.ep.id} ${dipilih.ep.judul} · ${labelTahap(dipilih.ep.tahap)} · ${ukuranBerkas(dipilih.ukuran)}`),
        barisPath(dipilih.path)))
    isi.append(h('div', 'belah ada-detail video-tata', daftar.akar, putar))
  }
  const pilih = v => { location.hash = '#/content?v=' + encodeURIComponent(v.path) }

  function gambarIde() {
    const s = toko.studio
    if (!s) return isi.append(toko.studioGalat ? galat(toko.studioGalat) : memuat(5))
    const semuaIde = s.episode.filter(e => e.tahap === 'ide' || e.tahap === 'batal').sort((a, b) => (a.tahap === 'batal') - (b.tahap === 'batal') || b.dibuat.localeCompare(a.dibuat))
    const aktifIde = semuaIde.filter(e => e.tahap === 'ide')
    const p = panel('Ideas', { hitung: aktifIde.length })
    p.kanan.append(h('span', 'redup kecil', 'New ideas arrive every Monday from Pak Asep'))
    if (!semuaIde.length) {
      p.isi.append(kosong('No ideas waiting', 'Ideas registered in Task Control (stage Idea) collect here until you approve the topic.', { ikon: 'ide' }))
      return isi.append(p.akar)
    }

    // Saringan 5 kategori format konten
    const saring = h('div', { class: 'saring', role: 'group', 'aria-label': 'Filter by category', style: 'margin-bottom:12px' })
    const buatChip = (kode, label, n) => h('button', {
      type: 'button', class: 'saring-chip', 'aria-current': saringFormat === kode ? 'true' : null,
      onclick: () => { saringFormat = kode; gambar() },
    }, label, h('span', '', String(n)))
    saring.append(buatChip('', 'All', semuaIde.length))
    for (const [kode, [label]] of Object.entries(FORMAT_EPISODE)) {
      const n = semuaIde.filter(e => e.format === kode).length
      if (n || saringFormat === kode) saring.append(buatChip(kode, label, n))
    }
    const tanpaFormat = semuaIde.filter(e => !e.format).length
    if (tanpaFormat) saring.append(buatChip('_none', 'Uncategorized', tanpaFormat))

    const ide = semuaIde.filter(e => !saringFormat ? true : saringFormat === '_none' ? !e.format : e.format === saringFormat)
    p.isi.append(saring)
    if (!ide.length) {
      p.isi.append(kosong('No ideas in this category', 'Try selecting another category filter.', { ikon: 'ide' }))
    } else {
      p.isi.append(h('div', 'tabel-gulir', h('table', { class: 'tabel', 'aria-label': 'Ideas' },
        h('thead', '', h('tr', '', ['ID', 'Idea', 'Category', 'Status', 'Owner', 'Added'].map(k => h('th', { scope: 'col' }, k)))),
        h('tbody', '', ide.map(e => {
          const tunggu = s.persetujuan.find(x => x.episode === e.id && x.status === 'menunggu')
          const pilar = labelPilar(e.pilar)
          return h('tr', { class: e.tahap === 'batal' ? 'mati' : '' },
            h('td', '', h('a', { class: 'ep-id', href: '#/production/' + e.id }, e.id)),
            h('td', 'sel-judul', h('b', '', e.judul), h('span', '', (pilar ? `${pilar} · ` : '') + (e.topik || 'No topic written yet'))),
            h('td', 'nowrap', pilFormat(e.format) ?? h('span', 'redup', '—')),
            h('td', '', tunggu ? h('a', { href: '#/production/' + e.id }, pil(`${GERBANG[tunggu.gerbang]} waiting on you`, 'aksen')) : pil(labelTahap(e.tahap), NADA_TAHAP[e.tahap])),
            h('td', '', e.pic ? h('span', 'orang', avatar(e.pic, namaOrang(e.pic), 20), namaOrang(e.pic)) : h('span', 'redup', '—')),
            h('td', '', tanggal(e.dibuat)))
        })))))
    }
    isi.append(p.akar)
  }

  function gambarAset() {
    const aset = data.episode.flatMap(e => e.aset.map(a => ({ ...a, ep: e })))
    const tanpa = aset.filter(a => !String(a.lisensi || '').trim()).length
    const p = panel('Assets', { hitung: aset.length })
    p.kanan.append(tanpa ? pil(`${tanpa} missing a license`, 'amber') : aset.length ? pil('All licensed', 'hijau') : '')
    if (!aset.length) p.isi.append(kosong('No assets logged', 'Every outside image, clip or sound goes in the episode\'s assets.csv with its creator and license.', { ikon: 'image' }))
    else p.isi.append(h('div', 'tabel-gulir', h('table', { class: 'tabel', 'aria-label': 'Assets' },
      h('thead', '', h('tr', '', ['Asset', 'Creator', 'License', 'Episode', 'Source', 'Notes'].map(k => h('th', { scope: 'col' }, k)))),
      h('tbody', '', aset.map(a => h('tr', '',
        h('td', '', h('b', '', a.judul || '—')),
        h('td', '', a.kreator || h('span', 'redup', '—')),
        h('td', '', a.lisensi ? pil(a.lisensi, /cc0|public domain/i.test(a.lisensi) ? 'hijau' : 'abu', false) : pil('Missing', 'amber')),
        h('td', 'sel-judul', h('a', { class: 'ep-id', href: '#/production/' + a.ep.id }, a.ep.id), h('span', '', a.ep.judul)),
        h('td', '', /^https?:\/\//i.test(a.link || '') ? h('a', { class: 'tautan-luar', href: a.link, target: '_blank', rel: 'noopener noreferrer', 'data-tip': a.link }, namaHost(a.link), ikon('external', 13)) : h('span', 'redup', a.link || '—')),
        h('td', 'redup', a.catatan || '')))))))
    isi.append(p.akar)
  }

  muat()
  ctx.dengar('studio', () => { if (bagian() === 'ideas') gambar() })
  return { rute(baru) { const lama = bagian() + (r.kueri.get('v') ?? ''); r = baru; if (bagian() + (r.kueri.get('v') ?? '') !== lama) gambar() } }
}
