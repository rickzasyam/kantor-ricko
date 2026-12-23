#!/usr/bin/env node
// banding.mjs: lembar banding berdampingan untuk review visual. Baris 1 = video kita, baris 2 = video standar RAM
// (keputusan Pak Ricko 23 Des 2026, unlayer/STANDAR.md), sisanya video Hasyaapp sebagai arah gaya. Tiap baris 6 frame
// pada posisi waktu yang sama (1/12, 3/12, ... durasi), jadi pembuka dibanding pembuka dan momen wow dibanding momen wow.
// Pakai: node produksi/banding.mjs <video.mp4> [--keluar <jpg>] [--acuan ram,toren,...] [--lawan <versi-lama.mp4>]
//   bawaan --keluar: banding-<nama video>.jpg di folder video; bawaan --acuan: video RAM + semua video Hasyaapp.
//   Contoh tambahan (tambahan-*.mp4) hanya ikut kalau disebut, supaya lembar tetap terbaca: --acuan ram,rumput
//   --lawan: jajarkan hanya dengan versi terbaik sebelumnya; revisi yang lebih jelek tidak dipakai.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const W = 240, H = 426, N = 6;
const DRIVE = process.env.UNLAYER_DRIVE ?? 'G:\\My Drive\\Kantor Ricko\\03 Unlayer';
const ACUAN = process.env.UNLAYER_ACUAN ? [process.env.UNLAYER_ACUAN] : [path.join(DRIVE, 'Acuan Unlayer'), path.join(DRIVE, 'Acuan Hasyaapp')];

function jalankan(bin, args) {
  const r = spawnSync(bin, args, { encoding: 'utf8' });
  if (r.status !== 0) throw new Error(`${bin} gagal: ${String(r.stderr).trim().split('\n').pop()}`);
  return r.stdout;
}
const durasi = f => Number(jalankan('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]));

// Satu baris: N frame merata, diletakkan di kotak 9:16 yang sama (video 540x960 dan 1080x1920 jadi sejajar).
// Tiap frame diambil dengan seek sendiri: filter fps bisa kehabisan frame kalau audio lebih panjang dari video.
function baris(video, keluar) {
  const d = durasi(video);
  if (!(d > 0)) throw new Error(`Durasi tidak terbaca: ${video}`);
  const pola = keluar.replace(/\.jpg$/, '-%d.jpg');
  for (let i = 0; i < N; i++) {
    const t = Math.min(d * (2 * i + 1) / (2 * N), d - 0.5);
    jalankan('ffmpeg', ['-v', 'error', '-y', '-ss', t.toFixed(2), '-i', video, '-frames:v', '1', '-vf',
      `scale=${W}:${H}:force_original_aspect_ratio=decrease,pad=${W}:${H}:(ow-iw)/2:(oh-ih)/2`, '-q:v', '3', pola.replace('%d', i)]);
  }
  jalankan('ffmpeg', ['-v', 'error', '-y', '-start_number', '0', '-i', pola, '-vf', `tile=${N}x1`, '-frames:v', '1', '-q:v', '3', keluar]);
}

const argv = process.argv.slice(2), opsi = {};
const pos = argv.filter((a, i) => !a.startsWith('--') && !argv[i - 1]?.startsWith('--'));
argv.forEach((a, i) => { if (a.startsWith('--')) opsi[a.slice(2)] = argv[i + 1]; });
if (pos.length !== 1) { console.error('Pakai: node produksi/banding.mjs <video.mp4> [--keluar <jpg>] [--acuan ram,toren,...] [--lawan <versi-lama.mp4>]'); process.exit(2); }

try {
  const video = path.resolve(pos[0]);
  if (!fs.existsSync(video)) throw new Error(`Video tidak ada: ${video}`);
  const semua = opsi.lawan ? [path.resolve(opsi.lawan)] : ACUAN.flatMap(d => fs.existsSync(d) ? fs.readdirSync(d).filter(f => /\.mp4$/i.test(f)).sort().map(f => path.join(d, f)) : []);
  if (opsi.lawan && !fs.existsSync(semua[0])) throw new Error(`Video tidak ada: ${semua[0]}`);
  const acuan = opsi.acuan ? semua.filter(f => opsi.acuan.split(',').some(k => path.basename(f).includes(k.trim()))) : semua.filter(f => opsi.lawan || !path.basename(f).startsWith('tambahan-'));
  if (!acuan.length) throw new Error(`Video acuan tidak ditemukan di ${ACUAN.join(' atau ')}${opsi.acuan ? ` (cocok dengan "${opsi.acuan}")` : ''}.`);
  const keluar = path.resolve(opsi.keluar ?? path.join(path.dirname(video), `banding-${path.parse(video).name}.jpg`));
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'banding-'));
  try {
    const daftar = [video, ...acuan];
    const potong = daftar.map((f, i) => { const j = path.join(tmp, `${i}.jpg`); baris(f, j); return j; });
    jalankan('ffmpeg', ['-v', 'error', '-y', ...potong.flatMap(p => ['-i', p]), '-filter_complex', `vstack=inputs=${potong.length}`, '-q:v', '3', keluar]);
  } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
  console.log(`Lembar banding: ${keluar}\nBaris 1: ${path.basename(video)} (video kita)\n${acuan.map((f, i) => `Baris ${i + 2}: ${path.basename(f)}`).join('\n')}`);
  console.log('Lihat gambarnya (Read), lalu tulis di review.md: di mana baris 1 jelas kalah dari baris 2 (bentuk benda, bahan, cahaya, kamera, tulisan) dan perbaikan terkecilnya. Aturan: unlayer/STANDAR.md.');
} catch (e) { console.error(e.message); process.exit(1); }
