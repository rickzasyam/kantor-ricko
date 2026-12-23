// Uji suara.mjs terhadap server Gemini tiruan (tanpa internet, tanpa kunci asli).
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { buatPermintaan, ambilAudio, bacaKunci, jalankan, bagiKetukan, BAKU } from '../suara.mjs';
import { tulisWav, bacaWav } from '../lib/wav.mjs';

const KUNCI = 'kunci-uji-123';

test('permintaan: endpoint interactions, kunci di header, gaya di speech_metadata', () => {
  const p = buatPermintaan({ teks: 'Halo', arahan: 'pelan', gaya: 'hangat', suara: 'Kore', model: 'm-tts', kunci: KUNCI, base: 'http://x/v1beta/' });
  assert.equal(p.url, 'http://x/v1beta/interactions');
  assert.equal(p.init.headers['x-goog-api-key'], KUNCI);
  const body = JSON.parse(p.init.body);
  assert.equal(body.model, 'm-tts');
  assert.deepEqual(body.generation_config.speech_config, [{ voice: 'Kore' }]);
  assert.deepEqual(body.response_format, { type: 'audio' });
  const isi = body.input[0].content[0];
  assert.equal(isi.text, 'Halo');
  assert.deepEqual(isi.annotations, [{ type: 'speech_metadata', style: 'hangat. pelan' }]);
  assert.ok(!p.init.body.includes(KUNCI), 'kunci tidak boleh masuk ke isi permintaan');
});

test('ambilAudio memakai blok audio terakhir dari model_output', () => {
  const j = { steps: [{ type: 'user_input' }, { type: 'model_output', content: [{ type: 'audio', data: Buffer.from('a').toString('base64') }, { type: 'audio', data: Buffer.from('b').toString('base64') }] }] };
  assert.equal(ambilAudio(j).toString(), 'b');
  assert.throws(() => ambilAudio({ steps: [] }), /tidak berisi audio/);
});

test('kunci: env dulu, lalu file (dipangkas); tidak ada -> pesan Indonesia', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'unlayer-kunci-'));
  const f = path.join(dir, 'gemini-key.txt');
  assert.equal(bacaKunci({ GEMINI_API_KEY: '  dari-env \n' }, f), 'dari-env');
  assert.throws(() => bacaKunci({}, f), (e) => /Kunci Gemini API belum ada/.test(e.message) && e.message.includes(f));
  fs.writeFileSync(f, '﻿  dari-file\r\n');
  assert.equal(bacaKunci({}, f), 'dari-file');
  fs.rmSync(dir, { recursive: true });
});

test('jalankan --per-ketukan: server tiruan, ulang saat 429, cache per ketukan, timing.json terukur', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'unlayer-suara-'));
  const csv = path.join(dir, 'scene', 'beats.csv');
  fs.mkdirSync(path.dirname(csv));
  fs.writeFileSync(csv, 'id,teks,arahan,kamera\nB01,"Halo, presto.",,lebar\nB02,Tekanan naik.,tegas,makro\n');
  let panggilan = 0, tolakSekali = true;
  const server = http.createServer((req, res) => {
    let isi = ''; req.on('data', (d) => (isi += d));
    req.on('end', () => {
      panggilan++;
      if (req.url !== '/v1beta/interactions' || req.headers['x-goog-api-key'] !== KUNCI) { res.writeHead(403); return res.end('{"error":{"message":"salah"}}'); }
      if (tolakSekali) { tolakSekali = false; res.writeHead(429); return res.end('{"error":{"message":"sibuk"}}'); }
      const teks = JSON.parse(isi).input[0].content[0].text;
      // audio tiruan: 0,1 dtk sunyi + nada sepanjang 0,1 dtk per huruf + 0,2 dtk sunyi
      const n = 2400 * teks.length, s = new Int16Array(2400 + n + 4800);
      for (let i = 0; i < n; i++) s[2400 + i] = Math.round(6000 * Math.sin(i / 4));
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(JSON.stringify({ steps: [{ type: 'model_output', content: [{ type: 'audio', mime_type: 'audio/wav', data: tulisWav(s, 24000).toString('base64') }] }], usage: { total_input_tokens: 10, total_output_tokens: 100, total_tokens: 110 } }));
    });
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}/v1beta`;
  const keluar = path.join(dir, 'audio'), log = [];
  try {
    const pakai = { permintaan: 0, masuk: 0, keluar: 0 };
    const t = await jalankan({ csv, keluar, perKetukan: true, kunci: KUNCI, base, jedaUlang: 5, log: (x) => log.push(x), pakai });
    assert.equal(panggilan, 3);   // 1 ditolak 429 + 2 ketukan
    assert.deepEqual(pakai, { permintaan: 2, masuk: 20, keluar: 200 });   // yang ditolak tidak dihitung
    assert.deepEqual(t.ketukan.map((b) => b.id), ['B01', 'B02']);
    const [b1, b2] = t.ketukan;
    assert.equal(b1.mulai, 0.15);
    assert.ok(Math.abs(b1.durasi - (1.3 + 0.08)) < 0.02, `durasi B01 ${b1.durasi}`);   // nada 1,3 dtk + bantal 2 x 0,04
    assert.ok(Math.abs(b2.mulai - (b1.selesai + 0.3)) < 0.002);
    assert.equal(b2.arahan, 'tegas');
    const narasi = bacaWav(fs.readFileSync(path.join(keluar, 'narasi.wav')));
    assert.ok(Math.abs(narasi.sampel.length / 24000 - t.durasi) < 0.002);
    assert.deepEqual(JSON.parse(fs.readFileSync(path.join(keluar, 'timing.json'), 'utf8')).ketukan[1].mulai, b2.mulai);
    assert.ok(!log.join('\n').includes(KUNCI) && !fs.readFileSync(path.join(keluar, 'timing.json'), 'utf8').includes(KUNCI));

    // jalankan lagi tanpa perubahan: tidak ada permintaan baru, bahkan tanpa kunci
    await jalankan({ csv, keluar, kunci: undefined, base, log: () => {} });
    assert.equal(panggilan, 3);
    // ubah satu teks: hanya ketukan itu yang diminta ulang
    fs.writeFileSync(csv, 'id,teks,arahan\nB01,"Halo, presto.",\nB02,Tekanan naik terus.,tegas\n');
    await jalankan({ csv, keluar, kunci: KUNCI, base, log: () => {} });
    assert.equal(panggilan, 4);
  } finally {
    server.close();
    fs.rmSync(dir, { recursive: true });
  }
});

// ucapan tiruan: nada 0,18 dtk per suku kata; [detik diam] di antara potongan
const ucapan = (bagian, laju = 24000) => {
  const s = [];
  for (const [suku, diam] of bagian) {
    for (let i = 0; i < suku * 0.18 * laju; i++) s.push(Math.round(6000 * Math.sin(i / 4)));
    for (let i = 0; i < diam * laju; i++) s.push(0);
  }
  return Int16Array.from(s);
};

test('bagiKetukan: jeda koma di dalam kalimat tidak dikira batas ketukan; jeda kurang -> galat jelas', () => {
  // B01 "Padahal, RAM-nya beda." = 3 + 4 suku dengan jeda koma; B02 "Ada cip." = 3 suku; B03 "Harga bisa naik." = 6 suku
  const s = ucapan([[3, 0.3], [4, 0.4], [3, 0.35], [6, 0]]);
  const t = bagiKetukan(s, 24000, ['Padahal, RAM-nya beda.', 'Ada cip.', 'Harga bisa naik.']).map((x) => [x.mulai / 24000, x.selesai / 24000]);
  const harap = [[0, 1.56], [1.96, 2.5], [2.85, 3.93]];
  harap.forEach((h, i) => h.forEach((v, k) => assert.ok(Math.abs(t[i][k] - v) < 0.03, `ketukan ${i + 1}: ${t[i]} bukan ${h}`)));
  assert.throws(() => bagiKetukan(ucapan([[5, 0]]), 24000, ['satu dua', 'tiga']), /--per-ketukan/);
});

test('jalankan: bawaan satu rekaman utuh bersuara Puck; naskah sama dipakai ulang; episode lama tidak berganti suara', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'unlayer-utuh-')), csv = path.join(dir, 'beats.csv'), keluar = path.join(dir, 'audio');
  fs.writeFileSync(csv, 'id,teks,arahan\nB01,Mau tambah memori.,\nB02,Harga ikut naik.,santai\n');
  const diminta = [];
  const server = http.createServer((req, res) => {
    let isi = ''; req.on('data', (d) => (isi += d));
    req.on('end', () => {
      diminta.push(JSON.parse(isi));
      const s = ucapan([[7, 0.4], [6, 0.2]]);
      res.end(JSON.stringify({ steps: [{ type: 'model_output', content: [{ type: 'audio', data: tulisWav(s, 24000).toString('base64') }] }] }));
    });
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const o = { csv, keluar, kunci: KUNCI, base: `http://127.0.0.1:${server.address().port}/v1beta`, log: () => {} };
  try {
    const t = await jalankan(o);
    assert.equal(diminta.length, 1);
    assert.equal(diminta[0].input[0].content[0].text, 'Mau tambah memori. Harga ikut naik.');
    assert.match(diminta[0].input[0].content[0].annotations[0].style, /Pada kalimat "Harga ikut naik\.": santai/);
    assert.equal(diminta[0].generation_config.speech_config[0].voice, 'Puck');
    assert.deepEqual(t.ketukan.map((b) => b.id), ['B01', 'B02']);
    assert.ok(t.ketukan[0].selesai < t.ketukan[1].mulai && t.ketukan[1].selesai <= t.durasi);
    assert.ok(fs.existsSync(path.join(keluar, 'beats', 'B02.wav')));
    await jalankan(o); assert.equal(diminta.length, 1);

    // episode lama: direkam per ketukan dengan Charon -> tetap Charon, tetap per ketukan
    const lama = path.join(dir, 'lama');
    await jalankan({ ...o, keluar: lama, perKetukan: true, suara: 'Charon', gaya: 'tenang' });
    fs.writeFileSync(csv, 'id,teks,arahan\nB01,Mau tambah memori.,\nB02,Harga ikut naik lagi.,santai\n');
    const t2 = await jalankan({ ...o, keluar: lama });
    assert.deepEqual([t2.suara, t2.gaya, t2.utuh, diminta.length], ['Charon', 'tenang', undefined, 4]);
    assert.equal(BAKU.suara, 'Puck');
  } finally { server.close(); fs.rmSync(dir, { recursive: true }); }
});
