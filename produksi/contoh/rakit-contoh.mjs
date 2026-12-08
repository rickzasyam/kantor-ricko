#!/usr/bin/env node
// Rakit klip uji presto: subtitle CONTOH dari timing.json + SFX sintetis (dengung kompor, desis uap saat pemberat
// terangkat), tanpa narasi (belum ada kunci Gemini). Jalankan setelah:
//   node produksi/render.mjs produksi/contoh --lebar 720 --sampel 16 --keluar D:/Unlayer/contoh/frames-720
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { buatCue, keSrt, keAss } from '../subtitle.mjs';
import { rakit } from '../rakit.mjs';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const KELUAR = process.argv[2] || 'D:/Unlayer/contoh';
const timing = JSON.parse(fs.readFileSync(path.join(DIR, 'timing.json'), 'utf8'));
fs.mkdirSync(KELUAR, { recursive: true });

const cue = buatCue(timing);
fs.writeFileSync(path.join(KELUAR, 'narasi.srt'), '\uFEFF' + keSrt(cue));
fs.writeFileSync(path.join(KELUAR, 'narasi.ass'), '\uFEFF' + keAss(cue));

// desis mulai saat pemberat terangkat (B06 + 0,25 dtk, sama dengan adegan.js)
const angkat = timing.ketukan.find((b) => b.id === 'B06').mulai + 0.25, d = timing.durasi;
const sfx = path.join(KELUAR, 'sfx-contoh.wav');
const r = spawnSync('ffmpeg', ['-v', 'error', '-y',
  '-f', 'lavfi', '-i', `anoisesrc=color=brown:amplitude=0.5:duration=${d}:seed=7`,
  '-f', 'lavfi', '-i', `anoisesrc=color=white:amplitude=0.35:duration=${d}:seed=11`,
  '-filter_complex', `[0]lowpass=f=260,volume=0.5,afade=t=in:d=1.2[a];` +
    `[1]highpass=f=2500,lowpass=f=9000,volume='if(gte(t,${angkat}),min(1,(t-${angkat})/0.25)*(0.8+0.2*sin(t*23)),0)':eval=frame[b];` +
    `[a][b]amix=inputs=2:normalize=0,afade=t=out:st=${d - 0.6}:d=0.6`, '-ar', '48000', sfx], { stdio: 'inherit' });
if (r.status !== 0) { console.error('GAGAL membuat SFX contoh'); process.exit(1); }

rakit({ frames: path.join(KELUAR, 'frames-720'), kode: 'UNL-000', subtitle: path.join(KELUAR, 'narasi.ass'), sfx, keluar: KELUAR });
