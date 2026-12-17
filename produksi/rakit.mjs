#!/usr/bin/env node
// rakit.mjs: frame JPG + narasi + (musik/SFX opsional) + subtitle ASS -> MP4 siap unggah.
// Video: 1080x1920, 30 fps, H.264 High, yuv420p, BT.709 (tv range), faststart. Audio: AAC 48 kHz stereo, -14 LUFS (2 lintasan loudnorm).
// Musik diredam otomatis saat narasi bicara (sidechain); SFX tidak diredam. Hasil diberi versi: UNL-002_v01.mp4, _v02, ...
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const DIR = path.dirname(fileURLToPath(import.meta.url));
export const TARGET = { lebar: 1080, tinggi: 1920, fps: 30, lufs: -14, tp: -1.5, lra: 11, crf: 18, musikDb: -16 };

const BANTUAN = `Pakai: node produksi/rakit.mjs [folder-episode] --frames DIR --kode UNL-002 [pilihan]
  --frames DIR     folder frame 00000.jpg ... (hasil render.mjs, 720 atau 1080; selalu dikeluarkan 1080x1920)
  --kode KODE      nama dasar file, mis. UNL-002 -> UNL-002_v01.mp4
  --narasi WAV     bawaan <episode>/audio/narasi.wav
  --subtitle ASS   bawaan <episode>/audio/narasi.ass
  --tanpa-subtitle tidak membakar subtitle
  --musik FILE     musik latar (diulang bila pendek, diredam saat narasi bicara)
  --sfx FILE       efek suara sepanjang video (sudah ditata waktunya), TIDAK diredam narasi (hanya musik yang diredam)
  --keluar DIR     bawaan <episode>/renders
  --versi N        paksa nomor versi (bawaan: versi berikutnya yang belum ada)`;

// "D:\a\b.ass" -> nilai opsi filter ffmpeg yang aman (titik dua drive dan kutip di-escape).
export const escFilter = (p) => `'${path.resolve(p).replace(/\\/g, '/').replace(/:/g, '\\:').replace(/'/g, "\\'")}'`;

export function namaVersi(folder, kode, versi) {
  if (!versi) {
    const pola = new RegExp(`^${kode.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}_v(\\d+)\\.mp4$`, 'i');
    const ada = fs.existsSync(folder) ? fs.readdirSync(folder).map((f) => pola.exec(f)?.[1]).filter(Boolean).map(Number) : [];
    versi = (ada.length ? Math.max(...ada) : 0) + 1;
  }
  return path.join(folder, `${kode}_v${String(versi).padStart(2, '0')}.mp4`);
}

// Graf audio. Masukan ke-0 = video; audio mulai di indeks 1. Keluaran berlabel [aout] (belum dinormalkan).
export function grafAudio({ narasi, musik, sfx, durasi }) {
  const masuk = [], rantai = [];
  let i = 1;
  const nar = narasi ? (masuk.push('-i', narasi), `[${i++}:a]`) : null;
  const latar = [];
  if (musik) { masuk.push('-stream_loop', '-1', '-i', musik); latar.push(`[${i++}:a]volume=${TARGET.musikDb}dB`); }
  const sfxMasuk = sfx ? (masuk.push('-i', sfx), `[${i++}:a]`) : null;
  const rapikan = 'aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo';
  if (!nar && !latar.length && !sfxMasuk) {
    masuk.push('-f', 'lavfi', '-t', String(durasi), '-i', `anullsrc=r=48000:cl=stereo`);
    rantai.push(`[${i}:a]${rapikan}[aout]`);
    return { masuk, graf: rantai.join(';'), sunyi: true };
  }
  const bagian = []; // yang dicampur di akhir: narasi, musik (diredam bila ada narasi), SFX (tidak pernah diredam)
  if (latar.length) rantai.push(`${latar[0]},${rapikan}[l0]`);
  if (nar && latar.length) {
    rantai.push(`${nar}${rapikan},asplit=2[nar][sc]`);
    // musik turun saat narasi bicara, naik lagi pelan di jeda
    rantai.push('[l0][sc]sidechaincompress=threshold=0.02:ratio=8:attack=15:release=450:makeup=1[duck]');
    bagian.push('[nar]', '[duck]');
  } else {
    if (nar) { rantai.push(`${nar}${rapikan}[nar]`); bagian.push('[nar]'); }
    if (latar.length) bagian.push('[l0]');
  }
  if (sfxMasuk) { rantai.push(`${sfxMasuk}${rapikan}[sfx]`); bagian.push('[sfx]'); }
  rantai.push(bagian.length > 1 ? `${bagian.join('')}amix=inputs=${bagian.length}:normalize=0:duration=longest,apad,atrim=0:${durasi}[aout]`
    : `${bagian[0]}apad,atrim=0:${durasi}[aout]`);
  return { masuk, graf: rantai.join(';'), sunyi: false };
}

export function grafVideo({ subtitle, fontDir = path.join(DIR, 'kit', 'font') }) {
  // JPG dari Chrome = BT.601 full range; dikonversi eksplisit ke BT.709 tv supaya warna tidak bergeser di ponsel
  let v = `[0:v]scale=${TARGET.lebar}:${TARGET.tinggi}:flags=lanczos:in_color_matrix=bt601:in_range=full:out_color_matrix=bt709:out_range=tv,format=yuv420p`;
  if (subtitle) v += `,subtitles=filename=${escFilter(subtitle)}:fontsdir=${escFilter(fontDir)}`;
  return v + ',setsar=1[vout]';
}

export function argumenAkhir({ frames, keluar, durasi, audio, video, normal }) {
  const an = normal ? `;[aout]loudnorm=I=${TARGET.lufs}:TP=${TARGET.tp}:LRA=${TARGET.lra}:measured_I=${normal.input_i}:measured_TP=${normal.input_tp}:measured_LRA=${normal.input_lra}:measured_thresh=${normal.input_thresh}:offset=${normal.target_offset}:linear=true,aresample=48000[afin]`
    : ';[aout]anull[afin]';
  return ['-y', '-hide_banner', '-v', 'error', '-framerate', String(TARGET.fps), '-i', path.join(frames, '%05d.jpg'), ...audio.masuk,
    '-filter_complex', `${video};${audio.graf}${an}`, '-map', '[vout]', '-map', '[afin]',
    '-c:v', 'libx264', '-preset', 'slow', '-crf', String(TARGET.crf), '-profile:v', 'high', '-pix_fmt', 'yuv420p', '-r', String(TARGET.fps),
    '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv',
    '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-ac', '2', '-t', String(durasi), '-movflags', '+faststart', keluar];
}

const jalan = (args) => {
  const r = spawnSync('ffmpeg', args, { encoding: 'utf8', maxBuffer: 64 << 20, stdio: ['ignore', 'pipe', 'pipe'] });
  if (r.error) throw new Error(`ffmpeg tidak bisa dijalankan (${r.error.message}). Pastikan ffmpeg terpasang dan ada di PATH.`);
  return r;
};

// Lintasan 1 loudnorm: ukur kenyaringan graf audio yang sama. Audio sunyi -> null (tidak dinormalkan).
function ukurKenyaringan(audio, durasi) {
  const r = jalan(['-hide_banner', '-nostats', '-f', 'lavfi', '-t', String(durasi), '-i', 'color=black:s=16x16', ...audio.masuk,
    '-filter_complex', `${audio.graf};[aout]loudnorm=I=${TARGET.lufs}:TP=${TARGET.tp}:LRA=${TARGET.lra}:print_format=json[x]`, '-map', '[x]', '-f', 'null', '-']);
  const m = r.stderr.match(/\{[^{}]*"input_i"[^{}]*\}/);
  if (r.status !== 0 || !m) throw new Error(`Pengukuran kenyaringan gagal:\n${r.stderr.slice(-1500)}`);
  const j = JSON.parse(m[0]);
  return Number.isFinite(Number(j.input_i)) && Number(j.input_i) > -70 ? j : null;
}

export function periksa(file) {
  const r = spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'stream=codec_type,codec_name,profile,width,height,pix_fmt,r_frame_rate,color_space,color_transfer,color_primaries,sample_rate,channels:format=duration', '-of', 'json', file], { encoding: 'utf8' });
  const j = JSON.parse(r.stdout || '{}');
  const v = j.streams?.find((s) => s.codec_type === 'video'), a = j.streams?.find((s) => s.codec_type === 'audio');
  const cek = [
    ['video H.264', v?.codec_name === 'h264'], [`${TARGET.lebar}x${TARGET.tinggi}`, v?.width === TARGET.lebar && v?.height === TARGET.tinggi],
    [`${TARGET.fps} fps`, v?.r_frame_rate === `${TARGET.fps}/1`], ['yuv420p', v?.pix_fmt === 'yuv420p'], ['BT.709', v?.color_space === 'bt709'],
    ['audio AAC 48 kHz', a?.codec_name === 'aac' && a?.sample_rate === '48000'],
  ];
  return { cek, durasi: Number(j.format?.duration), lolos: cek.every(([, ok]) => ok) };
}

function bacaArgumen(argv) {
  const a = {};
  const nama = { '--frames': 'frames', '--kode': 'kode', '--narasi': 'narasi', '--subtitle': 'subtitle', '--musik': 'musik', '--sfx': 'sfx', '--keluar': 'keluar', '--versi': 'versi' };
  for (let i = 0; i < argv.length; i++) {
    const x = argv[i];
    if (nama[x]) a[nama[x]] = argv[++i];
    else if (x === '--tanpa-subtitle') a.tanpaSubtitle = true;
    else if (x === '--bantuan' || x === '-h' || x === '--help') a.bantuan = true;
    else if (!a.episode && !x.startsWith('--')) a.episode = x;
    else throw new Error(`Pilihan tidak dikenal: ${x}`);
  }
  return a;
}

export function rakit(a) {
  if (!a.frames || !a.kode) throw new Error('--frames dan --kode wajib diisi.');
  const ep = a.episode;
  const narasi = a.narasi ?? (ep && fs.existsSync(path.join(ep, 'audio', 'narasi.wav')) ? path.join(ep, 'audio', 'narasi.wav') : null);
  const subtitle = a.tanpaSubtitle ? null : a.subtitle ?? (ep && fs.existsSync(path.join(ep, 'audio', 'narasi.ass')) ? path.join(ep, 'audio', 'narasi.ass') : null);
  for (const [n, f] of [['narasi', narasi], ['subtitle', subtitle], ['musik', a.musik], ['sfx', a.sfx]]) if (f && !fs.existsSync(f)) throw new Error(`File ${n} tidak ada: ${f}`);
  const jumlah = fs.readdirSync(a.frames).filter((f) => /^\d{5}\.jpg$/.test(f)).length;
  if (!jumlah) throw new Error(`Tidak ada frame 00000.jpg di ${a.frames}`);
  if (!fs.existsSync(path.join(a.frames, `${String(jumlah - 1).padStart(5, '0')}.jpg`))) throw new Error(`Frame di ${a.frames} bolong (ada ${jumlah} file tapi urutannya tidak lengkap). Lanjutkan render dulu.`);
  const durasi = jumlah / TARGET.fps;
  const folder = a.keluar ?? (ep ? path.join(ep, 'renders') : a.frames);
  fs.mkdirSync(folder, { recursive: true });
  const keluar = namaVersi(folder, a.kode, a.versi && Number(a.versi));
  const audio = grafAudio({ narasi, musik: a.musik, sfx: a.sfx, durasi });
  console.log(`Merakit ${jumlah} frame (${durasi.toFixed(2)} dtk)${narasi ? ' + narasi' : ' tanpa narasi'}${a.musik ? ' + musik' : ''}${a.sfx ? ' + sfx' : ''}${subtitle ? ' + subtitle' : ''}`);
  const normal = audio.sunyi ? null : ukurKenyaringan(audio, durasi);
  if (normal) console.log(`  kenyaringan awal ${normal.input_i} LUFS -> target ${TARGET.lufs} LUFS`);
  const r = spawnSync('ffmpeg', argumenAkhir({ frames: a.frames, keluar, durasi, audio, video: grafVideo({ subtitle }), normal }), { stdio: 'inherit' });
  if (r.status !== 0) throw new Error('ffmpeg gagal merakit (lihat pesan di atas).');
  const p = periksa(keluar);
  for (const [nama, ok] of p.cek) console.log(`  ${ok ? 'OK ' : 'X  '} ${nama}`);
  console.log(`${p.lolos ? 'Selesai' : 'SELESAI DENGAN MASALAH'}: ${keluar} (${p.durasi.toFixed(2)} dtk)`);
  if (!p.lolos) process.exitCode = 1;
  return keluar;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const a = bacaArgumen(process.argv.slice(2));
    if (a.bantuan || !a.frames) { console.log(BANTUAN); process.exit(a.bantuan ? 0 : 1); }
    rakit(a);
  } catch (e) { console.error(`GAGAL: ${e.message}`); process.exit(1); }
}
