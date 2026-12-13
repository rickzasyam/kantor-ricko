// Halaman Channels: satu kartu per platform (status, akun, cara posting, kredensial bertopeng, tayang
// terakhir) dan program afiliasi. Kredensial hanya DIKIRIM ke server (disimpan lokal di .kantor-ricko);
// server tidak pernah mengembalikan nilainya, hanya { ada, ujung, diubah }. Posting otomatis belum dibuat.
import { h, ikon, pil, lalu, panel, memuat, galat, tombol, segmen, kabar } from './ui.js'
import { api, ambil, lupakan, token } from './data.js'

const STATUS = { belum: ['Not set up', 'mati'], akun: ['Account created', 'biru'], api: ['API connected', 'hijau'] }
const SAMBUNG = {
  meta: { id: 'meta', judul: 'Meta connection', nama: 'Facebook & Instagram', siap: k => k.nilai.app_id && k.rahasia.app_secret?.ada, petunjuk: 'In your Meta app, add this to Facebook Login > Settings > Valid OAuth Redirect URIs:', belum: 'Save the Meta App ID and App secret first (Edit).' },
  youtube: { id: 'youtube', judul: 'Google connection', nama: 'YouTube', siap: k => k.nilai.client_id && k.rahasia.client_secret?.ada, petunjuk: 'In Google Cloud, add this to your OAuth client > Authorized redirect URIs:', belum: 'Save the Client ID and Client secret first (Edit).' },
  tiktok: { id: 'tiktok', judul: 'TikTok connection', nama: 'TikTok', siap: k => k.nilai.client_key && k.rahasia.client_secret?.ada, petunjuk: 'In your TikTok app, add this to Login Kit > Redirect URI:', belum: 'Save the Client key and Client secret first (Edit).' },
}
const MONOGRAM = { tiktok: 'Tt', instagram: 'Ig', youtube: 'Yt', facebook: 'Fb', 'tiktok-shop': 'TS', shopee: 'Sp' }

export function pasang(wadah, rute, ctx) {
  const isi = h('div', 'kanal-hal')
  wadah.append(isi)
  let data = null, gagal = null
  const sunting = new Set()           // id kartu yang sedang disunting: tidak ditimpa saat ada siaran 'kanal'
  const kartu = new Map()

  function muat(segar) {
    ambil('kanal', segar).then(d => { data = d.kanal; gagal = null }).catch(e => { gagal = e }).finally(gambar)
  }

  function gambar() {
    if (!data) { isi.textContent = ''; return isi.append(gagal ? galat(gagal, () => muat(true)) : memuat(6)) }
    if (!isi.querySelector('.kanal-grid')) {
      isi.textContent = ''
      isi.append(h('div', 'catatan-info', ikon('info', 16), h('p', '', h('b', '', 'Auto-posting works for Instagram, Facebook and YouTube; TikTok gets a draft. '),
        'Connect them once (Facebook, YouTube and TikTok cards); after your final approval Ujang posts there through the API. TikTok videos land in your TikTok inbox: open TikTok, paste the caption Ujang sends, and tap Post. Keys saved here stay on this PC (in the .kantor-ricko folder) and are never shown again.')))
      for (const [jenis, judul, ket] of [['sosial', 'Social channels', 'Where Unlayer videos are published'], ['afiliasi', 'Affiliate programs', 'Product links in video descriptions']]) {
        const p = panel(judul, { id: 'kanal-' + jenis })
        p.kanan.append(h('span', 'redup kecil', ket))
        p.isi.append(h('div', { class: 'kanal-grid', 'data-jenis': jenis }))
        isi.append(p.akar)
      }
    }
    for (const k of data) {
      const lama = kartu.get(k.id), tanda = JSON.stringify(k)
      if (lama && (sunting.has(k.id) || lama.tanda === tanda)) continue   // sedang disunting / tidak berubah: biarkan
      const baru = kartuLihat(k)
      if (lama) lama.replaceWith(baru); else isi.querySelector(`.kanal-grid[data-jenis="${k.jenis}"]`)?.append(baru)
      kartu.set(k.id, baru)
    }
  }

  const kepalaKartu = (k, ...kanan) => h('header', 'kanal-kepala', h('span', { class: 'monogram', 'aria-hidden': 'true' }, MONOGRAM[k.id] ?? k.nama.slice(0, 2)), h('div', 'kanal-nama', h('h3', '', k.nama), h('span', 'redup kecil', k.jenis === 'sosial' ? (k.mode === 'api' ? 'Posting through the API' : 'Posting by hand') : 'Affiliate program')), ...kanan)

  function kartuLihat(k) {
    const [teks, nada] = STATUS[k.status] ?? [k.status, 'abu']
    const baris = (label, ...isiBaris) => [h('dt', '', label), h('dd', '', ...isiBaris)]
    const akun = k.akun.handle || k.akun.url
      ? [k.akun.handle ? k.akun.handle + ' ' : '', /^https?:\/\//i.test(k.akun.url) && h('a', { class: 'tautan-luar', href: k.akun.url, target: '_blank', rel: 'noopener noreferrer', 'data-tip': k.akun.url, 'aria-label': `Open ${k.nama} profile` }, k.akun.handle ? '' : k.akun.url, ikon('external', 13))]
      : [h('span', 'redup', 'No account yet')]
    const kunci = k.kolom.map(c => {
      if (!c.rahasia) return h('li', '', h('span', '', c.label), k.nilai[c.id] ? h('code', '', k.nilai[c.id]) : h('span', 'redup', 'Not set'))
      const r = k.rahasia[c.id]
      return h('li', '', h('span', '', c.label), r?.ada ? h('span', 'rahasia-ada', ikon('kunci', 13), `Saved, ends ${r.ujung}`) : h('span', 'redup', 'Not set'))
    })
    const t = k.tayang
    const el = h('article', { class: 'kanal-kartu', 'aria-label': k.nama },
      kepalaKartu(k, pil(teks, nada)),
      h('dl', 'fakta',
        ...baris('Account', ...akun),
        k.akun.catatan && baris('Notes', k.akun.catatan),
        k.jenis === 'sosial' && baris('Posts', t.jumlah ? `${t.jumlah} published` : h('span', 'redup', 'Nothing published yet'),
          t.terakhir && h('span', 'redup', ` · last `), t.terakhir && h('a', { class: 'ep-id', href: '#/production/' + t.terakhir.episode }, t.terakhir.episode), t.terakhir && h('span', 'redup', ' ' + lalu(t.terakhir.waktu)))),
      h('div', 'kanal-kunci', h('h4', '', k.kolom.some(c => c.rahasia) ? 'API credentials' : 'IDs'), h('ul', '', kunci)),
      k.id === 'facebook' && sambung(k, SAMBUNG.meta),
      k.id === 'youtube' && sambung(k, SAMBUNG.youtube),
      k.id === 'tiktok' && sambung(k, SAMBUNG.tiktok),
      k.id === 'instagram' && h('p', 'redup kecil', 'Connected together with Facebook: use Connect on the Facebook card.'),
      h('div', 'kanal-kaki', tombol('Edit', { ikon: 'kunci', kelas: 'kecil', label: `Edit ${k.nama}`, onclick: () => { sunting.add(k.id); const b = tukar(k.id, kartuSunting(k)); b.querySelector('[role=radio][aria-checked=true]')?.focus() } })))
    el.tanda = JSON.stringify(k)
    return el
  }
  /** Tombol Connect Meta: membuka Facebook Login; kembaliannya (/oauth/meta) menyimpan token Page + Instagram. */
  /** Tombol Connect: membuka login Meta/Google; kembaliannya (/oauth/<id>) menyimpan kunci di kartu. */
  function sambung(k, s) {
    const siap = s.siap(k)
    const kembali = location.origin + '/oauth/' + s.id
    return h('div', 'kanal-kunci',
      h('h4', '', s.judul),
      h('p', 'redup kecil', s.petunjuk),
      h('code', '', kembali),
      !location.origin.startsWith('https:') && h('p', 'redup kecil', 'Open the office from its Tailscale address (https://…ts.net) before you connect, so this address matches.'),
      h('div', 'kanal-kaki', siap
        ? h('a', { class: 'tombol utama kecil', href: `/api/${s.id}/connect?token=${encodeURIComponent(token)}&asal=${encodeURIComponent(location.origin)}`, target: '_blank', rel: 'noopener' }, (k.status === 'api' ? 'Reconnect ' : 'Connect ') + s.nama)
        : h('span', 'redup kecil', s.belum)))
  }
  /** Ganti kartu di tempatnya; kembalikan kartu baru. */
  function tukar(id, baru) { kartu.get(id).replaceWith(baru); kartu.set(id, baru); return baru }

  function kartuSunting(k) {
    const d = { status: k.status, mode: k.mode, rahasia: {} }
    const id = s => `kn-${k.id}-${s}`
    const isian = (kunci, label, nilai, { bantuan, jenis = 'text', panjang = 300 } = {}) => h('div', 'isian',
      h('label', { for: id(kunci) }, label), h(jenis === 'textarea' ? 'textarea' : 'input', { id: id(kunci), class: 'masuk', type: jenis === 'textarea' ? null : jenis, rows: jenis === 'textarea' ? '2' : null, maxlength: String(panjang), value: nilai ?? '', autocomplete: 'off', spellcheck: 'false' }),
      bantuan && h('small', 'redup', bantuan))
    const handle = isian('handle', 'Handle', k.akun.handle, { panjang: 120 }), url = isian('url', 'Profile URL', k.akun.url, { panjang: 500 }), catatan = isian('catatan', 'Notes', k.akun.catatan, { jenis: 'textarea', panjang: 1000 })
    const polos = k.kolom.filter(c => !c.rahasia).map(c => isian(c.id, c.label, k.nilai[c.id], { bantuan: c.bantuan, panjang: 300 }))
    const rahasia = k.kolom.filter(c => c.rahasia).map(c => isianRahasia(k, c, d))
    const simpan = tombol('Save', { ikon: 'check', kelas: 'utama', tipe: 'submit' })
    const batal = tombol('Cancel', { onclick: () => { sunting.delete(k.id); tukar(k.id, kartuLihat(k)).querySelector('.kanal-kaki button')?.focus() } })
    const form = h('form', { class: 'kanal-kartu sunting', 'aria-label': `Edit ${k.nama}` },
      kepalaKartu(k),
      h('div', 'isian', h('span', 'label', 'Status'), segmen(Object.entries(STATUS).map(([v, [t]]) => [v, t]), d.status, v => { d.status = v }, 'Status')),
      k.jenis === 'sosial' && h('div', 'isian', h('span', 'label', 'Posting'), segmen([['manual', 'By hand'], ['api', 'Through the API']], d.mode, v => { d.mode = v }, 'Posting mode')),
      h('div', 'isian-grid', handle, url), catatan,
      (polos.length || rahasia.length) && h('fieldset', 'kunci-set', h('legend', '', 'Credentials'), ...polos, ...rahasia),
      h('div', 'kanal-kaki', batal, simpan))
    form.onsubmit = ev => {
      ev.preventDefault()
      const nilai = el => form.querySelector('#' + CSS.escape(id(el))).value
      const isi = { status: d.status, akun: { handle: nilai('handle').trim(), url: nilai('url').trim(), catatan: nilai('catatan').trim() } }
      if (k.jenis === 'sosial') isi.mode = d.mode
      const np = Object.fromEntries(k.kolom.filter(c => !c.rahasia).map(c => [c.id, nilai(c.id).trim()]))
      if (Object.keys(np).length) isi.nilai = np
      const rh = {}
      for (const c of k.kolom.filter(c => c.rahasia)) {
        const masuk = form.querySelector('#' + CSS.escape(id(c.id)))
        if (d.rahasia[c.id] === null) rh[c.id] = null
        else if (masuk && masuk.value.trim()) rh[c.id] = masuk.value.trim()
      }
      if (Object.keys(rh).length) isi.rahasia = rh
      simpan.disabled = batal.disabled = true
      api('kanal/' + k.id, isi)
        .then(baru => {
          form.querySelectorAll('input[type=password]').forEach(i => { i.value = '' })   // rahasia tidak dibiarkan di halaman
          sunting.delete(k.id); lupakan('kanal')
          data = data.map(x => x.id === k.id ? baru : x)
          tukar(k.id, kartuLihat(baru)).querySelector('.kanal-kaki button')?.focus()
          kabar(`${k.nama} saved`)
        })
        .catch(e => { kabar(e.message, 'gagal'); simpan.disabled = batal.disabled = false })
    }
    return form
  }

  function isianRahasia(k, c, d) {
    const r = k.rahasia[c.id], idMasuk = `kn-${k.id}-${c.id}`
    const masuk = () => h('input', { id: idMasuk, class: 'masuk', type: 'password', autocomplete: 'new-password', spellcheck: 'false', maxlength: '4096', placeholder: r?.ada ? 'Paste the new value' : 'Paste to save', 'aria-describedby': idMasuk + '-b' })
    const wadahIsi = h('div', 'rahasia-isi')
    function ada() {
      wadahIsi.textContent = ''
      if (d.rahasia[c.id] === null) return wadahIsi.append(h('span', 'rahasia-hapus', 'Will be removed when you save'), tombol('Undo', { kelas: 'kecil hantu', onclick: () => { delete d.rahasia[c.id]; ada() } }))
      if (!r?.ada || d.rahasia[c.id] === 'ganti') return wadahIsi.append(...[masuk(), r?.ada && tombol('Keep current', { kelas: 'kecil hantu', onclick: () => { delete d.rahasia[c.id]; ada() } })].filter(Boolean))
      wadahIsi.append(h('span', 'rahasia-ada', ikon('kunci', 13), `Saved, ends ${r.ujung}`, r.diubah && h('span', 'redup', ' · ' + lalu(r.diubah))),
        tombol('Replace', { kelas: 'kecil', onclick: () => { d.rahasia[c.id] = 'ganti'; ada(); wadahIsi.querySelector('input')?.focus() } }),
        tombol('Remove', { kelas: 'kecil bahaya', onclick: () => { d.rahasia[c.id] = null; ada() } }))
    }
    ada()
    return h('div', 'isian', h('label', { for: idMasuk }, c.label), wadahIsi, h('small', { class: 'redup', id: idMasuk + '-b' }, c.bantuan))
  }

  muat()
  ctx.dengar('kanal', () => muat(true))
}
