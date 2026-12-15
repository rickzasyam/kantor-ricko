#!/usr/bin/env node
// banding.mjs: lembar banding berdampingan untuk review visual. Baris atas = video kita, baris di bawahnya = reel
// Kitabedah (patokan kualitas, keputusan Pak Ricko 15 Des 2026). Tiap baris 6 frame pada posisi waktu yang sama
// (1/12, 3/12, ... durasi), jadi pembuka dibanding pembuka dan momen wow dibanding momen wow.
// Moka Pot TIDAK lagi dipakai sebagai pembanding: standarnya terlalu rendah.
// Pakai: node produksi/banding.mjs <video.mp4> [--keluar <jpg>] [--acuan toren,matic,...]
//   bawaan --keluar: banding-<nama video>.jpg di folder video; bawaan --acuan: semua reel di folder acuan.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const W = 240, H = 426, N = 6;
const ACUAN = process.env.UNLAYER_ACUAN ?? path.join(process.env.UNLAYER_DRIVE ?? 'G:\\My Drive\\Kantor Ricko\\03 Unlayer', 'Acuan Kitabedah');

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
if (pos.length !== 1) { console.error('Pakai: node produksi/banding.mjs <video.mp4> [--keluar <jpg>] [--acuan toren,matic,...]'); process.exit(2); }

try {
  const video = path.resolve(pos[0]);
  if (!fs.existsSync(video)) throw new Error(`Video tidak ada: ${video}`);
  const semua = fs.existsSync(ACUAN) ? fs.readdirSync(ACUAN).filter(f => /\.mp4$/i.test(f)).sort() : [];
  const acuan = opsi.acuan ? semua.filter(f => opsi.acuan.split(',').some(k => f.includes(k.trim()))) : semua;
  if (!acuan.length) throw new Error(`Reel acuan Kitabedah tidak ditemukan di ${ACUAN}${opsi.acuan ? ` (cocok dengan "${opsi.acuan}")` : ''}.`);
  const keluar = path.resolve(opsi.keluar ?? path.join(path.dirname(video), `banding-${path.parse(video).name}.jpg`));
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'banding-'));
  try {
    const daftar = [video, ...acuan.map(f => path.join(ACUAN, f))];
    const potong = daftar.map((f, i) => { const j = path.join(tmp, `${i}.jpg`); baris(f, j); return j; });
    jalankan('ffmpeg', ['-v', 'error', '-y', ...potong.flatMap(p => ['-i', p]), '-filter_complex', `vstack=inputs=${potong.length}`, '-q:v', '3', keluar]);
  } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
  console.log(`Lembar banding: ${keluar}\nBaris 1: ${path.basename(video)} (video kita)\n${acuan.map((f, i) => `Baris ${i + 2}: ${f}`).join('\n')}`);
  console.log('Lihat gambarnya (Read), lalu tulis di review.md: di mana kita masih kalah dari Kitabedah (bentuk benda, cahaya, kedalaman, tulisan, manusia/dunia nyata) dan apa perbaikannya.');
} catch (e) { console.error(e.message); process.exit(1); }
