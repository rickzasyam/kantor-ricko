// Halaman Expenses: biaya API berbayar per episode (keputusan Pak Ricko): token yang terpakai dan Rupiah-nya.
// Narasi Gemini dicatat otomatis oleh produksi/suara.mjs; Rupiah = token x tarif model yang diisi Kokom
// (Rp per 1 juta token). Top up dan langganan sengaja tidak dicatat di sini.
import { h, panel, kosong, galat, memuat, angka, ringkas, tanggal } from './ui.js'
import { toko, segarkanStudio, namaOrang } from './data.js'

export const rupiah = n => n == null ? '–' : 'Rp ' + n.toLocaleString('en-US', { maximumFractionDigits: n > 0 && n < 10 ? 1 : 0 })
export const tokenBaris = b => (b.token_masuk ?? 0) + (b.token_keluar ?? 0)
export const jumlahRp = baris => baris.reduce((a, b) => a + (b.nilai ?? 0), 0)
const jumlahToken = baris => baris.reduce((a, b) => a + tokenBaris(b), 0)
const awalBulan = () => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1).getTime() }

/** Biaya API bulan berjalan, untuk Home dan halaman ini. */
export const biayaBulanIni = s => (s?.biaya ?? []).filter(b => Date.parse(b.waktu) >= awalBulan())

const sel = (label, nilai, kaki) => h('div', 'kpi-sel', h('span', 'kpi-label', label), h('b', 'kpi-nilai', nilai), h('span', 'kpi-kaki', kaki))
const kepala = kolom => h('thead', '', h('tr', '', kolom.map(([t, angkaKah]) => h('th', { scope: 'col', class: angkaKah ? 'angka' : '' }, t))))
const nilaiBiaya = b => b.nilai == null ? h('span', { class: 'redup', 'data-tip': 'No rate for this model yet' }, 'no rate') : (b.perkiraan ? '≈\u00a0' : '') + rupiah(b.nilai)
const judulEpisode = (s, id) => { const e = s.episode.find(x => x.id === id); return [h('a', { class: 'ep-id', href: '#/production/' + id }, e?.nomor ? `#${e.nomor} · ${id}` : id), ' ', h('span', 'sel-judul', e?.judul ?? '')] }

export function pasang(wadah, _rute, ctx) {
  const akar = h('div', 'halaman-isi pengeluaran')
  wadah.append(akar)

  function gambar() {
    akar.textContent = ''
    const s = toko.studio
    if (!s) { akar.append(toko.studioGalat ? galat(toko.studioGalat, segarkanStudio) : memuat(6)); return }
    const semua = s.biaya ?? [], bulan = biayaBulanIni(s)
    const ep = [...new Set(semua.filter(b => b.episode).map(b => b.episode))]
    ctx.subjudul('Paid API usage per episode: tokens used and their cost in Rupiah.')
    akar.append(h('section', { class: 'kpi', 'aria-label': 'Totals' },
      sel('API cost this month', '≈\u00a0' + rupiah(jumlahRp(bulan)), 'Tokens × official rate'),
      sel('Tokens this month', ringkas(jumlahToken(bulan)), angka(jumlahToken(bulan)) + ' tokens'),
      sel('Average per episode', ep.length ? '≈\u00a0' + rupiah(jumlahRp(semua.filter(b => b.episode)) / ep.length) : '–', `${ep.length} episode${ep.length === 1 ? '' : 's'} with API costs`)))

    if (!semua.length) {
      akar.append(h('section', 'panel', h('div', 'panel-isi', kosong('No API costs yet',
        'Each time Ujang makes a voice-over with Gemini, the tokens it used are logged here under that episode.', { ikon: 'expenses' }))))
      return
    }
    const tanpaTarif = [...new Set(semua.filter(b => b.nilai == null).map(b => b.model || b.layanan))]
    if (tanpaTarif.length) akar.append(h('p', 'catatan-kaki', `No rate yet for ${tanpaTarif.join(', ')}: Rupiah stays unknown until Kokom adds its price per million tokens.`))

    // --- per episode: biaya produksi satu video ---
    if (ep.length) {
      const pe = panel('Cost per episode', { id: 'by-episode', hitung: ep.length })
      pe.isi.append(h('div', 'tabel-gulir', h('table', 'tabel', kepala([['Episode'], ['Tokens', 1], ['Cost', 1]]),
        h('tbody', '', ep.map(id => { const b = semua.filter(x => x.episode === id)
          return h('tr', '', h('th', { scope: 'row' }, ...judulEpisode(s, id)), h('td', 'angka', angka(jumlahToken(b))), h('td', 'angka', '≈\u00a0' + rupiah(jumlahRp(b)))) })))))
      akar.append(pe.akar)
    }

    // --- semua baris ---
    const pb = panel('All usage', { id: 'semua-biaya', hitung: semua.length })
    pb.isi.append(h('div', 'tabel-gulir', h('table', 'tabel', kepala([['Date'], ['Episode'], ['Service'], ['Tokens', 1], ['Cost', 1], ['Note'], ['By']]),
      h('tbody', '', semua.slice(0, 200).map(b => h('tr', '',
        h('td', 'redup', tanggal(b.waktu)), h('td', '', b.episode ? h('a', { class: 'ep-id', href: '#/production/' + b.episode }, b.episode) : '–'), h('td', '', b.layanan),
        h('td', 'angka', angka(tokenBaris(b))), h('td', 'angka', nilaiBiaya(b)), h('td', '', b.keterangan || b.model || ''), h('td', 'redup', namaOrang(b.oleh))))))))
    akar.append(pb.akar)

    // --- tarif ---
    const pt = panel('Token rates', { id: 'tarif' })
    pt.isi.append((s.tarif ?? []).length
      ? h('div', 'tabel-gulir', h('table', 'tabel', kepala([['Model'], ['Input, per 1M tokens', 1], ['Output, per 1M tokens', 1], ['Updated']]),
        h('tbody', '', s.tarif.map(t => h('tr', '', h('th', { scope: 'row' }, t.model), h('td', 'angka', rupiah(t.masuk)), h('td', 'angka', rupiah(t.keluar)), h('td', 'redup', tanggal(t.diubah)))))))
      : kosong('No rates yet', 'Kokom adds the official price per million tokens for each model, so usage shows in Rupiah.', { ikon: 'info' }))
    akar.append(pt.akar)
  }

  ctx.dengar('studio', gambar)
  gambar()
}
