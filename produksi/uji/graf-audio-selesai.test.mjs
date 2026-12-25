// Graf audio sfx.mjs harus selesai (dulu `amix,apad,atrim` berputar tanpa henti di ffmpeg 9).
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { bangunGrafSfx } from '../sfx.mjs';

const ffmpeg = (args) => spawnSync('ffmpeg', ['-v', 'error', '-y', ...args], { encoding: 'utf8', timeout: 20000 });
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'unlayer-graf-'));
test.after(() => fs.rmSync(tmp, { recursive: true, force: true }));

// harus .ogg: macetnya tidak muncul dengan masukan .wav
const bunyi = path.join(tmp, 'bunyi.ogg');
ffmpeg(['-f', 'lavfi', '-i', 'sine=d=0.542:r=44100', '-ac', '2', '-c:a', 'libvorbis', bunyi]);

function panjang(graf, masuk) {
  const keluar = path.join(tmp, 'hasil.wav');
  const r = ffmpeg([...masuk, '-filter_complex', graf, '-map', '[aout]', '-c:a', 'pcm_s16le', keluar]);
  assert.equal(r.error?.code, undefined, 'ffmpeg tidak boleh macet');
  assert.equal(r.status, 0, r.stderr);
  return (fs.statSync(keluar).size - fs.readFileSync(keluar).indexOf('data') - 8) / (48000 * 4);
}

test('sfx: dua isyarat berdekatan selesai tepat sepanjang durasi', () => {
  const g = bangunGrafSfx([{ file: bunyi, detik: 6.9 }, { file: bunyi, detik: 7.4 }], 20);
  assert.ok(Math.abs(panjang(g.graf, g.masuk) - 20) < 0.01);
});
