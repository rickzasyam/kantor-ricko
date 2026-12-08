// Kartu persetujuan yang menunggu Pak Ricko (dipakai Home dan detail episode di Production):
// episode, gerbang, versi, berkas lampiran (dibuka di penampil), dokumen untuk dibaca, catatan,
// lalu Approve / Request changes / Reject (Reject hanya untuk gerbang topik, dengan konfirmasi).
import { h, ikon, pil, lalu, kabar, tombol, namaBerkas } from './ui.js'
import { api, segarkanStudio, namaOrang } from './data.js'
import { bukaBerkas, ikonBerkas } from './penampil.js'

export const GERBANG = { topik: 'Topic', storyboard: 'Storyboard', final: 'Final cut' }
export const KEPUTUSAN = { setuju: ['Approved', 'hijau'], revisi: ['Changes requested', 'amber'], tolak: ['Rejected', 'merah'], menunggu: ['Waiting on you', 'aksen'] }
// dokumen yang paling berguna dibaca sebelum memutuskan tiap gerbang
const BACAAN = { topik: ['brief.md', 'facts.md'], storyboard: ['storyboard.md', 'script.md'], final: ['review.md', 'script.md'] }

const draf = new Map()     // catatan per id persetujuan: tidak hilang saat kartu digambar ulang
const sibuk = new Set()

/** dokumen = daftar dokumen episode dari /api/konten (boleh kosong). */
export function kartuPersetujuan(p, dokumen = []) {
  const kartu = h('article', { class: 'setuju-kartu', 'aria-label': `${p.episode} ${GERBANG[p.gerbang] ?? p.gerbang} ${p.versi}` })
  kartu.append(h('div', 'setuju-atas',
    h('a', { class: 'ep-id', href: '#/production/' + p.episode }, p.episode),
    h('b', 'setuju-judul', p.judul),
    pil(GERBANG[p.gerbang] ?? p.gerbang, 'aksen'),
    h('span', 'versi', p.versi),
    h('span', 'setuju-waktu', lalu(p.diminta))))
  kartu.append(h('div', 'setuju-meta', `Requested by ${namaOrang(p.diminta_oleh)}`, p.catatan && h('q', '', p.catatan)))

  const bacaan = (BACAAN[p.gerbang] ?? []).map(n => dokumen.find(d => d.nama === n)).filter(Boolean)
  if (p.file || bacaan.length) {
    const berkas = h('div', 'setuju-berkas')
    if (p.file) berkas.append(tombol('Open ' + namaBerkas(p.file), { ikon: ikonBerkas(p.file), kelas: 'kecil', onclick: () => bukaBerkas(p.file, `${p.episode} ${GERBANG[p.gerbang]} ${p.versi}`), tip: p.file }))
    for (const d of bacaan) berkas.append(tombol(d.nama, { ikon: 'file', kelas: 'kecil hantu', onclick: () => bukaBerkas(d.path, `${p.episode} · ${d.nama}`), tip: 'Read ' + d.nama }))
    kartu.append(berkas)
  }

  const catatan = h('input', { type: 'text', class: 'masuk', maxlength: '500', placeholder: 'Note for the team (optional)', 'aria-label': `Note for ${p.episode}`, value: draf.get(p.id) ?? '' })
  catatan.oninput = () => draf.set(p.id, catatan.value)
  const aksi = h('div', 'setuju-aksi')
  const setuju = tombol('Approve', { ikon: 'check', kelas: 'utama', onclick: () => putus('setuju') })
  const revisi = tombol('Request changes', { ikon: 'undo', onclick: () => putus('revisi') })
  aksi.append(setuju, revisi)
  let tolak = null, konfirmasi = 0
  if (p.gerbang === 'topik') {
    // menolak topik membatalkan episode: klik kedua dalam 4 detik untuk memastikan
    tolak = tombol('Reject', { ikon: 'ban', kelas: 'bahaya', onclick: () => {
      if (Date.now() - konfirmasi < 4000) return putus('tolak')
      konfirmasi = Date.now(); tolak.lastChild.textContent = 'Click again to reject'
      setTimeout(() => { if (tolak.isConnected) tolak.lastChild.textContent = 'Reject' }, 4000)
    } })
    aksi.append(tolak)
  }
  kartu.append(h('div', 'setuju-bawah', catatan, aksi))
  const semua = [setuju, revisi, tolak, catatan].filter(Boolean)
  const kunci = ya => semua.forEach(b => { b.disabled = ya })
  kunci(sibuk.has(p.id))

  function putus(keputusan) {
    sibuk.add(p.id); kunci(true); kartu.setAttribute('aria-busy', 'true')
    api('studio/putus', { episode: p.episode, gerbang: p.gerbang, versi: p.versi, keputusan, catatan: catatan.value.trim() })
      .then(() => { draf.delete(p.id); kabar(`${KEPUTUSAN[keputusan][0]}: ${p.episode} ${GERBANG[p.gerbang]} ${p.versi}`) })
      .catch(e => { kabar(e.message, 'gagal'); kunci(false); kartu.removeAttribute('aria-busy') })
      .finally(() => { sibuk.delete(p.id); segarkanStudio() })
  }
  return kartu
}

/** Satu baris riwayat keputusan. */
export function barisKeputusan(p) {
  const [teks, nada] = KEPUTUSAN[p.status] ?? [p.status, 'abu']
  return h('li', 'riwayat-baris',
    h('span', 'riwayat-gerbang', `${GERBANG[p.gerbang] ?? p.gerbang} ${p.versi}`),
    pil(teks, nada),
    h('span', 'riwayat-waktu', lalu(p.diputus || p.diminta)),
    p.catatan_putus && h('q', 'riwayat-catatan', p.catatan_putus))
}
