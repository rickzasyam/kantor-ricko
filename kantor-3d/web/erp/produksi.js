// Halaman Production: tabel episode (saring per tahap) + panel detail kanan (tahapan, persetujuan,
// tayang per kanal, metrik, berkas, catatan, aktivitas), lalu tab Publishing, Schedule (jeda/lanjut
// jadwal rutin), dan Activity. Rute: #/production[/UNL-002 | /publishing | /schedule | /activity][?tahap=qc]
import { h, ikon, pil, lalu, waktu, tanggal, keTanggal, angka, panel, kosong, memuat, galat, avatar, lencana, kabar, segmen, gambarSaatAman, barisPath, ukuranBerkas } from './ui.js'
import { toko, api, ambil, segarkanStudio, namaOrang, menunggu } from './data.js'
import { kartuPersetujuan, barisKeputusan, GERBANG } from './persetujuan.js'
import { NADA_TAHAP, labelTahap, KANAL, STATUS_TAYANG, JENIS_POSTING, FORMAT_EPISODE, pilFormat, labelPilar, daftarAktivitas, berikutnya, teksJadwal, teksKapan } from './bersama.js'
import { bukaBerkas, ikonBerkas } from './penampil.js'

const TAB = [['', 'Episodes'], ['publishing', 'Publishing'], ['schedule', 'Schedule'], ['activity', 'Activity']]
const SELESAI = ['siap', 'tayang', 'evaluasi', 'batal']

export function pasang(wadah, rute, ctx) {
  const tab = h('nav', { class: 'tab', 'aria-label': 'Production views' })
  const isi = h('div', 'prod')
  wadah.append(tab, isi)
  let r = rute, cari = '', konten = null, saringLog = 'semua'
  ambil('konten').then(d => { konten = d; if (bagian() === 'detail') gambar() }).catch(() => { konten = { episode: [] } })

  const tahapDipilih = () => r.kueri.get('tahap') || ''
  const bagian = () => /^UNL-\d+$/.test(r.sisa[0] || '') ? 'detail' : TAB.some(([id]) => id && id === r.sisa[0]) ? r.sisa[0] : ''

  function gambarTab() {
    const b = bagian() === 'detail' ? '' : bagian()
    tab.textContent = ''
    for (const [id, teks] of TAB) tab.append(h('a', { href: '#/production' + (id ? '/' + id : ''), 'aria-current': id === b ? 'page' : null }, teks,
      id === 'schedule' && toko.studio && lencana(toko.studio.jadwal.filter(j => j.aktif).length)))
  }

  function gambar() {
    gambarTab()
    const b = bagian()
    ctx.subjudul(b === 'detail' ? r.sisa[0] : '')
    isi.textContent = ''
    if (!toko.studio) return isi.append(toko.studioGalat ? galat(toko.studioGalat, segarkanStudio) : memuat(8))
    if (b === 'publishing') return gambarTayang()
    if (b === 'schedule') return gambarJadwal()
    if (b === 'activity') return gambarAktivitas()
    gambarEpisode(b === 'detail' ? r.sisa[0] : null)
  }

  // ---------- episode ----------
  function gambarEpisode(pilih) {
    const s = toko.studio, tahap = tahapDipilih()
    const alat = h('div', 'alat-baris')
    const saring = h('div', { class: 'saring', role: 'group', 'aria-label': 'Filter by stage' })
    const ke = t => '#/production' + (pilih ? '/' + pilih : '') + (t ? '?tahap=' + t : '')
    const chip = (id, label, n) => h('a', { class: 'saring-chip', href: ke(id), 'aria-current': tahap === id ? 'true' : null }, label, h('span', '', String(n)))
    saring.append(chip('', 'All', s.episode.filter(e => e.tahap !== 'batal').length))
    for (const t of s.tahap) { const n = s.episode.filter(e => e.tahap === t.id).length; if (n || t.id === tahap) saring.append(chip(t.id, t.label, n)) }
    const masuk = h('input', { type: 'search', class: 'masuk cari-tabel', placeholder: 'Filter by ID, title or topic', 'aria-label': 'Filter episodes', value: cari })
    masuk.oninput = () => { cari = masuk.value; gambarTabel() }
    alat.append(saring, h('label', 'cari-bungkus', ikon('search', 14), masuk))

    const tabelWadah = h('div', 'tabel-wadah')
    const tata = h('div', 'belah' + (pilih ? ' ada-detail' : ''), h('div', 'belah-kiri', alat, tabelWadah))
    isi.append(tata)
    function gambarTabel() {
      const q = cari.trim().toLowerCase()
      const eps = s.episode.filter(e => (tahap ? e.tahap === tahap : e.tahap !== 'batal') && (!q || `${e.id} ${e.judul} ${e.topik} ${e.format ?? ''} ${FORMAT_EPISODE[e.format]?.[0] ?? ''} ${e.pilar ?? ''}`.toLowerCase().includes(q)))
      tabelWadah.textContent = ''
      if (!s.episode.length) return tabelWadah.append(kosong('No episodes yet', 'Pak Asep registers new ideas with Task Control; they show up here.', { ikon: 'ide' }))
      if (!eps.length) return tabelWadah.append(kosong('No episodes match', q ? `Nothing matches "${cari.trim()}".` : 'No episode is in this stage right now.', { ikon: 'search' }))
      const minta = menunggu()
      const tb = h('tbody')
      for (const e of eps) {
        const tunggu = minta.find(p => p.episode === e.id)
        const t = keTanggal(e.tenggat), telat = t && t < new Date(new Date().toDateString()) && !SELESAI.includes(e.tahap)
        const baris = h('tr', { class: 'baris-klik', 'aria-selected': String(e.id === pilih), onclick: ev => { if (!ev.target.closest('a')) location.hash = '#/production/' + e.id + (tahap ? '?tahap=' + tahap : '') } },
          h('td', '', h('a', { class: 'ep-id', href: '#/production/' + e.id + (tahap ? '?tahap=' + tahap : '') }, e.id)),
          h('td', 'sel-judul', h('b', '', e.judul), e.topik && h('span', '', e.topik)),
          h('td', 'nowrap', pilFormat(e.format) ?? h('span', 'redup', '—')),
          h('td', '', pil(labelTahap(e.tahap), NADA_TAHAP[e.tahap])),
          h('td', '', e.pic ? h('span', 'orang', avatar(e.pic, namaOrang(e.pic), 20), namaOrang(e.pic)) : h('span', 'redup', 'Unassigned')),
          h('td', 'angka', e.versi || '—'),
          h('td', { class: telat ? 'telat nowrap' : 'nowrap', 'data-tip': telat ? 'Overdue' : null }, t ? [tanggal(t), telat && h('span', 'sr', ' (overdue)')] : h('span', 'redup', '—')),
          h('td', '', tunggu ? pil(GERBANG[tunggu.gerbang] ?? tunggu.gerbang, 'aksen') : h('span', 'redup', '—')))
        tb.append(baris)
      }
      tabelWadah.append(h('div', 'tabel-gulir', h('table', { class: 'tabel', 'aria-label': 'Episodes' },
        h('thead', '', h('tr', '', ['ID', 'Title', 'Category', 'Stage', 'Owner', 'Version', 'Deadline', 'Needs you'].map(k => h('th', { scope: 'col', class: k === 'Version' ? 'angka' : '' }, k)))), tb)))
    }
    gambarTabel()
    if (pilih) tata.append(detail(pilih))
  }

  function detail(id) {
    const s = toko.studio, e = s.episode.find(x => x.id === id)
    const tutup = h('a', { class: 'tombol ikon-saja hantu', href: '#/production' + (tahapDipilih() ? '?tahap=' + tahapDipilih() : ''), 'aria-label': 'Close details', 'data-tip': 'Close' }, ikon('x'))
    const akar = h('aside', { class: 'detail', 'aria-label': `Episode ${id}` })
    if (!e) { akar.append(h('div', 'detail-kepala', h('b', '', id), tutup), kosong('Episode not found', 'It may have been removed from Task Control.', { ikon: 'awas' })); return akar }
    akar.append(h('div', 'detail-kepala', h('div', '', h('span', 'ep-id', e.nomor ? `#${e.nomor} · ${e.id}` : e.id), h('h2', '', e.judul), e.topik && h('p', 'redup', e.topik)), tutup))

    // tahapan
    const urut = s.tahap.filter(t => t.id !== 'batal'), i = urut.findIndex(t => t.id === e.tahap)
    const jalur = h('ol', { class: 'tahapan', 'aria-label': 'Stages' }, urut.map((t, j) => h('li', { class: j < i ? 'lewat' : j === i ? 'kini' : '', 'data-tip': t.label, 'aria-current': j === i ? 'step' : null }, h('span', 'sr', t.label))))
    akar.append(bagianDetail('Stage', e.tahap === 'batal'
      ? h('div', '', pil('Cancelled', 'merah'))
      : h('div', '', jalur, h('div', 'tahapan-ket', h('b', '', labelTahap(e.tahap)), ` · stage ${i + 1} of ${urut.length}`, urut[i + 1] && h('span', 'redup', ` · next: ${urut[i + 1].label}`)))))

    akar.append(h('dl', 'fakta',
      h('dt', '', 'Category'), h('dd', '', pilFormat(e.format) ?? h('span', 'redup', 'Unassigned')),
      e.pilar && h('dt', '', 'Pillar'), e.pilar && h('dd', '', labelPilar(e.pilar)),
      h('dt', '', 'Owner'), h('dd', '', e.pic ? h('a', { class: 'orang', href: '#/team/' + e.pic }, avatar(e.pic, namaOrang(e.pic), 18), namaOrang(e.pic)) : 'Unassigned'),
      h('dt', '', 'Version'), h('dd', 'angka', e.versi || '—'),
      h('dt', '', 'Deadline'), h('dd', '', e.tenggat ? tanggal(e.tenggat) : '—'),
      h('dt', '', 'Updated'), h('dd', '', lalu(e.diubah))))

    const minta = s.persetujuan.filter(p => p.episode === id && p.status === 'menunggu')
    const dok = konten?.episode.find(x => x.id === id)
    if (minta.length) akar.append(bagianDetail('Waiting on you', minta.map(p => kartuPersetujuan(p, dok?.dokumen))))
    const riwayat = s.persetujuan.filter(p => p.episode === id && p.status !== 'menunggu')
    akar.append(bagianDetail('Approvals', riwayat.length ? h('ul', 'riwayat', riwayat.map(barisKeputusan)) : h('p', 'redup kecil', 'No decisions yet.')))

    // satu baris per kanal untuk episode utama, lalu satu baris per postingan turunan (cuplikan, fakta, carousel)
    const turunan = s.tayang.filter(x => x.episode === id && (x.jenis ?? 'utama') !== 'utama')
    const baris = [...KANAL.map(([k, nama]) => [nama, s.tayang.find(x => x.episode === id && x.kanal === k && (x.jenis ?? 'utama') === 'utama')]),
      ...turunan.map(t => [`${KANAL.find(([k]) => k === t.kanal)?.[1] ?? t.kanal} · ${JENIS_POSTING[t.jenis] ?? t.jenis}`, t])]
    akar.append(bagianDetail('Publishing', h('ul', 'kanal-mini', baris.map(([nama, t]) => {
      const [teks, nada] = STATUS_TAYANG[t?.status ?? 'belum']
      return h('li', '', h('span', 'kanal-nama', nama), pil(teks, nada),
        h('span', 'redup kecil', t?.waktu ? waktu(t.waktu) : t?.catatan || ''),
        /^https?:\/\//i.test(t?.url ?? '') ? h('a', { class: 'tombol ikon-saja hantu kecil', href: t.url, target: '_blank', rel: 'noopener noreferrer', 'aria-label': `Open on ${nama}`, 'data-tip': t.url }, ikon('external', 14)) : h('span'))
    }))))

    const metrik = (s.metrik ?? []).filter(m => m.episode === id)
    akar.append(bagianDetail('Metrics', metrik.length
      ? h('div', 'tabel-gulir', h('table', 'tabel rapat', h('thead', '', h('tr', '', ['Channel', 'Views', 'Likes', 'Comments', 'Shares', 'Commission'].map((k, j) => h('th', { scope: 'col', class: j ? 'angka' : '' }, k)))),
        h('tbody', '', metrik.map(m => h('tr', '', h('td', '', (KANAL.find(([k]) => k === m.kanal)?.[1] ?? m.kanal) + ((m.jenis ?? 'utama') === 'utama' ? '' : ' · ' + (JENIS_POSTING[m.jenis] ?? m.jenis))), ...['tayangan', 'suka', 'komentar', 'bagikan'].map(k => h('td', 'angka', angka(m[k]))), h('td', 'angka', m.komisi == null ? '—' : String(m.komisi)))))))
      : h('p', 'redup kecil', 'No metrics yet. Neneng records them after the episode goes live.')))

    const berkas = h('div', 'berkas-daftar')
    if (!konten) berkas.append(memuat(2))
    else if (!dok) berkas.append(h('p', 'redup kecil', 'No folder found for this episode.'))
    else {
      for (const rd of dok.render) berkas.append(h('button', { type: 'button', class: 'berkas-baris', onclick: () => bukaBerkas(rd.path, `${id} · ${rd.nama}`) }, ikon('film'), h('span', '', rd.nama), h('small', '', `${ukuranBerkas(rd.ukuran)} · ${lalu(rd.diubah)}`)))
      for (const d of dok.dokumen) berkas.append(h('button', { type: 'button', class: 'berkas-baris', onclick: () => bukaBerkas(d.path, `${id} · ${d.nama}`) }, ikon(ikonBerkas(d.path)), h('span', '', d.nama), h('small', '', lalu(d.diubah))))
      if (!dok.render.length && !dok.dokumen.length) berkas.append(h('p', 'redup kecil', 'The episode folder is empty.'))
      if (dok.folder) berkas.append(barisPath(dok.folder, 'Copy folder path'))
    }
    akar.append(bagianDetail('Files', berkas))
    if (e.catatan) akar.append(bagianDetail('Notes', h('p', 'catatan', e.catatan)))
    const log = s.log.filter(l => l.episode === id).map(l => ({ t: Date.parse(l.waktu), oleh: l.oleh, teks: l.pesan, jenis: 'log' }))
    if (log.length) akar.append(bagianDetail('Recent activity', daftarAktivitas(log.slice(0, 8))))
    return akar
  }
  const bagianDetail = (judul, ...anak) => h('section', 'detail-bagian', h('h3', '', judul), ...anak)

  // ---------- tab lain ----------
  function gambarTayang() {
    const s = toko.studio
    const eps = s.episode.filter(e => ['siap', 'tayang', 'evaluasi'].includes(e.tahap) || s.tayang.some(t => t.episode === e.id))
    const p = panel('Publishing per channel', { hitung: eps.length })
    p.kanan.append(h('span', 'redup kecil', 'Episodes ready to post and later'))
    if (!eps.length) p.isi.append(kosong('Nothing to publish yet', 'Episodes appear here once their final cut is approved.', { ikon: 'kirim' }))
    else p.isi.append(h('div', 'tabel-gulir', h('table', { class: 'tabel', 'aria-label': 'Publishing' },
      h('thead', '', h('tr', '', h('th', { scope: 'col' }, 'Episode'), h('th', { scope: 'col' }, 'Stage'), KANAL.map(([, n]) => h('th', { scope: 'col' }, n)))),
      h('tbody', '', eps.map(e => h('tr', '',
        h('td', 'sel-judul', h('a', { class: 'ep-id', href: '#/production/' + e.id }, e.nomor ? `#${e.nomor} · ${e.id}` : e.id), h('b', '', e.judul)),
        h('td', '', pil(labelTahap(e.tahap), NADA_TAHAP[e.tahap])),
        KANAL.map(([k, nama]) => {
          const t = s.tayang.find(x => x.episode === e.id && x.kanal === k && (x.jenis ?? 'utama') === 'utama'), [teks, nada] = STATUS_TAYANG[t?.status ?? 'belum']
          const ket = t?.waktu ? waktu(t.waktu) : t?.catatan || ''
          return h('td', '', h('div', 'sel-tayang', /^https?:\/\//i.test(t?.url ?? '') ? h('a', { href: t.url, target: '_blank', rel: 'noopener noreferrer', 'aria-label': `${e.id} on ${nama}: ${teks}`, 'data-tip': t.url }, pil(teks, nada)) : pil(teks, nada), ket && h('small', 'redup', ket)))
        })))))))
    isi.append(p.akar)
  }

  function gambarJadwal() {
    const s = toko.studio
    const p = panel('Routine jobs', { hitung: s.jadwal.length })
    p.kanan.append(h('span', 'redup kecil', 'Pak Asep wakes each job at its time. Paused jobs are skipped.'))
    if (!s.jadwal.length) p.isi.append(kosong('No routines', 'Scheduled jobs are added through Task Control.', { ikon: 'jam' }))
    else p.isi.append(h('div', 'tabel-gulir', h('table', { class: 'tabel', 'aria-label': 'Routine jobs' },
      h('thead', '', h('tr', '', ['Routine', 'Employee', 'Runs', 'Next run', 'Last run', 'Active'].map(k => h('th', { scope: 'col' }, k)))),
      h('tbody', '', s.jadwal.map(j => {
        const nyala = !!j.aktif, t = nyala ? berikutnya(j) : null
        const sakelar = h('button', { type: 'button', class: 'sakelar', role: 'switch', 'aria-checked': String(nyala), 'aria-label': `${j.nama} active` }, h('i'))
        sakelar.onclick = () => {
          sakelar.disabled = true
          api('studio/jadwal/' + j.id, { aktif: !nyala })
            .then(() => kabar(`${j.nama} ${nyala ? 'paused' : 'resumed'}`))
            .catch(e => { kabar(e.message, 'gagal'); sakelar.disabled = false })
            .finally(segarkanStudio)
        }
        return h('tr', { class: nyala ? '' : 'mati' },
          h('td', 'sel-judul', h('b', '', j.nama), h('span', 'dua-baris', j.perintah)),
          h('td', '', h('a', { class: 'orang', href: '#/team/' + j.karyawan }, avatar(j.karyawan, namaOrang(j.karyawan), 20), namaOrang(j.karyawan))),
          h('td', 'nowrap', teksJadwal(j)),
          h('td', '', t ? teksKapan(t) : h('span', 'redup', 'Paused')),
          h('td', '', j.terakhir ? lalu(j.terakhir) : h('span', 'redup', 'Never')),
          h('td', '', sakelar))
      })))))
    isi.append(p.akar)
  }

  function gambarAktivitas() {
    const s = toko.studio
    const p = panel('Activity')
    p.kanan.append(segmen([['semua', 'All'], ['log', 'Task Control'], ['interkom', 'Intercom']], saringLog, v => { saringLog = v; isiLog() }, 'Show'))
    const wadahLog = h('div')
    p.isi.append(wadahLog)
    function isiLog() {
      const baris = [
        ...s.log.map(l => ({ t: Date.parse(l.waktu), oleh: l.oleh, teks: l.pesan, ep: l.episode, jenis: 'log' })),
        ...toko.interkom.map(m => ({ t: m.waktu, oleh: m.dari, ke: m.ke, teks: m.teks, jenis: 'interkom' })),
      ].filter(b => saringLog === 'semua' || b.jenis === saringLog).sort((a, b) => b.t - a.t)
      wadahLog.textContent = ''
      wadahLog.append(baris.length ? daftarAktivitas(baris) : kosong(saringLog === 'interkom' ? 'No intercom yet' : 'Nothing has happened yet',
        saringLog === 'interkom' ? 'Messages between employees since this page was opened appear here.' : 'Task Control records every step here.', { ikon: 'pesan' }))
    }
    isiLog()
    p.isi.append(h('p', 'redup kecil kaki-panel', 'Shows the latest 40 Task Control entries, plus intercom since this page was opened.'))
    isi.append(p.akar)
  }

  gambar()
  ctx.dengar('studio', () => gambarSaatAman(isi, gambar))
  ctx.dengar('interkom', () => { if (bagian() === 'activity') gambarSaatAman(isi, gambar) })
  return { rute(baru) { r = baru; gambar(); if (bagian() === 'detail') isi.querySelector('.detail')?.scrollTo?.(0, 0) } }
}
