// Repo dibuka lewat junction (C: -> D:): skrip tetap harus jalan, bukan diam tanpa error.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawnSync } from 'node:child_process'

const ROOT = path.resolve(import.meta.dirname, '..', '..')

test('skrip tetap jalan saat repo dibuka lewat junction', t => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'junction-')), pintu = path.join(tmp, 'repo')
  fs.symlinkSync(ROOT, pintu, 'junction')
  t.after(() => { fs.unlinkSync(pintu); fs.rmdirSync(tmp) })
  for (const f of ['produksi/render.mjs', 'produksi/rakit.mjs', 'produksi/suara.mjs', 'tools/interkom.mjs', 'tools/kirim-discord.mjs']) {
    const r = spawnSync(process.execPath, [path.join(pintu, f), '--help'], { encoding: 'utf8', timeout: 20000, env: { ...process.env, KANTOR_DIR: tmp } })
    assert.ok((r.stdout + r.stderr).trim(), `${f} diam saja lewat junction`)
  }
})

test('tidak ada skrip yang membandingkan process.argv[1] dengan alamatnya sendiri', () => {
  for (const d of ['tools', 'produksi', 'kantor-3d']) for (const f of fs.readdirSync(path.join(ROOT, d)).filter(n => n.endsWith('.mjs')))
    assert.ok(!fs.readFileSync(path.join(ROOT, d, f), 'utf8').includes('process.argv[1]'), `${d}/${f}: pakai import.meta.main`)
})
