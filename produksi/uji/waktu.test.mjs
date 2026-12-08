// Uji garis waktu dan easing (kit/waktu.js murni hitungan, tanpa three).
import test from 'node:test';
import assert from 'node:assert/strict';
import { kurva, segmen, selubung, trek, jalur, ketukan, detikKeFrame, frameKeDetik, acak, derau, halton } from '../kit/waktu.js';

const dekat = (a, b, eps = 1e-9) => assert.ok(Math.abs(a - b) < eps, `${a} != ${b}`);

test('semua kurva mulai di 0 dan berakhir di 1', () => {
  for (const [nama, f] of Object.entries(kurva)) { dekat(f(0), 0, 1e-6); dekat(f(1), 1, 1e-6); assert.ok(Number.isFinite(f(0.5)), nama); }
  dekat(kurva.halus(0.5), 0.5);
});

test('segmen dijepit di luar jendela dan memakai kurva', () => {
  assert.equal(segmen(0, 1, 2), 0); assert.equal(segmen(3, 1, 2), 1); dekat(segmen(1.5, 1, 2), 0.5);
  dekat(segmen(1.5, 1, 2, kurva.masuk), 0.125);
  assert.equal(segmen(2, 2, 2), 1);   // jendela nol: loncat di b
});

test('selubung naik, tahan, turun', () => {
  assert.equal(selubung(0, 1, 3), 0); dekat(selubung(2, 1, 3), 1); assert.equal(selubung(3, 1, 3), 0);
  assert.ok(selubung(1.1, 1, 3) > 0 && selubung(1.1, 1, 3) < 1);
});

test('trek berhenti di key, jalur mengalir melewati key tengah', () => {
  const tr = trek([[0, 0], [1, 10], [2, 0]]);
  assert.equal(tr(-1), 0); assert.equal(tr(1), 10); dekat(tr(0.5), 5); assert.equal(tr(5), 0);
  const j = jalur([[0, [0, 0]], [1, [1, 2]], [2, [2, 4]]]);
  assert.deepEqual(j(1), [1, 2]);
  // di key tengah kecepatannya tidak nol (tidak berhenti)
  assert.ok(j(1.01)[0] - j(0.99)[0] > 0.015);
  assert.deepEqual(j(9), [2, 4]);
});

test('konversi frame/detik tahan galat pembulatan', () => {
  assert.equal(detikKeFrame(0.1 * 3), 9);
  assert.equal(detikKeFrame(frameKeDetik(589)), 589);
});

test('ketukan membaca timing.json dan memberi galat jelas', () => {
  const k = ketukan({ ketukan: [{ id: 'B01', mulai: 0.15, selesai: 2.2 }, { id: 'B02', mulai: 2.5, selesai: 6 }] });
  assert.deepEqual(k('B02'), { mulai: 2.5, selesai: 6, durasi: 3.5 });
  assert.equal(k.akhir, 6); assert.equal(k.dariTiming, true);
  assert.throws(() => k('B09'), /B09/);
  const c = ketukan(null, { B01: 2, B02: 3 });
  assert.deepEqual(c('B02'), { mulai: 2, selesai: 5, durasi: 3 }); assert.equal(c.dariTiming, false);
});

test('acak berbenih dan derau deterministik', () => {
  assert.equal(acak(7)(), acak(7)());
  assert.equal(derau(1.37, 2), derau(1.37, 2));
  assert.ok(Math.abs(derau(3.3)) <= 1);
  dekat(halton(1, 2), 0.5); dekat(halton(2, 3), 2 / 3);
});
