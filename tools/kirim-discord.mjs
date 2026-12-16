// Kirim pesan Discord proaktif atas nama bot karyawan (dipakai karyawan Antigravity
// saat perlu melapor ke channel tertentu seperti #produksi, #laporan-harian, atau #lobby).
// Token dibaca langsung dari ~/.claude/channels/kantor-ricko/<id>/.env dan tidak pernah dicetak.
//
// Pemakaian:
//   node tools/kirim-discord.mjs <id-karyawan> <channel-atau-chat-id> "<pesan>" [--file <path>] [--balas <msgId>]
// Contoh:
//   node tools/kirim-discord.mjs pak-asep produksi "Pagi, Pak! Slate ide minggu ini sudah siap."
//   node tools/kirim-discord.mjs joko 1579857356794105957 "Previz v01 siap dicek" --file "renders/model-v01.png"
//
// Env pengujian: KANTOR_DISCORD_API (mengganti https://discord.com/api/v10).

import { existsSync, readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { basename, dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = dirname(fileURLToPath(import.meta.url))
const ROOT = resolve(HERE, '..')
const DISCORD_LIMIT = 2000
const USER_AGENT = 'DiscordBot (https://github.com/rickzasyam/kantor-ricko, 1.0)'

export function baseDiscordApi() {
  return (process.env.KANTOR_DISCORD_API ?? 'https://discord.com/api/v10').replace(/\/+$/, '')
}

export function dirStateDiscord(id) {
  return join(homedir(), '.claude', 'channels', 'kantor-ricko', id)
}

export function bacaTokenBot(id) {
  const envFile = join(dirStateDiscord(id), '.env')
  if (!existsSync(envFile)) throw new Error(`Token Discord untuk "${id}" belum disetup (${envFile}).`)
  const baris = readFileSync(envFile, 'utf8')
    .split(/\r?\n/)
    .find(l => l.startsWith('DISCORD_BOT_TOKEN='))
  const token = baris ? baris.slice('DISCORD_BOT_TOKEN='.length).trim() : ''
  if (!token) throw new Error(`DISCORD_BOT_TOKEN kosong untuk "${id}".`)
  return token
}

export function bacaAksesBot(id) {
  const f = join(dirStateDiscord(id), 'access.json')
  try {
    return JSON.parse(readFileSync(f, 'utf8'))
  } catch {
    return {}
  }
}

/** Baca peta nama channel (#produksi -> chat_id) dari tabel di karyawan/CLAUDE.md. */
export function petaChannelDiscord() {
  const file = join(ROOT, 'karyawan', 'CLAUDE.md')
  const peta = {}
  if (!existsSync(file)) return peta
  const teks = readFileSync(file, 'utf8')
  const blok = teks.match(/<!-- CHANNEL-DISCORD:MULAI -->([\s\S]*?)<!-- CHANNEL-DISCORD:SELESAI -->/)?.[1] ?? ''
  for (const baris of blok.split(/\r?\n/)) {
    const m = baris.match(/^\|\s*#([a-z0-9_-]+)\s*\|\s*`?(\d{10,25})`?\s*\|/i)
    if (m) peta[m[1].toLowerCase()] = m[2]
  }
  return peta
}

export function resolusiChannel(channelAtauId) {
  const mentah = String(channelAtauId ?? '').trim().replace(/^#/, '')
  if (/^\d{10,25}$/.test(mentah)) return mentah
  const peta = petaChannelDiscord()
  const cocok = peta[mentah.toLowerCase()]
  if (!cocok) {
    throw new Error(`Channel "${channelAtauId}" tidak ditemukan. Channel tersedia: ${Object.keys(peta).map(c => '#' + c).join(', ')}`)
  }
  return cocok
}

/** Potong teks panjang menjadi beberapa bagian <= 2000 karakter, sebisa mungkin di batas baris. */
export function potongPesan(teks, batas = DISCORD_LIMIT) {
  const s = String(teks ?? '').trim()
  if (!s) return []
  if (s.length <= batas) return [s]
  const hasil = []
  let sisa = s
  while (sisa.length > batas) {
    let potong = sisa.lastIndexOf('\n', batas)
    if (potong < Math.floor(batas * 0.4)) potong = sisa.lastIndexOf(' ', batas)
    if (potong < Math.floor(batas * 0.4)) potong = batas
    hasil.push(sisa.slice(0, potong).trimEnd())
    sisa = sisa.slice(potong).trimStart()
  }
  if (sisa) hasil.push(sisa)
  return hasil
}

/** Kirim pesan (dan opsional 1 lampiran file) ke Discord lewat REST API bot karyawan. */
export async function kirimDiscord(idKaryawan, channelAtauId, pesan, { file = '', balas = '', paksa = false } = {}) {
  const token = bacaTokenBot(idKaryawan)
  const channelId = resolusiChannel(channelAtauId)
  const akses = bacaAksesBot(idKaryawan)

  // Pengaman: kalau channel bukan DM dan daftar groups ada, pastikan bot memang mendengar channel itu.
  if (!paksa && akses.groups && Object.keys(akses.groups).length > 0 && !akses.groups[channelId]) {
    throw new Error(`Bot "${idKaryawan}" tidak terdaftar untuk mengirim ke channel ${channelAtauId} (${channelId}).`)
  }

  const potongan = potongPesan(pesan)
  if (!potongan.length && !file) throw new Error('Pesan dan lampiran sama-sama kosong.')
  if (!potongan.length) potongan.push('')

  const api = baseDiscordApi()
  const hasilIds = []

  for (let i = 0; i < potongan.length; i++) {
    const payload = { content: potongan[i] }
    if (i === 0 && balas) payload.message_reference = { message_id: String(balas), fail_if_not_exists: false }

    let res
    if (i === potongan.length - 1 && file) {
      if (!existsSync(file)) throw new Error(`File lampiran tidak ditemukan: ${file}`)
      const form = new FormData()
      form.append('payload_json', JSON.stringify(payload))
      form.append('files[0]', new Blob([readFileSync(file)]), basename(file))
      res = await fetch(`${api}/channels/${channelId}/messages`, {
        method: 'POST',
        headers: { Authorization: `Bot ${token}`, 'User-Agent': USER_AGENT },
        body: form,
      })
    } else {
      res = await fetch(`${api}/channels/${channelId}/messages`, {
        method: 'POST',
        headers: {
          Authorization: `Bot ${token}`,
          'Content-Type': 'application/json',
          'User-Agent': USER_AGENT,
        },
        body: JSON.stringify(payload),
      })
    }

    if (!res.ok) {
      const detail = await res.text().catch(() => '')
      throw new Error(`Discord menolak pesan (HTTP ${res.status}): ${detail.slice(0, 200)}`)
    }
    const data = await res.json().catch(() => ({}))
    if (data.id) hasilIds.push(data.id)
  }

  return { channelId, messageIds: hasilIds }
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
  const { pos, opsi } = uraiArgumen(process.argv.slice(2))
  const [id, channel, ...kata] = pos
  const pesan = opsi['pesan-file'] ? readFileSync(opsi['pesan-file'], 'utf8') : kata.join(' ')
  if (!id || !channel || (!pesan && !opsi.file)) {
    console.error('Pakai: node tools/kirim-discord.mjs <id-karyawan> <channel-atau-chat-id> "<pesan>" [--file <path>] [--balas <msgId>]')
    process.exit(2)
  }
  const r = await kirimDiscord(id, channel, pesan, {
    file: opsi.file || '',
    balas: opsi.balas || '',
    paksa: Boolean(opsi.paksa),
  })
  console.log(`Terkirim ke Discord channel ${r.channelId} (${r.messageIds.length} pesan).`)
}

if (process.argv[1] && resolve(process.argv[1]).toLowerCase() === resolve(fileURLToPath(import.meta.url)).toLowerCase()) {
  main().catch(e => {
    console.error('Gagal:', e.message)
    process.exit(1)
  })
}
