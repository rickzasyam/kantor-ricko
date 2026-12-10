// Uji hitungan cek-adegan (tanpa Chrome): kedip, loncat kamera, label tanpa keluar, narasi lebih panjang.
import test from 'node:test';
import assert from 'node:assert/strict';
import { analisis, rentang, loncatan } from '../kit/periksa-hitung.js';

test('rentang dan loncatan', () => {
  assert.deepEqual(rentang([0, 1, 1, 0, 1]), [[1, 2], [4, 4]]);
  assert.deepEqual(loncatan(Float32Array.from([0, 0.1, 0.1, 5, 0.1, 0.1]), 6, 1e-4), [3]);
  assert.deepEqual(loncatan(Float32Array.from([0, 0.1, 0.12, 0.1, 0.11]), 6, 1e-4), [], 'gerak rata tidak dilaporkan');
});

test('analisis: temuan masalah dan cek', () => {
  const frames = 60, kamera = new Float32Array(frames * 3);
  for (let f = 0; f < frames; f++) kamera[f * 3] = f * 0.01 + (f >= 40 ? 5 : 0);
  const tampak = new Uint8Array(frames); tampak[20] = 1;
  const benda = [{ nama: 'Kilat', tampak, skala: new Float32Array(frames).fill(1), pos: new Float32Array(frames * 3) }];
  const lbl = new Uint8Array(frames); lbl.fill(1, 30);
  const h = analisis({ frames, fps: 30, durasiNarasi: 3, kamera, benda, label: [{ teks: 'Katup', tampak: lbl }] });
  const jenis = h.temuan.map((t) => `${t.tingkat}:${t.jenis}:${t.siapa}`);
  assert.deepEqual(jenis.sort(), ['cek:kamera:kamera', 'cek:label:Katup', 'masalah:durasi:adegan', 'masalah:kedip:Kilat'].sort());
  assert.deepEqual(h.temuan.find((t) => t.jenis === 'kamera').detik, [1.33]);
});

test('pindai-frame: frame yang beda sendiri ketahuan, gerak rata tidak', async () => {
  const { cariKejanggalan } = await import('../pindai-frame.mjs');
  const ukuran = 100, n = 10, abu = new Uint8Array(n * ukuran);
  for (let f = 0; f < n; f++) abu.fill(100 + f * 3, f * ukuran, (f + 1) * ukuran);   // terang naik pelan = gerak wajar
  assert.deepEqual(cariKejanggalan(abu, n, { ukuran }), []);
  abu.fill(0, 5 * ukuran, 5 * ukuran + 40);                                              // frame 5: bercak hitam sesaat
  assert.deepEqual(cariKejanggalan(abu, n, { ukuran }).map((d) => d.frame), [5]);
});
