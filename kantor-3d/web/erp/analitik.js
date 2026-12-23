// Halaman Analytics: follower akun menuju syarat afiliasi, lalu angka tayangan dari tabel metrik studio
// (angka TERAKHIR per postingan: episode + kanal + jenis).
// Ringkasan, tabel per kanal, dan tabel per episode; batang di dalam tabel = visual sekaligus tabelnya.
// shortcut: server baru menyimpan cuplikan terakhir, jadi belum ada grafik tren; tambah garis waktu saat ada riwayat.
import { h, panel, kosong, galat, memuat, angka, ringkas, lalu, pil } from './ui.js'
import { toko, segarkanStudio } from './data.js'
import { KANAL, JENIS_POSTING as JENIS } from './bersama.js'
import { jumlahAda } from './angka.js'

const KOLOM = ['tayangan', 'suka', 'komentar', 'bagikan', 'simpan', 'klik', 'komisi', 'follower']
const jumlah = baris => Object.fromEntries(KOLOM.map(k => [k, jumlahAda(baris, k)]))
const interaksi = t => t.suka + t.komentar + t.bagikan + t.simpan
const teksPersen = (a, b) => b ? (a / b * 100).toFixed(1) + '%' : '–'

const uang = n => n != null ? n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '–'

// Hitung Hook Rate (3-second hold = 100 - skip_3dtk_persen) serta rata-rata retensi per kelompok.
const hookDari = m => m?.skip_3dtk_persen == null ? null : Math.max(0, Math.min(100, Math.round((100 - Number(m.skip_3dtk_persen)) * 10) / 10))
// Instagram mengukur 3 detik pertama; YouTube memakai engaged views. Ukurannya beda, jadi tidak dirata-rata bersama.
const hookIg = m => m.kanal === 'instagram' ? hookDari(m) : null
function rata(baris, ambil) {
  const nilai = baris.map(ambil).filter(v => v != null && Number.isFinite(Number(v))).map(Number)
  return nilai.length ? Math.round(nilai.reduce((a, b) => a + b, 0) / nilai.length * 10) / 10 : null
}
const teksDetik = v => v == null ? '–' : `${Number(v).toFixed(1)}s`
const teksRetensi = v => v == null ? '–' : `${Number(v).toFixed(1)}%`
function selHook(nilai, skip = null, kanal = '') {
  if (nilai == null) return h('td', 'angka redup', '–')
  if (kanal === 'youtube') return h('td', { class: 'angka', 'data-tip': 'Engaged views ÷ views. Not the same measure as Instagram, so no color.' }, pil(`${nilai.toFixed(1)}%`, 'abu', false))
  const nada = nilai >= 70 ? 'hijau' : nilai >= 60 ? 'amber' : 'merah'
  const tip = skip != null ? `3s hold ${nilai.toFixed(1)}% (skip ${Number(skip).toFixed(1)}%) · target >= 65%`
    : `Avg 3s hold ${nilai.toFixed(1)}% · target >= 65%`
  return h('td', { class: 'angka', 'data-tip': tip }, pil(`${nilai.toFixed(1)}%`, nada, true))
}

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
    const jmlHook = metrik.filter(m => hookIg(m) != null).length
    const rataHook = rata(metrik, hookIg)
    const cakupan = k => (n => n ? `Logged for ${n} of ${metrik.length} posts` : 'Not recorded yet')(metrik.filter(m => m[k] != null).length)
    const rataTonton = rata(metrik, m => m.durasi_tonton)
    const rataRetensi = rata(metrik, m => m.retensi_persen)
    const kpi = (label, nilai, kaki, kelas = '') => h('div', 'kpi-sel' + (kelas ? ' ' + kelas : ''), h('span', 'kpi-label', label), h('b', 'kpi-nilai', nilai), h('span', 'kpi-kaki', kaki))
    akar.append(h('section', { class: 'kpi', 'aria-label': 'Totals' },
      kpi('Views', ringkas(total.tayangan), angka(total.tayangan) + ' across all channels'),
      kpi('Hook rate', rataHook != null ? rataHook.toFixed(1) + '%' : '–',
        jmlHook ? `Instagram, ${jmlHook} post${jmlHook === 1 ? '' : 's'} · goal 65%` : 'Waiting for 3s hold data'),
      kpi('Avg watch', teksDetik(rataTonton),
        rataRetensi != null ? `${rataRetensi.toFixed(1)}% avg retention` : 'Average watch duration'),
      kpi('Engagement', teksPersen(interaksi(total), total.tayangan), 'Interactions ÷ views'),
      kpi('Link clicks', angka(total.klik), cakupan('klik')),
      kpi('Commission', uang(total.komisi), cakupan('komisi')),
      kpi('Videos live', angka(live.length), (n => `${n} episode${n === 1 ? '' : 's'}`)(new Set(live.map(t => t.episode)).size))))

    // --- per kanal ---
    const perKanal = KANAL.map(([id, nama]) => {
      const m = metrik.filter(x => x.kanal === id)
      return {
        id, nama, t: jumlah(m), live: live.filter(x => x.kanal === id).length, ada: m.length > 0,
        hook: rata(m, hookDari), tonton: rata(m, x => x.durasi_tonton),
      }
    })
    const maksKanal = Math.max(...perKanal.map(k => k.t.tayangan))
    const pk = panel('By channel', { id: 'an-kanal' })
    pk.isi.append(h('div', 'tabel-gulir', h('table', 'tabel',
      h('thead', '', h('tr', '', h('th', { scope: 'col' }, 'Channel'), h('th', { scope: 'col', class: 'angka lebar-batang' }, 'Views'),
        h('th', { scope: 'col', class: 'angka', 'data-tip': '3-second hold rate (100% minus skip rate). Healthy >= 65%.' }, 'Hook rate'),
        h('th', { scope: 'col', class: 'angka', 'data-tip': 'Average watch time in seconds' }, 'Avg watch'),
        ...['Likes', 'Comments', 'Shares', 'Saves', 'Clicks'].map(t => h('th', { scope: 'col', class: 'angka' }, t)),
        h('th', { scope: 'col', class: 'angka', 'data-tip': 'Interactions divided by views' }, 'Engagement'), h('th', { scope: 'col', class: 'angka' }, 'Commission'), h('th', { scope: 'col', class: 'angka' }, 'Live'))),
      h('tbody', '', perKanal.map(k => h('tr', { class: k.ada ? '' : 'redup-baris' },
        h('th', { scope: 'row' }, k.nama),
        selBatang(k.t.tayangan, maksKanal, `${k.nama}: ${angka(k.t.tayangan)} views (${teksPersen(k.t.tayangan, total.tayangan)} of all)`),
        selHook(k.hook, null, k.id),
        h('td', 'angka', teksDetik(k.tonton)),
        ...['suka', 'komentar', 'bagikan', 'simpan', 'klik'].map(c => h('td', 'angka', angka(k.t[c]))),
        h('td', 'angka', teksPersen(interaksi(k.t), k.t.tayangan)), h('td', 'angka', uang(k.t.komisi)), h('td', 'angka', String(k.live))))))))
    akar.append(pk.akar)

    // --- per episode ---
    const perEp = [...new Set(metrik.map(m => m.episode))].map(id => {
      const m = metrik.filter(x => x.episode === id)
      return {
        id, ep: s.episode.find(e => e.id === id), m, t: jumlah(m),
        hook: rata(m, hookIg), tonton: rata(m, x => x.durasi_tonton),
        diambil: m.reduce((a, x) => x.diambil > a ? x.diambil : a, ''),
      }
    }).sort((a, b) => b.t.tayangan - a.t.tayangan)
    const maksEp = Math.max(...perEp.map(e => e.t.tayangan))
    const pe = panel('By episode', { id: 'an-episode', hitung: perEp.length })
    pe.isi.append(h('div', 'tabel-gulir', h('table', 'tabel',
      h('thead', '', h('tr', '', h('th', { scope: 'col' }, 'Episode'), h('th', { scope: 'col' }, 'Channels'), h('th', { scope: 'col', class: 'angka lebar-batang' }, 'Views'),
        h('th', { scope: 'col', class: 'angka', 'data-tip': 'Average 3-second hold rate on Instagram' }, 'Hook rate'),
        h('th', { scope: 'col', class: 'angka', 'data-tip': 'Average watch time in seconds' }, 'Avg watch'),
        h('th', { scope: 'col', class: 'angka' }, 'Engagement'), h('th', { scope: 'col', class: 'angka', 'data-tip': 'New followers per 1,000 views' }, 'Follows / 1k'), h('th', { scope: 'col', class: 'angka' }, 'Clicks'), h('th', { scope: 'col', class: 'angka' }, 'Commission'), h('th', { scope: 'col', class: 'angka' }, 'Updated'))),
      h('tbody', '', perEp.map(e => h('tr', '',
        h('th', { scope: 'row' }, h('a', { class: 'ep-id', href: '#/production/' + e.id }, e.ep?.nomor ? `#${e.ep.nomor} · ${e.id}` : e.id), ' ', h('span', 'sel-judul', e.ep?.judul ?? '')),
        h('td', '', h('div', 'pil-baris', [...e.m].sort((a, b) => b.tayangan - a.tayangan).map(x => pil(`${KANAL.find(k => k[0] === x.kanal)?.[1] ?? x.kanal}${x.jenis && x.jenis !== 'utama' ? ' ' + JENIS[x.jenis] : ''} ${ringkas(x.tayangan)}`, 'abu', false)))),
        selBatang(e.t.tayangan, maksEp, `${e.id}: ${angka(e.t.tayangan)} views`),
        selHook(e.hook),
        h('td', 'angka', teksDetik(e.tonton)),
        h('td', 'angka', teksPersen(interaksi(e.t), e.t.tayangan)), h('td', 'angka', e.m.some(x => x.follower != null) && e.t.tayangan ? (e.t.follower / e.t.tayangan * 1000).toFixed(1) : '–'), h('td', 'angka', angka(e.t.klik)), h('td', 'angka', uang(e.t.komisi)),
        h('td', 'angka redup', lalu(e.diambil))))))))
    pe.isi.append(h('p', 'catatan-kaki', 'Each number is the latest snapshot per post (episode, clip, fact, carousel) and channel. – means the number has not been recorded, not zero. Trend lines need the server to keep history.'))
    akar.append(pe.akar)

    // --- per postingan (Hook & Retensi) ---
    const perPost = [...metrik].sort((a, b) => (Number(b.tayangan) || 0) - (Number(a.tayangan) || 0))
    const maksPost = Math.max(...perPost.map(m => Number(m.tayangan) || 0))
    const pp = panel('By post · Hook & retention', { id: 'an-post', hitung: perPost.length })
    pp.isi.append(h('div', 'tabel-gulir', h('table', 'tabel',
      h('thead', '', h('tr', '',
        h('th', { scope: 'col' }, 'Post'),
        h('th', { scope: 'col', class: 'angka lebar-batang' }, 'Views'),
        h('th', { scope: 'col', class: 'angka', 'data-tip': '3-second hold rate (100% − skip rate). Green >= 70%, amber 60–69%, red < 60%.' }, 'Hook rate'),
        h('th', { scope: 'col', class: 'angka', 'data-tip': 'Average watch time in seconds' }, 'Avg watch'),
        h('th', { scope: 'col', class: 'angka', 'data-tip': 'Average percentage viewed (YouTube Analytics)' }, 'Retention'),
        h('th', { scope: 'col', class: 'angka', 'data-tip': 'Likes divided by views (healthy Shorts >= 2–4%)' }, 'Like %'),
        h('th', { scope: 'col', class: 'angka' }, 'Shares'),
        h('th', { scope: 'col', class: 'angka' }, 'Saves'),
        h('th', { scope: 'col', class: 'angka' }, 'Updated'))),
      h('tbody', '', perPost.map(m => {
        const namaKanal = KANAL.find(k => k[0] === m.kanal)?.[1] ?? m.kanal
        const namaJenis = JENIS[m.jenis] ?? m.jenis ?? 'Episode'
        return h('tr', '',
          h('th', { scope: 'row', class: 'nowrap' },
            h('a', { class: 'ep-id', href: '#/production/' + m.episode }, m.episode), ' ',
            pil(namaKanal, 'abu', false), ' ',
            h('span', 'redup', namaJenis)),
          selBatang(Number(m.tayangan) || 0, maksPost, `${m.episode} · ${namaKanal} ${namaJenis}: ${angka(m.tayangan)} views`),
          selHook(hookDari(m), m.skip_3dtk_persen, m.kanal),
          h('td', 'angka', teksDetik(m.durasi_tonton)),
          h('td', 'angka', teksRetensi(m.retensi_persen)),
          h('td', 'angka', teksPersen(Number(m.suka) || 0, Number(m.tayangan) || 0)),
          h('td', 'angka', m.bagikan != null ? angka(m.bagikan) : '–'),
          h('td', 'angka', m.simpan != null ? angka(m.simpan) : '–'),
          h('td', 'angka redup', lalu(m.diambil)))
      })))))
    pp.isi.append(h('p', 'catatan-kaki', 'Hook rate = 100% − 3s skip rate (Instagram Reels automatic; YouTube Shorts automatic via engagedViews ÷ views after 48h, shown in grey because it is a different measure). Green >= 70%, amber 60–69%, red < 60%.'))
    akar.append(pp.akar)
  }

  ctx.dengar('studio', gambar)
  gambar()
}
