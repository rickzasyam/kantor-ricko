// Diagram alur + status tim hidup di Home: satu lajur per karyawan (avatar, status Working/Idle,
// kegiatan saat ini, tautan ke profil Team), satu kolom per tahap, tiga gerbang oke Pak Ricko
// (belah ketupat) di antara tahap. Episode batal tidak digambar; yang lolos berjalan sampai Evaluation.
import { h, avatar, pil } from './ui.js'
import { statusOrang } from './bersama.js'

// gerbang -> tahap tempat episode menunggu keputusan itu
const GERBANG = [['topik', 'Topic', 'ide'], ['storyboard', 'Storyboard', 'storyboard'], ['final', 'Final cut', 'qc']]
const SETELAH = Object.fromEntries(GERBANG.map(([g, label, tahap]) => [tahap, { g, label }]))

function dataHidup(k, hidup) {
  return (hidup ?? []).find(x => x.id === k.id) ?? { ...k, hadir: false, status: 'off', kegiatan: '' }
}

function perbaruiSelOrang(sel, k, hidup) {
  const [kode, label, nada, kegiatan] = statusOrang(dataHidup(k, hidup))
  sel.dataset.status = kode
  sel.dataset.tip = `${k.nama}${k.jabatan ? ' · ' + k.jabatan : ''} — ${label}${kegiatan ? ': ' + kegiatan : ''}`
  const slot = sel.querySelector('.alur-status-slot')
  if (slot) { slot.textContent = ''; slot.append(pil(label, nada)) }
  const sub = sel.querySelector('.alur-kegiatan')
  if (sub) {
    const aktif = kode === 'working' || kode === 'approval' || kode === 'waiting'
    sub.textContent = kegiatan || k.jabatan || '—'
    sub.className = 'alur-kegiatan' + (aktif && kegiatan ? ' aktif' : '')
  }
}

/** Ringkasan singkat status tim untuk kepala panel Team & Pipeline (mis. "2 working · 4 idle"). */
export function ringkasStatusTim(staf, hidup) {
  if (!staf?.length || !hidup?.length) return ''
  const hitung = { approval: 0, working: 0, sleeping: 0, idle: 0, off: 0 }
  for (const k of staf) {
    const [kode] = statusOrang(dataHidup(k, hidup))
    if (kode === 'approval' || kode === 'waiting') hitung.approval++
    else if (kode === 'working') hitung.working++
    else if (kode === 'sleeping') hitung.sleeping++
    else if (kode === 'idle') hitung.idle++
    else hitung.off++
  }
  const bagian = []
  if (hitung.approval) bagian.push(`${hitung.approval} waiting`)
  if (hitung.working) bagian.push(`${hitung.working} working`)
  if (hitung.sleeping) bagian.push(`${hitung.sleeping} asleep`)
  if (hitung.idle) bagian.push(`${hitung.idle} idle`)
  if (hitung.off && !bagian.length) return 'All off duty'
  if (hitung.off) bagian.push(`${hitung.off} off`)
  return bagian.join(' · ')
}

/** Perbarui status & kegiatan tiap karyawan di diagram tanpa menggambar ulang kartu episode. */
export function segarkanStatusAlur(wadah, hidup) {
  for (const sel of wadah.querySelectorAll('[data-orang-id]')) {
    perbaruiSelOrang(sel, { id: sel.dataset.orangId, nama: sel.dataset.nama, jabatan: sel.dataset.jabatan }, hidup)
  }
}

/** s = toko.studio, staf = [{id, nama, jabatan}], minta = persetujuan menunggu, hidup = toko.keadaan.karyawan. */
export function diagramAlur(s, staf, minta, hidup = []) {
  const tahap = s.tahap.filter(t => t.id !== 'batal')
  const aktif = s.episode.filter(e => e.tahap !== 'batal')
  const tunggu = new Map(minta.map(p => [p.episode, p]))
  const lajur = [...staf]
  if (aktif.some(e => !staf.some(k => k.id === e.pic))) lajur.push({ id: '', nama: 'Unassigned', jabatan: 'no PIC yet' })

  // kolom grid: lajur karyawan + status | tahap (+ gerbang sesudah tahap tertentu)
  const kolom = tahap.flatMap(t => SETELAH[t.id] ? [{ tahap: t }, { gerbang: SETELAH[t.id] }] : [{ tahap: t }])
  const grid = h('div', {
    class: 'alur',
    role: 'group',
    'aria-label': 'Team status and episodes by stage',
    style: `grid-template-columns: 228px ${kolom.map(k => k.gerbang ? '22px' : 'minmax(74px, 1fr)').join(' ')}`,
  })

  grid.append(h('div', { class: 'alur-kepala alur-sudut' }, 'Team'))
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
    if (k.id) {
      const sel = h('a', {
        class: kelas + ' alur-orang',
        href: '#/team/' + k.id,
        data: { orangId: k.id, nama: k.nama, jabatan: k.jabatan ?? '' },
      },
        avatar(k.id, k.nama, 28),
        h('div', 'alur-nama',
          h('div', 'alur-orang-atas', h('b', '', k.nama), h('span', 'alur-status-slot')),
          h('span', 'alur-kegiatan')))
      perbaruiSelOrang(sel, k, hidup)
      grid.append(sel)
    } else {
      grid.append(h('div', { class: kelas + ' alur-orang' },
        avatar('kosong', k.nama, 28),
        h('div', 'alur-nama', h('b', '', k.nama), h('span', 'alur-kegiatan', k.jabatan ?? ''))))
    }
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
