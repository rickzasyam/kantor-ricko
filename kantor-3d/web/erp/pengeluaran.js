// Halaman Expenses: uang yang keluar (top up, langganan; dicatat Kokom) dan token API yang terpakai
// (narasi Gemini dicatat otomatis oleh produksi/suara.mjs), dari tabel biaya + tarif di Task Control.
// Rupiah pemakaian = perkiraan dari tarif model; tanpa tarif hanya jumlah tokennya yang diketahui.
import { h, panel, kosong, galat, memuat, angka, ringkas, tanggal, pil } from './ui.js'
import { toko, segarkanStudio, namaOrang } from './data.js'

export const rupiah = n => n == null ? '–' : 'Rp ' + n.toLocaleString('en-US', { maximumFractionDigits: n > 0 && n < 10 ? 1 : 0 })
const token = b => b.token_masuk == null && b.token_keluar == null ? null : (b.token_masuk ?? 0) + (b.token_keluar ?? 0)
const awalBulan = () => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1).getTime() }
const total = (baris, jenis) => baris.filter(b => b.jenis === jenis).reduce((a, b) => a + (b.nilai ?? 0), 0)

/** Angka bulan berjalan untuk Home dan halaman ini. */
export function biayaBulanIni(s) {
  const bulan = (s?.biaya ?? []).filter(b => Date.parse(b.waktu) >= awalBulan())
  return { bayar: total(bulan, 'bayar'), pakai: total(bulan, 'pakai'), token: bulan.reduce((a, b) => a + (token(b) ?? 0), 0), baris: bulan }
}

const sel = (label, nilai, kaki) => h('div', 'kpi-sel', h('span', 'kpi-label', label), h('b', 'kpi-nilai', nilai), h('span', 'kpi-kaki', kaki))
const kepala = kolom => h('thead', '', h('tr', '', kolom.map(([t, angkaKah]) => h('th', { scope: 'col', class: angkaKah ? 'angka' : '' }, t))))
const nilaiBiaya = b => b.nilai == null ? h('span', { class: 'redup', 'data-tip': 'No rate for this model yet' }, 'no rate') : (b.perkiraan ? '≈ ' : '') + rupiah(b.nilai)

export function pasang(wadah, _rute, ctx) {
  const akar = h('div', 'halaman-isi pengeluaran')
  wadah.append(akar)

  function gambar() {
    akar.textContent = ''
    const s = toko.studio
    if (!s) { akar.append(toko.studioGalat ? galat(toko.studioGalat, segarkanStudio) : memuat(6)); return }
    const semua = s.biaya ?? [], bulan = biayaBulanIni(s)
    ctx.subjudul('Money paid out and API usage. Kokom records payments; voice-over tokens are logged automatically.')
    akar.append(h('section', { class: 'kpi', 'aria-label': 'This month' },
      sel('Paid this month', rupiah(bulan.bayar), 'Top-ups, subscriptions, bills'),
      sel('API usage this month', '≈ ' + rupiah(bulan.pakai), 'Estimated from token rates'),
      sel('Tokens this month', ringkas(bulan.token), angka(bulan.token) + ' tokens'),
      sel('Paid all time', rupiah(total(semua, 'bayar')), `${semua.filter(b => b.jenis === 'bayar').length} payments`)))

    if (!semua.length) {
      akar.append(h('section', 'panel', h('div', 'panel-isi', kosong('No expenses yet',
        'Tell Kokom on Discord when you pay for something (Gemini top-up, Claude subscription). Token usage from voice-overs appears here by itself.', { ikon: 'expenses' }))))
      return
    }
    const tanpaTarif = [...new Set(semua.filter(b => b.nilai == null).map(b => b.model || b.layanan))]
    if (tanpaTarif.length) akar.append(h('p', 'catatan-kaki', `No rate yet for ${tanpaTarif.join(', ')}: Rupiah for that usage is unknown until Kokom adds the price per million tokens.`))

    // --- per layanan ---
    const layanan = [...new Set(semua.map(b => b.layanan))].sort()
    const pl = panel('By service', { id: 'by-layanan' })
    pl.isi.append(h('div', 'tabel-gulir', h('table', 'tabel',
      kepala([['Service'], ['Paid this month', 1], ['Usage this month', 1], ['Tokens this month', 1], ['Paid all time', 1]]),
      h('tbody', '', layanan.map(l => {
        const b = bulan.baris.filter(x => x.layanan === l)
        return h('tr', '', h('th', { scope: 'row' }, l), h('td', 'angka', rupiah(total(b, 'bayar'))), h('td', 'angka', '≈ ' + rupiah(total(b, 'pakai'))),
          h('td', 'angka', angka(b.reduce((a, x) => a + (token(x) ?? 0), 0))), h('td', 'angka', rupiah(total(semua.filter(x => x.layanan === l), 'bayar'))))
      })))))
    akar.append(pl.akar)

    // --- per episode: biaya produksi satu video ---
    const ep = [...new Set(semua.filter(b => b.episode).map(b => b.episode))]
    if (ep.length) {
      const pe = panel('Cost per episode', { id: 'by-episode', hitung: ep.length })
      pe.isi.append(h('div', 'tabel-gulir', h('table', 'tabel',
        kepala([['Episode'], ['Tokens', 1], ['Cost', 1]]),
        h('tbody', '', ep.map(id => {
          const b = semua.filter(x => x.episode === id), e = s.episode.find(x => x.id === id)
          return h('tr', '', h('th', { scope: 'row' }, h('a', { class: 'ep-id', href: '#/production/' + id }, e?.nomor ? `#${e.nomor} · ${id}` : id), ' ', h('span', 'sel-judul', e?.judul ?? '')),
            h('td', 'angka', angka(b.reduce((a, x) => a + (token(x) ?? 0), 0))), h('td', 'angka', '≈ ' + rupiah(b.reduce((a, x) => a + (x.nilai ?? 0), 0))))
        })))))
      akar.append(pe.akar)
    }

    // --- semua baris ---
    const pb = panel('All entries', { id: 'semua-biaya', hitung: semua.length })
    pb.isi.append(h('div', 'tabel-gulir', h('table', 'tabel',
      kepala([['Date'], ['Type'], ['Service'], ['Episode'], ['Tokens', 1], ['Amount', 1], ['Note'], ['By']]),
      h('tbody', '', semua.slice(0, 200).map(b => h('tr', '',
        h('td', 'redup', tanggal(b.waktu)), h('td', '', b.jenis === 'bayar' ? pil('Paid', 'aksen') : pil('Usage', 'abu')), h('td', '', b.layanan),
        h('td', '', b.episode ? h('a', { class: 'ep-id', href: '#/production/' + b.episode }, b.episode) : '–'),
        h('td', 'angka', angka(token(b))), h('td', 'angka', nilaiBiaya(b)), h('td', '', b.keterangan || b.model || ''), h('td', 'redup', namaOrang(b.oleh))))))))
    akar.append(pb.akar)

    // --- tarif ---
    const pt = panel('Token rates', { id: 'tarif' })
    pt.isi.append((s.tarif ?? []).length
      ? h('div', 'tabel-gulir', h('table', 'tabel', kepala([['Model'], ['Input, per 1M tokens', 1], ['Output, per 1M tokens', 1], ['Updated']]),
        h('tbody', '', s.tarif.map(t => h('tr', '', h('th', { scope: 'row' }, t.model), h('td', 'angka', rupiah(t.masuk)), h('td', 'angka', rupiah(t.keluar)), h('td', 'redup', tanggal(t.diubah)))))))
      : kosong('No rates yet', 'Kokom adds the price per million tokens for each model, so usage can be shown in Rupiah.', { ikon: 'info' }))
    akar.append(pt.akar)
  }

  ctx.dengar('studio', gambar)
  gambar()
}
