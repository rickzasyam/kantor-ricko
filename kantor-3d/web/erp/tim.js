// Halaman Team (#/team/<id>): daftar karyawan + rincian satu orang (potret 3D, status, energi/fokus,
// episode yang dipegang, jadwal rutin) dan pengaturan Staff lama: model AI, job desk, simpan & buka ulang.
// "Save & restart" memanggil rute buka-ulang yang ASLI (membuka ulang karyawan di PC); jangan diklik di server uji.
import { h, ikon, pil, avatar, meter, panel, kosong, memuat, galat, tombol, kabar, gambarSaatAman } from './ui.js'
import { toko, api, ambil, lupakan, namaOrang } from './data.js'
import { statusOrang, NADA_TAHAP, labelTahap, daftarAktivitas, berikutnya, teksKapan, teksJadwal } from './bersama.js'
import { potret } from '../tokoh.js'

export function pasang(wadah, rute, ctx) {
  let pilih = rute.sisa[0] ?? null, data = null, galatData = null
  const draf = {}                  // perubahan yang belum disimpan, per karyawan (tidak hilang saat pindah orang)
  const pesan = {}                 // hasil simpan terakhir per karyawan: [teks, nada]
  let tutupPotret = null

  const daftar = h('nav', { class: 'tim-daftar panel', 'aria-label': 'Employees' })
  const rinci = h('div', 'tim-rinci')
  wadah.append(h('div', 'halaman-isi tim', daftar, rinci))

  function muat(segar) {
    ambil('karyawan', segar).then(d => { data = d; galatData = null; gambarSemua() }).catch(e => { galatData = e; gambarSemua() })
  }
  const staf = () => data?.karyawan ?? toko.keadaan.karyawan.filter(k => k.id !== 'ricko')
  const hidup = id => toko.keadaan.karyawan.find(k => k.id === id) ?? { id, hadir: false, status: 'off' }

  function gambarDaftar() {
    daftar.textContent = ''
    const s = staf()
    if (!s.length) { daftar.append(galatData ? galat(galatData, () => muat(true)) : memuat(6)); return }
    daftar.append(h('ul', 'tim-baris-semua', s.map(k => {
      const [, label, nada, kegiatan] = statusOrang(hidup(k.id))
      return h('li', '', h('a', { class: 'tim-baris', href: '#/team/' + k.id, 'aria-current': k.id === pilih ? 'true' : null },
        avatar(k.id, k.nama, 30),
        h('span', 'tim-baris-teks', h('b', '', k.nama), h('small', '', kegiatan || k.jabatan)),
        pil(label, nada)))
    })))
  }

  function gambarRinci() {
    tutupPotret?.(); tutupPotret = null
    rinci.textContent = ''
    const s = staf()
    if (!s.length) return
    const dasar = s.find(k => k.id === pilih) ?? s[0]
    pilih = dasar.id
    ctx.subjudul(dasar.nama)
    const k = data?.karyawan.find(a => a.id === pilih)

    // --- kepala: potret + identitas + status ---
    const bingkai = h('div', 'tim-potret', avatar(dasar.id, dasar.nama, 64))
    const status = h('div', 'tim-status')
    rinci.append(h('section', { class: 'panel tim-kepala', 'aria-label': dasar.nama }, bingkai,
      h('div', 'tim-identitas', h('h2', '', dasar.nama), h('p', 'redup', dasar.jabatan + (k?.role && k.role !== dasar.jabatan ? ' · ' + k.role : '')), status)))
    gambarStatus(status, dasar.id)
    pasangPotret(bingkai, dasar.id)

    const kiri = h('div', 'kolom')
    kanan = h('div', 'kolom')
    rinci.append(h('div', 'tim-kolom', kiri, kanan))

    // --- pengaturan Staff: model AI + job desk ---
    const atur = panel('Model and job desk', { id: 'tim-atur' })
    kiri.append(atur.akar)
    if (!k) atur.isi.append(galatData ? galat(galatData, () => muat(true)) : memuat(4))
    else isiPengaturan(atur.isi, k)
    gambarKanan()
  }

  /** Kolom kanan (episode, jadwal, aktivitas): digambar ulang saat data studio berubah, tanpa menyentuh form & potret. */
  let kanan = null
  function gambarKanan() {
    if (!kanan) return
    kanan.textContent = ''
    const dasar = staf().find(k => k.id === pilih)
    // --- episode yang dipegang ---
    const ep = (toko.studio?.episode ?? []).filter(e => e.pic === pilih && !['batal', 'evaluasi'].includes(e.tahap))
    const pe = panel('Episodes', { id: 'tim-ep', hitung: ep.length })
    pe.isi.append(ep.length ? h('ul', 'daftar-polos', ep.map(e => h('li', 'baris-ep',
      h('a', { class: 'ep-id', href: '#/production/' + e.id }, e.id), h('span', 'sel-judul', e.judul), pil(labelTahap(e.tahap), NADA_TAHAP[e.tahap] ?? 'abu', false))))
      : kosong('No episodes assigned', `${dasar?.nama ?? 'This person'} does not own an active episode.`, { ikon: 'production' }))
    kanan.append(pe.akar)

    // --- jadwal rutin ---
    const jd = (toko.studio?.jadwal ?? []).filter(j => j.karyawan === pilih)
    const pj = panel('Routines', { id: 'tim-jadwal', hitung: jd.length, tautan: ['Schedule', '#/production/schedule'] })
    pj.isi.append(jd.length ? h('ul', 'daftar-polos', jd.map(j => {
      const t = j.aktif ? berikutnya(j) : null
      return h('li', 'baris-jadwal', h('span', 'sel-judul', h('b', '', j.nama), h('small', 'redup', teksJadwal(j))),
        j.aktif ? h('span', 'redup kecil', t ? 'Next ' + teksKapan(t) : '') : pil('Paused', 'mati'))
    })) : kosong('No routines', 'Routines are jobs this person runs on a fixed schedule.', { ikon: 'jam' }))
    kanan.append(pj.akar)

    // --- aktivitas terakhir ---
    const log = [
      ...(toko.studio?.log ?? []).filter(l => l.oleh === pilih).map(l => ({ t: Date.parse(l.waktu), oleh: l.oleh, teks: l.pesan, ep: l.episode, jenis: 'log' })),
      ...toko.interkom.filter(p => p.dari === pilih || p.ke === pilih).map(p => ({ t: p.waktu, oleh: p.dari, ke: p.ke, teks: p.teks, jenis: 'interkom' })),
    ].sort((a, b) => b.t - a.t).slice(0, 8)
    const pa = panel('Recent activity', { id: 'tim-aktivitas' })
    pa.isi.append(log.length ? daftarAktivitas(log) : kosong('Nothing logged yet', '', { ikon: 'pesan' }))
    kanan.append(pa.akar)
  }

  function gambarStatus(wadahStatus, id) {
    const o = hidup(id), [, label, nada, kegiatan] = statusOrang(o)
    const q = toko.keadaan.kuota?.limaJam
    const energi = q ? (q.reset * 1000 < Date.now() ? 100 : Math.max(0, 100 - q.persen)) : null
    wadahStatus.textContent = ''
    wadahStatus.append(h('div', 'tim-status-baris', pil(label, nada), kegiatan && h('span', 'redup', kegiatan)),
      h('div', 'tim-meter',
        h('div', { 'data-tip': 'Share of the 5-hour Claude quota still left (shared by the whole team)' }, h('div', 'kuota-label', h('span', '', 'Energy'), h('b', '', energi == null ? '–' : Math.round(energi) + '% left')),
          meter(energi ?? 0, { label: 'Energy, quota left', nada: energi != null && energi < 15 ? 'merah' : energi != null && energi < 40 ? 'amber' : 'hijau' })),
        h('div', { 'data-tip': 'Share of the conversation memory (context) still free' }, h('div', 'kuota-label', h('span', '', 'Focus'), h('b', '', o.konteks == null ? '–' : (100 - o.konteks) + '% free')),
          meter(o.konteks == null ? 0 : 100 - o.konteks, { label: 'Focus, context free', nada: 'biru' }))))
  }

  // Potret 3D memakai konteks WebGL sendiri: hanya setelah model karakter dimuat oleh kantor 3D.
  function pasangPotret(bingkai, id) {
    if (!toko.kantor || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const kv = h('canvas', { width: 120, height: 150, 'aria-hidden': 'true' })
    try {
      bingkai.textContent = ''; bingkai.append(kv)
      tutupPotret = potret(id, kv)
    } catch (e) { console.warn('Potret gagal:', e); bingkai.textContent = ''; bingkai.append(avatar(id, namaOrang(id), 64)) }
  }

  function isiPengaturan(isi, k) {
    const d = draf[k.id] ??= { model: k.model, jobdesk: [...k.jobdesk] }
    const beda = () => d.model !== k.model || JSON.stringify(d.jobdesk) !== JSON.stringify(k.jobdesk)

    const pilihan = [...data.model]
    if (d.model && !pilihan.some(m => m.nilai === d.model)) pilihan.push({ nilai: d.model, label: d.model, ket: '' })
    const sel = h('select', { id: 'tim-model', class: 'masuk' }, pilihan.map(m => h('option', { value: m.nilai }, m.label + (m.nilai === k.modelBawaan ? ' (default)' : ''))))
    sel.value = d.model
    const ket = h('p', { class: 'bantuan', id: 'tim-model-ket' })
    const isiKet = () => {
      const m = pilihan.find(a => a.nilai === sel.value), bawaan = pilihan.find(a => a.nilai === k.modelBawaan)?.label ?? (k.modelBawaan || 'none')
      ket.textContent = `${m?.ket ? m.ket + '. ' : ''}Default for ${k.nama}: ${bawaan}.`
    }
    sel.setAttribute('aria-describedby', 'tim-model-ket')
    sel.onchange = () => { d.model = sel.value; isiKet(); segarkanTombol() }
    isiKet()

    const daftarTugas = h('ol', 'tugas')
    const masuk = h('input', { type: 'text', class: 'masuk', maxlength: '300', placeholder: 'Add a duty, then press Enter', 'aria-label': 'New duty' })
    function gambarTugas() {
      daftarTugas.textContent = ''
      if (!d.jobdesk.length) daftarTugas.append(h('li', 'tugas-kosong', 'No extra duties yet.'))
      d.jobdesk.forEach((t, i) => daftarTugas.append(h('li', '', h('span', '', t),
        h('button', { type: 'button', class: 'tombol ikon-saja kecil hantu', 'aria-label': `Remove duty: ${t}`, 'data-tip': 'Remove', onclick: () => {
          d.jobdesk.splice(i, 1); gambarTugas(); segarkanTombol()
          ;(daftarTugas.querySelectorAll('button')[Math.min(i, d.jobdesk.length - 1)] ?? masuk).focus()
        } }, ikon('x', 14)))))
    }
    const tambahkan = () => {
      const t = masuk.value.replace(/\s+/g, ' ').trim()
      if (!t) return
      if (d.jobdesk.length >= 30) return kabar('A job desk holds at most 30 duties', 'gagal')
      d.jobdesk.push(t); masuk.value = ''; gambarTugas(); segarkanTombol()
    }
    masuk.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); tambahkan() } }
    gambarTugas()

    const info = h('p', { class: 'bantuan hasil-simpan', role: 'status' })
    const simpan = tombol('Save', { onclick: () => kirim(false) })
    const ulang = tombol('Save & restart', { ikon: 'segar', kelas: 'utama', onclick: () => kirim(true), tip: `Saves, then reopens ${k.nama} so the change applies now. A busy employee is left alone.` })
    const batal = tombol('Discard', { kelas: 'hantu', onclick: () => { delete draf[k.id]; delete pesan[k.id]; gambarRinci() } })
    function segarkanTombol() {
      const ubah = beda()
      simpan.disabled = !ubah; batal.hidden = !ubah
      const [teks, nada] = pesan[k.id] ?? [ubah ? 'Unsaved changes.' : `Changes apply after ${k.nama} restarts.`, ubah ? 'amber' : '']
      info.textContent = teks; info.dataset.nada = nada
    }
    function kirim(restart) {
      simpan.disabled = ulang.disabled = true
      info.textContent = restart ? 'Saving and restarting…' : 'Saving…'; info.dataset.nada = ''
      api('karyawan/' + k.id, { model: d.model, jobdesk: d.jobdesk })
        .then(() => { k.model = d.model; k.jobdesk = [...d.jobdesk]; lupakan('karyawan'); return restart ? api(`karyawan/${k.id}/buka-ulang`, {}) : { hasil: 'saved' } })
        .then(r => {
          pesan[k.id] = r.hasil === 'saved' ? [`Saved. Applies when ${k.nama} restarts.`, 'hijau']
            : r.hasil === 'restarted' ? [`Saved. ${k.nama} is restarting (about a minute).`, 'hijau']
            : r.hasil === 'busy' ? [`Saved, but ${k.nama} is busy. Restart later to apply.`, 'amber']
            : ['Saved, but the restart failed. Use Update Kantor or Buka Kantor on the desktop.', 'merah']
          kabar(pesan[k.id][0], pesan[k.id][1] === 'merah' ? 'gagal' : 'baik')
        })
        .catch(e => { pesan[k.id] = [String(e.message || e), 'merah']; kabar(pesan[k.id][0], 'gagal') })
        .finally(() => { simpan.disabled = false; ulang.disabled = false; segarkanTombol(); setTimeout(() => { delete pesan[k.id] }, 8000) })
    }
    segarkanTombol()

    isi.append(
      h('div', 'isian', h('label', { for: 'tim-model' }, 'AI model'), sel, ket),
      h('div', 'isian', h('span', { class: 'label', id: 'tim-tugas-judul' }, 'Job desk'),
        h('p', 'bantuan', `Standing duties for ${k.nama}, on top of the base role. Any language works.`),
        daftarTugas,
        h('div', 'baris-tambah', masuk, tombol('Add', { ikon: 'tambah', onclick: tambahkan }))),
      h('div', 'kaki-form', ulang, simpan, batal, info))
  }

  function gambarSemua() { gambarDaftar(); gambarSaatAman(rinci, gambarRinci) }

  // status & meter diperbarui tanpa membangun ulang form (yang bisa sedang diisi)
  const segarkanHidup = () => { gambarDaftar(); const st = rinci.querySelector('.tim-status'); if (st && pilih) gambarStatus(st, pilih) }
  ctx.dengar('state', segarkanHidup)
  ctx.setiap(2000, segarkanHidup)
  ctx.dengar('studio', gambarKanan)
  ctx.dengar('interkom', gambarKanan)
  ctx.dengar('kantor', () => { const b = rinci.querySelector('.tim-potret'); if (b && !tutupPotret) pasangPotret(b, pilih) })
  gambarSemua()
  muat()

  return {
    rute(r) { pilih = r.sisa[0] ?? pilih; gambarDaftar(); gambarRinci(); rinci.querySelector('h2')?.scrollIntoView({ block: 'nearest' }) },
    lepas() { tutupPotret?.(); tutupPotret = null },
  }
}
