// Alarm kegagalan karyawan (hook StopFailure di kantor-settings.json).
//
// Kalau karyawan gagal menjawab karena masalah akun -- login Claude kedaluwarsa, kuota Pro habis,
// tagihan/akun bermasalah -- Claude-nya sendiri tidak bisa membalas, jadi Pak Ricko hanya melihat
// reaksi 👀 lalu sepi. Script ini membalas pesan terakhir Pak Ricko di channel Discord yang sama
// (memakai bot karyawan itu) dan menjelaskan cara memperbaikinya. Gagal kirim lewat bot -> lewat
// webhook #ruang-rapat.
//
// Hook Notification (permission_prompt) memakai script yang sama: karyawan yang menunggu izin
// di terminal tersembunyi dilaporkan supaya tidak terlihat seperti macet. Kalau pesan Discord
// terakhir sudah lebih dari 2 jam (tugas datang lewat interkom), laporan masuk ke #ruang-rapat.
//
// Karyawan yang berhenti di tengah tugas (MACET: konteks penuh terus, jawaban terpotong) dilaporkan ke
// Pak Asep lewat interkom supaya tugasnya dikirim ulang tanpa Pak Ricko turun tangan. Tanpa ini sesinya
// terlihat "menganggur" dan tugasnya hilang saat meja bersih (Neneng, 23 Des 2026).
//
// Hanya berjalan saat ada kegagalan (tidak ada proses yang terus menyala). Masalah yang sama di
// channel yang sama dilaporkan paling sering sekali per 30 menit, supaya tidak banjir pesan.
//
// Pemakaian (dari hook): node alarm-gagal.mjs "<Nama karyawan>" <id karyawan>
// Input stdin (Claude Code): { error, error_details, transcript_path, ... }
// Pengujian: KANTOR_DISCORD_API (alamat pengganti discord.com/api), INTERKOM_WEBHOOK_FILE.
import { readFileSync, writeFileSync, existsSync, openSync, readSync, fstatSync, closeSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { kirimInterkom } from './interkom.mjs'

const [nama = 'Karyawan', id = ''] = process.argv.slice(2)
const KANTOR = join(homedir(), '.claude', 'channels', 'kantor-ricko')
const API = process.env.KANTOR_DISCORD_API ?? 'https://discord.com/api/v10'
const JEDA_MENIT = 30
const MACET = ['invalid_request', 'max_output_tokens']

const PERBAIKI_LOGIN =
  'Cara memperbaiki:\n' +
  '1. Buka **PowerShell**, ketik `claude`, lalu ketik `/login` dan masuk dengan akun Claude Pro.\n' +
  '2. Ketik `/exit`, lalu klik ikon **Tutup Kantor** dan **Buka Kantor** (percakapan & ingatan tetap).\n' +
  '3. Kirim ulang pesannya.'

function pesanUntuk(error) {
  switch (error) {
    case 'authentication_failed':
    case 'oauth_org_not_allowed':
      return `⚠️ ${nama} tidak bisa bekerja: **login Claude di PC kantor kedaluwarsa** (berlaku untuk semua karyawan).\n${PERBAIKI_LOGIN}`
    case 'rate_limit':
      return `⏳ ${nama} belum bisa menjawab: **kuota Claude Pro sedang habis**. Karyawan bisa bekerja lagi setelah kuota pulih ` +
        '(lihat jamnya di claude.ai → Settings → Usage). Kirim ulang pesannya setelah itu.'
    case 'billing_error':
    case 'account_on_hold':
      return `⚠️ ${nama} tidak bisa bekerja: **ada masalah akun atau tagihan Claude**. Cek claude.ai → Settings → Billing.`
    case 'invalid_request':
    case 'max_output_tokens':
      return `⚠️ ${nama} berhenti di tengah tugas karena bahan bacaannya terlalu penuh.` +
        (id === 'pak-asep' ? ' Kirim ulang pesannya.' : ' Pak Asep sudah diminta mengirim ulang tugasnya.')
    default:
      return `⚠️ ${nama} gagal menjawab karena error Claude (\`${error}\`). Coba kirim ulang pesannya sebentar lagi.`
  }
}

/** Pesan Discord terakhir di percakapan: { chatId, messageId }. Cukup baca ekor transkrip. */
function pesanTerakhir(transkrip) {
  if (!transkrip || !existsSync(transkrip)) return null
  const fd = openSync(transkrip, 'r')
  try {
    const ukuran = fstatSync(fd).size
    const n = Math.min(ukuran, 400_000)
    const buf = Buffer.alloc(n)
    readSync(fd, buf, 0, n, ukuran - n)
    const cocok = [...buf.toString('utf8').matchAll(/source=\\?"plugin:discord:discord\\?" chat_id=\\?"(\d+)\\?" message_id=\\?"(\d+)\\?"(?:[^>]*? ts=\\?"([^"\\]+))?/g)]
    const akhir = cocok.at(-1)
    if (!akhir) return null
    // Pesan Discord yang sudah lama berarti tugasnya datang dari tempat lain (mis. interkom):
    // jangan membalas obrolan lama, pakai #ruang-rapat saja.
    const waktu = akhir[3] ? Date.parse(akhir[3]) : NaN
    if (Number.isFinite(waktu) && Date.now() - waktu > 2 * 3600_000) return null
    return { chatId: akhir[1], messageId: akhir[2] }
  } finally {
    closeSync(fd)
  }
}

/** true kalau masalah ini di channel ini sudah dilaporkan dalam JEDA_MENIT terakhir (lalu dicatat). */
function sudahDilaporkan(kunci) {
  const file = join(KANTOR, 'alarm-gagal.json')
  let catatan = {}
  try { catatan = JSON.parse(readFileSync(file, 'utf8')) } catch {}
  const sekarang = Date.now()
  if (catatan[kunci] && sekarang - catatan[kunci] < JEDA_MENIT * 60_000) return true
  for (const k of Object.keys(catatan)) if (sekarang - catatan[k] > 24 * 3600_000) delete catatan[k]
  catatan[kunci] = sekarang
  try { writeFileSync(file, JSON.stringify(catatan, null, 2)) } catch {}
  return false
}

function bacaJson(file) {
  try { return JSON.parse(readFileSync(file, 'utf8')) } catch { return {} }
}

function tokenBot() {
  const dir = process.env.DISCORD_STATE_DIR ?? (id ? join(KANTOR, id) : '')
  const file = dir && join(dir, '.env')
  if (!file || !existsSync(file)) return null
  const baris = readFileSync(file, 'utf8').split(/\r?\n/).find(b => b.startsWith('DISCORD_BOT_TOKEN='))
  return baris ? baris.slice('DISCORD_BOT_TOKEN='.length).trim() : null
}

async function kirimLewatBot(tujuan, isi, pemilik) {
  const token = tokenBot()
  if (!token || !tujuan) return false
  const res = await fetch(`${API}/channels/${tujuan.chatId}/messages`, {
    method: 'POST',
    headers: { Authorization: `Bot ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      content: isi,
      message_reference: { message_id: tujuan.messageId, fail_if_not_exists: false },
      allowed_mentions: { users: pemilik ? [pemilik] : [], replied_user: true },
    }),
    signal: AbortSignal.timeout(8000),
  })
  return res.ok
}

async function kirimLewatWebhook(isi, pemilik) {
  const file = process.env.INTERKOM_WEBHOOK_FILE ?? join(KANTOR, 'ruang-rapat-webhook.txt')
  if (!existsSync(file)) return false
  const res = await fetch(readFileSync(file, 'utf8').trim(), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      username: `Alarm Kantor (${nama})`,
      content: (pemilik ? `<@${pemilik}> ` : '') + isi,
      allowed_mentions: { users: pemilik ? [pemilik] : [] },
    }),
    signal: AbortSignal.timeout(8000),
  })
  return res.ok
}

async function main() {
  let input = {}
  try { input = JSON.parse(readFileSync(0, 'utf8')) } catch {}
  // Hook Notification (permission_prompt): karyawan berhenti menunggu izin di terminalnya yang
  // tersembunyi -- dari luar terlihat seperti macet.
  const izin = input.hook_event_name === 'Notification'
  const error = izin ? 'izin' : input.error
  if (!error) return
  const tujuan = pesanTerakhir(input.transcript_path)
  const macet = MACET.includes(error)
  if (sudahDilaporkan(`${error}|${macet ? id : tujuan?.chatId ?? 'ruang-rapat'}`)) return
  if (macet && id !== 'pak-asep') {
    await kirimInterkom({
      dari: id,
      ke: 'pak-asep',
      pesan: `[Alarm otomatis] ${nama} berhenti di tengah tugas (${error}: ${String(input.error_details || input.last_assistant_message || 'konteks penuh').slice(0, 200)}). ` +
        `Tugas terakhirnya belum selesai. Tolong kirim ulang lewat interkom ke ${id}, sebutkan bagian yang sudah ada hasilnya, dan minta ia membaca file besar sepotong-sepotong.`,
    })
    if (!tujuan) return
  }
  const pemilik = bacaJson(join(KANTOR, 'config.json')).ownerId
  const isi = izin
    ? `🔐 ${nama} menunggu izin Pak Ricko sebelum lanjut bekerja` +
      (input.message ? `: *${String(input.message).slice(0, 150)}*` : '.') +
      '\nSetujui lewat DM dari bot ini, atau klik ikon **Lihat Kantor** lalu jawab di tab ' + nama + '.'
    : pesanUntuk(error) + (input.error_details ? `\n-# ${String(input.error_details).slice(0, 150)}` : '')
  let terkirim = false
  try { terkirim = await kirimLewatBot(tujuan, isi, pemilik) } catch {}
  if (!terkirim) await kirimLewatWebhook(isi, pemilik)
}

// Hook tidak boleh membuat sesi karyawan tersendat: semua error ditelan.
main().catch(() => {}).finally(() => process.exit(0))
