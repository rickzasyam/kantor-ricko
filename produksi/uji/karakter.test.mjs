// Uji preset karakter, rambut, pose deterministik, transisi pose, dan pose jari (tanpa three/browser).
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  WARNA_KULIT,
  GAYA_RAMBUT,
  PERAN_KARAKTER,
  DAFTAR_POSE,
  POSE_JARI,
  DAFTAR_EKSPRESI,
  EKSPRESI_BAKU_POSE,
  poseKosong,
  hitungPose,
  campurPose,
  hitungPoseJari,
  hitungEkspresi,
} from '../kit/karakter-pose.js';

const dekat = (a, b, eps = 1e-9) => assert.ok(Math.abs(a - b) < eps, `${a} != ${b}`);

test('semua peran bawaan punya rambut simpel (tidak botak) dan warna lengkap', () => {
  assert.ok(Object.keys(WARNA_KULIT).length >= 4);
  for (const [nama, cfg] of Object.entries(PERAN_KARAKTER)) {
    assert.ok(GAYA_RAMBUT.includes(cfg.rambut), `rambut ${nama} tidak valid: ${cfg.rambut}`);
    assert.notEqual(cfg.rambut, 'botak', `peran bawaan ${nama} tidak boleh botak`);
    for (const kunci of ['warnaRambut', 'warnaKulit', 'warnaBaju', 'warnaCelana', 'warnaSepatu']) {
      assert.match(cfg[kunci], /^#[0-9a-f]{6}$/i, `${nama}.${kunci} harus hex`);
    }
  }
});

test('semua pose deterministik dan mengembalikan angka terbatas untuk semua sendi', () => {
  const kunciBaku = Object.keys(poseKosong()).sort();
  for (const nama of DAFTAR_POSE) {
    const a = hitungPose(nama, 1.25);
    const b = hitungPose(nama, 1.25);
    assert.deepEqual(a, b, `pose ${nama} harus deterministik`);
    assert.deepEqual(Object.keys(a).sort(), kunciBaku, `kunci sendi pose ${nama} harus lengkap`);
    for (const [k, v] of Object.entries(a)) {
      assert.ok(Number.isFinite(v), `nilai ${nama}.${k} harus finite`);
    }
  }
  assert.throws(() => hitungPose('salto'), /tidak dikenal/i);
});

test('pose jalan tidak pernah menekuk lutut ke belakang dan opsi progres bekerja', () => {
  for (let i = 0; i <= 40; i++) {
    const p = hitungPose('jalan', i * 0.05);
    assert.ok(p.lututKananX >= 0 && p.lututKiriX >= 0, `lutut menekuk terbalik di i=${i}`);
  }
  const tapAwal = hitungPose('tap-kartu', 0, { progres: 0 });
  const tapAkhir = hitungPose('tap-kartu', 0, { progres: 1 });
  assert.ok(tapAkhir.bahuKananX < tapAwal.bahuKananX, 'tangan kanan harus maju saat progres tap-kartu naik');
  const stempelAngkat = hitungPose('stempel', 0, { progres: 0.45 });
  const stempelKetok = hitungPose('stempel', 0, { progres: 0.68 });
  assert.ok(stempelAngkat.bahuKananX < stempelKetok.bahuKananX, 'stempel harus turun saat ketok');
});

test('campurPose menginterpolasi sendi dengan tepat dan menjepit u di [0..1]', () => {
  const a = hitungPose('diam', 0);
  const b = hitungPose('menyerahkan', 0);
  assert.deepEqual(campurPose(a, b, -0.5), a);
  assert.deepEqual(campurPose(a, b, 0), a);
  assert.deepEqual(campurPose(a, b, 1), b);
  assert.deepEqual(campurPose(a, b, 2), b);
  const tengah = campurPose(a, b, 0.5);
  dekat(tengah.bahuKananX, (a.bahuKananX + b.bahuKananX) / 2);
  dekat(tengah.sikuKiriX, (a.sikuKiriX + b.sikuKiriX) / 2);
});

test('hitungPoseJari lengkap untuk 5 jari x 2 ruas dan menskalakan intensitas', () => {
  for (const nama of POSE_JARI) {
    const penuh = hitungPoseJari(nama, 1);
    assert.equal(penuh.length, 5, `${nama} harus punya 5 jari`);
    for (const [pangkal, ujung] of penuh) {
      assert.ok(Number.isFinite(pangkal) && Number.isFinite(ujung) && pangkal >= 0 && ujung >= 0);
    }
    const nol = hitungPoseJari(nama, 0);
    assert.deepEqual(nol, [[0, 0], [0, 0], [0, 0], [0, 0], [0, 0]]);
    const setengah = hitungPoseJari(nama, 0.5);
    dekat(setengah[1][0], penuh[1][0] * 0.5);
  }
  assert.throws(() => hitungPoseJari('mengepal-aneh'), /tidak dikenal/i);
});

test('ekspresi wajah emotikon lengkap dan terpetakan ke seluruh pose bawaan', () => {
  assert.ok(DAFTAR_EKSPRESI.length >= 6);
  for (const nama of DAFTAR_EKSPRESI) {
    const e = hitungEkspresi(nama);
    assert.equal(e.nama, nama);
    for (const k of ['alisKananY', 'alisKananZ', 'alisKiriY', 'alisKiriZ']) {
      assert.ok(Number.isFinite(e[k]), `ekspresi ${nama}.${k} harus finite`);
    }
  }
  for (const pose of DAFTAR_POSE) {
    assert.ok(DAFTAR_EKSPRESI.includes(EKSPRESI_BAKU_POSE[pose]), `pose ${pose} harus punya ekspresi bawaan valid`);
  }
  assert.throws(() => hitungEkspresi('marah-meledak'), /tidak dikenal/i);
});
