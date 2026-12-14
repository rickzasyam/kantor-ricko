// Halaman Analytics: follower akun menuju syarat afiliasi, lalu angka tayangan dari tabel metrik studio
// (angka TERAKHIR per postingan: episode + kanal + jenis).
// Ringkasan, tabel per kanal, dan tabel per episode; batang di dalam tabel = visual sekaligus tabelnya.
// shortcut: server baru menyimpan cuplikan terakhir, jadi belum ada grafik tren; tambah garis waktu saat ada riwayat.
import { h, panel, kosong, galat, memuat, angka, ringkas, lalu, pil } from './ui.js'
import { toko, segarkanStudio } from './data.js'
import { KANAL, JENIS_POSTING as JENIS } from './bersama.js'

const KOLOM = ['tayangan', 'suka', 'komentar', 'bagikan', 'simpan', 'klik', 'komisi', 'follower']
const jumlah = baris => Object.fromEntries(KOLOM.map(k => [k, baris.reduce((s, m) => s + (Number(m[k]) || 0), 0)]))
const interaksi = t => t.suka + t.komentar + t.bagikan + t.simpan
const teksPersen = (a, b) => b ? (a / b * 100).toFixed(1) + '%' : '–'

const uang = n => n ? n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '–'

/** Sel angka + batang tipis (satu warna data); lebar relatif terhadap nilai terbesar di kolom itu. */
function selBatang(nilai, maks, tip) {
  return h('td', 'angka sel-batang', h('span', '', angka(nilai)),
    h('span', { class: 'batang-data', 'aria-hidden': 'true', 'data-tip': tip }, h('i', { style: `width:${maks ? Math.max(nilai ? 2 : 0, nilai / maks * 100) : 0}%` })))
}

/** Panel follower: angka terakhir per kanal, batang menuju syarat afiliasi (TikTok 600, Instagram 1.000), selisih 7 hari. */
function panelFollower(s) {
  const semua = s.follower ?? [], target = s.targetFollower ?? {}
  const p = panel('Followers', { id: 'an-follower' })
  if (!semua.length) {
    p.isi.append(kosong('No follower counts yet', 'The metrics routine logs each account\'s follower count once a day. Affiliate links in videos unlock at 600 on TikTok and 1,000 on Instagram.', { ikon: 'analytics' }))
    return p.akar
  }
  p.isi.append(h('div', 'tabel-gulir', h('table', 'tabel',
    h('thead', '', h('tr', '', h('th', { scope: 'col' }, 'Channel'), h('th', { scope: 'col', class: 'angka lebar-batang' }, 'Followers'),
      h('th', { scope: 'col', class: 'angka' }, '7 days'), h('th', { scope: 'col', class: 'angka', 'data-tip': 'Followers needed for affiliate product links in videos' }, 'Goal'),
      h('th', { scope: 'col', class: 'angka' }, 'To go'), h('th', { scope: 'col', class: 'angka' }, 'Checked'))),
    h('tbody', '', KANAL.map(([id, nama]) => {
      const baris = semua.filter(x => x.kanal === id), akhir = baris.at(-1), goal = target[id]
      if (!akhir) return h('tr', 'redup-baris', h('th', { scope: 'row' }, nama), h('td', 'angka', '–'), h('td', 'angka', '–'), h('td', 'angka', goal ? angka(goal) : '–'), h('td', 'angka', '–'), h('td', 'angka', '–'))
      const lama = baris.filter(x => Date.parse(x.diambil) <= Date.parse(akhir.diambil) - 7 * 864e5).at(-1)
      const naik = lama ? akhir.jumlah - lama.jumlah : null
      return h('tr', '', h('th', { scope: 'row' }, nama),
        goal ? selBatang(akhir.jumlah, goal, `${nama}: ${angka(akhir.jumlah)} of ${angka(goal)} (${teksPersen(akhir.jumlah, goal)})`) : h('td', 'angka', angka(akhir.jumlah)),
        h('td', 'angka', naik === null ? '–' : (naik >= 0 ? '+' : '') + angka(naik)),
        h('td', 'angka', goal ? angka(goal) : '–'), h('td', 'angka', goal ? angka(Math.max(0, goal - akhir.jumlah)) : '–'),
        h('td', 'angka redup', lalu(akhir.diambil)))
    })))))
  p.isi.append(h('p', 'catatan-kaki', 'Bars on TikTok and Instagram fill toward the affiliate goal.'))
  return p.akar
}

export function pasang(wadah, _rute, ctx) {
  const akar = h('div', 'halaman-isi analitik')
  wadah.append(akar)

  function gambar() {
    akar.textContent = ''
    const s = toko.studio
    if (!s) { akar.append(toko.studioGalat ? galat(toko.studioGalat, segarkanStudio) : memuat(6)); return }
    const metrik = s.metrik ?? []
    const live = (s.tayang ?? []).filter(t => t.status === 'tayang')
    akar.append(panelFollower(s))
    if (!metrik.length) {
      akar.append(h('section', 'panel', h('div', 'panel-isi', kosong('No numbers yet',
        live.length ? `${live.length} video${live.length === 1 ? ' is' : 's are'} live. Views appear after the metrics routine logs them (1, 3 and 7 days after posting).`
          : 'Numbers appear once a video is live and the metrics routine has logged it.', { ikon: 'analytics' }))))
      return
    }
    const total = jumlah(metrik), terbaru = metrik.reduce((a, m) => m.diambil > a ? m.diambil : a, '')
    ctx.subjudul(`Latest numbers · updated ${lalu(terbaru)}`)

    // --- ringkasan ---
    const kpi = (label, nilai, kaki) => h('div', 'kpi-sel', h('span', 'kpi-label', label), h('b', 'kpi-nilai', nilai), h('span', 'kpi-kaki', kaki))
    akar.append(h('section', { class: 'kpi', 'aria-label': 'Totals' },
      kpi('Views', ringkas(total.tayangan), angka(total.tayangan) + ' across all channels'),
      kpi('Engagement', teksPersen(interaksi(total), total.tayangan), 'Interactions ÷ views'),
      kpi('Link clicks', angka(total.klik), teksPersen(total.klik, total.tayangan) + ' of views'),
      kpi('Commission', uang(total.komisi), 'As logged by the metrics routine'),
      kpi('Videos live', angka(live.length), (n => `${n} episode${n === 1 ? '' : 's'}`)(new Set(live.map(t => t.episode)).size))))

    // --- per kanal ---
    const perKanal = KANAL.map(([id, nama]) => {
      const m = metrik.filter(x => x.kanal === id)
      return { id, nama, t: jumlah(m), live: live.filter(x => x.kanal === id).length, ada: m.length > 0 }
    })
    const maksKanal = Math.max(...perKanal.map(k => k.t.tayangan))
    const pk = panel('By channel', { id: 'an-kanal' })
    pk.isi.append(h('div', 'tabel-gulir', h('table', 'tabel',
      h('thead', '', h('tr', '', h('th', { scope: 'col' }, 'Channel'), h('th', { scope: 'col', class: 'angka lebar-batang' }, 'Views'),
        ...['Likes', 'Comments', 'Shares', 'Saves', 'Clicks'].map(t => h('th', { scope: 'col', class: 'angka' }, t)),
        h('th', { scope: 'col', class: 'angka', 'data-tip': 'Interactions divided by views' }, 'Engagement'), h('th', { scope: 'col', class: 'angka' }, 'Commission'), h('th', { scope: 'col', class: 'angka' }, 'Live'))),
      h('tbody', '', perKanal.map(k => h('tr', { class: k.ada ? '' : 'redup-baris' },
        h('th', { scope: 'row' }, k.nama),
        selBatang(k.t.tayangan, maksKanal, `${k.nama}: ${angka(k.t.tayangan)} views (${teksPersen(k.t.tayangan, total.tayangan)} of all)`),
        ...['suka', 'komentar', 'bagikan', 'simpan', 'klik'].map(c => h('td', 'angka', k.ada ? angka(k.t[c]) : '–')),
        h('td', 'angka', teksPersen(interaksi(k.t), k.t.tayangan)), h('td', 'angka', uang(k.t.komisi)), h('td', 'angka', String(k.live))))))))
    akar.append(pk.akar)

    // --- per episode ---
    const perEp = [...new Set(metrik.map(m => m.episode))].map(id => {
      const m = metrik.filter(x => x.episode === id)
      return { id, ep: s.episode.find(e => e.id === id), m, t: jumlah(m), diambil: m.reduce((a, x) => x.diambil > a ? x.diambil : a, '') }
    }).sort((a, b) => b.t.tayangan - a.t.tayangan)
    const maksEp = Math.max(...perEp.map(e => e.t.tayangan))
    const pe = panel('By episode', { id: 'an-episode', hitung: perEp.length })
    pe.isi.append(h('div', 'tabel-gulir', h('table', 'tabel',
      h('thead', '', h('tr', '', h('th', { scope: 'col' }, 'Episode'), h('th', { scope: 'col' }, 'Channels'), h('th', { scope: 'col', class: 'angka lebar-batang' }, 'Views'),
        h('th', { scope: 'col', class: 'angka' }, 'Engagement'), h('th', { scope: 'col', class: 'angka', 'data-tip': 'New followers per 1,000 views' }, 'Follows / 1k'), h('th', { scope: 'col', class: 'angka' }, 'Clicks'), h('th', { scope: 'col', class: 'angka' }, 'Commission'), h('th', { scope: 'col', class: 'angka' }, 'Updated'))),
      h('tbody', '', perEp.map(e => h('tr', '',
        h('th', { scope: 'row' }, h('a', { class: 'ep-id', href: '#/production/' + e.id }, e.ep?.nomor ? `#${e.ep.nomor} · ${e.id}` : e.id), ' ', h('span', 'sel-judul', e.ep?.judul ?? '')),
        h('td', '', h('div', 'pil-baris', e.m.sort((a, b) => b.tayangan - a.tayangan).map(x => pil(`${KANAL.find(k => k[0] === x.kanal)?.[1] ?? x.kanal}${x.jenis && x.jenis !== 'utama' ? ' ' + JENIS[x.jenis] : ''} ${ringkas(x.tayangan)}`, 'abu', false)))),
        selBatang(e.t.tayangan, maksEp, `${e.id}: ${angka(e.t.tayangan)} views`),
        h('td', 'angka', teksPersen(interaksi(e.t), e.t.tayangan)), h('td', 'angka', e.m.some(x => x.follower != null) && e.t.tayangan ? (e.t.follower / e.t.tayangan * 1000).toFixed(1) : '–'), h('td', 'angka', angka(e.t.klik)), h('td', 'angka', uang(e.t.komisi)),
        h('td', 'angka redup', lalu(e.diambil))))))))
    pe.isi.append(h('p', 'catatan-kaki', 'Each number is the latest snapshot per post (episode, clip, fact, carousel) and channel. Trend lines need the server to keep history.'))
    akar.append(pe.akar)
  }

  ctx.dengar('studio', gambar)
  gambar()
}
