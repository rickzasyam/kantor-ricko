// Panel Studio (Task Control Unlayer): persetujuan yang menunggu Pak Ricko, pipeline produksi,
// status tayang per kanal, jadwal karyawan, dan aktivitas. Berdiri sendiri (modul terpisah dari
// utama.js): membaca /api/studio dan mendengarkan event 'studio' dari server.
// Semua teks antarmuka berbahasa Inggris; data selalu lewat textContent, tidak pernah innerHTML.
const token = new URLSearchParams(location.search).get('token') || ''
const el = (tag, kelas, teks) => { const e = document.createElement(tag); if (kelas) e.className = kelas; if (teks !== undefined) e.textContent = teks; return e }
const $ = id => document.getElementById(id)

const GERBANG = { topik: 'Topic', storyboard: 'Storyboard', final: 'Final cut' }
const KANAL = [['tiktok', 'TikTok'], ['instagram', 'Instagram'], ['youtube', 'YouTube'], ['facebook', 'Facebook']]
const STATUS = { belum: 'Not yet', dijadwalkan: 'Scheduled', tayang: 'Live', gagal: 'Failed' }
const KEPUTUSAN = { setuju: 'Approved', revisi: 'Changes requested', tolak: 'Rejected' }
const HARI = ['', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

const api = (jalur, isi) => fetch('/api/' + jalur, {
  method: isi ? 'POST' : 'GET',
  headers: { Authorization: 'Bearer ' + token, ...(isi ? { 'Content-Type': 'application/json' } : {}) },
  body: isi ? JSON.stringify(isi) : undefined,
}).then(async r => { const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || 'Server error ' + r.status); return j })

let data = null, terbuka = false, galat = '', tertunda = false
const catatan = new Map()    // draf catatan per id persetujuan, supaya tidak hilang saat panel digambar ulang
const sibuk = new Set()

const nama = id => data?.karyawan.find(k => k.id === id)?.nama ?? (id === 'ricko' ? 'Pak Ricko' : id || '-')
const judul = id => data?.episode.find(e => e.id === id)?.judul ?? ''
function lalu(iso) {
  const t = Date.parse(iso)
  if (!t) return ''
  const m = Math.round((Date.now() - t) / 60000)
  return m < 1 ? 'just now' : m < 60 ? m + ' min ago' : m < 1440 ? Math.round(m / 60) + ' h ago' : Math.round(m / 1440) + ' d ago'
}
const jamLokal = iso => { const d = new Date(iso); return Number.isNaN(+d) ? '' : `${HARI[d.getDay() || 7]} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}` }

function bagian(judulBagian, ket) {
  const s = el('section', 'st-bagian'), h = el('h3', '', judulBagian)
  if (ket !== undefined) h.append(el('span', 'st-hitung', String(ket)))
  s.append(h)
  return s
}

function kartuPersetujuan(p) {
  const k = el('div', 'st-kartu st-minta')
  const atas = el('div', 'st-atas')
  atas.append(el('b', '', p.episode), el('span', 'st-judul', p.judul), el('span', 'st-lencana', GERBANG[p.gerbang] ?? p.gerbang), el('span', 'st-lencana ver', p.versi))
  k.append(atas)
  if (p.file) {
    const f = el('div', 'st-file'), t = el('code', '', p.file), salin = el('button', 'tombol kecil', 'Copy')
    salin.onclick = () => navigator.clipboard?.writeText(p.file).then(() => { salin.textContent = 'Copied' }, () => { salin.textContent = 'Copy failed' }).finally(() => setTimeout(() => { salin.textContent = 'Copy' }, 1500))
    f.append(t, salin); k.append(f)
  }
  k.append(el('div', 'redup', `Requested by ${nama(p.diminta_oleh)} · ${lalu(p.diminta)}`))
  if (p.catatan) k.append(el('div', 'st-catatan', p.catatan))
  const note = el('textarea'); note.rows = 2; note.maxLength = 500; note.placeholder = 'Optional note for the team'
  note.value = catatan.get(p.id) ?? ''
  note.oninput = () => catatan.set(p.id, note.value)
  const baris = el('div', 'kaki')
  const tombol = (teks, keputusan, kelas) => {
    const b = el('button', 'tombol ' + (kelas || ''), teks)
    b.disabled = sibuk.has(p.id)
    b.onclick = () => putus(p, keputusan, note.value)
    return b
  }
  baris.append(tombol('Approve', 'setuju', 'utama'), tombol('Request changes', 'revisi'))
  if (p.gerbang === 'topik') baris.append(tombol('Reject', 'tolak', 'bahaya'))
  k.append(note, baris)
  return k
}

function putus(p, keputusan, teks) {
  sibuk.add(p.id); galat = ''; gambar()
  api('studio/putus', { episode: p.episode, gerbang: p.gerbang, versi: p.versi, keputusan, catatan: teks.trim() })
    .then(() => { catatan.delete(p.id) })
    .catch(e => { galat = String(e.message || e) })
    .finally(() => { sibuk.delete(p.id); return segarkan(true) })
}

function gambarMenunggu(j) {
  const minta = data.persetujuan.filter(p => p.status === 'menunggu')
  const s = bagian('Waiting for you', minta.length)
  if (!minta.length) s.append(el('div', 'redup', 'Nothing is waiting for your approval.'))
  for (const p of minta) s.append(kartuPersetujuan(p))
  const putusan = data.persetujuan.filter(p => p.status !== 'menunggu').slice(0, 5)
  if (putusan.length) {
    const u = el('div', 'st-riwayat')
    for (const p of putusan) u.append(el('div', 'redup', `${p.episode} ${GERBANG[p.gerbang] ?? p.gerbang} ${p.versi}: ${KEPUTUSAN[p.status] ?? p.status} · ${lalu(p.diputus)}`))
    s.append(u)
  }
  j.append(s)
}

function gambarPipeline(j) {
  const aktif = data.episode.filter(e => e.tahap !== 'batal')
  const s = bagian('Pipeline', aktif.length), papan = el('div', 'st-papan')
  for (const t of data.tahap.filter(t => t.id !== 'batal')) {
    const kol = el('div', 'st-kolom'), isi = aktif.filter(e => e.tahap === t.id), h = el('h4', '', t.label)
    h.append(el('span', 'st-hitung', String(isi.length)))
    kol.append(h)
    for (const e of isi) {
      const c = el('div', 'st-kartu kecil'), a = el('div', 'st-atas')
      a.append(el('b', '', e.id), ...(e.versi ? [el('span', 'st-lencana ver', e.versi)] : []))
      c.append(a, el('div', 'st-judul', e.judul))
      const info = []
      if (e.pic) info.push(nama(e.pic))
      if (e.tenggat) info.push('due ' + e.tenggat)
      if (info.length) c.append(el('div', 'redup', info.join(' · ')))
      if (data.persetujuan.some(p => p.episode === e.id && p.status === 'menunggu')) c.classList.add('minta')
      kol.append(c)
    }
    if (!isi.length) kol.append(el('div', 'st-kosong', '–'))
    papan.append(kol)
  }
  s.append(papan); j.append(s)
}

function gambarTayang(j) {
  const eps = data.episode.filter(e => ['siap', 'tayang', 'evaluasi'].includes(e.tahap))
  const s = bagian('Publishing', eps.length)
  if (!eps.length) s.append(el('div', 'redup', 'No episode is ready to post yet.'))
  for (const e of eps) {
    const baris = el('div', 'st-tayang'), kiri = el('div', 'st-judul')
    kiri.append(el('b', '', e.id + ' '), e.judul)
    baris.append(kiri)
    for (const [kunci, label] of KANAL) {
      const t = data.tayang.find(x => x.episode === e.id && x.kanal === kunci), status = t?.status ?? 'belum'
      const chip = /^https?:\/\//i.test(t?.url ?? '') ? el('a', 'st-chip') : el('span', 'st-chip')
      if (chip.tagName === 'A') { chip.href = t.url; chip.target = '_blank'; chip.rel = 'noopener noreferrer'; chip.title = t.url }
      chip.dataset.status = status
      chip.append(el('b', '', label), el('small', '', STATUS[status] ?? status))
      baris.append(chip)
    }
    s.append(baris)
  }
  j.append(s)
}

function gambarJadwal(j) {
  const s = bagian('Schedule', data.jadwal.length)
  if (!data.jadwal.length) s.append(el('div', 'redup', 'No scheduled tasks.'))
  for (const x of data.jadwal) {
    const b = el('div', 'st-jadwal' + (x.aktif ? '' : ' mati'))
    const hari = x.hari ? x.hari.split(',').map(h => HARI[h]).join(' ') : 'Every day'
    const kiri = el('div'); kiri.append(el('b', '', x.nama), el('div', 'redup', `${nama(x.karyawan)} · ${hari} · ${x.jam}`))
    const terakhir = el('div', 'redup', x.terakhir ? 'Last run ' + jamLokal(x.terakhir) : 'Never run')
    const sakelar = el('button', 'tombol kecil' + (x.aktif ? ' utama' : ''), x.aktif ? 'On' : 'Off')
    sakelar.title = x.aktif ? 'Turn off' : 'Turn on'
    sakelar.onclick = () => { sakelar.disabled = true; api('studio/jadwal/' + x.id, { aktif: !x.aktif }).catch(e => { galat = String(e.message || e) }).finally(() => segarkan(true)) }
    b.append(kiri, terakhir, sakelar); s.append(b)
  }
  j.append(s)
}

function gambarLog(j) {
  const s = bagian('Activity'), kotak = el('div', 'st-log')
  if (!data.log.length) kotak.append(el('div', 'redup', 'Nothing has happened yet.'))
  for (const l of data.log) {
    const b = el('div', 'st-baris'), pesan = el('span', '', l.pesan)
    b.append(el('span', 'redup', lalu(l.waktu)), el('b', '', nama(l.oleh)), ...(l.episode ? [el('span', 'st-lencana', l.episode)] : []), pesan)
    kotak.append(b)
  }
  s.append(kotak); j.append(s)
}

function gambar() {
  const akar = $('studio')
  if (data) {
    const l = $('lencana')
    l.hidden = !data.menunggu; l.textContent = String(data.menunggu)
  }
  if (!terbuka) return
  // sedang mengetik: jangan merebut fokus, gambar ulang setelah selesai
  if (akar.contains(document.activeElement) && /^(INPUT|TEXTAREA)$/.test(document.activeElement.tagName)) { tertunda = true; return }
  tertunda = false
  const gulir = akar.querySelector('.isi')?.scrollTop ?? 0
  akar.textContent = ''
  const j = el('div', 'jendela lebar'), kepala = el('header'), x = el('button', 'tutup', '✕')
  x.title = 'Close (Esc)'; x.onclick = tutup
  kepala.append(el('span', 'cap', 'U'), el('h2', '', 'STUDIO'), x)
  j.append(kepala)
  const isi = el('div', 'isi st-isi')
  if (!data) isi.append(el('div', 'redup', galat || 'Loading studio…'))
  else {
    if (galat) isi.append(el('div', 'kabar gagal', galat))
    gambarMenunggu(isi); gambarPipeline(isi); gambarTayang(isi); gambarJadwal(isi); gambarLog(isi)
  }
  j.append(isi); akar.append(j)
  isi.scrollTop = gulir
}

function segarkan(simpanGalat = false) {
  return api('studio').then(d => { data = d; if (!simpanGalat) galat = '' }).catch(e => { galat = String(e.message || e) }).finally(gambar)
}
function bukaPanel() { terbuka = true; $('studio').hidden = false; gambar(); segarkan() }
function tutup() { terbuka = false; $('studio').hidden = true; $('studio').textContent = '' }

$('btn-studio').onclick = bukaPanel
$('studio').onmousedown = e => { if (e.target === $('studio')) tutup() }
$('studio').addEventListener('focusout', () => { if (tertunda) setTimeout(gambar, 0) })
document.addEventListener('keydown', e => { if (e.key === 'Escape' && terbuka) tutup() })

const es = new EventSource('/api/events?token=' + encodeURIComponent(token))
es.addEventListener('studio', e => { try { data = JSON.parse(e.data); galat = ''; gambar() } catch {} })
es.onopen = () => { segarkan() }
