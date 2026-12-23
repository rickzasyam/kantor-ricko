import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ALAT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'banding.mjs');
const buatVideo = (f, ukuran, detik) => spawnSync('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', `testsrc=size=${ukuran}:rate=10:duration=${detik}`, f]);

test('banding: video kita di atas, satu baris per video Hasyaapp, tanpa kotak hitam di ujung', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'uji-banding-'));
  try {
    const acuan = path.join(tmp, 'acuan'); fs.mkdirSync(acuan);
    buatVideo(path.join(acuan, 'hasyaapp-a.mp4'), '540x960', 3);
    buatVideo(path.join(acuan, 'hasyaapp-b.mp4'), '1080x1920', 2);
    const kita = path.join(tmp, 'previz-v01.mp4'); buatVideo(kita, '1080x1920', 4);
    const env = { ...process.env, UNLAYER_ACUAN: acuan };
    const r = spawnSync(process.execPath, [ALAT, kita], { env, encoding: 'utf8' });
    assert.equal(r.status, 0, r.stderr);
    const hasil = path.join(tmp, 'banding-previz-v01.jpg');
    const ukuran = spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', hasil], { encoding: 'utf8' }).stdout.trim();
    assert.equal(ukuran, '1440,1278');   // 6 x 240 lebar, 3 baris x 426
    assert.match(r.stdout, /Baris 2: hasyaapp-a\.mp4\nBaris 3: hasyaapp-b\.mp4/);
    // kotak terakhir tiap baris berisi gambar, bukan hitam (testsrc penuh warna)
    const rata = spawnSync('ffmpeg', ['-v', 'error', '-i', hasil, '-vf', 'crop=240:1278:1200:0,scale=1:1,format=gray', '-f', 'rawvideo', '-'], { maxBuffer: 1 << 20 }).stdout[0];
    assert.ok(rata > 40, `kotak terakhir terlalu gelap (${rata})`);
    // --lawan: hanya dua baris, versi baru di atas versi terbaik sebelumnya
    const dua = spawnSync(process.execPath, [ALAT, kita, '--lawan', path.join(acuan, 'hasyaapp-b.mp4'), '--keluar', path.join(tmp, 'dua.jpg')], { env, encoding: 'utf8' });
    assert.equal(dua.status, 0, dua.stderr); assert.match(dua.stdout, /Baris 2: hasyaapp-b\.mp4\n(?!Baris 3)/);
    // tanpa UNLAYER_ACUAN: video standar RAM di baris 2, sebelum video Hasyaapp
    for (const [d, n] of [['Acuan Unlayer', 'standar-ram.mp4'], ['Acuan Unlayer', 'tambahan-rumput.mp4'], ['Acuan Hasyaapp', 'hasyaapp-a.mp4']]) { fs.mkdirSync(path.join(tmp, d), { recursive: true }); fs.copyFileSync(path.join(acuan, 'hasyaapp-a.mp4'), path.join(tmp, d, n)); }
    const { UNLAYER_ACUAN: _, ...tanpa } = env;
    assert.match(spawnSync(process.execPath, [ALAT, kita], { env: { ...tanpa, UNLAYER_DRIVE: tmp }, encoding: 'utf8' }).stdout, /Baris 2: standar-ram\.mp4\nBaris 3: hasyaapp-a\.mp4/);
    // contoh tambahan tidak ikut secara bawaan (di atas), hanya kalau diminta
    assert.match(spawnSync(process.execPath, [ALAT, kita, '--acuan', 'ram,rumput'], { env: { ...tanpa, UNLAYER_DRIVE: tmp }, encoding: 'utf8' }).stdout, /Baris 2: standar-ram\.mp4\nBaris 3: tambahan-rumput\.mp4/);
    const salah = spawnSync(process.execPath, [ALAT, kita, '--acuan', 'tidakada'], { env, encoding: 'utf8' });
    assert.equal(salah.status, 1); assert.match(salah.stderr, /tidak ditemukan/);
  } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
});
