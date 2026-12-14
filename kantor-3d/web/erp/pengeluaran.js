// Halaman Expenses: uang yang benar-benar dibayar Pak Ricko (top up, langganan, tagihan), dicatat Kokom
// lewat `unlayer.mjs biaya bayar`. Sengaja tanpa perkiraan pemakaian token (permintaan Pak Ricko).
import { h, panel, kosong, galat, memuat, tanggal } from './ui.js'
import { toko, segarkanStudio, namaOrang } from './data.js'

export const rupiah = n => 'Rp\u00a0' + (n ?? 0).toLocaleString('en-US', { maximumFractionDigits: 0 })
const jumlah = baris => baris.reduce((a, b) => a + b.rupiah, 0)
const awalBulan = () => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1).getTime() }

/** Pembayaran bulan berjalan, untuk Home dan halaman ini. */
export const bayarBulanIni = s => (s?.biaya ?? []).filter(b => Date.parse(b.waktu) >= awalBulan())

const sel = (label, nilai, kaki) => h('div', 'kpi-sel', h('span', 'kpi-label', label), h('b', 'kpi-nilai', nilai), h('span', 'kpi-kaki', kaki))
const kepala = kolom => h('thead', '', h('tr', '', kolom.map(([t, angkaKah]) => h('th', { scope: 'col', class: angkaKah ? 'angka' : '' }, t))))
const jamak = (n, kata) => `${n} ${kata}${n === 1 ? '' : 's'}`

export function pasang(wadah, _rute, ctx) {
  const akar = h('div', 'halaman-isi pengeluaran')
  wadah.append(akar)

  function gambar() {
    akar.textContent = ''
    const s = toko.studio
    if (!s) { akar.append(toko.studioGalat ? galat(toko.studioGalat, segarkanStudio) : memuat(6)); return }
    const semua = s.biaya ?? [], bulan = bayarBulanIni(s)
    ctx.subjudul('Money you paid out. Kokom records it when you tell her on Discord.')
    akar.append(h('section', { class: 'kpi', 'aria-label': 'Totals' },
      sel('Paid this month', rupiah(jumlah(bulan)), jamak(bulan.length, 'payment')),
      sel('Paid all time', rupiah(jumlah(semua)), jamak(semua.length, 'payment'))))

    if (!semua.length) {
      akar.append(h('section', 'panel', h('div', 'panel-isi', kosong('No payments yet',
        'Tell Kokom on Discord when you pay for something (Gemini top-up, Claude subscription), with the amount and date.', { ikon: 'expenses' }))))
      return
    }

    const layanan = [...new Set(semua.map(b => b.layanan))].sort()
    const pl = panel('By service', { id: 'by-layanan' })
    pl.isi.append(h('div', 'tabel-gulir', h('table', 'tabel', kepala([['Service'], ['This month', 1], ['All time', 1]]),
      h('tbody', '', layanan.map(l => h('tr', '', h('th', { scope: 'row' }, l),
        h('td', 'angka', rupiah(jumlah(bulan.filter(b => b.layanan === l)))), h('td', 'angka', rupiah(jumlah(semua.filter(b => b.layanan === l))))))))))
    akar.append(pl.akar)

    const pb = panel('All payments', { id: 'semua-biaya', hitung: semua.length })
    pb.isi.append(h('div', 'tabel-gulir', h('table', 'tabel', kepala([['Date'], ['Service'], ['Amount', 1], ['Note'], ['Episode'], ['By']]),
      h('tbody', '', semua.slice(0, 200).map(b => h('tr', '',
        h('td', 'redup', tanggal(b.waktu)), h('td', '', b.layanan), h('td', 'angka', rupiah(b.rupiah)), h('td', '', b.keterangan),
        h('td', '', b.episode ? h('a', { class: 'ep-id', href: '#/production/' + b.episode }, b.episode) : '–'), h('td', 'redup', namaOrang(b.oleh))))))))
    akar.append(pb.akar)
  }

  ctx.dengar('studio', gambar)
  gambar()
}
