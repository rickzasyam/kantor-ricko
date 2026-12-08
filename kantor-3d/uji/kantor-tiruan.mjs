// Kantor tiruan untuk menguji Kantor 3D tanpa mengganggu kantor asli: membuat folder "home" palsu
// berisi sesi Claude Code tiruan (file ~/.claude/sessions/*.json + transkrip), kuota, rapat, dan
// interkom, lalu server dijalankan dengan USERPROFILE/HOME menunjuk ke folder itu.
//
//   node uji/kantor-tiruan.mjs siapkan             buat kantor tiruan; proses ini harus tetap hidup
//                                                  (pid-nya dipakai sebagai "proses" semua sesi)
//   node uji/kantor-tiruan.mjs status ujang busy   idle | busy | waiting (waiting = menunggu izin)
//   node uji/kantor-tiruan.mjs kuota 100           persen limit 5 jam (100 = habis -> semua tidur)
//   node uji/kantor-tiruan.mjs interkom ujang kokom "Teh, minta aturan lembur"
//   node uji/kantor-tiruan.mjs rapat mulai|selesai
//   node uji/kantor-tiruan.mjs studio              isi database Studio dengan episode/persetujuan contoh
//
// Folder home palsu: env KANTOR_UJI_HOME (bawaan: <tmp>/kantor-uji). Jalankan server dengan:
//   USERPROFILE=<folder> HOME=<folder> node server.mjs --port 3838
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..')
const HOME = process.env.KANTOR_UJI_HOME ?? path.join(os.tmpdir(), 'kantor-uji')
const SESI = path.join(HOME, '.claude', 'sessions'), DIR = path.join(HOME, '.kantor-ricko')
const roster = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools', 'karyawan.json'), 'utf8'))
const tulis = (f, isi) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, typeof isi === 'string' ? isi : JSON.stringify(isi, null, 2)) }
const fileSesi = id => path.join(SESI, `${[...roster.map(k => k.id), 'ricko'].indexOf(id) + 9001}.json`)

function sesi(id, status) {
  const cwd = id === 'ricko' ? ROOT : path.join(ROOT, 'karyawan', id)
  const lama = (() => { try { return JSON.parse(fs.readFileSync(fileSesi(id), 'utf8')) } catch { return null } })()
  const s = { pid: lama?.pid ?? process.pid, sessionId: `0000${id}`.slice(-4).replace(/[^a-z]/g, 'x') + '0000-1111-2222-3333-444444444444', cwd, startedAt: Date.now(), kind: 'interactive', name: id === 'ricko' ? 'sesi Pak Ricko' : id, status, statusUpdatedAt: Date.now() }
  if (status === 'waiting') s.waitingFor = 'permission prompt'
  tulis(fileSesi(id), s)
  // transkrip: satu tool yang sedang berjalan + pemakaian konteks, supaya status kerja & FOCUS terisi
  const alat = { 'pak-asep': ['mcp__claude_ai_Gmail__search_threads', {}], kokom: ['mcp__claude_ai_Google_Sheets__get_values', { range: 'Jurnal!A1:H200' }], ujang: ['Edit', { file_path: 'Code.gs' }], joko: ['Bash', { description: 'Run the test suite' }], neneng: ['Read', { file_path: 'penjualan-2026.csv' }], ayu: ['mcp__claude_ai_Canva__generate-design', {}] }[id] ?? ['Read', { file_path: 'README.md' }]
  const baris = [
    { type: 'user', message: { role: 'user', content: 'kerjakan' } },
    { type: 'assistant', message: { role: 'assistant', usage: { input_tokens: 1200, cache_read_input_tokens: 30000 + id.length * 9000, cache_creation_input_tokens: 4000 }, content: [{ type: 'tool_use', id: 'toolu_1', name: alat[0], input: alat[1] }] } },
  ]
  tulis(path.join(HOME, '.claude', 'projects', cwd.replace(/[^A-Za-z0-9]/g, '-'), `${s.sessionId}.jsonl`), baris.map(b => JSON.stringify(b)).join('\n') + '\n')
}

const [perintah, a, b, c] = process.argv.slice(2)
if (perintah === 'siapkan') {
  fs.rmSync(HOME, { recursive: true, force: true })
  for (const id of [...roster.map(k => k.id), 'ricko']) sesi(id, 'idle')
  tulis(path.join(DIR, 'kantor-kuota.json'), { akun: 'Claude Pro', limaJam: { persen: 42, reset: Math.floor(Date.now() / 1000) + 7200 }, mingguan: { persen: 18, reset: Math.floor(Date.now() / 1000) + 400000 }, dari: 'uji', waktu: Date.now() })
  console.log(`Kantor tiruan siap di ${HOME}. Biarkan proses ini hidup (Ctrl+C untuk mengakhiri).`)
  setInterval(() => {}, 60000)
} else if (perintah === 'status' && a && ['idle', 'busy', 'waiting'].includes(b)) {
  sesi(a, b)
} else if (perintah === 'kuota' && a) {
  tulis(path.join(DIR, 'kantor-kuota.json'), { akun: 'Claude Pro', limaJam: { persen: Number(a), reset: Math.floor(Date.now() / 1000) + 5400 }, mingguan: { persen: 31, reset: Math.floor(Date.now() / 1000) + 400000 }, dari: 'uji', waktu: Date.now() })
} else if (perintah === 'interkom' && a && b && c) {
  fs.mkdirSync(DIR, { recursive: true })
  fs.appendFileSync(path.join(DIR, 'kantor-interkom.jsonl'), JSON.stringify({ id: `${Date.now()}`, dari: a, ke: b, teks: c, waktu: Date.now() }) + '\n')
} else if (perintah === 'rapat' && (a === 'mulai' || a === 'selesai')) {
  tulis(path.join(DIR, 'kantor-rapat.json'), a === 'mulai' ? { aktif: true, topik: 'Kickoff Kedai Kopi', pemimpin: 'pak-asep', peserta: roster.map(k => k.id), sampai: new Date(Date.now() + 3600_000).toISOString() } : { aktif: false })
} else if (perintah === 'studio') {
  // memakai studio.mjs sungguhan (bukan SQL manual) supaya contoh selalu sesuai aturan terbaru
  process.env.KANTOR_DIR = DIR; process.env.UNLAYER_DRIVE = path.join(HOME, 'Unlayer'); process.env.UNLAYER_MEDIA = path.join(HOME, 'UnlayerMedia')
  const S = await import('../studio.mjs'), db = S.buka()
  S.siapkan(db)
  const e1 = S.baru(db, { judul: 'Moka Pot', topik: 'Cara kerja moka pot', pic: 'pak-asep', tenggat: '2026-07-10', oleh: 'pak-asep' }).id
  S.setTahap(db, e1, 'qc', { versi: 'v04', oleh: 'pak-asep' })
  S.mintaOke(db, e1, 'final', { versi: 'v04', file: String.raw`D:\Unlayer\UNL-001\renders\final_v04.mp4`, catatan: 'Render final 1080, subtitle sudah dicek.', oleh: 'pak-asep' })
  const e2 = S.baru(db, { judul: 'Aeropress', topik: 'Kenapa aeropress menekan', pic: 'ayu', tenggat: '2026-07-17', oleh: 'pak-asep' }).id
  S.mintaOke(db, e2, 'topik', { versi: 'v01', oleh: 'pak-asep' }); S.putus(db, e2, 'topik', 'v01', 'setuju', { catatan: 'Lanjut, hook-nya bagus.', oleh: 'ricko' })
  S.setTahap(db, e2, 'storyboard', { versi: 'v02', oleh: 'ayu' })
  S.mintaOke(db, e2, 'storyboard', { versi: 'v02', file: String.raw`G:\My Drive\Coding\Unlayer\Episode 002 - Aeropress\storyboard_v02.pdf`, oleh: 'ayu' })
  const e3 = S.baru(db, { judul: 'Jembatan Gantung', topik: 'Kenapa jembatan tidak jatuh', oleh: 'pak-asep' }).id
  S.mintaOke(db, e3, 'topik', { versi: 'v01', catatan: 'Skor ide 8/10.', oleh: 'pak-asep' })
  const e4 = S.baru(db, { judul: 'Pressure Cooker', pic: 'neneng', oleh: 'pak-asep' }).id
  S.setTahap(db, e4, 'qc', { versi: 'v03', oleh: 'pak-asep' })
  S.mintaOke(db, e4, 'final', { versi: 'v03', oleh: 'pak-asep' }); S.putus(db, e4, 'final', 'v03', 'setuju', { oleh: 'ricko' })
  S.setTayang(db, e4, 'tiktok', { status: 'tayang', url: 'https://www.tiktok.com/@unlayer/video/1', oleh: 'neneng' })
  S.setTayang(db, e4, 'instagram', { status: 'dijadwalkan', waktu: '2026-07-02T19:00', oleh: 'neneng' })
  S.setTayang(db, e4, 'youtube', { status: 'gagal', catatan: 'Upload ditolak', oleh: 'neneng' })
  db.close()
  console.log('Database Studio contoh terisi di ' + DIR)
} else {
  console.log('Pemakaian: siapkan | status <id> <idle|busy|waiting> | kuota <persen> | interkom <dari> <ke> "<teks>" | rapat <mulai|selesai> | studio')
  process.exit(1)
}
