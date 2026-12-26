// Server Kantor 3D: tampilan kantor virtual Kantor Ricko di browser (Three.js), mandiri.
// Tidak memakai paket pihak ketiga selain three (yang hanya disajikan ke browser).
//
// Yang dikerjakan:
//   1. Menyajikan halaman (web/) dan Three.js (node_modules/three/build -> /vendor/).
//   2. Membaca keadaan kantor tiap 1,5 detik dan menyiarkannya ke browser (Server-Sent Events):
//        - siapa yang hadir & sedang apa: ~/.claude/sessions/<pid>.json (status asli Claude Code:
//          idle / busy / waiting) + ekor transkrip sesi (tool yang sedang dipakai, isi konteks)
//        - kuota langganan: <DIR>/kantor-kuota.json (ditulis tools/status-kantor.mjs)
//        - rapat: <DIR>/kantor-rapat.json (ditulis tools/rapat.mjs)
//        - interkom: baris baru di <DIR>/kantor-interkom.jsonl (ditulis tools/interkom-log.mjs)
//   3. API panel Studio (Task Control Unlayer): <DIR>/unlayer.db lewat studio.mjs; perubahan dari proses
//      lain (CLI karyawan) terdeteksi lewat PRAGMA data_version dan disiarkan sebagai event 'studio'.
//   4. API panel Staff: model AI & job desk tiap karyawan (<DIR>/kantor-karyawan.json), buka ulang.
//
// <DIR> = %USERPROFILE%\.kantor-ricko (env KANTOR_DIR untuk pengujian). Semua rute /api/ wajib
// membawa token (Authorization: Bearer <token> atau ?token=); server hanya mendengar di 127.0.0.1.
// Token disimpan di <DIR>/token.txt supaya alamat kantor tetap sama setiap server dinyalakan.
//
// Jalankan: node kantor-3d/server.mjs [--port 3737]
import http from 'node:http'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import crypto from 'node:crypto'
import { execFile } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(HERE, '..')
const WEB = path.join(HERE, 'web')
const VENDOR = path.join(HERE, 'node_modules', 'three', 'build')
// Studio bersifat tambahan: kalau SQLite/DB bermasalah, sisa kantor tetap jalan.
let studio = null
try { studio = await import('./studio.mjs') } catch (e) { console.error('Studio tidak aktif:', e.message) }
import * as kanal from './kanal.mjs'
import * as meta from './meta.mjs'
import * as youtube from './youtube.mjs'
import * as tiktok from './tiktok.mjs'
import { videoTiktokTerbaru, tarikKomentar, KANAL_KOMENTAR } from './tarik-metrik.mjs'
const PENYEDIA = { meta, youtube, tiktok }   // tombol Connect di halaman Channels
import { pindaiKonten, sajikanBerkas } from './konten.mjs'
const POLA_MODEL = /^[A-Za-z0-9._\[\]-]{1,80}$/
// luas meja (token) menurut kantor-settings.json karyawannya; tanpa pengaturan = bawaan Claude Code untuk model 1M
const jendelaKonteks = id => Number(baca(path.join(ROOT, 'karyawan', String(id), 'kantor-settings.json'), {}).env?.CLAUDE_CODE_AUTO_COMPACT_WINDOW) || 400_000

export const dirKantor = () => process.env.KANTOR_DIR ?? path.join(os.homedir(), '.kantor-ricko')
const esc = t => String(t).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`)
const baca = (f, cadangan) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')) } catch { return cadangan } }
const roster = () => baca(path.join(ROOT, 'tools', 'karyawan.json'), [])
// realpath: repo boleh dibuka lewat junction (Documents\Coding -> D:\Coding), alamatnya beda tapi foldernya sama
const jalurAsli = p => { try { return fs.realpathSync(String(p)) } catch { return path.resolve(String(p)) } }
const samaJalur = (a, b) => jalurAsli(a).toLowerCase() === jalurAsli(b).toLowerCase()

/** Status kerja dalam bahasa manusia dari nama tool + inputnya, mis. "Reading Google Sheets (Data!A1:H50)". */
export function statusAlat(nama, input) {
  const i = input || {}
  const pendek = (s, n) => { s = String(s || ''); return s.length > n ? s.slice(0, n) + '…' : s }
  const file = p => pendek(String(p || '').split(/[\\/]/).pop(), 32)
  switch (nama) {
    case 'Read': return 'Reading ' + file(i.file_path)
    case 'Edit': case 'MultiEdit': return 'Editing ' + file(i.file_path)
    case 'Write': return 'Writing ' + file(i.file_path)
    case 'Bash': case 'PowerShell': return i.description ? pendek(i.description, 40) : 'Running a command'
    case 'Glob': return 'Searching files'
    case 'Grep': return 'Searching in files'
    case 'WebFetch': return 'Opening a web page'
    case 'WebSearch': return 'Searching the web'
    case 'Task': case 'Agent': return i.description ? 'Delegating: ' + pendek(i.description, 30) : 'Delegating to a helper'
    case 'SendMessage': return i.to ? 'Intercom to ' + i.to : 'Sending intercom'
    case 'ToolSearch': return 'Preparing tools'
    case 'TodoWrite': return 'Planning tasks'
    case 'Skill': return 'Opening SOP ' + pendek(i.skill || i.name, 24)
  }
  const m = /^mcp__(.+?)__(.+)$/.exec(String(nama))
  if (!m) return 'Using ' + pendek(nama, 30)
  const [, server, aksi] = m
  if (/discord/i.test(server)) return /react/.test(aksi) ? 'Reacting on Discord' : /fetch|download/.test(aksi) ? 'Reading Discord' : 'Replying on Discord'
  if (/chrome/i.test(server)) return 'Using Chrome'
  const layanan = server.replace(/^claude_ai_|^plugin_[^_]+_/, '').replace(/_/g, ' ')
  const kata = /^(get|read|list|fetch|view|describe|query|download)/.test(aksi) ? 'Reading'
    : /^(search|find)/.test(aksi) ? 'Searching'
    : /^(create|generate|copy|add|insert|append|upload)/.test(aksi) ? 'Adding to'
    : /^(update|edit|set|apply|move|rename|batch_update|write)/.test(aksi) ? 'Updating'
    : /^(delete|trash|remove|clear|batch_clear)/.test(aksi) ? 'Deleting in'
    : /^(send|reply|forward|publish|share)/.test(aksi) ? 'Sending via' : 'Using'
  const rentang = i.range || (i.ranges && i.ranges[0])
  return `${kata} ${layanan}${rentang ? ` (${pendek(rentang, 24)})` : ''}`
}

function hidup(pid) {
  try { process.kill(pid, 0); return true } catch (e) { return e.code === 'EPERM' }
}

/** Sesi Claude Code yang prosesnya masih hidup. */
function bacaSesi() {
  const dir = path.join(os.homedir(), '.claude', 'sessions'), hasil = []
  let daftar = []
  try { daftar = fs.readdirSync(dir) } catch {}
  for (const f of daftar) {
    if (!f.endsWith('.json')) continue
    const s = baca(path.join(dir, f), null)
    if (s && s.pid && s.sessionId && hidup(s.pid)) hasil.push(s)
  }
  return hasil
}

/** Sesi karyawan Antigravity (jembatan-agy.mjs) yang prosesnya masih hidup. */
function bacaSesiAgy() {
  const dir = path.join(dirKantor(), 'sesi-agy'), hasil = []
  let daftar = []
  try { daftar = fs.readdirSync(dir) } catch {}
  for (const f of daftar) {
    if (!f.endsWith('.json')) continue
    const s = baca(path.join(dir, f), null)
    if (s && s.id && s.pid && s.status !== 'off' && hidup(s.pid)) hasil.push(s)
  }
  return hasil
}

const ekorCache = new Map()
// Penjaga jadwal Pak Asep (unlayer.mjs tunggu) & penjaga interkom hybrid selalu menyala di latar; itu bukan "sedang bekerja".
const PENJAGA = /(?:unlayer|interkom)\.mjs["']?\s+tunggu/

/** Dari ekor transkrip sesi: tool yang sedang berjalan (kalau ada), pekerjaan latar yang belum selesai, dan persen konteks terpakai. */
function bacaEkor(sesi) {
  const file = path.join(os.homedir(), '.claude', 'projects', String(sesi.cwd).replace(/[^A-Za-z0-9]/g, '-'), `${sesi.sessionId}.jsonl`)
  let st
  try { st = fs.statSync(file) } catch { return { kegiatan: '', konteks: null } }
  const lama = ekorCache.get(file)
  if (lama && lama.size === st.size && lama.mtime === st.mtimeMs) return lama.hasil
  // shortcut: pekerjaan latar yang dimulai sebelum 128 KB terakhir transkrip tidak terlihat (tampil idle); baca lebih jauh kalau sering terjadi.
  const panjang = Math.min(st.size, 128 * 1024), buf = Buffer.alloc(panjang)
  const fd = fs.openSync(file, 'r')
  try { fs.readSync(fd, buf, 0, panjang, st.size - panjang) } finally { fs.closeSync(fd) }
  let alat = null, konteks = null
  const latar = new Map()   // id tool_use -> input perintah yang berjalan di latar belakang
  for (const baris of buf.toString('utf8').split('\n')) {
    let e
    try { e = JSON.parse(baris) } catch { continue }   // baris pertama ekor biasanya terpotong
    // Claude Code mengabari pekerjaan latar yang selesai lewat <task-notification> berisi id tool_use-nya.
    if (baris.includes('<task-notification>')) for (const m of baris.matchAll(/<tool-use-id>([\w-]+)<\/tool-use-id>/g)) latar.delete(m[1])
    if (e.isSidechain || !e.message) continue
    const isi = Array.isArray(e.message.content) ? e.message.content : []
    if (e.type === 'assistant') {
      const u = e.message.usage
      if (u) konteks = Math.min(100, Math.round(((u.input_tokens || 0) + (u.cache_read_input_tokens || 0) + (u.cache_creation_input_tokens || 0)) / jendelaKonteks(sesi.name) * 100))
      for (const b of isi) if (b.type === 'tool_use') {
        alat = b
        if ((b.name === 'Bash' || b.name === 'PowerShell') && b.input?.run_in_background && !PENJAGA.test(b.input.command || '')) latar.set(b.id, b.input)
      }
      if (!isi.some(b => b.type === 'tool_use')) alat = null
    } else if (e.type === 'user') {
      if (alat && isi.some(b => b.type === 'tool_result' && b.tool_use_id === alat.id)) alat = null
    }
  }
  const terakhir = [...latar.values()].pop()
  const hasil = { kegiatan: alat ? statusAlat(alat.name, alat.input) : '', latar: terakhir ? statusAlat('Bash', terakhir) : '', konteks }
  ekorCache.set(file, { size: st.size, mtime: st.mtimeMs, hasil })
  if (ekorCache.size > 40) ekorCache.delete(ekorCache.keys().next().value)
  return hasil
}

function statusSesi(s, ekor) {
  if (s.status === 'busy') return 'working'
  // "shell" = giliran selesai tapi perintah latar (mis. render) masih jalan.
  if (s.status === 'shell') return ekor.latar ? 'working' : 'idle'
  if (s.status === 'waiting') return /permission/i.test(s.waitingFor || '') ? 'approval' : 'waiting'
  return 'idle'
}

/** Keadaan kantor saat ini (yang disiarkan ke browser). */
export function bangunKeadaan() {
  const sesi = bacaSesi(), sesiAgy = bacaSesiAgy(), dir = dirKantor()
  const orang = (id, nama, jabatan, milik, agy = null) => {
    const s = milik.sort((a, b) => (b.startedAt || 0) - (a.startedAt || 0))
    // Pemilik bisa punya beberapa sesi: tampil bekerja kalau salah satunya bekerja.
    const utama = s.find(x => x.status === 'busy') ?? s.find(x => x.status === 'waiting') ?? s[0]
    if (agy && (!utama || (agy.startedAt || 0) >= (utama.startedAt || 0))) {
      const status = agy.status === 'working' ? 'working' : agy.status === 'approval' ? 'approval' : 'idle'
      return { id, nama, jabatan, hadir: true, status, kegiatan: status === 'working' ? (agy.kegiatan || 'Working') : '', konteks: agy.konteks ?? null }
    }
    if (!utama) return { id, nama, jabatan, hadir: false, status: 'off', kegiatan: '', konteks: null }
    const ekor = bacaEkor(utama), status = statusSesi(utama, ekor)
    const kegiatan = status !== 'working' ? '' : utama.status === 'shell' ? ekor.latar : ekor.kegiatan
    return { id, nama, jabatan, hadir: true, status, kegiatan, konteks: ekor.konteks }
  }
  const daftar = roster()
  const ids = new Set(daftar.map(k => k.id))
  const karyawan = [
    orang('ricko', 'Pak Ricko', 'Owner', sesi.filter(s => !ids.has(s.name) && samaJalur(s.cwd, ROOT))),
    ...daftar.map(k => orang(k.id, k.nama, k.jabatan ?? k.role, sesi.filter(s => s.name === k.id), sesiAgy.find(a => a.id === k.id))),
  ]
  const rapat = baca(path.join(dir, 'kantor-rapat.json'), null)
  const rapatAktif = !!(rapat && rapat.aktif && (!rapat.sampai || Date.parse(rapat.sampai) > Date.now()))
  return {
    karyawan,
    kuota: baca(path.join(dir, 'kantor-kuota.json'), null),
    rapat: rapatAktif ? { topik: rapat.topik ?? '', pemimpin: rapat.pemimpin ?? '', peserta: Array.isArray(rapat.peserta) ? rapat.peserta : null } : null,
  }
}

/** Pilihan model: alias keluarga ("opus" = Opus terbaru) + model yang dikenal Claude Code di PC ini. */
export function daftarModel() {
  const c = baca(path.join(os.homedir(), '.claude.json'), {})
  const keluarga = c.cachedGrowthBookFeatures?.tengu_wobbly_petal?.sessionModelFamilies
  const urut = ['haiku', 'sonnet', 'opus']
  for (const k of Array.isArray(keluarga) ? keluarga : []) if (typeof k === 'string' && k !== 'other' && !urut.includes(k)) urut.push(k)
  const hasil = [], ada = new Set()
  const tambah = (nilai, label, ket) => {
    if (typeof nilai !== 'string' || ada.has(nilai) || !POLA_MODEL.test(nilai)) return
    ada.add(nilai); hasil.push({ nilai, label, ket: ket || '' })
  }
  for (const k of urut) tambah(k, `${k[0].toUpperCase()}${k.slice(1)} (latest)`, `Always the newest ${k} model`)
  for (const m of Array.isArray(c.additionalModelOptionsCache) ? c.additionalModelOptionsCache : []) if (m) tambah(m.value, (m.label ? m.label + ' · ' : '') + m.value, m.description)
  for (const id of Object.values(c.clientDataCacheSlots || {}).map(s => s && s.model).filter(Boolean).sort()) tambah(id, id, 'Exact version')
  tambah('gpt-6.2-sol', 'GPT-6.2 Sol · Codex', 'Daily coordination and execution')
  tambah('gpt-6.3-astra', 'GPT-6.3 Astra · Codex', 'Complex work and technical 3D production')
  // Model Antigravity (agy CLI): memilih model gemini-* di dashboard Team otomatis menjalankan karyawan lewat Antigravity.
  const modelAgy = [
    ['gemini-4-neon-high', 'Gemini 4 Neon (High) · Antigravity', 'Balanced flagship reasoning & 3D/multimodal (Antigravity)'],
    ['gemini-4-neon-xhigh', 'Gemini 4 Neon (XHigh) · Antigravity', 'Deepest Neon reasoning effort (Antigravity)'],
    ['gemini-4-neon-medium', 'Gemini 4 Neon (Medium) · Antigravity', 'Faster Neon reasoning (Antigravity)'],
    ['gemini-4-carbon-high', 'Gemini 4 Carbon (High) · Antigravity', 'Heavy long-horizon reasoning (Antigravity)'],
    ['gemini-4-hydrogen-high', 'Gemini 4 Hydrogen (High) · Antigravity', 'Fast lightweight execution (Antigravity)'],
    ['gemini-4-hydrogen-xhigh', 'Gemini 4 Hydrogen (XHigh) · Antigravity', 'High-effort lightweight model (Antigravity)'],
    ['gemini-pro-orchestrator-neon', 'Orchestrator (Neon) · Antigravity', 'Neon planner + Hydrogen executor (Antigravity)'],
  ]
  for (const [nilai, label, ket] of modelAgy) tambah(nilai, label, ket)
  return hasil
}

function pengaturanStaff() {
  const atur = baca(path.join(dirKantor(), 'kantor-karyawan.json'), {})
  return {
    model: daftarModel(),
    karyawan: roster().map(k => {
      const s = baca(path.join(ROOT, 'karyawan', k.id, 'kantor-settings.json'), {}), a = atur[k.id] || {}
      const modelBawaan = k.mesin === 'codex' ? k.modelCodex : k.mesin === 'agy' ? (k.modelAgy || 'gemini-4-neon-high') : (s.model || '')
      return { id: k.id, nama: k.nama, jabatan: k.jabatan ?? k.role, role: k.role, modelBawaan, model: a.model || modelBawaan, jobdesk: Array.isArray(a.jobdesk) ? a.jobdesk : [] }
    }),
  }
}

function simpanStaff(id, b) {
  if (!roster().some(k => k.id === id)) return [404, { error: 'Unknown employee' }]
  const dir = dirKantor(), file = path.join(dir, 'kantor-karyawan.json'), atur = baca(file, {}), a = atur[id] || {}
  if (b.model !== undefined) {
    if (b.model !== '' && !POLA_MODEL.test(String(b.model))) return [400, { error: 'Invalid model name' }]
    if (b.model) a.model = String(b.model); else delete a.model
  }
  if (b.jobdesk !== undefined) {
    if (!Array.isArray(b.jobdesk) || b.jobdesk.length > 30) return [400, { error: 'Invalid job desk (max 30 items)' }]
    a.jobdesk = b.jobdesk.map(t => String(t).replace(/\s+/g, ' ').trim().slice(0, 300)).filter(Boolean)
  }
  atur[id] = a
  fs.mkdirSync(dir, { recursive: true })
  // tulis ke file sementara lalu ganti nama, supaya pembaca tidak pernah melihat file setengah jadi
  fs.writeFileSync(file + '.tmp', JSON.stringify(atur, null, 2))
  fs.renameSync(file + '.tmp', file)
  return [200, { ok: true }]
}

function bukaUlang(id) {
  if (!roster().some(k => k.id === id)) return Promise.resolve([404, { error: 'Unknown employee' }])
  if (process.platform !== 'win32') return Promise.resolve([501, { error: 'Restart only works on the office PC' }])
  const skrip = path.join(ROOT, 'tools', 'buka-ulang-karyawan.ps1')
  return new Promise(selesai => {
    execFile('powershell.exe', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', skrip, '-Id', id], { timeout: 60000, windowsHide: true },
      (err, stdout) => selesai([200, { ok: !err, hasil: err ? 'failed' : /SIBUK/.test(String(stdout)) ? 'busy' : 'restarted' }]))
  })
}

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.glb': 'model/gltf-binary', '.ttf': 'font/ttf', '.woff2': 'font/woff2', '.jpg': 'image/jpeg' }

function sajikan(res, dasar, nama, lama) {
  const file = path.resolve(dasar, nama)
  if (!file.startsWith(dasar + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) { res.writeHead(404).end('Not found'); return }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] ?? 'application/octet-stream', 'Cache-Control': lama ? 'max-age=86400' : 'no-cache' })
  fs.createReadStream(file).pipe(res)
}

function bacaBadan(req) {
  return new Promise((selesai, gagal) => {
    let isi = ''
    req.on('data', d => { isi += d; if (isi.length > 65536) { gagal(new Error('terlalu besar')); req.destroy() } })
    req.on('end', () => { try { selesai(isi ? JSON.parse(isi) : {}) } catch (e) { gagal(e) } })
    req.on('error', gagal)
  })
}

/** Nyalakan server. Mengembalikan { server, port, token, url, tutup }. */
export async function mulaiServer({ port = 3737 } = {}) {
  const dir = dirKantor()
  fs.mkdirSync(dir, { recursive: true })
  const fileToken = path.join(dir, 'token.txt')
  let token = ''
  try { token = fs.readFileSync(fileToken, 'utf8').trim() } catch {}
  if (!/^[0-9a-f-]{36}$/.test(token)) { token = crypto.randomUUID(); fs.writeFileSync(fileToken, token) }

  const tokenSah = (req, url) => {
    const diberi = Buffer.from((req.headers.authorization ?? '').replace(/^Bearer /, '') || url.searchParams.get('token') || '')
    const benar = Buffer.from(token)
    return diberi.length === benar.length && crypto.timingSafeEqual(diberi, benar)
  }
  const json = (res, kode, isi) => { res.writeHead(kode, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(isi)) }

  const pendengar = new Set()
  const siar = (acara, isi) => { for (const res of pendengar) res.write(`event: ${acara}\ndata: ${JSON.stringify(isi)}\n\n`) }
  let keadaan = bangunKeadaan(), teksKeadaan = JSON.stringify(keadaan)

  // --- Studio: satu koneksi DB tetap; dibuka ulang di putaran berikut kalau gagal ---
  let db = null, versiDb = -1
  const dbStudio = () => { if (!db && studio) { try { db = studio.buka() } catch (e) { db = null } } return db }
  // Draf TikTok: Pak Ricko menekan Post di aplikasi; server mencari videonya di akun (baca saja) dan mencatatnya tayang.
  const cekTiktok = { waktu: '', galat: '' }
  const isiStudio = d => ({ ...studio.ringkasan(d), cekTiktok })
  const siarStudio = (paksa = false) => {
    const d = dbStudio()
    if (!d) return
    try {
      const v = studio.versiData(d)
      if (!paksa && v === versiDb) return
      versiDb = v
      siar('studio', isiStudio(d))
    } catch { try { db.close() } catch {}; db = null }
  }
  const tayangKanal = () => { try { return dbStudio()?.prepare('SELECT * FROM tayang').all() ?? [] } catch { return [] } }
  const POLA_ID = /^UNL-\d{3,6}$/
  const putusStudio = b => {
    const d = dbStudio()
    if (!d) return [503, { error: 'Studio database is unavailable' }]
    if (!b || !POLA_ID.test(String(b.episode)) || !studio.GERBANG.includes(b.gerbang) || !studio.KEPUTUSAN.includes(b.keputusan) || !/^v\d{2,3}$/.test(String(b.versi))) return [400, { error: 'Invalid request' }]
    if (b.catatan !== undefined && typeof b.catatan !== 'string') return [400, { error: 'Invalid note' }]
    try { studio.putus(d, b.episode, b.gerbang, b.versi, b.keputusan, { catatan: (b.catatan || '').slice(0, 500), oleh: 'ricko' }) } catch (e) { return [409, { error: e.message }] }
    siarStudio(true)
    return [200, { ok: true }]
  }
  let sedangCek = false
  const periksaTiktok = async () => {
    const d = dbStudio()
    if (!d || sedangCek || !studio.drafTiktok(d).length) return
    sedangCek = true
    try { studio.catatTiktokDitemukan(d, await videoTiktokTerbaru()); cekTiktok.galat = '' }
    catch (e) { cekTiktok.galat = String(e.message).slice(0, 200) }
    finally { cekTiktok.waktu = new Date().toISOString(); sedangCek = false; siarStudio(true) }
  }
  // Tombol Done di Home: Pak Ricko menempel link postingan yang ia unggah sendiri (atau yang tidak ditemukan otomatis).
  const HOST_KANAL = { tiktok: /(^|\.)tiktok\.com$/, instagram: /(^|\.)instagram\.com$/, youtube: /(^|\.)(youtube\.com|youtu\.be)$/, facebook: /(^|\.)(facebook\.com|fb\.watch)$/ }
  const tayangStudio = async b => {
    const d = dbStudio()
    if (!d) return [503, { error: 'Studio database is unavailable' }]
    const jenis = b?.jenis ?? 'utama'
    if (!b || !POLA_ID.test(String(b.episode)) || !HOST_KANAL[b.kanal] || !studio.JENIS_POSTING.includes(jenis)) return [400, { error: 'Invalid request' }]
    let alamat
    try { alamat = new URL(String(b.url ?? '').trim()) } catch { return [400, { error: 'Paste the link of the post (https://...)' }] }
    if (alamat.protocol !== 'https:' || !HOST_KANAL[b.kanal].test(alamat.hostname)) return [400, { error: `That link isn't from ${({ tiktok: 'TikTok', instagram: 'Instagram', youtube: 'YouTube', facebook: 'Facebook' })[b.kanal]}.` }]
    let url = alamat.href
    if (b.kanal === 'tiktok') try { url = await tiktok.linkLengkap(url) } catch (e) { return [400, { error: e.message }] }
    try { studio.setTayang(d, b.episode, b.kanal, { status: 'tayang', jenis, url, catatan: 'ditandai tayang oleh Pak Ricko dari Home', oleh: 'ricko' }) } catch (e) { return [409, { error: e.message }] }
    siarStudio(true)
    return [200, { ok: true }]
  }
  const jadwalStudio = (id, b) => {
    const d = dbStudio()
    if (!d) return [503, { error: 'Studio database is unavailable' }]
    if (!b || typeof b.aktif !== 'boolean') return [400, { error: 'Invalid request' }]
    try { studio.aktifkanJadwal(d, id, b.aktif, 'ricko') } catch (e) { return [404, { error: e.message }] }
    siarStudio(true)
    return [200, { ok: true }]
  }
  let sedangTarikKomentar = false
  const tarikKomentarStudio = async () => {
    const d = dbStudio()
    if (!d) return [503, { error: 'Studio database is unavailable' }]
    if (sedangTarikKomentar) return [409, { error: 'Already refreshing comments' }]
    sedangTarikKomentar = true
    try {
      const posting = d.prepare("SELECT episode, kanal, jenis, url FROM tayang WHERE status = 'tayang'").all()
        .filter(t => /^https?:\/\//i.test(t.url) && KANAL_KOMENTAR.includes(t.kanal))
      let jumlah = 0, gagal = 0
      for (const t of posting) {
        try {
          const daftar = await tarikKomentar(t.kanal, t.url, { batas: 25 })
          jumlah += studio.simpanKomentar(d, t.episode, t.kanal, { jenis: t.jenis, url: t.url, daftar })
        } catch { gagal++ }
      }
      siarStudio(true)
      return [200, { ok: true, jumlah, gagal, diperiksa: posting.length }]
    } finally { sedangTarikKomentar = false }
  }

  const server = http.createServer(async (req, res) => {
    try {
      const url = new URL(req.url, 'http://127.0.0.1')
      const jalur = decodeURIComponent(url.pathname)
      if (jalur === '/' || jalur === '/index.html') return sajikan(res, WEB, 'index.html')
      if (jalur.startsWith('/web/')) return sajikan(res, WEB, jalur.slice(5))
      if (jalur === '/vendor/three.module.js' || jalur === '/vendor/three.core.js') return sajikan(res, VENDOR, jalur.slice(8), true)
      if (jalur.startsWith('/vendor/jsm/')) return sajikan(res, path.join(VENDOR, '..', 'examples', 'jsm'), jalur.slice(12), true)   // GLTFLoader dkk.
      // Kembalian Facebook Login: tanpa token kantor (Facebook tidak membawanya); yang menjaga adalah state sekali pakai.
      const mo = /^\/oauth\/(meta|youtube|tiktok)$/.exec(jalur)
      if (req.method === 'GET' && mo) {
        let isi
        try {
          if (url.searchParams.get('error')) throw new Error(url.searchParams.get('error_description') || 'Sign-in was cancelled.')
          const r = await PENYEDIA[mo[1]].selesaiConnect(url.searchParams.get('state'), url.searchParams.get('code'))
          siar('kanal', {})
          isi = mo[1] === 'youtube' ? `Connected: YouTube channel "${r.kanal}".`
            : mo[1] === 'tiktok' ? `Connected: TikTok account "${r.akun}". Finished videos will arrive in your TikTok inbox as drafts.`
            : `Connected: Facebook Page "${r.halaman}"${r.instagram ? ` and Instagram @${r.instagram}` : ', but no Instagram account is linked to this Page'}.`
        } catch (e) { isi = 'Not connected: ' + e.message }
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' })
        return res.end(`<!doctype html><meta charset="utf-8"><title>Meta connect</title><body style="font:16px system-ui;padding:2rem;background:#1b1a18;color:#eee"><p>${esc(isi)}</p><p>You can close this tab and go back to the Channels page.</p>`)
      }
      if (!jalur.startsWith('/api/')) { res.writeHead(404).end('Not found'); return }
      if (!tokenSah(req, url)) return json(res, 401, { error: 'Not authorized. Open the office from its own link.' })

      if (req.method === 'GET' && jalur === '/api/state') return json(res, 200, keadaan)
      if (req.method === 'GET' && jalur === '/api/events') {
        res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store', Connection: 'keep-alive' })
        res.write(`event: state\ndata: ${teksKeadaan}\n\n`)
        pendengar.add(res)
        req.on('close', () => pendengar.delete(res))
        return
      }
      if (req.method === 'GET' && jalur === '/api/studio') {
        const d = dbStudio()
        if (!d) return json(res, 503, { error: 'Studio database is unavailable' })
        return json(res, 200, isiStudio(d))
      }
      if (req.method === 'POST' && jalur === '/api/studio/tayang') return json(res, ...(await tayangStudio(await bacaBadan(req))))
      if (req.method === 'POST' && jalur === '/api/studio/putus') return json(res, ...putusStudio(await bacaBadan(req)))
      if (req.method === 'POST' && jalur === '/api/studio/komentar/tarik') return json(res, ...(await tarikKomentarStudio()))
      const mj = /^\/api\/studio\/jadwal\/(\d{1,9})$/.exec(jalur)
      if (req.method === 'POST' && mj) return json(res, ...jadwalStudio(Number(mj[1]), await bacaBadan(req)))
      if (req.method === 'GET' && jalur === '/api/berkas') return sajikanBerkas(req, res, url.searchParams.get('path'))
      if (req.method === 'GET' && jalur === '/api/konten') { const d = dbStudio(); return json(res, 200, pindaiKonten(d ? d.prepare('SELECT id, judul, tahap, folder, format, pilar FROM episode ORDER BY id').all() : [])) }
      if (req.method === 'GET' && jalur === '/api/kanal') return json(res, 200, { kanal: kanal.daftarKanal(tayangKanal()) })
      if (req.method === 'GET' && jalur === '/api/integrasi') return json(res, 200, kanal.daftarIntegrasi())
      const mk = /^\/api\/(kanal|integrasi)\/([a-z0-9-]{1,40})$/.exec(jalur)
      if (req.method === 'POST' && mk) {   // galat memuat pesan Inggris tanpa nilai rahasia
        let b; try { b = await bacaBadan(req) } catch { return json(res, 400, { galat: 'Invalid JSON' }) }
        try {
          if (mk[1] === 'integrasi') return json(res, 200, kanal.ubahIntegrasi(mk[2], b))
          const hasil = kanal.ubahKanal(mk[2], b, tayangKanal()); siar('kanal', {}); return json(res, 200, hasil)
        } catch (e) { return json(res, /^Unknown (channel|integration)$/.test(e.message) ? 404 : 400, { galat: e.message }) }
      }
      const mc = /^\/api\/(meta|youtube|tiktok)\/connect$/.exec(jalur)
      if (req.method === 'GET' && mc) {
        // asal = alamat ERP di browser (127.0.0.1 atau alamat Tailscale), dipakai sebagai redirect_uri
        const asal = url.searchParams.get('asal') ?? ''
        if (!/^(https:\/\/[a-z0-9-]+(\.[a-z0-9-]+)*\.ts\.net|http:\/\/(127\.0\.0\.1|localhost)(:\d{2,5})?)$/.test(asal)) return json(res, 400, { galat: 'Invalid origin' })
        try { res.writeHead(302, { Location: PENYEDIA[mc[1]].mulaiConnect(`${asal}/oauth/${mc[1]}`), 'Cache-Control': 'no-store' }); return res.end() }
        catch (e) { return json(res, 400, { galat: e.message }) }
      }
      if (req.method === 'GET' && jalur === '/api/karyawan') return json(res, 200, pengaturanStaff())
      const m = /^\/api\/karyawan\/([a-z0-9-]+)(\/buka-ulang)?$/.exec(jalur)
      if (req.method === 'POST' && m) {
        const [kode, isi] = m[2] ? await bukaUlang(m[1]) : simpanStaff(m[1], await bacaBadan(req))
        return json(res, kode, isi)
      }
      json(res, 404, { error: 'Not found' })
    } catch (e) {
      if (!res.headersSent) json(res, 400, { error: 'Bad request' }); else res.end()
    }
  })

  const jam = []
  // Keadaan kantor: disiarkan hanya kalau berubah.
  jam.push(setInterval(() => {
    keadaan = bangunKeadaan()
    const teks = JSON.stringify(keadaan)
    if (teks !== teksKeadaan) { teksKeadaan = teks; siar('state', keadaan) }
  }, 1500))
  jam.push(setInterval(() => siarStudio(), 1500))
  // tiap 10 menit (dan sekali sesaat setelah menyala), hanya kalau ada draf TikTok yang menunggu
  jam.push(setInterval(periksaTiktok, Number(process.env.KANTOR_TIKTOK_CEK ?? 600e3)), setTimeout(periksaTiktok, 10e3))
  jam.push(setInterval(() => { for (const res of pendengar) res.write(': hidup\n\n') }, 20000))
  // Interkom: baca hanya baris yang baru ditambahkan sejak pemeriksaan terakhir.
  const fInterkom = path.join(dir, 'kantor-interkom.jsonl')
  let posisi = -1
  jam.push(setInterval(() => {
    let st
    try { st = fs.statSync(fInterkom) } catch { posisi = 0; return }
    if (posisi < 0 || st.size < posisi) { posisi = st.size; return }   // server baru menyala / file dipangkas: pesan lama tidak diputar ulang
    if (st.size === posisi) return
    const buf = Buffer.alloc(st.size - posisi), fd = fs.openSync(fInterkom, 'r')
    try { fs.readSync(fd, buf, 0, buf.length, posisi) } finally { fs.closeSync(fd) }
    posisi = st.size
    for (const baris of buf.toString('utf8').split('\n')) { try { if (baris.trim()) siar('interkom', JSON.parse(baris)) } catch {} }
    if (st.size > 262144) { try { fs.writeFileSync(fInterkom, ''); posisi = 0 } catch {} }   // jangan tumbuh tanpa batas
  }, 1000))

  await new Promise((selesai, gagal) => { server.once('error', gagal); server.listen(port, '127.0.0.1', selesai) })
  const portNyata = server.address().port
  const url = `http://127.0.0.1:${portNyata}/?token=${token}`
  const fileServer = path.join(dir, 'server.json')
  fs.writeFileSync(fileServer, JSON.stringify({ pid: process.pid, port: portNyata, token, url, mulai: Date.now() }, null, 2))
  const tutup = () => {
    jam.forEach(clearInterval)
    try { db?.close() } catch {}
    for (const res of pendengar) res.end()
    try { if (baca(fileServer, {}).pid === process.pid) fs.unlinkSync(fileServer) } catch {}
    return new Promise(selesai => { server.close(selesai); server.closeAllConnections?.() })
  }
  return { server, port: portNyata, token, url, tutup }
}

if (import.meta.main) {
  const i = process.argv.indexOf('--port')
  const port = i > 0 ? Number(process.argv[i + 1]) : 3737
  if (!fs.existsSync(path.join(VENDOR, 'three.module.js'))) { console.error('Three.js belum terpasang. Jalankan: npm install (di folder kantor-3d)'); process.exit(1) }
  mulaiServer({ port }).then(s => {
    console.log(`Kantor 3D menyala: ${s.url}`)
    const berhenti = () => s.tutup().then(() => process.exit(0))
    process.on('SIGINT', berhenti); process.on('SIGTERM', berhenti)
  }).catch(e => { console.error('Kantor 3D gagal menyala:', e.message); process.exit(1) })
}
