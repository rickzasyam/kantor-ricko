// Uji CSV ketukan, WAV, susunan timing, dan pemotongan subtitle.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { bacaCsv } from '../lib/csv.mjs';
import { bacaWav, tulisWav, potongSunyi } from '../lib/wav.mjs';
import { susunNarasi, bacaBeats } from '../suara.mjs';
import { potongKalimat, buatCue, keSrt, keAss, GAYA } from '../subtitle.mjs';

test('CSV: BOM, kutip, koma & baris baru di dalam kutip, kolom tak dikenal, CRLF', () => {
  const csv = '﻿id,teks,arahan,kamera,klaim\r\nB01,"Halo, dunia","pelan ""sekali""",lebar,x\r\nB02,"Baris satu\nbaris dua",,,\r\n\r\n';
  const b = bacaCsv(csv);
  assert.equal(b.length, 2);
  assert.deepEqual(b[0], { id: 'B01', teks: 'Halo, dunia', arahan: 'pelan "sekali"', kamera: 'lebar', klaim: 'x' });
  assert.equal(b[1].teks, 'Baris satu\nbaris dua');
  assert.throws(() => bacaCsv('id,teks\nB01,"tidak ditutup'), /kutip/);
});

test('beats.csv wajib id + teks dan id unik', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'unlayer-csv-'));
  const f = path.join(dir, 'beats.csv');
  fs.writeFileSync(f, 'id,teks\nB01,Halo\nB01,Lagi\n');
  assert.throws(() => bacaBeats(f), /B01 dipakai dua kali/);
  fs.writeFileSync(f, 'id,teks\nB01,\n');
  assert.throws(() => bacaBeats(f), /baris 2/);
  fs.rmSync(dir, { recursive: true });
});

test('WAV: tulis lalu baca kembali sama; sunyi di ujung dibuang', () => {
  const s = new Int16Array(2400); for (let i = 600; i < 1800; i++) s[i] = Math.round(8000 * Math.sin(i / 5));
  const w = bacaWav(tulisWav(s, 24000));
  assert.equal(w.sampleRate, 24000); assert.deepEqual([...w.sampel], [...s]);
  const p = potongSunyi(s, 24000, { bantal: 0.01 });
  assert.ok(p.length <= 1200 + 480 && p.length >= 1150 + 480, `panjang ${p.length}`);   // isi 1200 + bantal 2 x 240
  // PCM mentah tanpa header dianggap audio/l16 24 kHz
  assert.equal(bacaWav(Buffer.from(new Int16Array([1, 2, 3]).buffer)).sampel.length, 3);
});

test('susunNarasi: waktu terukur dari audio, jeda di antara ketukan', () => {
  const laju = 1000, satu = new Int16Array(500).fill(1000), dua = new Int16Array(1500).fill(1000);
  const n = susunNarasi([{ id: 'B01', sampel: satu }, { id: 'B02', sampel: dua }], laju, { jeda: 0.3, awal: 0.1, ekor: 0.5 });
  assert.deepEqual(n.catatan, [{ id: 'B01', mulai: 0.1, selesai: 0.6 }, { id: 'B02', mulai: 0.9, selesai: 2.4 }]);
  assert.equal(n.durasi, 2.9); assert.equal(n.sampel.length, 2900);
});

test('subtitle: potongan pendek, maks 2 baris, tag TTS dibuang', () => {
  const p = potongKalimat('Tekanan naik, <short pause> dan titik didih air ikut naik sampai sekitar seratus dua puluh derajat.');
  for (const c of p) {
    assert.ok(c.baris.length <= 2);
    assert.ok(c.teks.length <= GAYA.maksKar, c.teks);
    assert.ok(c.teks.split(' ').length <= GAYA.maksKata, c.teks);
    for (const b of c.baris) assert.ok(b.length <= GAYA.maksBaris + 10, b);
    assert.ok(!/[<>]/.test(c.teks));
  }
  assert.equal(p.map((c) => c.teks).join(' '), 'Tekanan naik, dan titik didih air ikut naik sampai sekitar seratus dua puluh derajat.');
  // tidak ada potongan yatim satu kata di ujung kalimat panjang
  assert.ok(p.at(-1).teks.split(' ').length >= 2);
});

test('subtitle: cue mengisi rentang ketukan tanpa celah; SRT dan ASS berformat benar', () => {
  const timing = { ketukan: [{ id: 'B01', teks: 'Kenapa presto bisa masak jauh lebih cepat dari panci biasa?', mulai: 0.15, selesai: 3.2 }] };
  const cue = buatCue(timing);
  assert.ok(cue.length >= 2);
  assert.equal(cue[0].mulai, 0.15); assert.equal(cue.at(-1).selesai, 3.2);
  for (let i = 1; i < cue.length; i++) assert.equal(cue[i].mulai, cue[i - 1].selesai);
  const srt = keSrt(cue);
  assert.match(srt, /^1\n00:00:00,150 --> 00:00:0\d,\d{3}\n/);
  const ass = keAss(cue);
  assert.match(ass, /PlayResY: 1920/); assert.match(ass, /YCbCr Matrix: TV.709/);
  assert.match(ass, /Dialogue: 0,0:00:00.15,/);
  // dasar subtitle di atas zona bawah 22%
  assert.ok(GAYA.marginBawah >= 0.22 * 1920);
});

test('subtitle: kata menyala per suku kata (karaoke \\kf), kata sorot kuning, durasi kata menutup cue', () => {
  const timing = { ketukan: [{ id: 'B01', teks: 'Katup uap terbuka di seratus 20 derajat.', mulai: 1, selesai: 4 }] };
  const cue = buatCue(timing, GAYA, { B01: 'katup UAP' });
  const kata = cue.flatMap((c) => c.kata);
  assert.equal(kata.length, 7);
  assert.equal(kata[0].mulai, 1); assert.ok(Math.abs(kata.at(-1).selesai - 4) < 1e-9);
  assert.ok(kata.find((k) => k.teks === 'seratus').selesai - kata.find((k) => k.teks === 'seratus').mulai > kata[0].selesai - kata[0].mulai, 'kata bersuku banyak lebih lama');
  assert.deepEqual(kata.filter((k) => k.sorot).map((k) => k.teks), ['Katup', 'uap']);
  const ass = keAss(cue);
  assert.match(ass, /\{\\kf\d+\}\{\\1c&H3CD7FF&\}Katup\{\\1c&HFFFFFF&\}/);
  // jumlah \kf satu baris Dialogue = lama cue (sentidetik, toleransi pembulatan)
  for (const [i, baris] of ass.split('\n').filter((l) => l.startsWith('Dialogue')).entries()) {
    const total = [...baris.matchAll(/\\kf(\d+)/g)].reduce((a, m) => a + Number(m[1]), 0);
    assert.ok(Math.abs(total - (cue[i].selesai - cue[i].mulai) * 100) <= 2, `cue ${i}: ${total}`);
  }
});
