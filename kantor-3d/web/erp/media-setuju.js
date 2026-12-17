// Pemilihan video pratinjau terbaru untuk kartu persetujuan (Needs you & detail Production).
// Murni tanpa DOM/EventSource supaya mudah diuji langsung lewat node --test.

const VIDEO_EXT = /\.(?:mp4|webm|mov)$/i
const TURUNAN = /(?:[-_](?:pembuka-[a-z0-9]+|cuplikan|fakta|ig|unggah|klip|clip|shorts?))(?:[-_.]|$)/i
const PREVIZ = /^(?:previz|preview)(?:[-_.]|$)/i

const esc = s => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const namaFile = p => String(p || '').split(/[\\/]/).pop()

export const adalahVideo = p => VIDEO_EXT.test(String(p || ''))
export const adalahTurunan = nama => TURUNAN.test(String(nama || ''))
export const adalahPreviz = nama => PREVIZ.test(String(nama || ''))

/** Cocokkan tag versi (mis. "v08") secara persis pada batas pemisah nama berkas. */
export function cocokVersi(nama, versi) {
  if (!versi) return false
  return new RegExp(`(?:^|[-_])${esc(versi)}(?:[-_.]|$)`, 'i').test(String(nama || ''))
}

/** Cek apakah nama dasar berkas video (mis. "previz-v03" atau "UNL-018_v08") disebut jelas di catatan. */
function disebutDiCatatan(catatan, nama) {
  if (!catatan || !nama) return false
  const dasar = String(nama).replace(VIDEO_EXT, '')
  if (dasar.length < 4) return false
  return new RegExp(`(?:^|[^a-z0-9_-])${esc(dasar)}(?:\\.(?:mp4|webm|mov))?(?=$|[^a-z0-9_-])`, 'i').test(String(catatan))
}

/** Label singkat berbahasa Inggris untuk tombol varian/turunan di pemutar kartu persetujuan. */
export function labelVarian(nama, namaUtama = '') {
  const s = String(nama || '')
  const pembuka = /[-_]pembuka-([a-z0-9]+)(?:[-_.]|$)/i.exec(s)
  if (pembuka) return `Opening ${pembuka[1].toUpperCase()}`
  if (/[-_]cuplikan(?:[-_.]|$)/i.test(s)) return 'Clip'
  if (/[-_]fakta(?:[-_.]|$)/i.test(s)) return 'Fact'
  if (/[-_]ig(?:[-_.]|$)/i.test(s)) return 'IG'
  if (/[-_]unggah(?:[-_.]|$)/i.test(s)) return 'Upload'
  const dasar = String(namaUtama || '').replace(VIDEO_EXT, '')
  const sisa = dasar && s.toLowerCase().startsWith(dasar.toLowerCase())
    ? s.slice(dasar.length).replace(/^[-_]+/, '').replace(VIDEO_EXT, '')
    : s.replace(VIDEO_EXT, '')
  return sisa || s
}

const urutanVarian = nama => {
  const s = String(nama || '')
  if (/[-_]pembuka-/i.test(s)) return 0
  if (/[-_]cuplikan(?:[-_.]|$)/i.test(s)) return 1
  if (/[-_]fakta(?:[-_.]|$)/i.test(s)) return 2
  if (/[-_]ig(?:[-_.]|$)/i.test(s)) return 3
  return 4
}

/**
 * Pilih video utama (terbaru/sesuai permintaan) dan video pendamping (Pembuka B, cuplikan, fakta)
 * untuk satu kartu persetujuan. Mengembalikan null jika belum ada video (mis. gerbang topik atau
 * storyboard yang baru punya gambar papan cerita).
 */
export function pilihVideoPersetujuan(p, render = []) {
  const urut = []
  const sudah = new Set()
  for (const r of [...(render ?? [])].sort((a, b) => Date.parse(b.diubah || 0) - Date.parse(a.diubah || 0))) {
    const kunci = String(r?.nama || '').toLowerCase()
    if (!kunci || sudah.has(kunci)) continue
    sudah.add(kunci)
    urut.push(r)
  }

  let utama = null
  if (adalahVideo(p?.file)) {
    const namaCari = namaFile(p.file).toLowerCase()
    utama = urut.find(r => String(r.path || '').toLowerCase() === String(p.file).toLowerCase())
      ?? urut.find(r => r.nama.toLowerCase() === namaCari)
      ?? { nama: namaFile(p.file), path: p.file, ukuran: null, diubah: null }
  } else {
    if (p?.gerbang === 'topik' || !urut.length) return null
    const pokok = urut.filter(r => !adalahTurunan(r.nama))
    const daftar = pokok.length ? pokok : urut
    if (p?.gerbang === 'final') {
      utama = daftar.find(r => !adalahPreviz(r.nama) && disebutDiCatatan(p.catatan, r.nama))
        ?? daftar.find(r => !adalahPreviz(r.nama) && cocokVersi(r.nama, p.versi))
        ?? daftar.find(r => !adalahPreviz(r.nama))
        ?? daftar[0]
        ?? urut[0]
    } else {
      // Gerbang storyboard/lainnya: nomor versi previz berjalan sendiri dari versi storyboard,
      // jadi dahulukan sebutan eksplisit di catatan, lalu previz utama terbaru.
      utama = daftar.find(r => disebutDiCatatan(p?.catatan, r.nama))
        ?? daftar.find(r => adalahPreviz(r.nama))
        ?? daftar[0]
        ?? urut[0]
    }
  }
  if (!utama) return null

  const dasar = utama.nama.replace(VIDEO_EXT, '').toLowerCase()
  const versiUtama = (/(?:^|[-_])(v\d{2,3})(?:[-_.]|$)/i.exec(utama.nama) ?? [])[1]?.toLowerCase() ?? ''
  const utamaPreviz = adalahPreviz(utama.nama)

  const pendamping = urut
    .filter(r => {
      const n = r.nama.toLowerCase()
      if (n === utama.nama.toLowerCase()) return false
      if (n.startsWith(dasar + '-') || n.startsWith(dasar + '_')) return true
      return !utamaPreviz && !adalahPreviz(r.nama) && adalahTurunan(r.nama) && versiUtama && cocokVersi(r.nama, versiUtama)
    })
    .sort((a, b) => urutanVarian(a.nama) - urutanVarian(b.nama) || Date.parse(b.diubah || 0) - Date.parse(a.diubah || 0))
    .map(r => ({ ...r, label: labelVarian(r.nama, utama.nama) }))

  return { utama, pendamping }
}
