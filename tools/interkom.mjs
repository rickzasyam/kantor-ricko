// Interkom hybrid Kantor Ricko: jembatan komunikasi antar-karyawan Claude Code dan Antigravity.
//
// Setiap pesan yang dikirim lewat alat ini:
//   1. Masuk ke kotak masuk penerima (~/.kantor-ricko/interkom-inbox/<tujuan>.jsonl)
//      supaya karyawan Antigravity (lewat jembatan-agy.mjs) atau Claude (lewat penjaga `tunggu`)
//      langsung terbangun membawa isi pesannya.
//   2. Dicatat ringkasannya ke ~/.kantor-ricko/kantor-interkom.jsonl untuk animasi Kantor 3D.
//   3. Disalin ke channel Discord #ruang-rapat lewat webhook (format sama dengan interkom-log.mjs).
//
// Pemakaian (dari folder karyawan/<id> atau root repo):
//   node tools/interkom.mjs kirim <id-tujuan> "<pesan>" [--dari <id-pengirim>]
//   node tools/interkom.mjs tunggu <id-karyawan> [--maks-jam 12]
//   node tools/interkom.mjs baca <id-karyawan>
//
// Env pengujian: KANTOR_DIR, INTERKOM_WEBHOOK_FILE, KANTOR_INTERKOM_POLL_MS.

import {
  appendFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  renameSync,
  writeFileSync,
} from 'node:fs'
import { homedir } from 'node:os'
import { basename, dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = dirname(fileURLToPath(import.meta.url))
const ROOT = resolve(HERE, '..')
const DISCORD_LIMIT = 2000

export function dirKantor() {
  return process.env.KANTOR_DIR ?? join(homedir(), '.kantor-ricko')
}

export function dirInbox() {
  return join(dirKantor(), 'interkom-inbox')
}

export function daftarKaryawan() {
  try {
    return JSON.parse(readFileSync(join(ROOT, 'tools', 'karyawan.json'), 'utf8'))
  } catch {
    return []
  }
}

export function petaNama() {
  const peta = {}
  for (const k of daftarKaryawan()) peta[k.id] = k.nama
  return peta
}

export function normalisasiId(mentah) {
  const s = String(mentah ?? '').trim().toLowerCase()
  if (s === 'asep' || s === 'pak asep' || s === 'pak_asep') return 'pak-asep'
  return s
}

/** Ringkasan satu baris untuk gelembung obrolan Kantor 3D: kalimat pertama, tanpa markdown, maks 90 huruf. */
export function ringkas(pesan) {
  const bersih = String(pesan ?? '')
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/[*_`#>|]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
  const kalimat = bersih.match(/^.{12,}?[.!?](?=\s|$)/)?.[0] ?? bersih
  return kalimat.length > 90 ? kalimat.slice(0, 89).trimEnd() + '…' : kalimat
}

/** Tebak ID pengirim dari direktori kerja (karyawan/<id>) bila --dari tidak diisi. */
export function tebakPengirim(cwd = process.cwd()) {
  const peta = petaNama()
  const nama = basename(resolve(cwd)).toLowerCase()
  return peta[nama] ? nama : ''
}

/** Kirim salinan pesan interkom ke Discord #ruang-rapat lewat webhook (tanpa mengganggu alur bila gagal). */
async function kirimWebhook(namaPengirim, namaPenerima, pesan) {
  const webhookFile =
    process.env.INTERKOM_WEBHOOK_FILE ??
    join(homedir(), '.claude', 'channels', 'kantor-ricko', 'ruang-rapat-webhook.txt')
  if (!existsSync(webhookFile)) return false
  const url = readFileSync(webhookFile, 'utf8').trim()
  if (!url) return false

  let text = `📞 **${namaPengirim} → ${namaPenerima}**\n${pesan}`
  const chunks = []
  while (text.length > 0) {
    chunks.push(text.slice(0, DISCORD_LIMIT))
    text = text.slice(DISCORD_LIMIT)
  }
  for (const content of chunks) {
    await fetch(`${url}?wait=true`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        content,
        username: `Interkom · ${namaPengirim}`,
        allowed_mentions: { parse: [] },
      }),
    })
  }
  return true
}

/** Kirim pesan interkom dari satu karyawan ke rekan lainnya. */
export async function kirimInterkom({ dari, ke, pesan }) {
  const peta = petaNama()
  const idDari = normalisasiId(dari)
  const idKe = normalisasiId(ke)
  const teks = String(pesan ?? '').trim()

  if (!idDari || !peta[idDari]) {
    throw new Error(`Pengirim tidak dikenal: "${dari}". Karyawan valid: ${Object.keys(peta).join(', ')}`)
  }
  if (!idKe || !peta[idKe]) {
    throw new Error(`Penerima tidak dikenal: "${ke}". Karyawan valid: ${Object.keys(peta).join(', ')}`)
  }
  if (idDari === idKe) {
    throw new Error('Tidak bisa mengirim interkom ke diri sendiri.')
  }
  if (!teks) {
    throw new Error('Isi pesan interkom tidak boleh kosong.')
  }

  const waktu = Date.now()
  const id = `${waktu}-${process.pid}-${Math.random().toString(36).slice(2, 7)}`
  const dir = dirKantor()
  const inbox = dirInbox()
  mkdirSync(inbox, { recursive: true })

  // 1. Tulis ke kotak masuk penerima (dibaca jembatan-agy.mjs atau penjaga `tunggu`).
  const item = { id, dari: idDari, ke: idKe, pesan: teks, waktu }
  appendFileSync(join(inbox, `${idKe}.jsonl`), JSON.stringify(item) + '\n', 'utf8')

  // 2. Catat ringkasan untuk animasi Kantor 3D.
  const barisKantor = { id, dari: idDari, ke: idKe, teks: ringkas(teks), waktu }
  appendFileSync(join(dir, 'kantor-interkom.jsonl'), JSON.stringify(barisKantor) + '\n', 'utf8')

  // 3. Salin ke Discord #ruang-rapat.
  try {
    await kirimWebhook(peta[idDari], peta[idKe], teks)
  } catch {
    // Jangan pernah gagalkan pengiriman interkom lokal hanya karena webhook Discord sementara bermasalah.
  }

  return item
}

function bacaCursor(id) {
  const f = join(dirInbox(), `${id}.cursor`)
  try {
    const n = Number(readFileSync(f, 'utf8').trim())
    return Number.isFinite(n) && n >= 0 ? n : 0
  } catch {
    return 0
  }
}

function tulisCursor(id, offset) {
  const inbox = dirInbox()
  mkdirSync(inbox, { recursive: true })
  const f = join(inbox, `${id}.cursor`)
  writeFileSync(f + '.tmp', String(offset), 'utf8')
  renameSync(f + '.tmp', f)
}

/** Ambil semua pesan belum terbaca untuk karyawan <id>, lalu majukan kursornya. */
export function ambilPesanBaru(idKaryawan) {
  const id = normalisasiId(idKaryawan)
  const file = join(dirInbox(), `${id}.jsonl`)
  if (!existsSync(file)) return []
  const buf = readFileSync(file)
  let offset = bacaCursor(id)
  if (offset > buf.length) offset = 0
  if (offset === buf.length) return []
  const potongan = buf.subarray(offset).toString('utf8')
  tulisCursor(id, buf.length)
  const hasil = []
  for (const baris of potongan.split('\n')) {
    if (!baris.trim()) continue
    try {
      hasil.push(JSON.parse(baris))
    } catch {}
  }
  return hasil
}

/** Format pesan masuk agar langsung jelas bagi karyawan (Claude maupun Antigravity). */
export function formatPesanMasuk(daftar, idPenerima) {
  const peta = petaNama()
  const bagian = daftar.map(m => {
    const nama = peta[m.dari] ?? m.dari
    const jam = new Date(m.waktu || Date.now()).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })
    return `📞 INTERKOM MASUK [${jam}] dari ${nama} (${m.dari}):\n${m.pesan}`
  })
  return (
    bagian.join('\n\n---\n\n') +
    `\n\n(Untuk membalas rekan di Antigravity, jalankan: node ../../tools/interkom.mjs kirim <id> "<pesan>". Setelah selesai, jalankan lagi penjaga di latar belakang: node ../../tools/interkom.mjs tunggu ${idPenerima})`
  )
}

/**
 * Penjaga kotak masuk interkom untuk karyawan Claude (pola sama dengan unlayer.mjs tunggu):
 * diam di latar belakang (0 kuota Claude) sampai ada pesan masuk, lalu keluar membawa isinya.
 * Penjaga yang lebih baru menggantikan yang lama lewat file penanda PID.
 */
export async function tungguInterkom(idKaryawan, { maksJam = 12, intervalMs } = {}) {
  const peta = petaNama()
  const id = normalisasiId(idKaryawan)
  if (!id || !peta[id]) throw new Error(`Karyawan tidak dikenal: "${idKaryawan}"`)

  const inbox = dirInbox()
  mkdirSync(inbox, { recursive: true })
  const token = `${process.pid}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
  const filePenjaga = join(inbox, `${id}.penjaga`)
  writeFileSync(filePenjaga, token, 'utf8')

  const poll = Math.max(100, Number(intervalMs ?? process.env.KANTOR_INTERKOM_POLL_MS ?? 1500))
  const batas = Date.now() + maksJam * 3600 * 1000

  while (Date.now() < batas) {
    // Cek apakah penjaga ini sudah digantikan penjaga yang lebih baru.
    try {
      if (readFileSync(filePenjaga, 'utf8').trim() !== token) return null
    } catch {}

    const baru = ambilPesanBaru(id)
    if (baru.length) return formatPesanMasuk(baru, id)

    await new Promise(r => setTimeout(r, poll))
  }
  return `Tidak ada interkom masuk dalam ${maksJam} jam terakhir. Jalankan lagi: node ../../tools/interkom.mjs tunggu ${id}`
}

function uraiArgumen(argv) {
  const pos = []
  const opsi = {}
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    if (a.startsWith('--')) {
      const k = a.slice(2)
      const v = argv[i + 1]
      if (v === undefined || v.startsWith('--')) opsi[k] = true
      else { opsi[k] = v; i++ }
    } else {
      pos.push(a)
    }
  }
  return { pos, opsi }
}

async function main() {
  const [perintah, ...sisa] = process.argv.slice(2)
  const { pos, opsi } = uraiArgumen(sisa)

  if (perintah === 'kirim') {
    const ke = pos[0]
    const pesan = opsi.file ? readFileSync(opsi.file, 'utf8') : pos.slice(1).join(' ')
    const dari = opsi.dari || tebakPengirim()
    if (!ke || !pesan) {
      console.error('Pakai: node tools/interkom.mjs kirim <id-tujuan> "<pesan>" [--dari <id-pengirim>] [--file <path>]')
      process.exit(2)
    }
    const hasil = await kirimInterkom({ dari, ke, pesan })
    const peta = petaNama()
    console.log(`Terkirim: ${peta[hasil.dari]} → ${peta[hasil.ke]}`)
    return
  }

  if (perintah === 'baca') {
    const id = pos[0] || tebakPengirim()
    if (!id) {
      console.error('Pakai: node tools/interkom.mjs baca <id-karyawan>')
      process.exit(2)
    }
    const baru = ambilPesanBaru(id)
    console.log(baru.length ? formatPesanMasuk(baru, normalisasiId(id)) : 'Tidak ada pesan interkom baru.')
    return
  }

  if (perintah === 'tunggu') {
    const id = pos[0] || tebakPengirim()
    const maksJam = opsi['maks-jam'] === undefined ? 12 : Number(opsi['maks-jam'])
    if (!id || !Number.isFinite(maksJam) || maksJam <= 0) {
      console.error('Pakai: node tools/interkom.mjs tunggu <id-karyawan> [--maks-jam 12]')
      process.exit(2)
    }
    const teks = await tungguInterkom(id, { maksJam })
    console.log(teks ?? 'Penjaga interkom digantikan penjaga yang lebih baru. Tidak perlu dijalankan lagi.')
    return
  }

  console.error('Perintah: kirim | baca | tunggu')
  process.exit(2)
}

if (process.argv[1] && resolve(process.argv[1]).toLowerCase() === resolve(fileURLToPath(import.meta.url)).toLowerCase()) {
  main().catch(e => {
    console.error('Gagal:', e.message)
    process.exit(1)
  })
}
