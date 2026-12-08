// Lapisan HTML di atas adegan 3D (halaman Office): label nama + status di atas kepala dan gelembung
// interkom. Juga teks status karyawan (dipakai halaman ERP juga) dan pemeriksa kuota habis.
// Semua teks antarmuka berbahasa Inggris (permintaan Pak Ricko); isi obrolan karyawan apa adanya.
import { TEMPAT } from './denah.js'

const TEKS_TEMPAT = { matcha: 'Matcha break', onsen: 'Soaking in the onsen', game: 'Gaming at the kotatsu', arcade: 'At the arcade', biliar: 'Playing pool', foosball: 'Playing foosball', lari: 'On the treadmill', tinju: 'Boxing', meditasi: 'Meditating', teh: 'Tea break', santai: 'Relaxing', taman: 'In the garden' }
const TINGGI_LABEL = { duduk: 1.55, ketik: 1.55, lesehan: 1.2, meditasi: 1.2, rendam: 0.85, tidur: 0.95 }

/** Jendela kuota yang sudah habis dan belum reset (atau null). */
export function kuotaHabis(k) {
  let habis = null
  for (const w of [k?.limaJam, k?.mingguan]) if (w && w.persen >= 99.5 && w.reset && w.reset * 1000 > Date.now() && (!habis || w.reset > habis.reset)) habis = w
  return habis
}

/**
 * [kode, teks] status seorang karyawan. kode: off | approval | waiting | working | sleeping | idle.
 * k = data server, o = orang di simulasi (boleh kosong: teks santai jadi "Idle"), daftar = semua karyawan.
 */
export function statusKaryawan(k, o, daftar = []) {
  const nama = id => daftar.find(x => x.id === id)?.nama ?? id
  if (!k?.hadir) return ['off', 'Off duty']
  if (k.status === 'approval') return ['approval', 'Needs approval']
  if (k.status === 'waiting') return ['waiting', 'Waiting for input']
  if (k.status === 'working') return ['working', k.kegiatan || 'Working']
  const kunci = o?.niat?.kunci ?? ''
  if (o?.bicara?.tampil) return ['idle', 'Talking to ' + nama(o.bicara.ke)]
  if (kunci === 'tidur') return ['sleeping', o.tiba ? 'Sleeping' : 'Heading to bed']
  if (kunci.startsWith('rapat')) return ['idle', 'In a meeting']
  if (kunci.startsWith('tempat') && o.tiba) return ['idle', TEKS_TEMPAT[TEMPAT[+kunci.slice(6)].jenis] ?? 'Idle']
  return ['idle', 'Idle']
}

const el = (tag, kelas, teks) => { const e = document.createElement(tag); if (kelas) e.className = kelas; if (teks !== undefined) e.textContent = teks; return e }

export function buatAntarmuka({ dunia, sim }) {
  let keadaan = { karyawan: [], kuota: null, rapat: null }
  const label = new Map(), gelembung = new Map()
  const lapis = document.getElementById('lapis')
  const nama = id => keadaan.karyawan.find(k => k.id === id)?.nama ?? id

  function gambarLabel() {
    const ada = new Set()
    for (const o of sim.orang.values()) {
      const k = keadaan.karyawan.find(x => x.id === o.id)
      if (!k) continue
      ada.add(o.id)
      let l = label.get(o.id)
      if (!l) { l = el('div', 'label'); l.append(el('b', '', k.nama), el('span')); lapis.append(l); label.set(o.id, l) }
      const [kode, teks] = statusKaryawan(k, o, keadaan.karyawan)
      if (l.dataset.status !== kode) l.dataset.status = kode
      if (l.children[1].textContent !== teks) l.children[1].textContent = teks
      const tidur = kode === 'sleeping' && o.tiba
      if (tidur !== !!l.querySelector('.zzz')) tidur ? l.append(el('i', 'zzz', 'z')) : l.querySelector('.zzz').remove()
      const p = dunia.proyeksi(o.x, TINGGI_LABEL[o.pose] ?? 1.68, o.pose === 'tidur' ? o.z - 1.1 : o.z)
      l.style.display = p ? '' : 'none'
      if (p) l.style.transform = `translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px) translate(-50%,-100%)`

      let g = gelembung.get(o.id)
      if (o.bicara?.tampil && p) {
        if (!g || g.pesan !== o.bicara) {
          g?.remove()
          g = el('div', 'gelembung'); g.pesan = o.bicara
          g.append(el('small', '', `${k.nama} → ${nama(o.bicara.ke)}`), document.createTextNode(o.bicara.teks))
          lapis.append(g); gelembung.set(o.id, g)
        }
        const setengah = g.offsetWidth / 2 + 6
        const x = Math.max(setengah, Math.min(lapis.clientWidth - setengah, p.x)), y = Math.max(g.offsetHeight + 6, p.y - l.offsetHeight - 12)
        g.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%)`
        g.style.opacity = o.bicara.sisa < 0.4 ? '0.4' : '1'
      } else if (g) { g.remove(); gelembung.delete(o.id) }
    }
    for (const [id, l] of label) if (!ada.has(id)) { l.remove(); label.delete(id); gelembung.get(id)?.remove(); gelembung.delete(id) }
  }

  return {
    terima(k) { keadaan = k },
    bingkai: gambarLabel,
    /** Tampilkan / sembunyikan label nama (gelembung interkom tetap tampil). */
    label(ya) { lapis.classList.toggle('tanpa-label', !ya) },
  }
}
