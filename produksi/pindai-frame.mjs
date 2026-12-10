#!/usr/bin/env node
// pindai-frame.mjs: pindai SEMUA frame hasil render (folder JPG atau MP4 jadi) mencari frame yang berbeda sendiri
// dari kedua tetangganya: kedipan, benda hitam sesaat, benda tertinggal satu frame. Lembar kontak yang bersih
// tidak menjamin animasinya bersih; pemindai ini melihat setiap frame.
// Hasil: daftar frame tercurigai + gambar <keluar>/kejanggalan.jpg (tiap baris: frame sebelum | frame itu | sesudah).
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

const LW = 72, LH = 128;   // frame dikecilkan: cukup untuk kedipan, cepat untuk ribuan frame

// abu = Uint8Array n*LW*LH (frame abu-abu kecil berurutan). Skor frame i: seberapa jauh ia dari kedua tetangganya
// dibanding jarak tetangga itu satu sama lain. Gerak cepat yang wajar membuat i-1 dan i+1 juga berjauhan.
export function cariKejanggalan(abu, n, { ukuran = LW * LH, ambang = 6, hitamAmbang = 0.015 } = {}) {
  const beda = (a, b) => { let s = 0; for (let k = 0; k < ukuran; k++) s += Math.abs(abu[a * ukuran + k] - abu[b * ukuran + k]); return s / ukuran; };
  const hitam = (a) => { let c = 0; for (let k = 0; k < ukuran; k++) if (abu[a * ukuran + k] < 10) c++; return c / ukuran; };
  const hasil = [];
  for (let i = 1; i < n - 1; i++) {
    const sebelum = beda(i - 1, i), sesudah = beda(i, i + 1), tetangga = beda(i - 1, i + 1);
    const skor = Math.min(sebelum, sesudah) - tetangga;
    const lonjakHitam = hitam(i) - Math.max(hitam(i - 1), hitam(i + 1));
    if (skor > ambang || lonjakHitam > hitamAmbang) hasil.push({ frame: i, skor: +skor.toFixed(1), hitam: +(lonjakHitam * 100).toFixed(1) });
  }
  return hasil.sort((a, b) => b.skor + b.hitam * 4 - (a.skor + a.hitam * 4));
}

function bacaAbu(masukan) {
  const folder = fs.statSync(masukan).isDirectory();
  const args = ['-v', 'error', ...(folder ? ['-framerate', '30', '-i', path.join(masukan, '%05d.jpg')] : ['-i', masukan]),
    '-vf', `scale=${LW}:${LH}:flags=area,format=gray`, '-f', 'rawvideo', '-'];
  const r = spawnSync('ffmpeg', args, { maxBuffer: 1 << 30 });
  if (r.status !== 0) throw new Error('ffmpeg gagal membaca frame: ' + String(r.stderr).trim());
  return { abu: new Uint8Array(r.stdout.buffer, r.stdout.byteOffset, r.stdout.length), n: Math.floor(r.stdout.length / (LW * LH)), folder };
}

// Gambar bukti: tiap tercurigai jadi satu baris tiga frame (sebelum | itu | sesudah), paling banyak 6 baris.
function buatBukti(masukan, folder, daftar, keluar) {
  const pilih = daftar.slice(0, 6);
  if (!pilih.length) return null;
  const frames = pilih.flatMap((d) => [d.frame - 1, d.frame, d.frame + 1]);
  const pilihEkspr = frames.map((f) => `eq(n\\,${f})`).join('+');
  const args = ['-v', 'error', '-y', ...(folder ? ['-framerate', '30', '-i', path.join(masukan, '%05d.jpg')] : ['-i', masukan]),
    '-vf', `select='${pilihEkspr}',scale=270:480,tile=3x${pilih.length}`, '-frames:v', '1', '-fps_mode', 'vfr', keluar];
  const r = spawnSync('ffmpeg', args);
  return r.status === 0 ? keluar : null;
}

async function main() {
  const [masukan, ...sisa] = process.argv.slice(2);
  if (!masukan) { console.log('Pakai: node produksi/pindai-frame.mjs <folder-frame | video.mp4> [--keluar DIR]'); process.exit(1); }
  const i = sisa.indexOf('--keluar');
  const keluar = path.resolve(i >= 0 ? sisa[i + 1] : fs.statSync(masukan).isDirectory() ? masukan : path.dirname(masukan));
  const { abu, n, folder } = bacaAbu(masukan);
  const daftar = cariKejanggalan(abu, n);
  console.log(`Dipindai ${n} frame. ${daftar.length ? `${daftar.length} frame tercurigai:` : 'Bersih: tidak ada frame yang berbeda sendiri.'}`);
  for (const d of daftar.slice(0, 20)) console.log(`  frame ${String(d.frame).padStart(5)} · ${(d.frame / 30).toFixed(2)} dtk · skor ${d.skor}${d.hitam > 0 ? ` · hitam +${d.hitam}%` : ''}`);
  if (daftar.length > 20) console.log(`  ... dan ${daftar.length - 20} lagi`);
  const bukti = buatBukti(masukan, folder, daftar, path.join(keluar, 'kejanggalan.jpg'));
  if (bukti) console.log(`Lihat buktinya (tiap baris: sebelum | frame | sesudah, urut waktu): ${bukti}`);
  if (daftar.length) console.log('Wajar: gerak kamera sangat cepat, partikel kecil yang melintas, pola berulang. Bukan wajar: benda hitam/hilang sesaat, benda tertinggal.');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main().catch((e) => { console.error(e.message); process.exitCode = 1; });
