// Uji susunan perintah ffmpeg rakit.mjs (tanpa menjalankan ffmpeg).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { grafAudio, grafVideo, argumenAkhir, namaVersi, escFilter } from '../rakit.mjs';

test('nama versi: v01 lalu berikutnya', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'unlayer-rakit-'));
  assert.equal(path.basename(namaVersi(dir, 'UNL-002')), 'UNL-002_v01.mp4');
  fs.writeFileSync(path.join(dir, 'UNL-002_v01.mp4'), ''); fs.writeFileSync(path.join(dir, 'UNL-002_v07.mp4'), '');
  assert.equal(path.basename(namaVersi(dir, 'UNL-002')), 'UNL-002_v08.mp4');
  assert.equal(path.basename(namaVersi(dir, 'UNL-002', 3)), 'UNL-002_v03.mp4');
  fs.rmSync(dir, { recursive: true });
});

test('audio: tanpa apa pun -> sunyi; narasi + musik -> diredam sidechain', () => {
  const sunyi = grafAudio({ durasi: 10 });
  assert.equal(sunyi.sunyi, true); assert.ok(sunyi.masuk.includes('anullsrc=r=48000:cl=stereo'));
  const a = grafAudio({ narasi: 'n.wav', musik: 'm.mp3', durasi: 12.5 });
  assert.deepEqual(a.masuk, ['-i', 'n.wav', '-stream_loop', '-1', '-i', 'm.mp3']);
  assert.match(a.graf, /\[2:a\]volume=-16dB/);
  assert.match(a.graf, /\[l0\]\[sc\]sidechaincompress/);
  assert.match(a.graf, /atrim=0:12.5\[aout\]$/);
  const s = grafAudio({ narasi: 'n.wav', musik: 'm.mp3', sfx: 's.wav', durasi: 5 });
  // SFX tidak ikut sidechain: hanya musik ([l0]) yang diredam, SFX dicampur sesudahnya
  assert.match(s.graf, /\[l0\]\[sc\]sidechaincompress/);
  assert.match(s.graf, /\[nar\]\[duck\]\[sfx\]amix=inputs=3:normalize=0/);
  const t2 = grafAudio({ narasi: 'n.wav', sfx: 's.wav', durasi: 5 });
  assert.match(t2.graf, /\[nar\]\[sfx\]amix=inputs=2/);
  assert.doesNotMatch(t2.graf, /sidechain/);
  assert.equal(grafAudio({ sfx: 's.wav', durasi: 5 }).sunyi, false);
});

test('video & encode: 1080x1920 BT.709, subtitle dibakar, H.264 yuv420p, AAC 48 kHz, faststart, loudnorm 2 lintasan', () => {
  const v = grafVideo({ subtitle: 'D:\\Unlayer\\a b\\narasi.ass', fontDir: 'C:\\font' });
  assert.match(v, /scale=1080:1920:.*in_color_matrix=bt601:in_range=full:out_color_matrix=bt709:out_range=tv,format=yuv420p/);
  assert.match(v, /subtitles=filename='D\\:\/Unlayer\/a b\/narasi.ass':fontsdir='C\\:\/font'/);
  const audio = grafAudio({ narasi: 'n.wav', durasi: 3 });
  const args = argumenAkhir({ frames: 'F', keluar: 'o.mp4', durasi: 3, audio, video: v,
    normal: { input_i: '-20', input_tp: '-3', input_lra: '4', input_thresh: '-30', target_offset: '0.1' } });
  const s = args.join(' ');
  for (const x of ['-c:v libx264', '-pix_fmt yuv420p', '-r 30', '-colorspace bt709', '-color_range tv', '-c:a aac', '-ar 48000', '-movflags +faststart'])
    assert.ok(s.includes(x), x);
  assert.match(s, /loudnorm=I=-14:TP=-1.5:LRA=11:measured_I=-20/);
  assert.equal(args.at(-1), 'o.mp4');
  assert.equal(escFilter("C:\\it's"), "'C\\:/it\\'s'");
});
