#!/usr/bin/env node
// papan-cerita.mjs: satu gambar berderet ala komik dari video (previz atau preview) untuk kartu keputusan
// Pak Ricko. Tiap detik yang diminta jadi satu panel bernomor; nomornya sama dengan nomor babak di
// ringkas-<gerbang>-vNN.md, jadi Pak Ricko cukup mencocokkan gambar dengan barisnya.
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { escFilter } from './rakit.mjs';

const FONT = path.join(import.meta.dirname, 'kit', 'font', 'Inter-ExtraBold.ttf');

/** Argumen ffmpeg: satu input per detik (seek cepat), panel 270x480 bernomor, lalu dijajarkan. */
export function argumenPapan(video, detik, keluar) {
  const masuk = detik.flatMap((t) => ['-ss', String(t), '-i', video]);
  const panel = detik.map((_, i) => `[${i}:v]scale=270:480:force_original_aspect_ratio=decrease,pad=270:480:(ow-iw)/2:(oh-ih)/2,`
    + `drawtext=fontfile=${escFilter(FONT)}:text='${i + 1}':x=14:y=12:fontsize=40:fontcolor=white:box=1:boxcolor=black@0.6:boxborderw=10[p${i}]`);
  const jajar = detik.length > 1 ? `${detik.map((_, i) => `[p${i}]`).join('')}hstack=inputs=${detik.length}[out]` : '[p0]null[out]';
  return ['-v', 'error', '-y', ...masuk, '-filter_complex', [...panel, jajar].join(';'), '-map', '[out]', '-frames:v', '1', keluar];
}

function main() {
  const [video, ...sisa] = process.argv.slice(2);
  const ambil = (k) => { const i = sisa.indexOf(k); return i >= 0 ? sisa[i + 1] : undefined; };
  const detik = String(ambil('--detik') ?? '').split(',').filter(Boolean).map(Number);
  const keluar = ambil('--keluar');
  if (!video || !keluar || !detik.length || detik.some((t) => !(t >= 0))) {
    console.log('Pakai: node produksi/papan-cerita.mjs <video.mp4> --detik 1.5,4.5,12,24 --keluar "<folder episode>\\ringkas-storyboard-v04.png"');
    console.log('Ambil satu detik di tengah tiap babak (maks 8). Nomor panel = nomor babak di kartu keputusan.');
    process.exit(1);
  }
  if (detik.length > 8) throw new Error('Maksimal 8 panel: kartu keputusan paling banyak 8 babak.');
  const r = spawnSync('ffmpeg', argumenPapan(path.resolve(video), detik, path.resolve(keluar)), { encoding: 'utf8' });
  if (r.status !== 0) throw new Error('ffmpeg gagal: ' + (r.stderr || r.error?.message || '').trim());
  console.log(`Papan cerita ${detik.length} panel: ${path.resolve(keluar)}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) try { main(); } catch (e) { console.error(e.message); process.exitCode = 1; }
