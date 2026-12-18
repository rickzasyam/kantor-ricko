// Uji Hard Gate Narrative QC + cold-paket (rapat 18 Des 2026). Termasuk regresi UNL-019 storyboard v02 (hook tidak cocok isi).
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { PILAR, periksaNarrativeQc, buatColdPaket } from '../narrative-qc.mjs'

const folder = () => fs.mkdtempSync(path.join(os.tmpdir(), 'nqc-uji-'))
const qc = ({ status = 'LOLOS', reviewer = 'neneng (cold-reader independen)', janji = 'YA', pilar = {}, cacat = 6 } = {}) => `# Narrative QC — UNL-019 v03

Status: ${status}
Versi: v03
Gerbang: storyboard
Pembuat: kokom, ayu, joko
Reviewer: ${reviewer}

## 1. Laporan Independent Cold-Read
- **Cocok dengan Janji Utama?** ${janji} — alasan

## 2. Evaluasi 8 Pilar Narrative QC
${PILAR.map(p => `- ${p}: ${pilar[p] ?? 'LULUS'} — alasan`).join('\n')}

## 3. Cek 6 Cacat Kritis Approval Gate
${Array.from({ length: 6 }, (_, i) => `- [${i < cacat ? 'x' : ' '}] butir ${i + 1}`).join('\n')}

## 4. Kesimpulan & Bukti Perbaikan
ok
`
const tulis = (f, nama, isi) => fs.writeFileSync(path.join(f, nama), isi)
const jalan = (f, o) => { tulis(f, 'narrative-qc-v03.md', qc(o)); return periksaNarrativeQc(f, 'storyboard', 'v03', 'how-it-works') }

test('lolos: semua syarat terpenuhi', () => assert.deepEqual(jalan(folder()), []))

test('regresi UNL-019 v02: tanpa narrative-qc, atau GAGAL, ditolak', () => {
  const f = folder()
  assert.match(periksaNarrativeQc(f, 'storyboard', 'v02', 'how-it-works')[0], /narrative-qc-v02\.md belum ada/)
  tulis(f, 'narrative-qc-v02.md', qc({ status: 'GAGAL', janji: 'TIDAK', pilar: { 'Hook-Payoff Alignment': 'GAGAL' }, cacat: 3 }))
  const m = periksaNarrativeQc(f, 'storyboard', 'v02', 'how-it-works').join('\n')
  assert.match(m, /Status: GAGAL/); assert.match(m, /Janji Utama/); assert.match(m, /"Hook-Payoff Alignment" GAGAL/); assert.match(m, /6 Cacat/)
})

test('reviewer kosong atau pembuat sendiri ditolak', () => {
  for (const r of ['', 'kokom', 'ayu, joko', 'pak-asep', 'neneng, kokom']) assert.match(jalan(folder(), { reviewer: r }).join(), /Reviewer/, r)
})

test('pilar hilang ditolak; N/A hanya Payoff Satisfaction pada format yang boleh, dengan alasan', () => {
  const f = folder()
  tulis(f, 'narrative-qc-v03.md', qc().replace(/^- Retention Quality.*\n/m, ''))
  assert.match(periksaNarrativeQc(f, 'storyboard', 'v03', '').join(), /"Retention Quality" tidak ada/)
  tulis(f, 'narrative-qc-v03.md', qc({ pilar: { 'Payoff Satisfaction': 'N/A' } }))
  assert.deepEqual(periksaNarrativeQc(f, 'storyboard', 'v03', 'what-if'), [])
  assert.match(periksaNarrativeQc(f, 'storyboard', 'v03', 'how-it-works').join(), /N\/A tidak sah/)
  tulis(f, 'narrative-qc-v03.md', qc({ pilar: { 'Hook-Payoff Alignment': 'N/A' } }))
  assert.match(periksaNarrativeQc(f, 'storyboard', 'v03', 'what-if').join(), /N\/A tidak sah/)
})

test('freshness: dokumen yang diubah setelah narrative-qc membuatnya basi', () => {
  const f = folder()
  tulis(f, 'narrative-qc-v03.md', qc())
  tulis(f, 'storyboard.md', 'x'); tulis(f, 'ringkas-storyboard-v03.md', 'x')
  const lalu = new Date(Date.now() - 60_000), nanti = new Date(Date.now() + 60_000)
  fs.utimesSync(path.join(f, 'storyboard.md'), lalu, lalu); fs.utimesSync(path.join(f, 'ringkas-storyboard-v03.md'), lalu, lalu)
  assert.deepEqual(periksaNarrativeQc(f, 'storyboard', 'v03', ''), [])
  fs.utimesSync(path.join(f, 'ringkas-storyboard-v03.md'), nanti, nanti)
  assert.match(periksaNarrativeQc(f, 'storyboard', 'v03', '').join(), /lebih tua dari ringkas-storyboard-v03\.md/)
})

test('final boleh memakai narrative-qc-final-vNN.md', () => {
  const f = folder()
  tulis(f, 'narrative-qc-final-v05.md', qc())
  assert.deepEqual(periksaNarrativeQc(f, 'final', 'v05', ''), [])
  assert.match(periksaNarrativeQc(f, 'final', 'v06', '')[0], /narrative-qc-final-v06\.md belum ada/)
})

test('cold-paket: hanya papan cerita, video, subtitle; brief/facts/script/kartu tidak ikut', () => {
  const f = folder(), t = path.join(folder(), 'cold')
  fs.mkdirSync(path.join(f, 'renders')); fs.mkdirSync(path.join(f, 'audio'))
  for (const n of ['brief.md', 'facts.md', 'script.md', 'storyboard.md', 'ringkas-storyboard-v03.md', 'ringkas-storyboard-v02.png', 'ringkas-storyboard-v03.png', 'renders/previz-v03.mp4', 'renders/model-v01.png', 'audio/narasi.srt']) tulis(f, n, 'x')
  const r = buatColdPaket(f, t)
  assert.deepEqual(r.berkas.sort(), ['narasi.srt', 'previz-v03.mp4', 'ringkas-storyboard-v03.png'])
  assert.deepEqual(fs.readdirSync(t).sort(), ['PETUNJUK.md', 'narasi.srt', 'previz-v03.mp4', 'ringkas-storyboard-v03.png'])
  assert.throws(() => buatColdPaket(folder(), path.join(folder(), 'c')), /Tidak ada papan/)
})
