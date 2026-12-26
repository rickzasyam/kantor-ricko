// Komponen & aturan tampilan yang dipakai beberapa halaman ERP: warna status karyawan/tahap, teks status,
// rincian kuota, aliran aktivitas, dan hitungan jadwal rutin berikutnya.
import { h, ikon, pil, lalu, waktu, kosong, meter, jamMenit, HARI } from './ui.js'
import { toko, namaOrang } from './data.js'
import { kanalTayang } from './angka.js'
import { statusKaryawan, kuotaHabis } from '../antarmuka.js'

export const KANAL = [['tiktok', 'TikTok'], ['instagram', 'Instagram'], ['youtube', 'YouTube'], ['facebook', 'Facebook']]
export const JENIS_POSTING = { utama: 'Episode', cuplikan: 'Clip', fakta: 'Fact', carousel: 'Carousel' }
export const STATUS_TAYANG = { belum: ['Not yet', 'mati'], periksa: ['Unconfirmed', 'amber'], dijadwalkan: ['Scheduled', 'biru'], tayang: ['Live', 'hijau'], gagal: ['Failed', 'merah'] }

// 5 kategori format konten Unlayer + pilar topik (ditampilkan di Home, Content, dan Production)
export const FORMAT_EPISODE = {
  'how-it-works': ['How It Works', 'biru'],
  'what-if': ['What If', 'amber'],
  'hidden-facts': ['Hidden Facts', 'hijau'],
  'extreme-comparison': ['Extreme Comparison', 'merah'],
  'deep-dive': ['Deep Dive', 'aksen'],
}
export const PILAR_TOPIK = {
  'benda-harian': 'Everyday objects',
  'otomotif-mesin': 'Automotive & machines',
  'sains-alam': 'Science & nature',
  'sejarah-dunia': 'History & world',
  'berita-viral': 'Trending news',
  lainnya: 'Other',
}
export function pilFormat(format) {
  if (!format) return null
  const [label, nada] = FORMAT_EPISODE[format] ?? [format, 'abu']
  return pil(label, nada, false)
}
export const labelPilar = pilar => PILAR_TOPIK[pilar] ?? (pilar || '')

export const NADA_STATUS = { working: ['Working', 'hijau'], approval: ['Needs approval', 'amber'], waiting: ['Waiting', 'amber'], idle: ['Idle', 'abu'], sleeping: ['Asleep', 'biru'], off: ['Off duty', 'mati'] }
export const NADA_TAHAP = { ide: 'abu', riset: 'biru', naskah: 'biru', storyboard: 'biru', produksi: 'biru', qc: 'biru', siap: 'hijau', tayang: 'hijau', evaluasi: 'abu', batal: 'merah' }
export const labelTahap = id => toko.studio?.tahap.find(t => t.id === id)?.label ?? id
/** "3 of 4 live": Published berarti sudah tayang di minimal satu kanal, belum tentu semuanya. */
export const teksCakupan = id => `${kanalTayang(toko.studio.tayang, id)} of ${KANAL.length} live`
export const pilTahap = e => [pil(labelTahap(e.tahap), NADA_TAHAP[e.tahap]), ['tayang', 'evaluasi'].includes(e.tahap) && h('small', 'redup cakupan', teksCakupan(e.id))]
/** Keterangan satu baris tayang: waktunya, atau catatannya kalau belum ada waktu. */
export const ketTayang = t => t?.waktu ? waktu(t.waktu) : t?.status === 'periksa' ? 'Sent ' + waktu(t.diunggah) : t?.catatan || ''

/** Status karyawan: [kode, teks pil, nada, teks kegiatan (boleh kosong)]. */
export function statusOrang(k) {
  const [kode, teks] = statusKaryawan(k, toko.kantor?.sim.orang.get(k.id), toko.keadaan.karyawan)
  const [label, nada] = NADA_STATUS[kode] ?? [kode, 'abu']
  return [kode, label, nada, teks !== label && teks !== 'Idle' && teks !== 'Off duty' ? teks : '']
}

/** Rincian kuota (Home, Office): dua meter + waktu reset + peringatan kuota habis. */
export function kuotaRinci(k) {
  if (!k || (!k.limaJam && !k.mingguan)) return kosong('Quota not reported yet', 'It appears after an employee finishes a turn.', { ikon: 'jam' })
  const akar = h('div', 'kuota-rinci')
  const habis = kuotaHabis(k)
  if (habis) akar.append(h('div', 'catatan-amber', ikon('awas', 15), `Out of quota. Staff sleep in the Mess until ${waktu(habis.reset * 1000)}.`))
  for (const [judul, w] of [['5-hour window', k.limaJam], ['Weekly', k.mingguan]]) {
    if (!w) continue
    const lewat = w.reset && w.reset * 1000 < Date.now(), p = lewat ? 0 : Math.max(0, Math.min(100, w.persen))
    akar.append(h('div', 'kuota-item',
      h('div', 'kuota-label', h('span', '', judul), h('b', '', Math.round(p) + '% used')),
      meter(p, { label: `${judul} quota used`, nada: p >= 85 ? 'merah' : p >= 60 ? 'amber' : '' }),
      h('div', 'redup kecil', lewat ? 'Already reset' : 'Resets ' + waktu(w.reset * 1000))))
  }
  akar.append(h('div', 'redup kecil', `${k.akun || 'Claude'} · updated ${lalu(k.waktu)}`))
  return akar
}


export function teksKapan(t) {
  const kini = new Date(), besok = new Date(kini.getFullYear(), kini.getMonth(), kini.getDate() + 1)
  if (t.toDateString() === kini.toDateString()) return 'Today ' + jamMenit(t)
  if (t.toDateString() === besok.toDateString()) return 'Tomorrow ' + jamMenit(t)
  return waktu(t)
}

/** Daftar aktivitas gaya "event stream": jam, pelaku, pesan, episode. */
export function daftarAktivitas(baris) {
  return h('ol', 'aliran', baris.map(b => h('li', { class: 'aliran-baris jenis-' + b.jenis },
    h('time', { datetime: new Date(b.t).toISOString(), 'data-tip': new Date(b.t).toLocaleString('en-GB') }, waktu(b.t)),
    h('i', { class: 'aliran-titik', 'aria-hidden': 'true' }),
    h('div', 'aliran-isi',
      h('div', 'aliran-siapa', h('b', '', namaOrang(b.oleh)), b.ke && h('span', '', ' to ' + namaOrang(b.ke)), b.jenis === 'interkom' && h('span', 'aliran-jenis', 'Intercom')),
      h('p', '', b.teks)),
    b.ep ? h('a', { class: 'ep-id', href: '#/production/' + b.ep }, b.ep) : h('span'))))
}

/** Waktu jalan berikutnya sebuah jadwal rutin (hari: '1'..'7' = Senin..Minggu, kosong = tiap hari). */
export function berikutnya(j, kini = new Date()) {
  const [jam, menit] = String(j.jam).split(':').map(Number)
  const hari = j.hari ? String(j.hari).split(',').map(Number) : [1, 2, 3, 4, 5, 6, 7]
  for (let d = 0; d < 8; d++) {
    const t = new Date(kini.getFullYear(), kini.getMonth(), kini.getDate() + d, jam, menit)
    if (t > kini && hari.includes(t.getDay() || 7)) return t
  }
  return null
}
/** "Every day 19:07" / "Mon 09:05" / "Mon, Thu 09:05". */
export function teksJadwal(j) {
  const hari = j.hari ? String(j.hari).split(',').map(n => HARI[Number(n) % 7]).join(', ') : 'Every day'
  return `${hari} ${j.jam}`
}
