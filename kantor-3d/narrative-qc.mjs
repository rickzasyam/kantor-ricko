// Hard Gate Narrative QC (rapat 18 Des 2026, setelah storyboard UNL-019 v02 ditolak: hook tidak cocok dengan isi).
// minta-oke storyboard/final ditolak otomatis bila narrative-qc-vNN.md tidak ada, bukan LOLOS, tidak dinilai
// reviewer independen, ada pilar GAGAL/hilang, atau lebih tua daripada dokumen yang dinilainya.
import fs from 'node:fs'
import path from 'node:path'

export const PILAR = ['Hook-Payoff Alignment', 'Narrative Consistency', 'Cause-and-Effect Validation', 'Viewer Perspective',
  'Information Relevance', 'Payoff Satisfaction', 'Visual-Narrative Alignment', 'Retention Quality']
// N/A hanya sah untuk pilar ini, pada format yang memang tidak menutup dengan solusi praktis.
const NA_SAH = { 'Payoff Satisfaction': ['what-if', 'hidden-facts', 'extreme-comparison'] }
const PEMBUAT = ['kokom', 'ayu', 'joko', 'pak-asep']   // pembuat isi + brief: tidak boleh menilai sendiri
const BERKAS_DINILAI = ['storyboard.md', 'script.md']

const nilai = (teks, kunci) => teks.match(new RegExp(`^\\s*(?:[-*]\\s*)?\\**${kunci}\\**[ \\t]*:[ \\t]*\\**[ \\t]*([^\\n]*)`, 'im'))?.[1].replace(/\*+/g, '').trim() ?? ''
const nama = s => (s.split('(')[0].toLowerCase().match(/[a-z][a-z-]*/g) ?? [])

/** Daftar alasan penolakan (kosong = lolos). format = format episode dari Task Control (boleh kosong). */
export function periksaNarrativeQc(folder, gerbang, versi, format = '') {
  const kandidat = gerbang === 'final' ? [`narrative-qc-final-${versi}.md`, `narrative-qc-${versi}.md`] : [`narrative-qc-${versi}.md`]
  const f = kandidat.map(n => path.join(folder, n)).find(p => fs.existsSync(p))
  if (!f) return [`${path.join(folder, kandidat[0])} belum ada (Neneng + Cold-Reader menulisnya sesudah dokumen versi ini rampung)`]
  const t = fs.readFileSync(f, 'utf8'), m = []
  const status = nilai(t, 'Status').toUpperCase()
  if (status !== 'LOLOS') m.push(`Status: ${status || '(kosong)'}, harus LOLOS`)
  const reviewer = nama(nilai(t, 'Reviewer')), pembuat = new Set([...PEMBUAT, ...nama(nilai(t, 'Pembuat'))])
  if (!reviewer.length || reviewer.some(r => pembuat.has(r))) m.push(`Reviewer: harus orang/subagent independen, bukan pembuat (${[...pembuat].join(', ')})`)
  if (/^\s*[-*]?\s*\**Cocok dengan Janji Utama\??\**.*\bTIDAK\b/im.test(t)) m.push('Cold-Read: jawaban penonton tidak cocok dengan Janji Utama')
  for (const p of PILAR) {
    const r = t.match(new RegExp(`^\\s*[-*]\\s*\\**${p}\\**\\s*:\\s*\\**\\s*(LULUS|GAGAL|N/A)\\b\\**\\s*[-—:]*\\s*(.*)$`, 'im'))
    if (!r) m.push(`pilar "${p}" tidak ada / formatnya salah`)
    else if (r[1].toUpperCase() === 'GAGAL') m.push(`pilar "${p}" GAGAL`)
    else if (r[1].toUpperCase() === 'N/A' && !(NA_SAH[p]?.includes(format) && r[2].trim())) m.push(`pilar "${p}" N/A tidak sah${NA_SAH[p] ? ` (hanya format ${NA_SAH[p].join('/')} dengan alasan)` : ''}`)
  }
  const cacat = t.slice(t.search(/^##\s*3\./m)).split(/^##\s*4\./m)[0].match(/^\s*[-*]\s*\[( |x)\]/gim) ?? []
  if (cacat.length < 6 || cacat.some(c => !/x/i.test(c))) m.push('Cek 6 Cacat Kritis belum semua dicentang [x] (bagian 3)')
  const basi = [...BERKAS_DINILAI, `ringkas-${gerbang}-${versi}.md`].map(n => path.join(folder, n)).filter(p => fs.existsSync(p) && fs.statSync(p).mtimeMs > fs.statSync(f).mtimeMs)
  if (basi.length) m.push(`${path.basename(f)} lebih tua dari ${basi.map(p => path.basename(p)).join(', ')}: nilai ulang`)
  return m
}

/** Kumpulkan paket buta untuk Cold-Reader: hanya papan cerita, video, subtitle. Tanpa brief/facts/script/kartu. */
export function buatColdPaket(folder, tujuan, versi = '') {
  const ambil = (dir, re) => fs.existsSync(dir) ? fs.readdirSync(dir).filter(n => re.test(n)).sort((a, b) => a.localeCompare(b, 'en', { numeric: true })) : []
  const akhir = daftar => versi ? daftar.filter(n => n.includes(`-${versi}`) || n.includes(`_${versi}`)).at(-1) : daftar.at(-1)
  const papan = akhir(ambil(folder, /^ringkas-.+-v\d+\.(png|jpe?g)$/i))
  const video = akhir(ambil(path.join(folder, 'renders'), /^(previz|preview)-v\d+\.mp4$|^UNL-\d+_v\d+\.mp4$/i))
  const srt = [...ambil(folder, /\.srt$/i).map(n => path.join(folder, n)), ...ambil(path.join(folder, 'audio'), /\.srt$/i).map(n => path.join(folder, 'audio', n)), ...ambil(path.join(folder, 'renders'), /\.srt$/i).map(n => path.join(folder, 'renders', n))]
  const sumber = [papan && path.join(folder, papan), video && path.join(folder, 'renders', video), ...srt].filter(Boolean)
  if (!sumber.length) throw new Error(`Tidak ada papan cerita, video, atau subtitle di ${folder}.`)
  fs.mkdirSync(tujuan, { recursive: true })
  for (const s of sumber) fs.copyFileSync(s, path.join(tujuan, path.basename(s)))
  fs.writeFileSync(path.join(tujuan, 'PETUNJUK.md'), `# Cold-Read buta\n\nKamu penonton pertama yang belum tahu apa-apa. Tonton/baca hanya berkas di folder ini. Jangan membuka folder episode aslinya.\n\nJawab, dengan kalimatmu sendiri:\n1. Janji apa yang kamu tangkap dari hook?\n2. Jawaban apa yang kamu terima di akhir? Apakah itu menjawab janji tadi?\n3. Satu hal yang paling kamu ingat.\n4. Celah logika atau salah paham yang kamu temukan.\n`)
  return { tujuan, berkas: sumber.map(s => path.basename(s)) }
}
