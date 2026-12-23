// Jembatan karyawan Codex dan Antigravity. Nama file dipertahankan karena dipakai mendeteksi proses kantor.
// Satu proses Node.js ringan per karyawan — tanpa dependensi npm tambahan.
//
// Tugas jembatan ini:
//   1. Tersambung ke Discord Gateway memakai token bot & access.json yang sudah ada
//      (di ~/.claude/channels/kantor-ricko/<id>/). Tidak perlu bot baru.
//   2. Memantau kotak masuk interkom hybrid (~/.kantor-ricko/interkom-inbox/<id>.jsonl)
//      sehingga karyawan Claude maupun Antigravity bisa saling mengirim pesan.
//   3. Untuk karyawan dengan `penjagaTaskControl: true` (Pak Asep), menjalankan
//      `tools/unlayer.mjs tunggu` di latar belakang (0 token saat menunggu) lalu
//      otomatis membangunkan karyawan saat Pak Ricko klik Approve atau jadwal tiba.
//   4. Menjalankan `agy -p --output-format stream-json` atau `codex exec --json` (giliran-codex.mjs) secara berurutan
//      (satu giliran pada satu waktu) sambil mempertahankan conversation_id antar-pesan.
//   5. Menulis status real-time ke ~/.kantor-ricko/sesi-agy/<id>.json (Codex: <id>.codex.json) agar Kantor 3D
//      menampilkan karakter hadir, bekerja, status alatnya, dan aman dibuka ulang saat idle.
//
// Pemakaian:
//   node tools/jembatan-agy.mjs <id-karyawan> [--model gemini-4-neon-high] [--baru]
//
// Env pengujian:
//   KANTOR_DIR, KANTOR_DISCORD_API, KANTOR_DISCORD_WS, KANTOR_AGY_BIN, KANTOR_CODEX_BIN, KANTOR_TANPA_DISCORD.

import { spawn, execFileSync } from 'node:child_process'
import {
  existsSync,
  mkdirSync,
  readFileSync,
  renameSync,
  writeFileSync,
} from 'node:fs'
import { homedir } from 'node:os'
import { basename, dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { jalankanGiliranCodex } from './giliran-codex.mjs'
import { ambilPesanBaru, daftarKaryawan, dirKantor, petaNama } from './interkom.mjs'
import { bacaAksesBot, bacaTokenBot, baseDiscordApi, dirStateDiscord, kirimDiscord } from './kirim-discord.mjs'

const HERE = dirname(fileURLToPath(import.meta.url))
const ROOT = resolve(HERE, '..')
const USER_AGENT = 'DiscordBot (https://github.com/rickzasyam/kantor-ricko, 1.0)'
const INTENTS = (1 << 0) | (1 << 9) | (1 << 12) | (1 << 15) // GUILDS | GUILD_MESSAGES | DIRECT_MESSAGES | MESSAGE_CONTENT
const JENDELA_KONTEKS_AGY = 1_000_000
const JEDA_LAPOR_GAGAL = 30 * 60_000

const DIR_TAMBAHAN_BAKU = [
  'G:\\My Drive\\Kantor Ricko',
  'D:\\Unlayer',
  resolve(ROOT, '..'),
]

function log(id, pesan) {
  const jam = new Date().toLocaleTimeString('id-ID', { hour12: false })
  console.log(`[${jam}] [${id}] ${pesan}`)
}

export function dirSesiAgy() {
  return join(dirKantor(), 'sesi-agy')
}

export function fileSesiAgy(id) {
  return join(dirSesiAgy(), `${id}.json`)
}

/** Terjemahkan event stream-json agy menjadi teks aktivitas singkat berbahasa Inggris untuk Kantor 3D. */
export function kegiatanDariEvent(ev) {
  const su = ev?.step_update
  if (!su) return ''
  const tipe = String(su.step_type || '').toLowerCase()
  const nama = String(su.tool_name || su.name || su.tool_call?.name || '').toLowerCase()
  const teks = nama || tipe
  if (!teks || teks === 'user_input') return ''
  if (teks === 'agent_response') return 'Writing reply'
  if (teks.includes('thought') || teks.includes('think')) return 'Thinking'
  if (teks.includes('view_file') || teks.includes('read_file')) return 'Reading a file'
  if (teks.includes('write_to_file') || teks.includes('write_file')) return 'Writing a file'
  if (teks.includes('replace_file') || teks.includes('edit_file')) return 'Editing a file'
  if (teks.includes('run_command')) return 'Running a command'
  if (teks.includes('grep') || teks.includes('find_by_name') || teks.includes('list_dir')) return 'Searching files'
  if (teks.includes('search_web') || teks.includes('read_url')) return 'Searching the web'
  if (teks.includes('sculta')) return 'Modeling 3D (sculta)'
  if (teks.includes('mcp')) return 'Using MCP tool'
  if (teks.includes('subagent')) return 'Delegating to helper'
  if (teks.includes('browser')) return 'Using browser'
  return 'Working'
}

/** Muat peta Discord userId -> nama atasan (Pak Ricko + tools/atasan.json). */
function petaAtasan() {
  const peta = {}
  try {
    const cfg = JSON.parse(readFileSync(join(homedir(), '.claude', 'channels', 'kantor-ricko', 'config.json'), 'utf8'))
    if (cfg.ownerId) peta[String(cfg.ownerId)] = 'Pak Ricko'
  } catch {}
  try {
    const daftar = JSON.parse(readFileSync(join(ROOT, 'tools', 'atasan.json'), 'utf8'))
    for (const a of Array.isArray(daftar) ? daftar : []) {
      if (a?.discordId && a?.nama) peta[String(a.discordId).trim()] = String(a.nama).trim()
    }
  } catch {}
  return peta
}

/** Ambil daftar tugas terbuka & jobdesk tambahan dari tools/jobdesk.mjs (seperti hook SessionStart Claude). */
function bacaJobdeskAwal(id) {
  try {
    return execFileSync(process.execPath, [join(ROOT, 'tools', 'jobdesk.mjs'), id], {
      encoding: 'utf8',
      timeout: 10000,
      env: process.env,
    }).trim()
  } catch {
    return ''
  }
}

/** Cek apakah pesan Discord boleh diproses oleh karyawan ini berdasarkan access.json. */
export function bolehProsesPesanDiscord(msg, botId, akses) {
  if (!msg || !msg.author || msg.author.bot) return false
  if (botId && msg.author.id === botId) return false
  const pengirimId = String(msg.author.id)
  const allowGlobal = Array.isArray(akses?.allowFrom) ? akses.allowFrom.map(String) : []

  // DM (tanpa guild_id)
  if (!msg.guild_id) {
    return allowGlobal.includes(pengirimId)
  }

  // Channel server
  const grup = akses?.groups?.[String(msg.channel_id)]
  if (!grup) return false
  const allowGrup = Array.isArray(grup.allowFrom) && grup.allowFrom.length ? grup.allowFrom.map(String) : allowGlobal
  if (!allowGrup.includes(pengirimId)) return false

  if (grup.requireMention) {
    const konten = String(msg.content ?? '')
    const disebut =
      (Array.isArray(msg.mentions) && msg.mentions.some(u => String(u.id) === String(botId))) ||
      (botId && (konten.includes(`<@${botId}>`) || konten.includes(`<@!${botId}>`))) ||
      (botId && String(msg.referenced_message?.author?.id ?? '') === String(botId))
    if (!disebut) return false
  }
  return true
}

/** Jalankan satu giliran `agy -p --output-format stream-json` dan kembalikan hasilnya. */
export function jalankanGiliranAgy({
  id,
  cwd,
  model,
  prompt,
  conversationId = '',
  onStatus = () => {},
  onChild = () => {},
}) {
  return new Promise((selesai, gagal) => {
    const bin = process.env.KANTOR_AGY_BIN || 'agy'
    const args = ['-p', prompt, '--model', model, '--mode', 'auto', '--dangerously-skip-permissions', '--output-format', 'stream-json']
    if (conversationId) args.push('--conversation', conversationId)
    for (const d of DIR_TAMBAHAN_BAKU) {
      if (existsSync(d)) args.push('--add-dir', d)
    }

    const perintah = /\.(mjs|js)$/i.test(bin) ? process.execPath : bin
    const argumen = /\.(mjs|js)$/i.test(bin) ? [bin, ...args] : args
    const child = spawn(perintah, argumen, {
      cwd,
      env: process.env,
      windowsHide: true,
      stdio: ['ignore', 'pipe', 'pipe'],
    })
    onChild(child)

    let sisa = ''
    let galatTeks = ''
    let convIdBaru = conversationId
    let jawaban = ''
    let konteks = null
    let statusHasil = ''

    const olahBaris = baris => {
      if (!baris.trim()) return
      let ev
      try { ev = JSON.parse(baris) } catch { return }
      if (ev.conversation_id) convIdBaru = ev.conversation_id
      if (ev.event === 'step_update') {
        const keg = kegiatanDariEvent(ev)
        const u = ev.step_update?.usage
        if (u?.input_tokens != null) {
          konteks = Math.min(100, Math.round((u.input_tokens / JENDELA_KONTEKS_AGY) * 100))
        }
        if (keg) onStatus(keg, konteks)
      } else if (ev.event === 'result') {
        const r = ev.result || {}
        if (r.conversation_id) convIdBaru = r.conversation_id
        if (typeof r.response === 'string') jawaban = r.response
        statusHasil = r.status || 'SUCCESS'
        if (r.usage?.input_tokens != null) {
          konteks = Math.min(100, Math.round((r.usage.input_tokens / JENDELA_KONTEKS_AGY) * 100))
        }
      }
    }

    child.stdout.on('data', chunk => {
      sisa += chunk.toString('utf8')
      const baris = sisa.split(/\r?\n/)
      sisa = baris.pop() ?? ''
      for (const b of baris) olahBaris(b)
    })
    child.stderr.on('data', chunk => {
      galatTeks += chunk.toString('utf8')
      if (galatTeks.length > 4000) galatTeks = galatTeks.slice(-4000)
    })
    child.on('error', err => {
      onChild(null)
      gagal(err)
    })
    child.on('close', code => {
      onChild(null)
      if (sisa.trim()) olahBaris(sisa)
      if (code !== 0 && !jawaban) {
        gagal(new Error(`agy keluar dengan kode ${code}: ${galatTeks.trim().slice(0, 300) || statusHasil || 'galat tidak diketahui'}`))
        return
      }
      selesai({ conversationId: convIdBaru, jawaban: jawaban.trim(), konteks, status: statusHasil || 'SUCCESS' })
    })
  })
}

async function tambahReaksi(token, channelId, messageId, emoji) {
  if (!emoji) return
  try {
    const encoded = encodeURIComponent(emoji)
    await fetch(`${baseDiscordApi()}/channels/${channelId}/messages/${messageId}/reactions/${encoded}/@me`, {
      method: 'PUT',
      headers: { Authorization: `Bot ${token}`, 'User-Agent': USER_AGENT },
    })
  } catch {}
}

async function kirimMengetik(token, channelId) {
  try {
    await fetch(`${baseDiscordApi()}/channels/${channelId}/typing`, {
      method: 'POST',
      headers: { Authorization: `Bot ${token}`, 'User-Agent': USER_AGENT },
    })
  } catch {}
}

async function unduhLampiran(id, msg) {
  const lampiran = Array.isArray(msg.attachments) ? msg.attachments : []
  if (!lampiran.length) return []
  const inbox = join(dirStateDiscord(id), 'inbox')
  mkdirSync(inbox, { recursive: true })
  const tersimpan = []
  for (const a of lampiran) {
    if (!a?.url) continue
    try {
      const res = await fetch(a.url)
      if (!res.ok) continue
      const buf = Buffer.from(await res.arrayBuffer())
      const aman = basename(String(a.filename || 'lampiran')).replace(/[^A-Za-z0-9._-]/g, '_')
      const tujuan = join(inbox, `${msg.id}-${aman}`)
      writeFileSync(tujuan, buf)
      tersimpan.push(tujuan)
    } catch {}
  }
  return tersimpan
}

/** Mulai jembatan lengkap untuk satu karyawan Antigravity. */
export async function mulaiJembatan({ id, model, baru = false }) {
  const daftar = daftarKaryawan()
  const karyawan = daftar.find(k => k.id === id)
  if (!karyawan) throw new Error(`Karyawan "${id}" tidak ditemukan di tools/karyawan.json`)

  const cwd = join(ROOT, 'karyawan', id)
  const modelAktif = model || karyawan.modelCodex || karyawan.modelAgy || 'gemini-4-neon-high'
  const codex = /^gpt-/i.test(modelAktif)
  const label = codex ? 'Codex' : 'Antigravity'
  const giliran = codex ? jalankanGiliranCodex : jalankanGiliranAgy
  const fileSesi = fileSesiAgy(codex ? id+'.codex' : id)
  mkdirSync(dirSesiAgy(), { recursive: true })

  // Muat conversation_id terakhir kecuali dimulai dengan --baru (Meja Bersih).
  let conversationId = ''
  if (!baru && existsSync(fileSesi)) {
    try {
      const lama = JSON.parse(readFileSync(fileSesi, 'utf8'))
      if (lama.conversationId && (!codex || (lama.mesin === 'codex' && lama.id === id && lama.model === modelAktif))) conversationId = String(lama.conversationId)
    } catch {}
  }

  let status = 'idle'
  let kegiatan = ''
  let konteks = null
  let discordSiap = Boolean(process.env.KANTOR_TANPA_DISCORD)
  let berhenti = false
  let prosesAgy = null
  let prosesPenjaga = null
  let ws = null
  let timerHeartbeat = null
  let timerReconnect = null
  let botId = ''
  let sessionIdDiscord = ''
  let seqDiscord = null
  let resumeUrl = ''
  const startedAt = Date.now()

  const simpanSesi = () => {
    try {
      const isi = {
        pid: process.pid,
        id,
        nama: karyawan.nama,
        mesin: codex ? 'codex' : 'agy',
        ...(codex ? { usaha: karyawan.usahaCodex || 'medium' } : {}),
        model: modelAktif,
        cwd,
        status,
        kegiatan: status === 'working' ? kegiatan : '',
        konteks,
        discordSiap,
        interkomSiap: true,
        conversationId,
        startedAt,
        updatedAt: Date.now(),
      }
      writeFileSync(fileSesi + '.tmp', JSON.stringify(isi, null, 2), 'utf8')
      renameSync(fileSesi + '.tmp', fileSesi)
    } catch {}
  }

  // Antrean FIFO agar satu karyawan tidak menjalankan dua giliran agy sekaligus.
  const antrean = []
  let laporGagalTerakhir = 0
  let sedangProses = false
  let sudahSuntikAwal = Boolean(conversationId)

  const prosesAntrean = async () => {
    if (sedangProses || berhenti || !antrean.length) return
    sedangProses = true
    const tugas = antrean.shift()
    status = 'working'
    kegiatan = tugas.labelAwal || 'Thinking'
    simpanSesi()

    let timerKetik = null
    if (tugas.sumber === 'discord' && tugas.token && tugas.channelId) {
      kirimMengetik(tugas.token, tugas.channelId)
      timerKetik = setInterval(() => kirimMengetik(tugas.token, tugas.channelId), 8000)
    }

    try {
      let promptPenuh = tugas.prompt
      if (!sudahSuntikAwal) {
        const jobdesk = bacaJobdeskAwal(id)
        const pengantar = [
          `[AWAL SHIFT · ${karyawan.nama} (${id}) · ${label} ${modelAktif}]`,
          codex ? 'Baca ../../karyawan/CLAUDE.md dan ./CLAUDE.md dari folder kerja. Jembatan sudah mengurus penjaga dan interkom. Jangan mulai penjaga kedua.' : '',
          'Pastikan kamu membaca dan menaati karyawan/CLAUDE.md, CLAUDE.md di folder kerjamu, serta ingatan di G:\\My Drive\\Kantor Ricko\\02 Karyawan\\<Namamu>\\memori\\.',
          jobdesk ? `\n${jobdesk}` : '',
        ].filter(Boolean).join('\n')
        promptPenuh = `${pengantar}\n\n${tugas.prompt}`
      }

      log(id, `Memproses (${tugas.sumber}): ${tugas.ringkas}`)
      const hasil = await giliran({
        usaha: karyawan.usahaCodex || 'medium',
        id,
        cwd,
        model: modelAktif,
        prompt: promptPenuh,
        conversationId,
        onStatus: (keg, ktx) => {
          kegiatan = keg
          if (ktx != null) konteks = ktx
          simpanSesi()
        },
        onChild: c => { prosesAgy = c },
      })

      if (hasil.conversationId) {
        conversationId = hasil.conversationId
        sudahSuntikAwal = true
      }
      if (hasil.konteks != null) konteks = hasil.konteks

      if (tugas.sumber === 'discord' && hasil.jawaban && !hasil.jawaban.includes('[TIDAK_PERLU_BALAS]')) {
        await kirimDiscord(id, tugas.channelId, hasil.jawaban, { balas: tugas.messageId, paksa: true })
        log(id, `Balasan terkirim ke Discord channel ${tugas.channelId}.`)
      } else {
        log(id, `Selesai (${tugas.sumber}).`)
      }
    } catch (err) {
      log(id, `GALAT (${tugas.sumber}): ${err.message}`)
      // Galat Antigravity bisa memuat teks mentah, jadi hanya alasan Codex (sudah disaring) yang diteruskan.
      const alasan = codex ? err.message : `periksa login atau kuota ${label}`
      try {
        if (tugas.sumber === 'discord' && tugas.channelId) {
          await kirimDiscord(id, tugas.channelId, `⚠️ **${karyawan.nama} (${label})** gagal memproses pesan: ${alasan}. Kirim ulang setelah beres.`, { balas: tugas.messageId, paksa: true })
        } else if (Date.now() - laporGagalTerakhir > JEDA_LAPOR_GAGAL) {
          // Tugas interkom / Task Control tidak punya pesan untuk dibalas; tanpa laporan ini hilang diam-diam.
          await kirimDiscord(id, 'produksi', `⚠️ **${karyawan.nama} (${label})** tidak bisa bekerja: ${alasan}. Tugas yang belum dikerjakan: ${tugas.ringkas}. Tugas lain yang masuk sebelum ini beres juga perlu dikirim ulang.`)
          laporGagalTerakhir = Date.now()
        }
      } catch {}
    } finally {
      if (timerKetik) clearInterval(timerKetik)
      status = 'idle'
      kegiatan = ''
      simpanSesi()
      sedangProses = false
      if (antrean.length && !berhenti) setImmediate(prosesAntrean)
    }
  }

  const masukkanTugas = tugas => {
    antrean.push(tugas)
    prosesAntrean()
  }

  // --- 1. Pemantau kotak masuk interkom (Claude <-> Antigravity) ---
  const pollInterkom = Math.max(200, Number(process.env.KANTOR_INTERKOM_POLL_MS ?? 1500))
  const cekInterkom = () => {
    if (berhenti) return
    const baruMasuk = ambilPesanBaru(id)
    if (!baruMasuk.length) return
    const peta = petaNama()
    for (const m of baruMasuk) {
      const namaPengirim = peta[m.dari] ?? m.dari
      masukkanTugas({
        sumber: 'interkom',
        ringkas: `interkom dari ${namaPengirim}`,
        labelAwal: `Reading intercom from ${namaPengirim}`,
        prompt: [
          `[INTERKOM MASUK dari ${namaPengirim} (${m.dari})]`,
          m.pesan,
          '',
          `Catatan: ini pesan interkom (bukan Discord). Kalau perlu membalas ${namaPengirim} atau meneruskan ke rekan lain, gunakan: node ../../tools/interkom.mjs kirim <id-tujuan> "<pesan>" --dari ${id}`,
          `Kalau perlu melapor ke Pak Ricko di Discord, gunakan: node ../../tools/kirim-discord.mjs ${id} produksi "<pesan>"`,
        ].join('\n'),
      })
    }
  }
  const timerInterkom = setInterval(cekInterkom, pollInterkom)

  // --- 2. Penjaga Task Control otomatis (khusus Pak Asep / penjagaTaskControl: true) ---
  const nyalakanPenjagaTaskControl = () => {
    if (berhenti || !karyawan.penjagaTaskControl) return
    const skrip = join(ROOT, 'tools', 'unlayer.mjs')
    if (!existsSync(skrip)) return
    log(id, 'Menyalakan penjaga Task Control (unlayer.mjs tunggu) di latar belakang...')
    const child = spawn(process.execPath, [skrip, 'tunggu'], {
      cwd,
      env: process.env,
      windowsHide: true,
      stdio: ['ignore', 'pipe', 'pipe'],
    })
    prosesPenjaga = child
    let out = ''
    child.stdout.on('data', d => { out += d.toString('utf8') })
    child.on('close', code => {
      if (prosesPenjaga === child) prosesPenjaga = null
      if (berhenti) return
      const teks = out.trim()
      if (/digantikan penjaga yang lebih baru/i.test(teks)) {
        log(id, 'Penjaga Task Control digantikan proses yang lebih baru.')
        return
      }
      if (code === 0 && teks && !/tidak ada kabar/i.test(teks)) {
        masukkanTugas({
          sumber: 'task-control',
          ringkas: teks.split('\n')[0].slice(0, 60),
          labelAwal: 'Checking Task Control news',
          prompt: [
            '[KABAR TASK CONTROL / JADWAL OTOMATIS]',
            teks,
            '',
            `Tangani kabar di atas sesuai job description-mu. Kirim instruksi ke rekan lewat: node ../../tools/interkom.mjs kirim <id> "<pesan>" --dari ${id}`,
            `Kirim laporan/minta-oke ke Pak Ricko di Discord lewat: node ../../tools/kirim-discord.mjs ${id} produksi "<pesan>"`,
            'Catatan: penjaga Task Control otomatis dinyalakan ulang oleh sistem — kamu tidak perlu menjalankan `unlayer.mjs tunggu` sendiri.',
          ].join('\n'),
        })
      }
      setTimeout(nyalakanPenjagaTaskControl, 2500)
    })
  }

  // --- 3. Koneksi Discord Gateway (WebSocket bawaan Node.js) ---
  const sambungDiscord = async () => {
    if (berhenti || process.env.KANTOR_TANPA_DISCORD) return
    let token
    try {
      token = bacaTokenBot(id)
    } catch (e) {
      log(id, `Peringatan Discord: ${e.message}`)
      return
    }

    let wsUrl = process.env.KANTOR_DISCORD_WS || resumeUrl
    if (!wsUrl) {
      try {
        const res = await fetch(`${baseDiscordApi()}/gateway/bot`, {
          headers: { Authorization: `Bot ${token}`, 'User-Agent': USER_AGENT },
        })
        const data = await res.json()
        wsUrl = `${data.url || 'wss://gateway.discord.gg'}/?v=10&encoding=json`
      } catch {
        wsUrl = 'wss://gateway.discord.gg/?v=10&encoding=json'
      }
    }

    log(id, 'Menyambungkan ke Discord Gateway...')
    ws = new WebSocket(wsUrl)

    ws.addEventListener('message', async event => {
      let pkt
      try { pkt = JSON.parse(String(event.data)) } catch { return }
      const { op, t, s, d } = pkt
      if (s != null) seqDiscord = s

      if (op === 10) {
        // Hello: mulai heartbeat + kirim Identify atau Resume
        const interval = d?.heartbeat_interval ?? 41250
        if (timerHeartbeat) clearInterval(timerHeartbeat)
        timerHeartbeat = setInterval(() => {
          if (ws?.readyState === WebSocket.OPEN) ws.send(JSON.stringify({ op: 1, d: seqDiscord }))
        }, interval)

        if (sessionIdDiscord && seqDiscord != null) {
          ws.send(JSON.stringify({ op: 6, d: { token, session_id: sessionIdDiscord, seq: seqDiscord } }))
        } else {
          ws.send(JSON.stringify({
            op: 2,
            d: {
              token,
              intents: INTENTS,
              properties: { os: process.platform, browser: 'kantor-ricko-agy', device: 'kantor-ricko-agy' },
            },
          }))
        }
        return
      }

      if (op === 1) {
        if (ws?.readyState === WebSocket.OPEN) ws.send(JSON.stringify({ op: 1, d: seqDiscord }))
        return
      }

      if (op === 7) {
        // Reconnect diminta Discord
        ws.close(4000)
        return
      }

      if (op === 9) {
        // Invalid session
        if (!d) { sessionIdDiscord = ''; seqDiscord = null; resumeUrl = '' }
        ws.close(4000)
        return
      }

      if (op === 0 && t === 'READY') {
        botId = String(d?.user?.id ?? '')
        sessionIdDiscord = String(d?.session_id ?? '')
        if (d?.resume_gateway_url) resumeUrl = `${d.resume_gateway_url}/?v=10&encoding=json`
        discordSiap = true
        simpanSesi()
        log(id, `Tersambung ke Discord sebagai @${d?.user?.username ?? id} (model: ${modelAktif}).`)
        return
      }

      if (op === 0 && t === 'RESUMED') {
        discordSiap = true
        simpanSesi()
        log(id, 'Koneksi Discord dilanjutkan (RESUMED).')
        return
      }

      if (op === 0 && t === 'MESSAGE_CREATE') {
        const akses = bacaAksesBot(id)
        if (!bolehProsesPesanDiscord(d, botId, akses)) return

        await tambahReaksi(token, d.channel_id, d.id, akses.ackReaction || '👀')
        const lampiran = await unduhLampiran(id, d)
        const atasan = petaAtasan()
        const namaPengirim = atasan[String(d.author.id)] ?? d.author.global_name ?? d.author.username ?? 'Pak Ricko'
        const kontenBersih = String(d.content ?? '').replace(new RegExp(`<@!?${botId}>`, 'g'), '').trim()

        const bagian = [
          `[PESAN DISCORD dari ${namaPengirim} (user_id: ${d.author.id}, channel_id: ${d.channel_id})]`,
          kontenBersih || '(tanpa teks, lihat lampiran)',
        ]
        if (lampiran.length) {
          bagian.push('', 'Lampiran yang sudah diunduh (wajib kamu buka/lihat):', ...lampiran.map(p => `- ${p}`))
        }
        bagian.push(
          '',
          'Catatan: jawaban teks akhirmu akan otomatis dikirim balik sebagai balasan di channel Discord ini.',
          `Kalau perlu bicara dengan rekan kerja, gunakan interkom: node ../../tools/interkom.mjs kirim <id> "<pesan>" --dari ${id}`,
        )

        masukkanTugas({
          sumber: 'discord',
          token,
          channelId: String(d.channel_id),
          messageId: String(d.id),
          ringkas: `${namaPengirim}: ${kontenBersih.slice(0, 60)}`,
          labelAwal: 'Reading Discord',
          prompt: bagian.join('\n'),
        })
      }
    })

    ws.addEventListener('close', ev => {
      if (timerHeartbeat) { clearInterval(timerHeartbeat); timerHeartbeat = null }
      discordSiap = false
      simpanSesi()
      if (berhenti) return
      // Kode non-resumable dari Discord: kosongkan session_id agar Identify ulang.
      if ([4004, 4010, 4011, 4012, 4013, 4014].includes(ev.code)) {
        log(id, `Discord menutup koneksi permanen (kode ${ev.code}). Cek token atau Message Content Intent.`)
        return
      }
      log(id, `Koneksi Discord terputus (kode ${ev.code}). Menyambung ulang dalam 5 detik...`)
      timerReconnect = setTimeout(sambungDiscord, 5000)
    })

    ws.addEventListener('error', () => {
      // Event close akan menangani penyambungan ulang.
    })
  }

  simpanSesi()
  cekInterkom()
  nyalakanPenjagaTaskControl()
  await sambungDiscord()

  const tutup = () => {
    berhenti = true
    clearInterval(timerInterkom)
    if (timerHeartbeat) clearInterval(timerHeartbeat)
    if (timerReconnect) clearTimeout(timerReconnect)
    try { ws?.close(1000) } catch {}
    try { prosesPenjaga?.kill() } catch {}
    try { prosesAgy?.kill() } catch {}
    discordSiap = false
    status = 'off'
    kegiatan = ''
    simpanSesi()
  }

  return { tutup, masukkanTugas, simpanSesi }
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

if (process.argv[1] && resolve(process.argv[1]).toLowerCase() === resolve(fileURLToPath(import.meta.url)).toLowerCase()) {
  const { pos, opsi } = uraiArgumen(process.argv.slice(2))
  const id = pos[0]
  if (!id) {
    console.error('Pakai: node tools/jembatan-agy.mjs <id-karyawan> [--model gemini-4-neon-high] [--baru]')
    process.exit(2)
  }
  mulaiJembatan({ id, model: opsi.model, baru: Boolean(opsi.baru) })
    .then(j => {
      const keluar = () => { j.tutup(); process.exit(0) }
      process.on('SIGINT', keluar)
      process.on('SIGTERM', keluar)
    })
    .catch(e => {
      console.error('Jembatan Antigravity gagal:', e.message)
      process.exit(1)
    })
}
