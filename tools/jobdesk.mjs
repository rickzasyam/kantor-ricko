// Hook SessionStart karyawan: membacakan "jobdesk tambahan" yang diatur Pak Ricko lewat dashboard
// Staff di Kantor 3D. Apa pun yang dicetak hook SessionStart masuk ke konteks karyawan, jadi
// daftar ini terbaca setiap sesi dibuka, dilanjutkan, atau selesai dipadatkan (compact).
//
// Daftarnya disimpan di ~/.kantor-ricko/kantor-karyawan.json (di luar repo, ditulis server Kantor 3D
// Office). Kosong / belum ada = tidak mencetak apa-apa. Script biasa, tidak memakai kuota Claude.
//
// Pemakaian (di kantor-settings.json tiap karyawan): node tools/jobdesk.mjs <id karyawan>
import { existsSync, readFileSync } from 'node:fs'
import { dirInbox, petaNama, ringkas } from './interkom.mjs'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const id = process.argv[2] ?? ''
const dir = process.env.KANTOR_DIR ?? join(homedir(), '.kantor-ricko')   // env: untuk pengujian
let daftar = []
try { daftar = JSON.parse(readFileSync(join(dir, 'kantor-karyawan.json'), 'utf8'))[id]?.jobdesk ?? [] } catch {}

if (Array.isArray(daftar) && daftar.length) {
  process.stdout.write(
    'Jobdesk tambahan dari Pak Ricko (diatur lewat dashboard kantor; berlaku bersama job description di CLAUDE.md-mu):\n' +
    daftar.map(t => `- ${t}`).join('\n') + '\n',
  )
}

// Tugas terbuka dari Task Control: meja dibersihkan tiap dini hari (tools/meja-bersih.ps1), jadi
// karyawan perlu tahu lagi episode mana yang sedang ia pegang. Database belum ada = diam saja.
const fileDb = join(dir, 'unlayer.db')
if (id && existsSync(fileDb)) {
  try {
    const S = await import(pathToFileURL(join(dirname(fileURLToPath(import.meta.url)), '..', 'kantor-3d', 'studio.mjs')).href)
    const db = S.buka(fileDb)
    process.stdout.write(S.tugasKaryawan(db, id))
    db.close()
    const pb = S.ringkasanPlaybook()
    if (pb) process.stdout.write('\n' + pb)
  } catch (e) { process.stdout.write(`(Tugas terbuka gagal dibaca dari Task Control: ${e.message}. Jalankan: node ../../tools/unlayer.mjs daftar)\n`) }
}

// Tugas dari rekan sering datang lewat interkom untuk episode yang PIC-nya orang lain, jadi tidak ada di
// daftar di atas dan hilang saat meja dibersihkan. Bacakan lagi yang terakhir beserta balasan karyawan ini.
const bacaBaris = f => {
  try { return readFileSync(f, 'utf8').split('\n').flatMap(b => { try { return [JSON.parse(b)] } catch { return [] } }) } catch { return [] }
}
const sejak = Date.now() - 12 * 3600_000
const masuk = id ? bacaBaris(join(dirInbox(), `${id}.jsonl`)).filter(m => m.waktu > sejak).slice(-4) : []
if (masuk.length) {
  const nama = petaNama(), jam = w => new Date(w).toLocaleString('id-ID', { weekday: 'short', hour: '2-digit', minute: '2-digit' })
  const keluar = bacaBaris(join(dir, 'kantor-interkom.jsonl')).filter(m => m.dari === id && m.waktu > masuk[0].waktu).slice(-4)
  process.stdout.write(
    '\nInterkom terakhir untukmu (12 jam terakhir). Percakapanmu mungkin baru dibersihkan, jadi periksa: kalau ada tugas yang belum selesai ' +
    '(cek hasilnya di folder episode dan log Task Control), lanjutkan sekarang tanpa menunggu disuruh lagi. Kalau semua sudah beres, abaikan.\n' +
    masuk.map(m => `- ${jam(m.waktu)} dari ${nama[m.dari] ?? m.dari}: ${String(m.pesan).replace(/\s+/g, ' ').slice(0, 500)}`).join('\n') + '\n' +
    (keluar.length ? 'Balasan terakhirmu:\n' + keluar.map(m => `- ${jam(m.waktu)} ke ${nama[m.ke] ?? m.ke}: ${ringkas(m.teks)}`).join('\n') + '\n' : ''),
  )
}
