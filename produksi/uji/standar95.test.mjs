// Uji fitur standar 9,5+: getarKamera (bobot fisik kamera) dan sfx.mjs (katalog & graf Foley CC0).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { getarKamera } from '../kit/kamera.js';
import { cariSfx, bangunGrafSfx } from '../sfx.mjs';

test('getarKamera diam di luar jendela, deterministik, dan meluruh menuju nol', () => {
  const dasar = { pos: [1, 2, 3], sasaran: [0, 1, 0], fov: 30 };
  assert.deepEqual(getarKamera(dasar, 0.5, { mulai: 1.0, durasi: 0.3 }), dasar);
  assert.deepEqual(getarKamera(dasar, 1.5, { mulai: 1.0, durasi: 0.3 }), dasar);

  const a = getarKamera(dasar, 1.05, { mulai: 1.0, durasi: 0.3, kuat: 0.04 });
  const b = getarKamera(dasar, 1.05, { mulai: 1.0, durasi: 0.3, kuat: 0.04 });
  assert.deepEqual(a, b);
  assert.equal(a.fov, 30);

  const gerakAwal = Math.hypot(a.pos[0] - dasar.pos[0], a.pos[1] - dasar.pos[1], a.pos[2] - dasar.pos[2]);
  const akhir = getarKamera(dasar, 1.29, { mulai: 1.0, durasi: 0.3, kuat: 0.04 });
  const gerakAkhir = Math.hypot(akhir.pos[0] - dasar.pos[0], akhir.pos[1] - dasar.pos[1], akhir.pos[2] - dasar.pos[2]);
  assert.ok(gerakAwal > 0, 'harus ada getaran di awal hentakan');
  assert.ok(gerakAkhir < gerakAwal, 'amplitudo getaran harus meluruh');
});

test('sfx.mjs menyaring katalog CC0 dan menyusun filtergraph FFmpeg tersinkron', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'unlayer-sfx-'));
  try {
    fs.writeFileSync(
      path.join(tmp, 'katalog.json'),
      JSON.stringify({
        jumlah: 2,
        berkas: [
          { file: 'kenney-impact/Audio/impactWood_heavy_001.ogg', nama: 'impactWood_heavy_001', kategori: 'kenney-impact', lisensi: 'CC0 1.0', sumber: 'Kenney.nl' },
          { file: 'foley-nyata/gas-desis-1.ogg', nama: 'gas-desis-1', kategori: 'foley-nyata', lisensi: 'CC0', sumber: 'Wikimedia' },
        ],
      })
    );
    assert.equal(cariSfx('wood heavy', tmp).length, 1);
    assert.equal(cariSfx('gas', tmp)[0].file, 'foley-nyata/gas-desis-1.ogg');

    const g = bangunGrafSfx(
      [
        { file: 'foley-nyata/gas-desis-1.ogg', detik: 0.5, volumeDb: -6, potong: 2.0 },
        { file: 'kenney-impact/Audio/impactWood_heavy_001.ogg', detik: 4.2, volumeDb: -2 },
      ],
      10,
      tmp
    );
    assert.equal(g.masuk.length, 4);
    assert.match(g.graf, /adelay=500\|500/);
    assert.match(g.graf, /adelay=4200\|4200/);
    assert.match(g.graf, /atrim=start=0:duration=2/);
    assert.match(g.graf, /volume=-6dB/);
    assert.match(g.graf, /amix=inputs=2:normalize=0:duration=longest,apad,atrim=0:10\[aout\]$/);
    assert.throws(() => bangunGrafSfx([], 10, tmp), /kosong/i);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});
