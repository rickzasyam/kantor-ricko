import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';

// Poly Haven, Hugging Face, dan Sketchfab tiruan dalam satu server
function serverTiruan() {
  const tanya = [];
  const kirim = (res, isi, tipe = 'application/json') => { res.writeHead(200, { 'Content-Type': tipe }); res.end(typeof isi === 'string' || Buffer.isBuffer(isi) ? isi : JSON.stringify(isi)); };
  const srv = http.createServer((req, res) => {
    const u = new URL(req.url, 'http://x'), p = u.pathname, a = `http://127.0.0.1:${srv.address().port}`;
    tanya.push({ p, auth: req.headers.authorization });
    if (p === '/ph/assets') return kirim(res, u.searchParams.get('t') === 'models'
      ? { potted_plant_01: { name: 'Potted Plant 01', categories: ['plants'], tags: ['pot'], authors: { Rico: 'All' } } }
      : u.searchParams.get('t') === 'hdris' ? { malam_puresky: { name: 'Malam', categories: ['night'], tags: ['sky'] } } : {});
    if (p === '/ph/info/potted_plant_01') return kirim(res, { name: 'Potted Plant 01', authors: { 'Rico Cilliers': 'All' } });
    if (p === '/ph/files/potted_plant_01') return kirim(res, { gltf: { '1k': { gltf: { url: `${a}/f/pot.gltf`, include: { 'textures/daun.jpg': { url: `${a}/f/daun.jpg` } } } } } });
    if (p === '/hf/datasets/codepawl/simready-glb/resolve/main/metadata.jsonl')
      return kirim(res, JSON.stringify({ asset: 'bucket_utility_gray_a01', category: 'bucket', glb: 'glb/bucket_utility_gray_a01.glb', thumbnail: 'thumbs/x.webp', triangles: 10 }) + '\n', 'text/plain');
    if (p === '/hf/datasets/codepawl/scanned-objects-glb/resolve/main/metadata.jsonl') return kirim(res, '', 'text/plain');
    if (p === '/sf/v3/search') return kirim(res, { results: [
      { uid: 'bebas1', name: 'Scooter Matic', license: { label: 'CC Attribution' }, user: { displayName: 'Ana' }, faceCount: 5 },
      { uid: 'nc1', name: 'Scooter NC', license: { label: 'CC Attribution-NonCommercial' }, user: { displayName: 'Budi' } },
    ] });
    if (p === '/sf/v3/models/bebas1') return kirim(res, { name: 'Scooter Matic', license: { slug: 'by' }, user: { displayName: 'Ana' }, viewerUrl: 'https://sketchfab.com/3d-models/scooter-bebas1' });
    if (p === '/sf/v3/models/nc1') return kirim(res, { name: 'Scooter NC', license: { slug: 'by-nc', label: 'CC Attribution-NonCommercial' } });
    if (p === '/sf/v3/models/bebas1/download') return req.headers.authorization === 'Token kunci-uji' ? kirim(res, { glb: { url: `${a}/f/motor.glb` } }) : (res.writeHead(401), res.end());
    if (p.startsWith('/f/') || p.endsWith('.glb')) return kirim(res, 'isi ' + p, 'application/octet-stream');
    res.writeHead(404); res.end();
  });
  return new Promise((ok) => srv.listen(0, '127.0.0.1', () => ok({ srv, tanya, a: `http://127.0.0.1:${srv.address().port}` })));
}

test('gudang aset: cari lintas sumber, tolak NonCommercial, ambil + kredit ke halaman Credits situs', async () => {
  const { srv, tanya, a } = await serverTiruan();
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'uji-aset-'));
  Object.assign(process.env, { UNLAYER_ASET: path.join(tmp, 'gudang'), UNLAYER_POLYHAVEN_API: `${a}/ph`, UNLAYER_POLYHAVEN_CDN: `${a}/cdn`,
    UNLAYER_HF: `${a}/hf`, UNLAYER_SKETCHFAB_API: `${a}/sf`, KANTOR_DIR: path.join(tmp, 'kantor') });
  try {
    const A = await import('../aset.mjs');
    const hasil = await A.cari('scooter pot sky');
    const kode = hasil.map((h) => h.kode);
    assert.ok(kode.includes('polyhaven:potted_plant_01') && kode.includes('hdri:malam_puresky') && kode.includes('sketchfab:bebas1'));
    assert.ok(!kode.includes('sketchfab:nc1'), 'model NonCommercial tidak boleh muncul');
    // gambar mini gagal diunduh (404) tetap jadi lembar bernomor, kotak abu-abu
    const lembar = await A.lembarCari(hasil.slice(0, 3), path.join(tmp, 'lembar.jpg'));
    assert.ok(fs.statSync(lembar).size > 0);

    assert.equal(await A.ambil('polyhaven:potted_plant_01'), 'polyhaven/potted_plant_01/potted_plant_01.gltf');
    assert.ok(fs.existsSync(path.join(tmp, 'gudang', 'polyhaven', 'potted_plant_01', 'textures', 'daun.jpg')));
    assert.equal(await A.ambil('simready:bucket_utility_gray_a01'), 'simready/bucket_utility_gray_a01.glb');
    await assert.rejects(A.ambil('sketchfab:bebas1'), /Kunci Sketchfab belum ada/);
    fs.mkdirSync(path.join(tmp, 'kantor', 'rahasia'), { recursive: true });
    fs.writeFileSync(path.join(tmp, 'kantor', 'rahasia', 'sketchfab-token.txt'), 'kunci-uji\n');
    assert.equal(await A.ambil('sketchfab:bebas1'), 'sketchfab/bebas1/bebas1.glb');
    assert.ok(tanya.some((t) => t.p === '/sf/v3/models/bebas1/download' && t.auth === 'Token kunci-uji'));
    assert.ok(!tanya.some((t) => t.p === '/f/motor.glb' && t.auth), 'link unduhan Sketchfab tidak ikut membawa kunci');
    await assert.rejects(A.ambil('sketchfab:nc1'), /NonCommercial.*tidak boleh/);
    await assert.rejects(A.ambil('simready:../../x'), /Kode tidak sah/);

    // kredit: hanya aset yang disebut adegan, masuk kredit.md dan kredit.json situs (halaman Credits) dengan episodenya
    const situs = path.join(tmp, 'situs'); fs.mkdirSync(situs); process.env.UNLAYER_SITUS = situs;
    const adegan = path.join(tmp, 'Episode 099 - Uji', 'scene'); fs.mkdirSync(adegan, { recursive: true });
    fs.writeFileSync(path.join(adegan, 'adegan.js'), "muatModel('simready/bucket_utility_gray_a01.glb'); muatModel('sketchfab/bebas1/bebas1.glb'); muatModel('polyhaven/potted_plant_01/potted_plant_01.gltf');");
    const k = A.tulisKredit(adegan);
    assert.equal(k.daftar.length, 3); assert.equal(k.episode, 'UNL-099'); assert.equal(k.terbit, true);
    assert.match(fs.readFileSync(path.join(tmp, 'Episode 099 - Uji', 'kredit.md'), 'utf8'), /Potted Plant 01 karya Rico Cilliers, Poly Haven, CC0/);
    const diSitus = () => JSON.parse(fs.readFileSync(path.join(situs, 'kredit.json'), 'utf8')).aset;
    assert.deepEqual(diSitus().map((a) => [a.judul, a.kreator, a.lisensi, a.episode]).sort(), [
      ['Potted Plant 01', 'Rico Cilliers', 'CC0', ['UNL-099']], ['Scooter Matic', 'Ana', 'CC BY 4.0', ['UNL-099']], ['bucket_utility_gray_a01', 'NVIDIA', 'CC BY 4.0', ['UNL-099']]]);
    assert.equal(A.tulisKredit(adegan).terbit, false, 'dijalankan ulang tidak menggandakan');
    const lain = path.join(tmp, 'UNL-100', 'scene'); fs.mkdirSync(lain, { recursive: true });
    fs.writeFileSync(path.join(lain, 'adegan.js'), "muatModel('sketchfab/bebas1/bebas1.glb');");
    A.tulisKredit(lain);
    assert.deepEqual(diSitus().find((a) => a.judul === 'Scooter Matic').episode, ['UNL-099', 'UNL-100'], 'aset dipakai ulang: episode ditambahkan, bukan baris baru');
    assert.equal(diSitus().length, 3);
    assert.throws(() => A.tulisKredit(path.join(tmp, 'gudang')), /bukan folder episode/);
  } finally { srv.close(); fs.rmSync(tmp, { recursive: true, force: true }); }
});

test('kredit: aset yang jalurnya dirakit di adegan tetap ketemu lewat ID-nya dan ditandai', async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'uji-aset-id-'));
  process.env.UNLAYER_ASET = path.join(tmp, 'gudang');
  try {
    const A = await import('../aset.mjs');
    fs.mkdirSync(path.join(tmp, 'gudang'));
    const k = { sumber: 's', judul: 'j', kreator: 'k', lisensi: 'CC BY 4.0', url: 'u' };
    fs.writeFileSync(path.join(tmp, 'gudang', 'kredit.json'), JSON.stringify(Object.fromEntries([
      'sketchfab/0a1b2c/scene.gltf', 'tekstur/rock_face', 'hdri/malam_puresky-2k.hdr', 'simready/bucket_a012.glb',
      'simready/bucket_a01.glb', 'simready/cup_b01.glb'].map((p) => [p, k]))));
    fs.writeFileSync(path.join(tmp, 'adegan.js'), [
      "const SF = ['0a1b2c']; muatModel('sketchfab/' + SF[0] + '/scene.gltf');",
      "bahanTekstur('tekstur/' + 'rock_face'); pasangHdri(S, `hdri/${'malam_puresky'}-2k.hdr`);",
      "muatModel(`simready/${'bucket_a012'}.glb`); muatModel('simready/cup_b01.glb');"].join('\n'));
    assert.deepEqual(A.kreditAdegan(tmp).map((a) => [a.path, !!a.dariId]).sort(), [
      ['hdri/malam_puresky-2k.hdr', true], ['simready/bucket_a012.glb', true], ['simready/cup_b01.glb', false],
      ['sketchfab/0a1b2c/scene.gltf', true], ['tekstur/rock_face', true]]);   // bucket_a01 bukan bagian dari bucket_a012
  } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
});
