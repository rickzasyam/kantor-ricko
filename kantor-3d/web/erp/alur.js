// Diagram alur hidup di Home: satu lajur per karyawan, satu kolom per tahap, tiga gerbang oke Pak Ricko
// (belah ketupat) di antara tahap. Tiap episode duduk di kolom tahapnya, di lajur PIC-nya, dan bergeser
// sendiri saat Task Control berubah. Episode batal tidak digambar; yang lolos berjalan sampai Evaluation.
import { h, avatar } from './ui.js'

// gerbang -> tahap tempat episode menunggu keputusan itu
const GERBANG = [['topik', 'Topic', 'ide'], ['storyboard', 'Storyboard', 'storyboard'], ['final', 'Final cut', 'qc']]
const SETELAH = Object.fromEntries(GERBANG.map(([g, label, tahap]) => [tahap, { g, label }]))

/** s = toko.studio, staf = [{id, nama, jabatan}], minta = persetujuan menunggu. */
export function diagramAlur(s, staf, minta) {
  const tahap = s.tahap.filter(t => t.id !== 'batal')
  const aktif = s.episode.filter(e => e.tahap !== 'batal')
  const tunggu = new Map(minta.map(p => [p.episode, p]))
  const lajur = [...staf]
  if (aktif.some(e => !staf.some(k => k.id === e.pic))) lajur.push({ id: '', nama: 'Unassigned', jabatan: 'no PIC yet' })

  // kolom grid: lajur | tahap (+ gerbang sesudah tahap tertentu)
  const kolom = tahap.flatMap(t => SETELAH[t.id] ? [{ tahap: t }, { gerbang: SETELAH[t.id] }] : [{ tahap: t }])
  const grid = h('div', { class: 'alur', role: 'group', 'aria-label': 'Episodes by stage and owner', style: `grid-template-columns: 124px ${kolom.map(k => k.gerbang ? '22px' : 'minmax(72px, 1fr)').join(' ')}` })

  grid.append(h('div', { class: 'alur-kepala alur-sudut' }))
  for (const k of kolom) {
    if (k.tahap) { grid.append(h('div', { class: 'alur-kepala' }, k.tahap.label)); continue }
    const n = minta.filter(p => p.gerbang === k.gerbang.g).length
    const label = `${k.gerbang.label} approval${n ? `: ${n} waiting on you` : ''}`
    const wajik = h('button', { type: 'button', class: 'alur-wajik' + (n ? ' menyala' : ''), 'aria-label': label, 'data-tip': label }, n ? h('b', '', String(n)) : '')
    wajik.onclick = () => document.getElementById('perlu-kamu')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    grid.append(h('div', { class: 'alur-kepala alur-gerbang' }, wajik))
  }

  lajur.forEach((k, i) => {
    const milik = aktif.filter(e => k.id ? e.pic === k.id : !staf.some(x => x.id === e.pic))
    const kelas = 'alur-sel' + (i % 2 ? ' selang' : '')
    grid.append(h('div', { class: kelas + ' alur-orang' }, avatar(k.id || 'kosong', k.nama, 24),
      h('div', 'alur-nama', h('b', '', k.nama), h('span', '', k.jabatan ?? ''))))
    for (const c of kolom) {
      if (c.gerbang) { grid.append(h('div', { class: kelas + ' alur-garis' })); continue }
      grid.append(h('div', { class: kelas }, milik.filter(e => e.tahap === c.tahap.id).map(e => {
        const p = tunggu.get(e.id)
        const tip = `${e.id} ${e.judul}${e.versi ? ' · ' + e.versi : ''}${p ? ' · waiting on your ' + p.gerbang + ' approval' : ''}`
        return h('a', { class: 'alur-ep' + (p ? ' tunggu' : ''), href: '#/production/' + e.id, 'data-tip': tip, 'aria-label': tip },
          h('b', '', e.id.replace('UNL-', '')), h('span', '', e.judul))
      })))
    }
  })
  return h('div', 'alur-gulir', grid)
}
