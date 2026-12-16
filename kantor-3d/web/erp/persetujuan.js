// Kartu persetujuan yang menunggu Pak Ricko (dipakai Home dan detail episode di Production):
// episode, gerbang, versi, berkas lampiran (dibuka di penampil), dokumen untuk dibaca, catatan,
// lalu Approve / Request changes / Reject (Reject hanya untuk gerbang topik, dengan konfirmasi).
import { h, ikon, pil, lalu, kabar, tombol, namaBerkas, memuat } from './ui.js'
import { api, segarkanStudio, namaOrang, urlBerkas } from './data.js'
import { bukaBerkas, ikonBerkas, markdown } from './penampil.js'
import { pilFormat, labelPilar } from './bersama.js'

export const GERBANG = { topik: 'Topic', storyboard: 'Storyboard', final: 'Final cut' }
export const KEPUTUSAN = { setuju: ['Approved', 'hijau'], revisi: ['Changes requested', 'amber'], tolak: ['Rejected', 'merah'], menunggu: ['Waiting on you', 'aksen'] }
// dokumen yang paling berguna dibaca sebelum memutuskan tiap gerbang
const BACAAN = { topik: ['brief.md', 'facts.md'], storyboard: ['storyboard.md', 'script.md'], final: ['review.md', 'script.md'] }

const draf = new Map()     // catatan per id persetujuan: tidak hilang saat kartu digambar ulang
const sibuk = new Set()
const terbuka = new Set()  // kartu terlipat yang sedang dibuka: tetap terbuka saat digambar ulang

/** dokumen = daftar dokumen episode dari /api/konten (boleh kosong). lipat: hanya judul, isi dibuka dengan klik (Home). */
export function kartuPersetujuan(p, dokumen = [], { lipat = false } = {}) {
  const label = `${p.episode} ${GERBANG[p.gerbang] ?? p.gerbang} ${p.versi}`
  const kartu = lipat ? h('details', { class: 'setuju-kartu lipat', 'aria-label': label }) : h('article', { class: 'setuju-kartu', 'aria-label': label })
  const isi = lipat ? h('div', 'setuju-isi') : kartu
  if (lipat) {
    kartu.open = terbuka.has(p.id)
    kartu.addEventListener('toggle', () => kartu.open ? terbuka.add(p.id) : terbuka.delete(p.id))
  }
  kartu.append(h(lipat ? 'summary' : 'div', 'setuju-atas',
    h('a', { class: 'ep-id', href: '#/production/' + p.episode }, p.episode),
    h('b', 'setuju-judul', p.judul),
    pilFormat(p.format),
    pil(GERBANG[p.gerbang] ?? p.gerbang, 'aksen'),
    h('span', 'versi', p.versi),
    h('span', 'setuju-waktu', lalu(p.diminta))))
  if (lipat) kartu.append(isi)
  const pilarTeks = labelPilar(p.pilar)
  isi.append(h('div', 'setuju-meta', `Requested by ${namaOrang(p.diminta_oleh)}${pilarTeks ? ' · ' + pilarTeks : ''}`, p.catatan && h('q', '', p.catatan)))

  const ringkas = dokumen.find(d => d.nama === `ringkas-${p.gerbang}-${p.versi}.md`)
  if (ringkas) isi.append(kartuRingkas(ringkas))

  const bacaan = (BACAAN[p.gerbang] ?? []).map(n => dokumen.find(d => d.nama === n)).filter(Boolean)
  if (p.file || bacaan.length) {
    const berkas = h('div', 'setuju-berkas')
    // dengan kartu keputusan, dokumen lengkap hanya rujukan tim: tampil kecil di belakang label
    if (ringkas) berkas.append(h('span', 'setuju-label', 'Team documents'))
    if (p.file) berkas.append(tombol('Open ' + namaBerkas(p.file), { ikon: ikonBerkas(p.file), kelas: 'kecil', onclick: () => bukaBerkas(p.file, `${p.episode} ${GERBANG[p.gerbang]} ${p.versi}`), tip: p.file }))
    for (const d of bacaan) berkas.append(tombol(d.nama, { ikon: 'file', kelas: 'kecil hantu', onclick: () => bukaBerkas(d.path, `${p.episode} · ${d.nama}`), tip: 'Read ' + d.nama }))
    isi.append(berkas)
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
  isi.append(h('div', 'setuju-bawah', catatan, aksi))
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

// Kartu keputusan (ringkas-<gerbang>-vNN.md) dibaca langsung di kartu, plus papan cerita
// ringkas-<gerbang>-vNN.png kalau ada. Teks disimpan per path+waktu ubah supaya siaran SSE
// yang menggambar ulang kartu tidak mengambil ulang berkas.
const simpanRingkas = new Map()
function kartuRingkas(d) {
  const kunci = d.path + '|' + d.diubah
  if (!simpanRingkas.has(kunci)) simpanRingkas.set(kunci, fetch(urlBerkas(d.path)).then(r => r.ok ? r.text() : Promise.reject(new Error(r.status))))
  const wadah = h('div', 'setuju-ringkas', memuat(3))
  simpanRingkas.get(kunci).then(teks => {
    wadah.textContent = ''
    const papan = h('img', { class: 'setuju-papan', src: urlBerkas(d.path.replace(/\.md$/i, '.png')), alt: 'Storyboard strip, numbered like the list below', loading: 'lazy' })
    papan.onerror = () => papan.remove()
    papan.onclick = () => bukaBerkas(d.path.replace(/\.md$/i, '.png'), 'Storyboard strip')
    wadah.append(papan, markdown(teks))
  }, () => { simpanRingkas.delete(kunci); wadah.replaceWith(h('div', 'setuju-meta', 'Decision card could not be loaded. Open it from Team documents.')) })
  return wadah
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
