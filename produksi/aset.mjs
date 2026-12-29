#!/usr/bin/env node
// aset.mjs: gudang aset 3D jadi untuk adegan. Keputusan Pak Ricko 15 Des 2026: detail ala Kitabedah datang dari model
// jadi, bukan dari kotak dan tabung yang dirakit sendiri. Sumbernya sama dengan halaman kredit kitabedah.id, dan semua
// boleh dipakai komersial (kanal kita memakai link affiliate, jadi lisensi NonCommercial/NoDerivs ditolak):
//   polyhaven  model, tekstur foto, HDRI. CC0, tanpa akun
//   simready   2.595 model NVIDIA SimReady (CC BY 4.0), salinan GLB codepawl/simready-glb di Hugging Face
//   gso        1.031 pindaian Google Scanned Objects (CC BY 4.0), salinan GLB codepawl/scanned-objects-glb
//   sketchfab  model unduhan gratis berlisensi CC0 / CC BY saja; kunci di ~/.kantor-ricko/rahasia/sketchfab-token.txt
// File masuk gudang (bawaan D:\Unlayer\aset, env UNLAYER_ASET); kredit tiap file dicatat di kredit.json gudang.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { escFilter } from './rakit.mjs';

export const dirAset = () => process.env.UNLAYER_ASET ?? (fs.existsSync('D:/') ? 'D:\\Unlayer\\aset' : path.join(os.homedir(), 'unlayer-aset'));
const PH = () => process.env.UNLAYER_POLYHAVEN_API ?? 'https://api.polyhaven.com';
const HF = () => process.env.UNLAYER_HF ?? 'https://huggingface.co';
const PH_CDN = () => process.env.UNLAYER_POLYHAVEN_CDN ?? 'https://cdn.polyhaven.com';
const SF = () => process.env.UNLAYER_SKETCHFAB_API ?? 'https://api.sketchfab.com';
const fileKunci = () => path.join(process.env.KANTOR_DIR ?? path.join(os.homedir(), '.kantor-ricko'), 'rahasia', 'sketchfab-token.txt');
const FONT = path.join(import.meta.dirname, 'kit', 'font', 'Inter-ExtraBold.ttf');
const SEMINGGU = 7 * 24 * 3600e3;
const CC_BY = 'CC BY 4.0';
const DATASET = {
  simready: { repo: 'codepawl/simready-glb', kreator: 'NVIDIA', judul: 'NVIDIA SimReady', sumber: 'https://huggingface.co/datasets/nvidia/simready-assets',
    id: (m) => m.asset, file: (m) => m.glb, gambar: (m) => m.thumbnail, info: (m) => `${m.category} · ${m.triangles} segitiga` },
  gso: { repo: 'codepawl/scanned-objects-glb', kreator: 'Google Research', judul: 'Google Scanned Objects', sumber: 'https://research.google/blog/scanned-objects-by-google-research-a-dataset-of-3d-scanned-common-household-items/',
    id: (m) => m.id, file: (m) => m.file, gambar: (m) => m.thumb, info: (m) => `${m.category}${m.brand ? ' · ' + m.brand : ''} · ${(m.size_metres || []).map(x => x.toFixed(2)).join('x')} m` },
};
// Sketchfab: hanya yang tidak membatasi pakai komersial dan boleh diubah (ukuran, warna, potongan)
const LISENSI_SF = { cc0: 'CC0', by: CC_BY };
// hasil pencarian hanya memberi label lisensi, halaman model memberi slug
const lisensiSF = (l) => LISENSI_SF[l?.slug] ?? { 'CC Attribution': CC_BY, 'CC0 Public Domain': 'CC0' }[l?.label];

// Batas waktu: server yang menggantung (pernah terjadi di CDN Sketchfab) tidak boleh membuat karyawan menunggu selamanya.
async function ambilData(url, opsi = {}, batas = 60e3) {
  const r = await fetch(url, { ...opsi, signal: AbortSignal.timeout(batas) });
  if (!r.ok) throw new Error(`${new URL(url).host} menjawab ${r.status} untuk ${new URL(url).pathname}`);
  return r;
}
const json = async (url, opsi) => (await ambilData(url, opsi)).json();

// Tulis lewat file sementara: unduhan yang putus tidak meninggalkan file setengah jadi yang dikira sudah ada.
// url boleh fungsi async: link Sketchfab kedaluwarsa, jadi tiap percobaan meminta link baru.
// Batas 20 menit: CDN Sketchfab ke PC kantor pernah hanya ~25 KB/dtk.
async function unduh(url, tujuan, opsi) {
  if (fs.existsSync(tujuan)) return tujuan;
  fs.mkdirSync(path.dirname(tujuan), { recursive: true });
  let isi;
  for (let coba = 1; ; coba++) {
    const u = typeof url === 'function' ? await url() : url;
    try { isi = Buffer.from(await (await ambilData(u, opsi, 20 * 60e3)).arrayBuffer()); break; }
    catch (e) { if (coba >= 3) throw new Error(`Unduhan gagal 3 kali (${new URL(u).host}): ${e.message}`); }
  }
  fs.writeFileSync(tujuan + '.sebagian', isi); fs.renameSync(tujuan + '.sebagian', tujuan);
  return tujuan;
}

// ---------- katalog (disimpan di gudang, diperbarui seminggu sekali) ----------
async function katalog(nama, url, olah) {
  const f = path.join(dirAset(), 'katalog', nama);
  if (!fs.existsSync(f) || Date.now() - fs.statSync(f).mtimeMs > SEMINGGU) {
    fs.mkdirSync(path.dirname(f), { recursive: true });
    fs.writeFileSync(f, Buffer.from(await (await ambilData(url)).arrayBuffer()));
  }
  return olah(fs.readFileSync(f, 'utf8'));
}
const katalogPH = (t) => katalog(`polyhaven-${t}.json`, `${PH()}/assets?t=${t}`, JSON.parse);
const katalogHF = (s) => katalog(`${s}.jsonl`, `${HF()}/datasets/${DATASET[s].repo}/resolve/main/metadata.jsonl`,
  (t) => t.split('\n').filter(Boolean).map((b) => JSON.parse(b)));

const kataDari = (q) => q.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
const skor = (kata, teks) => { const t = teks.toLowerCase(); return kata.filter((k) => t.includes(k)).length; };

export async function cari(q, { sumber = ['polyhaven', 'simready', 'gso', 'sketchfab'], jenis, n = 5 } = {}) {
  const kata = kataDari(q), hasil = [];
  if (!kata.length) throw new Error('Kata pencarian kosong.');
  const tambah = (h, teks) => { const s = skor(kata, teks); if (s) hasil.push({ ...h, skor: s }); };
  if (sumber.includes('polyhaven')) {
    const jenisPH = { model: ['models'], hdri: ['hdris'], tekstur: ['textures'] }[jenis] ?? ['models', 'hdris', 'textures'];
    for (const t of jenisPH) {
      const awal = { models: 'polyhaven', hdris: 'hdri', textures: 'tekstur' }[t];
      for (const [id, a] of Object.entries(await katalogPH(t)))
        tambah({ kode: `${awal}:${id}`, judul: a.name, info: (a.categories || []).join(', '), lisensi: 'CC0', gambar: `${PH_CDN()}/asset_img/thumbs/${id}.png?width=256&height=256` }, [id, a.name, ...(a.categories || []), ...(a.tags || [])].join(' '));
    }
  }
  if (!jenis || jenis === 'model') {
    for (const s of ['simready', 'gso'].filter((x) => sumber.includes(x))) {
      const d = DATASET[s];
      for (const m of await katalogHF(s))
        tambah({ kode: `${s}:${d.id(m)}`, judul: m.name || d.id(m), info: d.info(m), lisensi: CC_BY, gambar: `${HF()}/datasets/${d.repo}/resolve/main/${d.gambar(m)}` }, [d.id(m), m.name, m.category, m.brand, ...(m.source_categories || [])].join(' '));
    }
    if (sumber.includes('sketchfab')) {
      const j = await json(`${SF()}/v3/search?type=models&downloadable=true&count=24&q=${encodeURIComponent(q)}`);
      for (const m of j.results || []) {
        const lis = lisensiSF(m.license);
        if (lis) tambah({ kode: `sketchfab:${m.uid}`, judul: m.name, info: `${m.user?.displayName || m.user?.username} · ${m.faceCount ?? '?'} segitiga`, lisensi: lis, gambar: (m.thumbnails?.images || []).find((i) => i.width === 256)?.url }, `${m.name} ${(m.tags || []).map((t) => t.name).join(' ')} ${kata.join(' ')}`);
      }
    }
  }
  // n teratas per sumber, supaya Sketchfab tidak tertutup katalog lokal yang besar
  const per = {};
  for (const h of hasil.sort((a, b) => b.skor - a.skor)) { const s = h.kode.split(':')[0]; (per[s] ||= []).length < n && per[s].push(h); }
  return Object.values(per).flat();
}

// Lembar gambar mini bernomor, urut sama dengan daftar hasil: lihat bentuknya dulu sebelum ambil
// (nama saja menipu: "Scooter" di Sketchfab bisa skuter tendang, bukan motor matic).
export async function lembarCari(hasil, keluar) {
  const folder = path.join(dirAset(), 'katalog', 'gambar'), masuk = [], graf = [];
  fs.mkdirSync(folder, { recursive: true });
  for (const [i, h] of hasil.entries()) {
    const f = path.join(folder, h.kode.replace(/[^a-z0-9_-]+/gi, '_') + path.extname(new URL(h.gambar || 'http://x/a.png').pathname));
    let ada = false;
    if (h.gambar) try { await unduh(h.gambar, f); ada = true; } catch { /* gambar gagal: kotak abu-abu, nomor tetap urut */ }
    masuk.push(...(ada ? ['-i', f] : ['-f', 'lavfi', '-i', 'color=c=gray:s=256x256:d=1']));
    graf.push(`[${i}:v]scale=256:256:force_original_aspect_ratio=decrease,pad=256:256:(ow-iw)/2:(oh-ih)/2:color=0x2a2a2a,setsar=1,format=yuv420p,`
      + `drawtext=fontfile=${escFilter(FONT)}:text='${i + 1}':x=8:y=6:fontsize=30:fontcolor=white:box=1:boxcolor=black@0.6:boxborderw=6[p${i}]`);
  }
  const kolom = Math.min(5, hasil.length), baris = Math.ceil(hasil.length / kolom);
  graf.push(`${hasil.map((_, i) => `[p${i}]`).join('')}concat=n=${hasil.length}:v=1:a=0,tile=${kolom}x${baris}:color=0x2a2a2a[out]`);
  const r = spawnSync('ffmpeg', ['-v', 'error', '-y', ...masuk, '-filter_complex', graf.join(';'), '-map', '[out]', '-frames:v', '1', '-q:v', '3', keluar], { encoding: 'utf8' });
  if (r.status !== 0) throw new Error('ffmpeg gagal membuat lembar gambar: ' + r.stderr.trim());
  return keluar;
}

// ---------- ambil: unduh ke gudang + catat kreditnya ----------
const fileKredit = () => path.join(dirAset(), 'kredit.json');
export const bacaKredit = () => (fs.existsSync(fileKredit()) ? JSON.parse(fs.readFileSync(fileKredit(), 'utf8')) : {});
function catatKredit(p, k) { const s = bacaKredit(); s[p] = k; fs.writeFileSync(fileKredit(), JSON.stringify(s, null, 1)); }
const relatif = (f) => path.relative(dirAset(), f).split(path.sep).join('/');

export async function ambil(kode) {
  const [sumber, id] = [kode.slice(0, kode.indexOf(':')), kode.slice(kode.indexOf(':') + 1)];
  if (!id || /[\\/]|\.\./.test(id)) throw new Error(`Kode tidak sah: ${kode} (contoh: simready:kitchenware_kettle_a01)`);
  const G = dirAset();
  if (['polyhaven', 'hdri', 'tekstur'].includes(sumber)) {
    const [info, file] = await Promise.all([json(`${PH()}/info/${id}`), json(`${PH()}/files/${id}`)]);
    const kredit = { sumber: 'Poly Haven', judul: info.name, kreator: Object.keys(info.authors || {}).join(', '), lisensi: 'CC0', url: `https://polyhaven.com/a/${id}` };
    let hasil;
    if (sumber === 'polyhaven') {
      const g = file.gltf?.['1k']?.gltf ?? file.gltf?.['2k']?.gltf;
      if (!g) throw new Error(`${id} tidak punya file glTF di Poly Haven (mungkin bukan model).`);
      const folder = path.join(G, 'polyhaven', id);
      for (const [p, f] of Object.entries(g.include || {})) {
        if (path.isAbsolute(p) || p.split(/[\\/]/).includes('..')) throw new Error(`Path aneh dari Poly Haven: ${p}`);
        await unduh(f.url, path.join(folder, p));
      }
      hasil = await unduh(g.url, path.join(folder, `${id}.gltf`));
    } else if (sumber === 'hdri') {
      const h = file.hdri?.['2k']?.hdr;
      if (!h) throw new Error(`${id} bukan HDRI Poly Haven.`);
      hasil = await unduh(h.url, path.join(G, 'hdri', `${id}-2k.hdr`));
    } else {
      const peta = { warna: 'Diffuse', normal: 'nor_gl', kasar: 'Rough' }, folder = path.join(G, 'tekstur', id);
      for (const [nama, kunci] of Object.entries(peta)) {
        const f = file[kunci]?.['2k']?.jpg;
        if (!f) throw new Error(`${id} tidak punya peta ${kunci} 2k (mungkin bukan tekstur).`);
        await unduh(f.url, path.join(folder, `${nama}.jpg`));
      }
      hasil = folder;
    }
    catatKredit(relatif(hasil), kredit);
    return relatif(hasil);
  }
  if (DATASET[sumber]) {
    const d = DATASET[sumber], m = (await katalogHF(sumber)).find((x) => d.id(x) === id);
    if (!m) throw new Error(`${id} tidak ada di katalog ${sumber}. Cari dulu: node produksi/aset.mjs cari <kata> --sumber ${sumber}`);
    const hasil = await unduh(`${HF()}/datasets/${d.repo}/resolve/main/${d.file(m)}`, path.join(G, sumber, `${id}.glb`));
    catatKredit(relatif(hasil), { sumber: d.judul, judul: m.name || id, kreator: d.kreator, lisensi: CC_BY, url: d.sumber });
    return relatif(hasil);
  }
  if (sumber === 'sketchfab') {
    const m = await json(`${SF()}/v3/models/${id}`);
    const lisensi = lisensiSF(m.license);
    if (!lisensi) throw new Error(`Lisensi "${m.license?.label ?? m.license?.slug ?? '?'}" tidak boleh dipakai (kita butuh CC0 atau CC BY: kanal kita komersial dan model kadang diubah). Cari model lain.`);
    if (!fs.existsSync(fileKunci())) throw new Error(`Kunci Sketchfab belum ada di ${fileKunci()}.`);
    const kunci = fs.readFileSync(fileKunci(), 'utf8').trim();
    const link = () => json(`${SF()}/v3/models/${id}/download`, { headers: { Authorization: `Token ${kunci}` } });
    const dl = await link(), folder = path.join(G, 'sketchfab', id);
    // ambil yang lebih kecil: zip glTF sering setengah ukuran GLB (teksturnya JPEG)
    const pakaiGlb = dl.glb?.url && !(dl.gltf?.url && dl.gltf.size < dl.glb.size);
    let hasil;
    if (pakaiGlb) hasil = await unduh(async () => (await link()).glb.url, path.join(folder, `${id}.glb`));
    else if (dl.gltf?.url) {
      // arsip zip berisi scene.gltf + bin + tekstur; tar bawaan Windows bisa membuka zip
      const zip = await unduh(async () => (await link()).gltf.url, path.join(G, 'sketchfab', `${id}.zip`));
      fs.mkdirSync(folder, { recursive: true });
      // tar bawaan Windows (bsdtar) bisa membuka zip; tar Git Bash di PATH tidak, dan salah membaca D: sebagai host
      const tar = process.platform === 'win32' ? path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'tar.exe') : 'tar';
      const r = spawnSync(tar, ['-xf', zip, '-C', folder], { encoding: 'utf8' });
      if (r.status !== 0) throw new Error(`Gagal membuka arsip Sketchfab: ${r.stderr}`);
      fs.rmSync(zip);
      hasil = path.join(folder, 'scene.gltf');
      if (!fs.existsSync(hasil)) throw new Error(`Arsip Sketchfab ${id} tidak berisi scene.gltf.`);
    } else throw new Error(`Sketchfab tidak memberi link unduhan untuk ${id}.`);
    catatKredit(relatif(hasil), { sumber: 'Sketchfab', judul: m.name, kreator: m.user?.displayName || m.user?.username, lisensi, url: m.viewerUrl || `https://sketchfab.com/3d-models/${id}` });
    return relatif(hasil);
  }
  throw new Error(`Sumber tidak dikenal: ${sumber} (polyhaven, hdri, tekstur, simready, gso, sketchfab).`);
}

// ---------- kredit: aset apa saja yang dipakai adegan, untuk kredit.md dan halaman Credits situs ----------
export function kreditAdegan(folderAdegan) {
  const teks = fs.readdirSync(folderAdegan).filter((f) => /\.m?js$/.test(f)).map((f) => fs.readFileSync(path.join(folderAdegan, f), 'utf8')).join('\n');
  const semua = bacaKredit();
  // Jalur yang dirakit (muatModel('sketchfab/' + p)) tidak tertulis utuh: cari juga ID-nya sebagai kata utuh.
  // Lebih baik kelebihan kredit daripada aset CC BY terlewat; yang ketemu dari ID ditandai dariId.
  const adaId = (p) => new RegExp(`(?<![\\w-])${p.split('/')[1].replace(/(-2k)?\.(glb|hdr)$/, '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?!\\w)`).test(teks);
  return Object.entries(semua).filter(([p]) => teks.includes(p) || adaId(p)).map(([p, k]) => ({ path: p, ...k, ...(!teks.includes(p) && { dariId: true }) }));
}

// Kredit tayang di halaman Credits situs Unlayer (repo GitHub Pages terpisah), bukan di caption:
// keputusan Pak Ricko 15 Des 2026, sama seperti kitabedah.id/kredit.
export const dirSitus = () => process.env.UNLAYER_SITUS ?? path.join(os.homedir(), 'Documents', 'Coding', 'unlayer-id.github.io');
export const URL_KREDIT = 'https://unlayer-id.github.io/kredit.html';
export const fileKreditSitus = () => path.join(dirSitus(), 'kredit.json');
const episodeDari = (p) => { const m = /(?:^|[\\/])(?:UNL-|Episode )(\d{3,})(?=[\\/ ]|$)/i.exec(p); return m ? 'UNL-' + m[1] : ''; };

/** Tambahkan aset ke kredit.json situs (dengan episode pemakainya), lalu commit + push kalau ada perubahan. */
export function terbitKredit(daftar, episode) {
  const situs = dirSitus(), f = fileKreditSitus(), adaGit = fs.existsSync(path.join(situs, '.git'));
  if (!fs.existsSync(situs)) throw new Error(`Repo situs tidak ada: ${situs}`);
  const git = (...a) => { const r = spawnSync('git', ['-C', situs, ...a], { encoding: 'utf8' }); if (r.status) throw new Error(`git ${a[0]} di repo situs gagal: ${(r.stderr || r.stdout).trim()}`); };
  if (adaGit) git('pull', '--rebase', '--autostash', '-q');   // Kokom juga menulis produk.json di repo ini
  const lama = fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : '', isi = lama ? JSON.parse(lama) : { aset: [] };
  for (const k of daftar) {
    let a = isi.aset.find((x) => x.sumber === k.sumber && x.judul === k.judul && x.url === k.url);
    if (!a) isi.aset.push((a = { sumber: k.sumber, judul: k.judul, kreator: k.kreator, lisensi: k.lisensi, url: k.url, episode: [] }));
    if (!a.episode.includes(episode)) a.episode.push(episode);
  }
  const baru = JSON.stringify(isi, null, 1) + '\n';
  if (baru === lama) return false;
  fs.writeFileSync(f, baru);
  if (adaGit) { git('add', 'kredit.json'); git('commit', '-q', '-m', `Kredit aset 3D ${episode}`, '--', 'kredit.json'); git('push', '-q'); }
  return true;
}

export function tulisKredit(folderAdegan) {
  const episode = episodeDari(path.resolve(folderAdegan));
  if (!episode) throw new Error(`${folderAdegan} bukan folder episode (UNL-NNN atau "Episode NNN - ..."): kredit tidak tahu episodenya.`);
  const daftar = kreditAdegan(folderAdegan), terbit = terbitKredit(daftar, episode);
  const f = path.join(path.dirname(path.resolve(folderAdegan)), 'kredit.md');
  const isi = ['# Kredit aset 3D', '', `Dibuat \`produksi/aset.mjs kredit\`. Episode ${episode}; semua aset di bawah tercatat di ${URL_KREDIT} (tidak perlu di caption).`, '',
    ...daftar.map((k) => `- \`${k.path}\`: ${k.judul} karya ${k.kreator || '-'}, ${k.sumber}, ${k.lisensi}, ${k.url}`), ''].join('\n');
  fs.writeFileSync(f, isi);
  return { file: f, daftar, episode, terbit };
}

// ---------- CLI ----------
const BANTUAN = `Pakai:
  node produksi/aset.mjs cari <kata...> [--sumber polyhaven,simready,gso,sketchfab] [--jenis model|hdri|tekstur] [--n 5] [--gambar <jpg>]
      kata dalam bahasa Inggris (kettle, broom, brick, asphalt, night sky ...)
  node produksi/aset.mjs ambil <kode...>          kode dari hasil cari, mis. simready:kitchenware_kettle_a01 hdri:kloppenheim_07_puresky
  node produksi/aset.mjs kredit <folder-adegan>   tulis kredit.md di folder episode + terbitkan di halaman Credits situs
Gudang: ${dirAset()}`;

async function utama(argv) {
  const [perintah, ...sisa] = argv, opsi = {}, pos = [];
  for (let i = 0; i < sisa.length; i++) if (sisa[i].startsWith('--')) opsi[sisa[i].slice(2)] = sisa[++i]; else pos.push(sisa[i]);
  if (perintah === 'cari' && pos.length) {
    const hasil = await cari(pos.join(' '), { sumber: opsi.sumber?.split(','), jenis: opsi.jenis, n: Number(opsi.n) || 5 });
    if (!hasil.length) { console.log('Tidak ketemu. Coba kata bahasa Inggris lain.'); return; }
    hasil.forEach((h, i) => console.log(`${String(i + 1).padStart(2)}. ${h.kode.padEnd(42)} ${h.judul} | ${h.info} | ${h.lisensi}`));
    const lembar = await lembarCari(hasil, path.resolve(opsi.gambar ?? path.join(dirAset(), 'katalog', 'cari-terakhir.jpg')));
    console.log(`\nGambar mini bernomor: ${lembar}\nBuka gambarnya (Read) dan pilih dari bentuknya, bukan dari namanya.`);
  } else if (perintah === 'ambil' && pos.length) {
    for (const k of pos) {
      const p = await ambil(k);
      const pakai = k.startsWith('hdri:') ? `await pasangHdri(S, '${p}')` : k.startsWith('tekstur:') ? `await bahanTekstur('${p}', { ulang: [2, 2] })` : `await muatModel('${p}', { tinggi: 1 })`;
      console.log(`${k} -> ${p}\n  di adegan: ${pakai}   (import dari 'kit/aset.js')`);
    }
  } else if (perintah === 'kredit' && pos.length === 1) {
    const { file, daftar, episode, terbit } = tulisKredit(pos[0]);
    console.log(`${file}: ${daftar.length} aset ${episode}. Halaman Credits ${terbit ? 'diperbarui' : 'sudah lengkap'}: ${URL_KREDIT}`);
    const dirakit = daftar.filter((k) => k.dariId);
    if (dirakit.length) console.log(`PERINGATAN: ${dirakit.length} aset hanya ketemu ID-nya (jalurnya dirakit di kode). Sudah ikut dikreditkan; cek memang dipakai:\n  ${dirakit.map((k) => k.path).join('\n  ')}`);
  } else { console.log(BANTUAN); process.exit(perintah ? 2 : 0); }
}

if (import.meta.main)
  utama(process.argv.slice(2)).catch((e) => { console.error(e.message); process.exit(1); });
