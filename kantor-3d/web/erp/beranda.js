// Halaman Home: yang perlu Pak Ricko dulu (persetujuan + karyawan yang tertahan di terminal), lalu
// tim saat ini, angka kunci, pipeline per tahap, aktivitas (log Task Control + interkom), jadwal
// berikutnya, dan kuota Claude. Tiap panel digambar ulang hanya saat datanya sendiri berubah.
import { h, pil, lalu, angka, ringkas, panel, kosong, memuat, galat, avatar, lencana, gambarSaatAman } from './ui.js'
import { toko, ambil, segarkanStudio, menunggu, tertahan, namaOrang, TAHAP_AKTIF } from './data.js'
import { kartuPersetujuan } from './persetujuan.js'
import { statusOrang, kuotaRinci, daftarAktivitas, teksKapan, berikutnya, teksJadwal } from './bersama.js'

export function pasang(wadah, rute, ctx) {
  const perlu = panel('Needs you', { id: 'perlu-kamu', kelas: 'panel-perlu' })
  const tim = panel('Team', { id: 'tim-kini', tautan: ['Team', '#/team'] })
  const pipa = panel('Pipeline', { id: 'pipa', tautan: ['Production', '#/production'] })
  const aktivitas = panel('Activity', { id: 'aktivitas', tautan: ['All activity', '#/production/activity'] })
  const jadwal = panel('Up next', { id: 'jadwal-berikut', tautan: ['Schedule', '#/production/schedule'] })
  const kuota = panel('Claude quota', { id: 'kuota-panel' })
  const kpi = h('section', { class: 'kpi', 'aria-label': 'Key numbers' })
  wadah.append(h('div', 'beranda', perlu.akar, tim.akar, kpi, h('div', 'kolom', pipa.akar, aktivitas.akar), h('div', 'kolom', jadwal.akar, kuota.akar)))

  let dokumen = {}   // dokumen per episode dari /api/konten, untuk tautan "baca dulu" di kartu persetujuan
  ambil('konten').then(d => { dokumen = Object.fromEntries(d.episode.map(e => [e.id, e.dokumen])); tandaSetuju = ''; gambarPerlu() }).catch(() => {})

  // Kartu persetujuan hanya dibangun ulang kalau daftarnya berubah: siaran 'state' datang tiap detik
  // saat karyawan bekerja, dan membangun ulang di tengah klik akan menelan klik itu.
  const wadahSetuju = h('div', 'daftar-setuju'), wadahTahan = h('div', 'daftar-tahan'), wadahKosong = h('div')
  perlu.isi.append(wadahSetuju, wadahTahan, wadahKosong)
  let tandaSetuju = null
  function gambarPerlu() {
    const minta = menunggu(), tahan = tertahan()
    perlu.kepala.querySelector('.lencana')?.remove()
    if (minta.length + tahan.length) perlu.kepala.querySelector('h2').after(lencana(minta.length + tahan.length, 'aksen'))
    const tanda = (toko.studio ? 'ada' : toko.studioGalat ? 'galat' : 'muat') + minta.map(p => p.id).join()
    if (tanda !== tandaSetuju) gambarSaatAman(wadahSetuju, () => {
      tandaSetuju = tanda
      wadahSetuju.textContent = ''
      if (!toko.studio && !toko.studioGalat) return wadahSetuju.append(memuat(4))
      if (toko.studioGalat && !toko.studio) wadahSetuju.append(galat(toko.studioGalat, segarkanStudio))
      for (const p of minta) wadahSetuju.append(kartuPersetujuan(p, dokumen[p.episode]))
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

  function gambarTim() {
    const isi = tim.isi, staf = toko.keadaan.karyawan.filter(k => k.id !== 'ricko')
    isi.textContent = ''
    if (!staf.length) return isi.append(toko.terhubung ? kosong('No staff found', 'tools/karyawan.json lists the team.') : memuat(6))
    const ul = h('ul', 'daftar-tim')
    for (const k of staf) {
      const [kode, label, nada, kegiatan] = statusOrang(k)
      const milik = (toko.studio?.episode ?? []).find(e => e.pic === k.id && !['batal', 'evaluasi'].includes(e.tahap))
      ul.append(h('li', '', h('a', { class: 'tim-baris', href: '#/team/' + k.id, 'data-status': kode },
        avatar(k.id, k.nama, 30),
        h('div', 'tim-teks', h('div', 'tim-nama', h('b', '', k.nama), h('span', '', k.jabatan)),
          h('div', 'tim-kegiatan', kegiatan || (milik ? '' : '—'), kegiatan && milik ? ' · ' : '', milik ? `${milik.id} ${milik.judul}` : '')),
        pil(label, nada))))
    }
    isi.append(ul)
  }

  function gambarKpi() {
    kpi.textContent = ''
    const s = toko.studio
    if (!s) return kpi.append(memuat(1))
    const eps = s.episode, minta = menunggu(), minggu = Date.now() - 7 * 864e5
    const tayang7 = new Set(s.tayang.filter(t => t.status === 'tayang' && Date.parse(t.waktu) >= minggu).map(t => t.episode)).size
    const m7 = (s.metrik ?? []).filter(m => Date.parse(m.diambil) >= minggu)
    const komisi = (s.metrik ?? []).reduce((a, m) => a + (m.komisi || 0), 0)
    const tertua = minta.reduce((a, p) => Math.min(a, Date.parse(p.diminta) || Infinity), Infinity)
    const jamak = (n, kata) => `${n} ${kata}${n === 1 ? '' : 's'}`
    const sel = (label, nilai, kaki, ke, aksen = false) => h('a', { class: 'kpi-sel' + (aksen ? ' aksen' : ''), href: ke }, h('span', 'kpi-label', label), h('b', 'kpi-nilai', nilai), h('span', 'kpi-kaki', kaki))
    kpi.append(
      sel('In production', angka(eps.filter(e => TAHAP_AKTIF.includes(e.tahap)).length), `${eps.filter(e => e.tahap === 'qc').length} in QC · ${jamak(eps.filter(e => e.tahap === 'ide').length, 'idea')}`, '#/production'),
      sel('Approvals waiting', angka(minta.length), minta.length ? 'Oldest ' + lalu(tertua) : 'All clear', '#/home', minta.length > 0),
      sel('Published, 7 days', angka(tayang7), `${eps.filter(e => e.tahap === 'siap').length} ready to post`, '#/production/publishing'),
      sel('Views, 7 days', ringkas(m7.reduce((a, m) => a + (m.tayangan || 0), 0)), m7.length ? jamak(new Set(m7.map(m => m.episode)).size, 'video') + ' measured' : 'No metrics this week', '#/analytics'),
      sel('Commission', komisi.toLocaleString('en-US', { maximumFractionDigits: 2 }), 'Latest per channel', '#/analytics'))
  }

  function gambarPipa() {
    const isi = pipa.isi, s = toko.studio
    isi.textContent = ''
    if (!s) return isi.append(toko.studioGalat ? galat(toko.studioGalat, segarkanStudio) : memuat(5))
    const tahap = s.tahap.filter(t => t.id !== 'batal'), maks = Math.max(1, ...tahap.map(t => s.episode.filter(e => e.tahap === t.id).length))
    const ul = h('ul', 'pipa')
    for (const t of tahap) {
      const eps = s.episode.filter(e => e.tahap === t.id)
      ul.append(h('li', '', h('a', { class: 'pipa-baris' + (eps.length ? '' : ' nol'), href: '#/production?tahap=' + t.id, 'aria-label': `${t.label}: ${eps.length}` },
        h('span', 'pipa-label', t.label),
        h('span', 'pipa-batang', h('i', { style: `width:${eps.length / maks * 100}%` })),
        h('b', 'pipa-n', String(eps.length)),
        h('span', 'pipa-ep', eps.map(e => e.id).join(' ')))))
    }
    isi.append(ul)
    const batal = s.episode.filter(e => e.tahap === 'batal').length
    if (!s.episode.length) isi.append(kosong('No episodes yet', 'Pak Asep adds ideas every Monday (routine "Slate ide mingguan").', { ikon: 'ide' }))
    else if (batal) isi.append(h('div', 'redup kecil pipa-kaki', `${batal} cancelled`))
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

  const gambarKuota = () => { kuota.isi.textContent = ''; kuota.isi.append(kuotaRinci(toko.keadaan.kuota)) }

  const semua = () => { gambarPerlu(); gambarTim(); gambarKpi(); gambarPipa(); gambarAktivitas(); gambarJadwal(); gambarKuota() }
  semua()
  ctx.dengar('studio', () => { gambarPerlu(); gambarTim(); gambarKpi(); gambarPipa(); gambarAktivitas(); gambarJadwal() })
  ctx.dengar('state', () => { gambarPerlu(); gambarTim(); gambarKuota() })
  ctx.dengar('interkom', gambarAktivitas)
  ctx.setiap(5000, gambarTim)        // teks santai dari simulasi (matcha, onsen, ...) berubah tanpa siaran server
  ctx.setiap(60000, () => { gambarAktivitas(); gambarJadwal(); gambarKpi() })   // "5m ago" tetap benar
}
