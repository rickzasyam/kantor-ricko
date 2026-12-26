// Halaman Home: yang perlu Pak Ricko dulu (persetujuan lengkap pratinjau video terbaru + karyawan yang tertahan),
// lalu Ready to post, angka kunci, Team & Pipeline (status tim digabung ke lajur diagram alur, alur.js),
// komentar, aktivitas (log Task Control + interkom), jadwal berikutnya, dan kuota Claude.
import { h, ikon, pil, lalu, angka, ringkas, panel, kosong, memuat, galat, avatar, lencana, gambarSaatAman, tombol, salin, kabar, barisPath, waktu } from './ui.js'
import { toko, ambil, api, segarkanStudio, menunggu, tertahan, namaOrang, TAHAP_AKTIF } from './data.js'
import { tombolBerkas, bisaDibuka } from './penampil.js'
import { kartuPersetujuan } from './persetujuan.js'
import { pilihVideoPersetujuan } from './media-setuju.js'
import { biayaBulanIni, rupiah, jumlahRp, tokenBaris } from './pengeluaran.js'
import { jumlahAda } from './angka.js'
import { diagramAlur, segarkanStatusAlur, ringkasStatusTim } from './alur.js'
import { kuotaRinci, daftarAktivitas, teksKapan, berikutnya, teksJadwal, KANAL, JENIS_POSTING } from './bersama.js'

export function pasang(wadah, rute, ctx) {
  const perlu = panel('Needs you', { id: 'perlu-kamu', kelas: 'panel-perlu' })
  const siap = panel('Ready to post', { id: 'siap-post', kelas: 'panel-siap' })
  const pipa = panel('Team & Pipeline', { id: 'pipa', kelas: 'panel-alur' })
  const pipaRingkas = h('span', 'redup kecil pipa-ringkas')
  pipa.kanan.append(pipaRingkas,
    h('a', { class: 'tautan-kecil', href: '#/team' }, 'Team', ikon('kanan', 14)),
    h('a', { class: 'tautan-kecil', href: '#/production' }, 'Production', ikon('kanan', 14)))
  const komentar = panel('Recent comments', { id: 'komentar-panel' })
  const aktivitas = panel('Activity', { id: 'aktivitas', tautan: ['All activity', '#/production/activity'] })
  const jadwal = panel('Up next', { id: 'jadwal-berikut', tautan: ['Schedule', '#/production/schedule'] })
  const kuota = panel('Claude quota', { id: 'kuota-panel' })
  const kpi = h('section', { class: 'kpi', 'aria-label': 'Key numbers' })
  wadah.append(h('div', 'beranda', perlu.akar, siap.akar, kpi, pipa.akar, h('div', 'kolom', komentar.akar, aktivitas.akar), h('div', 'kolom', jadwal.akar, kuota.akar)))

  let kontenEp = {}, kunciMintaKonten = ''   // dokumen + render video per episode dari /api/konten
  function muatKonten(segar = false) {
    ambil('konten', segar).then(d => {
      kontenEp = Object.fromEntries(d.episode.map(e => [e.id, e]))
      gambarPerlu()
    }).catch(() => {})
  }
  muatKonten()

  // Kartu persetujuan hanya dibangun ulang kalau daftar atau berkas/video terbarunya berubah: siaran 'state'
  // datang tiap detik saat karyawan bekerja, dan membangun ulang di tengah klik/putar video akan mengganggu.
  const wadahSetuju = h('div', 'daftar-setuju'), wadahTahan = h('div', 'daftar-tahan'), wadahKosong = h('div')
  perlu.isi.append(wadahSetuju, wadahTahan, wadahKosong)
  let tandaSetuju = null
  function gambarPerlu() {
    const minta = menunggu(), tahan = tertahan()
    perlu.kepala.querySelector('.lencana')?.remove()
    if (minta.length + tahan.length) perlu.kepala.querySelector('h2').after(lencana(minta.length + tahan.length, 'aksen'))
    const kunciMinta = minta.map(p => `${p.id}:${p.versi}:${p.file}`).join('|')
    if (kunciMintaKonten && kunciMinta !== kunciMintaKonten) muatKonten(true)
    kunciMintaKonten = kunciMinta
    const tanda = (toko.studio ? 'ada' : toko.studioGalat ? 'galat' : 'muat') + '|' + minta.map(p => {
      const ep = kontenEp[p.episode]
      const vid = pilihVideoPersetujuan(p, ep?.render)
      const ring = ep?.dokumen?.find(d => d.nama === `ringkas-${p.gerbang}-${p.versi}.md`)
      return `${p.id}:${p.versi}:${vid?.utama?.path ?? ''}:${vid?.utama?.diubah ?? ''}:${vid?.pendamping?.length ?? 0}:${ring?.diubah ?? ''}`
    }).join('|')
    if (tanda !== tandaSetuju) gambarSaatAman(wadahSetuju, () => {
      tandaSetuju = tanda
      wadahSetuju.textContent = ''
      if (!toko.studio && !toko.studioGalat) return wadahSetuju.append(memuat(4))
      if (toko.studioGalat && !toko.studio) wadahSetuju.append(galat(toko.studioGalat, segarkanStudio))
      for (const p of minta) wadahSetuju.append(kartuPersetujuan(p, kontenEp[p.episode], { lipat: true }))
    })
    wadahTahan.textContent = ''
    for (const k of tahan) {
      const izin = k.status === 'approval'
      wadahTahan.append(h('div', 'tahan-baris', avatar(k.id, k.nama, 30),
        h('div', 'tahan-teks', h('div', '', h('b', '', k.nama), izin ? ' is waiting for a permission prompt.' : ' is waiting for your input.'),
          h('small', '', 'Answer it in the terminal: open "Lihat Kantor" on the desktop.')),
        pil(izin ? 'Permission' : 'Input', 'amber')))
    }
    wadahKosong.textContent = ''
    if (!minta.length && !tahan.length && toko.studio) wadahKosong.append(kosong('You are all caught up', 'Approvals and permission prompts from the team will appear here.', { ikon: 'check' }))
  }

  function gambarKpi() {
    kpi.textContent = ''
    const s = toko.studio
    if (!s) return kpi.append(memuat(1))
    const eps = s.episode, minta = menunggu(), minggu = Date.now() - 7 * 864e5
    const tayang7 = new Set(s.tayang.filter(t => t.status === 'tayang' && Date.parse(t.waktu) >= minggu).map(t => t.episode)).size
    const m7 = (s.metrik ?? []).filter(m => Date.parse(m.diambil) >= minggu)
    const komisi = jumlahAda(s.metrik ?? [], 'komisi')
    const tertua = minta.reduce((a, p) => Math.min(a, Date.parse(p.diminta) || Infinity), Infinity)
    const biaya = biayaBulanIni(s)
    const jamak = (n, kata) => `${n} ${kata}${n === 1 ? '' : 's'}`
    const sel = (label, nilai, kaki, ke, aksen = false) => h('a', { class: 'kpi-sel' + (aksen ? ' aksen' : ''), href: ke }, h('span', 'kpi-label', label), h('b', 'kpi-nilai', nilai), h('span', 'kpi-kaki', kaki))
    kpi.append(
      sel('In production', angka(eps.filter(e => TAHAP_AKTIF.includes(e.tahap)).length), `${eps.filter(e => e.tahap === 'qc').length} in QC · ${jamak(eps.filter(e => e.tahap === 'ide').length, 'idea')}`, '#/production'),
      sel('Approvals waiting', angka(minta.length), minta.length ? 'Oldest ' + lalu(tertua) : 'All clear', '#/home', minta.length > 0),
      sel('Published, 7 days', angka(tayang7), `${eps.filter(e => e.tahap === 'siap').length} ready to post`, '#/production/publishing'),
      sel('Views, 7 days', ringkas(m7.reduce((a, m) => a + (m.tayangan || 0), 0)), m7.length ? jamak(new Set(m7.map(m => m.episode)).size, 'video') + ' measured' : 'No metrics this week', '#/analytics'),
      sel('Commission', komisi == null ? '–' : komisi.toLocaleString('en-US', { maximumFractionDigits: 2 }), komisi == null ? 'Not recorded yet' : 'Latest per channel', '#/analytics'),
      sel('API cost this month', '≈\u00a0' + rupiah(jumlahRp(biaya)), ringkas(biaya.reduce((a, b) => a + tokenBaris(b), 0)) + ' tokens', '#/expenses'))
  }

  function gambarPipa() {
    const isi = pipa.isi, s = toko.studio
    isi.textContent = ''
    if (!s) return isi.append(toko.studioGalat ? galat(toko.studioGalat, segarkanStudio) : memuat(5))
    const staf = s.karyawan ?? []
    isi.append(diagramAlur(s, staf, menunggu(), toko.keadaan.karyawan))   // daftar tetap: karyawan yang offline tetap punya lajur
    pipaRingkas.textContent = ringkasStatusTim(staf, toko.keadaan.karyawan)
    const batal = s.episode.filter(e => e.tahap === 'batal').length
    if (!s.episode.length) isi.append(kosong('No episodes yet', 'Pak Asep adds ideas every Monday (routine "Slate ide mingguan").', { ikon: 'ide' }))
    else if (batal) isi.append(h('div', 'redup kecil pipa-kaki', `${batal} cancelled`))
  }

  function segarkanTim() {
    const staf = toko.studio?.karyawan ?? toko.keadaan.karyawan.filter(k => k.id !== 'ricko')
    segarkanStatusAlur(pipa.isi, toko.keadaan.karyawan)
    pipaRingkas.textContent = ringkasStatusTim(staf, toko.keadaan.karyawan)
  }

  function gambarAktivitas() {
    const isi = aktivitas.isi, s = toko.studio
    isi.textContent = ''
    if (!s && !toko.interkom.length) return isi.append(memuat(5))
    const baris = [
      ...(s?.log ?? []).map(l => ({ t: Date.parse(l.waktu), oleh: l.oleh, teks: l.pesan, ep: l.episode, jenis: 'log' })),
      ...toko.interkom.map(p => ({ t: p.waktu, oleh: p.dari, ke: p.ke, teks: p.teks, jenis: 'interkom' })),
    ].sort((a, b) => b.t - a.t).slice(0, 12)
    if (!baris.length) return isi.append(kosong('Nothing has happened yet', 'Task Control updates and intercom messages appear here as they happen.', { ikon: 'pesan' }))
    isi.append(daftarAktivitas(baris))
  }

  function gambarJadwal() {
    const isi = jadwal.isi, s = toko.studio
    isi.textContent = ''
    if (!s) return isi.append(memuat(3))
    if (!s.jadwal.length) return isi.append(kosong('No routines', 'Scheduled jobs for the team show up here.', { ikon: 'jam' }))
    const urut = s.jadwal.map(j => ({ j, t: j.aktif ? berikutnya(j) : null })).sort((a, b) => (a.t ?? Infinity) - (b.t ?? Infinity))
    isi.append(h('ul', 'jadwal-mini', urut.slice(0, 5).map(({ j, t }) => h('li', { class: j.aktif ? '' : 'mati' },
      h('span', 'jadwal-kapan', t ? teksKapan(t) : 'Paused'),
      h('div', 'jadwal-apa', h('b', '', j.nama), h('span', '', `${namaOrang(j.karyawan)} · ${teksJadwal(j)}`))))))
  }

  // --- Ready to post: tugas posting Pak Ricko. Digambar ulang hanya kalau barisnya berubah (klik/ketikan tidak hilang). ---
  const namaKanal = Object.fromEntries(KANAL)
  let tandaSiap = null, isian = ''   // isian = baris yang sedang diisi link-nya (episode|kanal|jenis)
  const kunci = t => `${t.episode}|${t.kanal}|${t.jenis}`
  const namaPosting = t => `${namaKanal[t.kanal]} ${(JENIS_POSTING[t.jenis] ?? t.jenis).toLowerCase()}`
  const ulangSiap = () => { tandaSiap = null; gambarSiap() }
  function judulPosting(t, s) {
    const e = s.episode.find(x => x.id === t.episode)
    return h('div', 'siap-judul', h('b', '', `${e?.nomor ? '#' + e.nomor + ' · ' : ''}${e?.judul ?? t.episode}`),
      h('span', 'redup', ` · ${namaPosting(t)}${t.durasi ? ` · ${Math.round(t.durasi)} s` : ''}`))
  }
  function petunjuk(t) {
    if (t.status === 'gagal') return t.catatan || 'Upload failed.'
    if (t.status === 'periksa') return `Sent to ${namaKanal[t.kanal]}${t.diunggah ? ' ' + waktu(t.diunggah) : ''}, not confirmed yet. ` + (t.kanal === 'tiktok' ? "If it's in your drafts, paste the caption and post it." : 'The team checks the channel before sending it again.')
    if (t.kanal === 'tiktok' && t.status === 'dijadwalkan') return `In your TikTok drafts${t.diunggah ? ' since ' + waktu(t.diunggah) : ''}. Paste the caption and post it; it's picked up here on its own.`
    if (t.kanal === 'youtube' && t.status === 'dijadwalkan') return 'Uploaded as private. Set it to Public in YouTube Studio, then press Done.'
    if (t.status === 'dijadwalkan') return `Scheduled${t.waktu ? ' for ' + waktu(t.waktu) : ''}. Press Done and paste the link once it is live.`
    return `Upload it from the ${namaKanal[t.kanal]} app, then press Done and paste the link.`
  }
  function barisSiap(t, s) {
    const aksi = h('div', 'siap-aksi')
    if (isian === kunci(t)) {
      const masukan = h('input', { type: 'url', class: 'masuk', placeholder: `https://www.${t.kanal}.com/...`, 'aria-label': 'Link of the post' })
      const simpan = () => api('studio/tayang', { episode: t.episode, kanal: t.kanal, jenis: t.jenis, url: masukan.value })
        .then(() => { isian = ''; masukan.blur(); kabar('Marked as posted'); ulangSiap(); segarkanStudio() }).catch(e => kabar(e.message, 'gagal'))
      masukan.addEventListener('keydown', e => { if (e.key === 'Enter') simpan(); if (e.key === 'Escape') { isian = ''; masukan.blur(); ulangSiap() } })
      aksi.append(masukan, tombol('Save', { kelas: 'kecil utama', onclick: simpan }), tombol('', { ikon: 'x', kelas: 'kecil ikon-saja', label: 'Cancel', onclick: () => { isian = ''; ulangSiap() } }))
      setTimeout(() => masukan.focus())
    } else {
      if (t.caption) aksi.append(tombol('Caption', { ikon: 'copy', kelas: 'kecil', tip: 'Copy caption', onclick: () => salin(t.caption) }))
      if (t.berkas && bisaDibuka(t.berkas)) aksi.append(tombolBerkas(t.berkas, 'File'))
      if (t.url && t.kanal === 'youtube') aksi.append(h('a', { class: 'tombol kecil', href: t.url, target: '_blank', rel: 'noopener noreferrer' }, 'Open'))
      aksi.append(tombol('Done', { ikon: 'check', kelas: 'kecil', tip: 'I posted it: paste the link', onclick: () => { isian = kunci(t); ulangSiap() } }))
    }
    // baris "Label:" dari publish.md (konten AI / komersial) yang ikut dicatat saat draf dikirim
    const label = ['dijadwalkan', 'periksa'].includes(t.status) && /Label:/.test(t.catatan) ? 'Labels: ' + t.catatan.replace(/^.*Label:\s*/, '') : ''
    return h('li', { class: 'siap-baris' + (t.status === 'gagal' ? ' gagal' : '') },
      h('div', 'siap-teks', judulPosting(t, s), h('small', '', petunjuk(t)), label && h('small', 'redup', label),
        t.berkas && !bisaDibuka(t.berkas) && barisPath(t.berkas, 'Copy folder path')), aksi)
  }
  function gambarSiap() {
    const s = toko.studio
    if (!s) { tandaSiap = null; siap.isi.textContent = ''; return siap.isi.append(toko.studioGalat ? galat(toko.studioGalat, segarkanStudio) : memuat(3)) }
    const aktif = new Set(s.episode.filter(e => e.tahap !== 'batal').map(e => e.id)), hari = Date.now() - 864e5
    const milik = s.tayang.filter(t => aktif.has(t.episode))
    const tugas = milik.filter(t => t.status === 'dijadwalkan' || t.status === 'belum'), gagal = milik.filter(t => t.status === 'gagal'), periksa = milik.filter(t => t.status === 'periksa')
    const baru = milik.filter(t => t.status === 'tayang' && Date.parse(t.waktu) >= hari).sort((a, b) => Date.parse(b.waktu) - Date.parse(a.waktu))
    const cek = s.cekTiktok ?? {}
    const tanda = JSON.stringify([tugas, gagal, periksa, baru.map(kunci), cek, isian])
    if (tanda === tandaSiap) return
    gambarSaatAman(siap.isi, () => {
      tandaSiap = tanda
      siap.kepala.querySelector('.lencana')?.remove()
      if (tugas.length + gagal.length) siap.kepala.querySelector('h2').after(lencana(tugas.length + gagal.length, 'aksen'))
      siap.kanan.textContent = ''
      if (cek.galat) siap.kanan.append(h('span', { class: 'kecil teks-merah', 'data-tip': cek.galat }, "Can't check TikTok"))
      else if (cek.waktu) siap.kanan.append(h('span', 'redup kecil', 'TikTok checked ' + lalu(Date.parse(cek.waktu))))
      siap.isi.textContent = ''
      if (!tugas.length && !gagal.length && !periksa.length && !baru.length) return siap.isi.append(kosong('Nothing to post', 'TikTok drafts, manual uploads, and failed posts show up here.', { ikon: 'kirim' }))
      const kelompok = (judul, daftar) => daftar.length ? h('div', 'siap-kelompok', h('h3', '', judul), h('ul', 'siap-daftar', daftar.map(t => barisSiap(t, s)))) : ''
      siap.isi.append(kelompok('Your turn', tugas), kelompok('Unconfirmed', periksa), kelompok('Failed', gagal))
      if (baru.length) siap.isi.append(h('div', 'siap-kelompok', h('h3', '', 'Posted, last 24 hours'), h('ul', 'siap-baru', baru.map(t => h('li', '',
        /^https:\/\//.test(t.url) ? h('a', { href: t.url, target: '_blank', rel: 'noopener noreferrer' }, namaPosting(t)) : namaPosting(t),
        h('span', 'redup', ` · ${t.episode} · ${lalu(Date.parse(t.waktu))}`))))))
    })
  }

  // --- Recent comments: komentar penonton dari YouTube, Instagram, Facebook (bisa ditarik ulang langsung) ---
  let sedangTarikKom = false
  const tombolSegarKom = tombol('Refresh', {
    ikon: 'segar', kelas: 'kecil hantu', tip: 'Pull latest comments from YouTube, Instagram & Facebook',
    onclick: () => {
      if (sedangTarikKom) return
      sedangTarikKom = true; tombolSegarKom.disabled = true
      api('studio/komentar/tarik', {})
        .then(r => kabar(r.jumlah ? `Pulled ${r.jumlah} comment${r.jumlah === 1 ? '' : 's'} (${r.diperiksa} posts checked)` : `Checked ${r.diperiksa} posts · no comments yet`))
        .catch(e => kabar(e.message, 'gagal'))
        .finally(() => { sedangTarikKom = false; tombolSegarKom.disabled = false; segarkanStudio() })
    },
  })
  komentar.kanan.append(tombolSegarKom)
  const NADA_KANAL = { youtube: 'merah', instagram: 'aksen', facebook: 'biru', tiktok: 'abu' }
  function gambarKomentar() {
    const isi = komentar.isi, s = toko.studio
    isi.textContent = ''
    komentar.kepala.querySelector('.lencana')?.remove()
    if (!s) return isi.append(toko.studioGalat ? galat(toko.studioGalat, segarkanStudio) : memuat(4))
    const daftar = (s.komentar ?? []).slice(0, 15)
    if (daftar.length) komentar.kepala.querySelector('h2').after(lencana(daftar.length))
    if (!daftar.length) {
      isi.append(kosong('No comments yet', 'Press Refresh to pull comments from YouTube, Instagram, and Facebook.', { ikon: 'pesan' }))
    } else {
      isi.append(h('ul', 'komentar-daftar', daftar.map(c => {
        const namaK = namaKanal[c.kanal] ?? c.kanal
        const penulis = !c.penulis || c.penulis === '-' ? 'Viewer' : c.penulis
        const jenis = c.jenis && c.jenis !== 'utama' ? ` · ${(JENIS_POSTING[c.jenis] ?? c.jenis).toLowerCase()}` : ''
        const kapan = c.waktu || c.diambil
        return h('li', 'komentar-baris',
          h('div', 'komentar-atas',
            pil(namaK, NADA_KANAL[c.kanal] ?? 'abu', false),
            h('a', { class: 'ep-id', href: '#/production/' + c.episode }, c.episode),
            h('b', 'komentar-penulis', penulis),
            jenis && h('span', 'redup kecil', jenis),
            c.suka > 0 && h('span', 'redup kecil', `· ${angka(c.suka)} likes`),
            h('span', 'komentar-waktu', kapan ? lalu(kapan) : ''),
            /^https?:\/\//i.test(c.url) && h('a', { class: 'tombol ikon-saja hantu kecil', href: c.url, target: '_blank', rel: 'noopener noreferrer', 'aria-label': `Open post on ${namaK}`, 'data-tip': 'Open post' }, ikon('external', 13))),
          h('p', 'komentar-teks', c.teks))
      })))
    }
    const ttKom = (s.metrik ?? []).filter(m => m.kanal === 'tiktok').reduce((a, m) => a + (Number(m.komentar) || 0), 0)
    isi.append(h('p', 'redup kecil kaki-panel', ttKom > 0
      ? `Pulled from YouTube, Instagram & Facebook. TikTok has ${angka(ttKom)} comments (TikTok's public API only provides counts — view text in the app).`
      : 'Pulled from YouTube, Instagram & Facebook. TikTok\'s public API only exposes comment counts.'))
  }

  const gambarKuota = () => { kuota.isi.textContent = ''; kuota.isi.append(kuotaRinci(toko.keadaan.kuota)) }

  const semua = () => { gambarPerlu(); gambarSiap(); gambarKpi(); gambarPipa(); gambarKomentar(); gambarAktivitas(); gambarJadwal(); gambarKuota() }
  semua()
  ctx.dengar('studio', () => { if (menunggu().length) muatKonten(true); gambarPerlu(); gambarSiap(); gambarKpi(); gambarPipa(); gambarKomentar(); gambarAktivitas(); gambarJadwal() })
  ctx.dengar('state', () => { gambarPerlu(); segarkanTim(); gambarKuota() })
  ctx.dengar('interkom', gambarAktivitas)
  ctx.setiap(5000, segarkanTim)      // teks santai dari simulasi (matcha, onsen, ...) berubah tanpa siaran server
  ctx.setiap(60000, () => { gambarKomentar(); gambarAktivitas(); gambarJadwal(); gambarKpi(); ulangSiap() })   // "5m ago" tetap benar
}
