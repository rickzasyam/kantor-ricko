// Hook SessionStart karyawan: membacakan "jobdesk tambahan" yang diatur Pak Ricko lewat dashboard
// Staff di Kantor 3D. Apa pun yang dicetak hook SessionStart masuk ke konteks karyawan, jadi
// daftar ini terbaca setiap sesi dibuka, dilanjutkan, atau selesai dipadatkan (compact).
//
// Daftarnya disimpan di ~/.kantor-ricko/kantor-karyawan.json (di luar repo, ditulis server Kantor 3D
// Office). Kosong / belum ada = tidak mencetak apa-apa. Script biasa, tidak memakai kuota Claude.
//
// Pemakaian (di kantor-settings.json tiap karyawan): node tools/jobdesk.mjs <id karyawan>
import { existsSync, readFileSync } from 'node:fs'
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
