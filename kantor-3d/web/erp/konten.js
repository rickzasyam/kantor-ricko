// Halaman Content (bank konten): Videos (semua render + pemutar di dalam aplikasi), Ideas (episode di
// tahap ide/batal beserta topiknya), Assets (baris assets.csv semua episode, dengan lisensinya).
// Rute: #/content | #/content/ideas | #/content/assets   (video terpilih: #/content?v=<path>)
import { h, ikon, pil, lalu, tanggal, panel, kosong, memuat, galat, tombol, barisPath, ukuranBerkas, avatar } from './ui.js'
import { toko, ambil, namaOrang } from './data.js'
import { pemutar } from './penampil.js'
import { NADA_TAHAP, labelTahap } from './bersama.js'
import { GERBANG } from './persetujuan.js'

const TAB = [['', 'Videos'], ['ideas', 'Ideas'], ['assets', 'Assets']]
const namaHost = l => { try { return new URL(l).hostname.replace(/^www\./, '') } catch { return l } }

export function pasang(wadah, rute, ctx) {
  const tab = h('nav', { class: 'tab', 'aria-label': 'Content views' })
  const isi = h('div')
  wadah.append(tab, isi)
  let r = rute, data = null, gagal = null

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

  function gambarVideo() {
    const semua = data.episode.flatMap(e => e.render.map(v => ({ ...v, ep: e }))).sort((a, b) => Date.parse(b.diubah) - Date.parse(a.diubah))
    if (!semua.length) {
      const p = panel('Videos')
      p.isi.append(kosong('No renders yet', 'MP4 files saved in an episode\'s renders folder (Drive or media drive) appear here.', { ikon: 'film' }))
      return isi.append(p.akar)
    }
    const dipilih = semua.find(v => v.path === r.kueri.get('v')) ?? semua[0]
    const daftar = panel('Renders', { hitung: semua.length })
    daftar.isi.append(h('div', 'tabel-gulir', h('table', { class: 'tabel', 'aria-label': 'Renders' },
      h('thead', '', h('tr', '', ['File', 'Episode', 'Size', 'Saved'].map((k, i) => h('th', { scope: 'col', class: i === 2 ? 'angka' : '' }, k)))),
      h('tbody', '', semua.map(v => h('tr', { class: 'baris-klik', 'aria-selected': String(v === dipilih), onclick: ev => { if (!ev.target.closest('a')) pilih(v) } },
        h('td', '', h('a', { class: 'berkas-tautan', href: '#/content?v=' + encodeURIComponent(v.path), 'aria-label': 'Play ' + v.nama }, ikon('play', 14), v.nama)),
        h('td', 'sel-judul', h('a', { class: 'ep-id', href: '#/production/' + v.ep.id }, v.ep.id), h('span', '', v.ep.judul)),
        h('td', 'angka', ukuranBerkas(v.ukuran)),
        h('td', { 'data-tip': new Date(v.diubah).toLocaleString('en-GB') }, lalu(v.diubah))))))))
    const putar = h('section', { class: 'panel pemutar-panel', 'aria-label': 'Player' },
      h('div', 'pemutar-bingkai', pemutar(dipilih.path)),
      h('div', 'pemutar-info', h('b', '', dipilih.nama), h('div', 'redup kecil', `${dipilih.ep.id} ${dipilih.ep.judul} · ${labelTahap(dipilih.ep.tahap)} · ${ukuranBerkas(dipilih.ukuran)}`), barisPath(dipilih.path)))
    isi.append(h('div', 'belah ada-detail video-tata', daftar.akar, putar))
  }
  const pilih = v => { location.hash = '#/content?v=' + encodeURIComponent(v.path) }

  function gambarIde() {
    const s = toko.studio
    if (!s) return isi.append(toko.studioGalat ? galat(toko.studioGalat) : memuat(5))
    const ide = s.episode.filter(e => e.tahap === 'ide' || e.tahap === 'batal').sort((a, b) => (a.tahap === 'batal') - (b.tahap === 'batal') || b.dibuat.localeCompare(a.dibuat))
    const p = panel('Ideas', { hitung: ide.filter(e => e.tahap === 'ide').length })
    p.kanan.append(h('span', 'redup kecil', 'New ideas arrive every Monday from Pak Asep'))
    if (!ide.length) p.isi.append(kosong('No ideas waiting', 'Ideas registered in Task Control (stage Idea) collect here until you approve the topic.', { ikon: 'ide' }))
    else p.isi.append(h('div', 'tabel-gulir', h('table', { class: 'tabel', 'aria-label': 'Ideas' },
      h('thead', '', h('tr', '', ['ID', 'Idea', 'Status', 'Owner', 'Added'].map(k => h('th', { scope: 'col' }, k)))),
      h('tbody', '', ide.map(e => {
        const tunggu = s.persetujuan.find(p => p.episode === e.id && p.status === 'menunggu')
        return h('tr', { class: e.tahap === 'batal' ? 'mati' : '' },
          h('td', '', h('a', { class: 'ep-id', href: '#/production/' + e.id }, e.id)),
          h('td', 'sel-judul', h('b', '', e.judul), h('span', '', e.topik || 'No topic written yet')),
          h('td', '', tunggu ? h('a', { href: '#/production/' + e.id }, pil(`${GERBANG[tunggu.gerbang]} waiting on you`, 'aksen')) : pil(labelTahap(e.tahap), NADA_TAHAP[e.tahap])),
          h('td', '', e.pic ? h('span', 'orang', avatar(e.pic, namaOrang(e.pic), 20), namaOrang(e.pic)) : h('span', 'redup', '—')),
          h('td', '', tanggal(e.dibuat)))
      })))))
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
