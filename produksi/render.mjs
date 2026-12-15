#!/usr/bin/env node
// render.mjs: render satu folder adegan menjadi frame JPG (00000.jpg, 00001.jpg, ...) lewat Chrome headless.
// Server statis kecil di 127.0.0.1 (port acak) menyajikan /kit, /three (dari kantor-3d, satu-satunya salinan three),
// /adegan (folder adegan) dan /episode (folder induknya, untuk ../audio/timing.json). Chrome dikendalikan lewat
// pipa CDP (--remote-debugging-pipe) seperti browser.cjs Episode 001, jadi tidak ada port debug yang terbuka.
// Bisa dilanjutkan: frame yang sudah ada dilewati. render.json menjaga supaya frame dari pengaturan lain tidak tercampur.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawn } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirAset } from './aset.mjs';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const AKAR = { kit: path.join(DIR, 'kit'), three: path.resolve(DIR, '..', 'kantor-3d', 'node_modules', 'three') };
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.ttf': 'font/ttf',
  '.woff2': 'font/woff2', '.png': 'image/png', '.jpg': 'image/jpeg', '.csv': 'text/csv', '.wav': 'audio/wav', '.glb': 'model/gltf-binary',
  '.gltf': 'model/gltf+json', '.bin': 'application/octet-stream', '.hdr': 'application/octet-stream', '.webp': 'image/webp', '.jpeg': 'image/jpeg' };

const BANTUAN = `Pakai: node produksi/render.mjs <folder-adegan> [pilihan]
  --lebar N      lebar frame, kelipatan 9 (720 = pratinjau, 1080 = final). Tinggi = lebar x 16/9
  --sampel N     sampel per frame (pratinjau 6-8, final 16-24). Lebih banyak = lebih halus, lebih lambat
  --dari N --sampai N   rentang frame (inklusif), bawaan seluruh adegan
  --keluar DIR   folder frame, bawaan D:/Unlayer/render/<nama-episode>-<lebar> (sarannya D:/Unlayer/UNL-NNN/frames-<lebar>)
  --gpu auto|ya|tidak   auto = coba GPU, jatuh ke SwiftShader bila gagal
  --ulang        render ulang frame dalam rentang walau sudah ada
  --timpa        hapus semua frame lama di folder keluar lalu mulai baru
  --pratinjau    hanya jalankan server dan cetak alamat untuk dibuka di Chrome (penggeser + putar)`;

export function bacaArgumen(argv) {
  const a = { lebar: 720, sampel: 8, gpu: 'auto', ulang: false, timpa: false, pratinjau: false, kualitas: 0.95 };
  for (let i = 0; i < argv.length; i++) {
    const x = argv[i], nilai = () => argv[++i];
    if (x === '--lebar') a.lebar = Number(nilai());
    else if (x === '--sampel') a.sampel = Number(nilai());
    else if (x === '--dari') a.dari = Number(nilai());
    else if (x === '--sampai') a.sampai = Number(nilai());
    else if (x === '--keluar') a.keluar = nilai();
    else if (x === '--gpu') a.gpu = nilai();
    else if (x === '--ulang') a.ulang = true;
    else if (x === '--timpa') a.timpa = true;
    else if (x === '--pratinjau') a.pratinjau = true;
    else if (x === '--bantuan' || x === '-h') a.bantuan = true;
    else if (x.startsWith('--')) throw new Error(`Pilihan tidak dikenal: ${x}\n${BANTUAN}`);
    else a.adegan = x;
  }
  if (a.bantuan) return a;
  if (!a.adegan) throw new Error(BANTUAN);
  if (!Number.isInteger(a.lebar) || a.lebar <= 0 || a.lebar % 9) throw new Error('--lebar harus bilangan bulat kelipatan 9 (misalnya 720 atau 1080) supaya tinggi 16:9 juga bulat.');
  if (!Number.isInteger(a.sampel) || a.sampel < 1) throw new Error('--sampel harus bilangan bulat >= 1.');
  if (!['auto', 'ya', 'tidak'].includes(a.gpu)) throw new Error('--gpu harus auto, ya, atau tidak.');
  a.adegan = path.resolve(a.adegan);
  // folder adegan episode selalu bernama "scene": pakai nama folder episode supaya episode tidak saling menimpa
  const nama = path.basename(path.resolve(a.adegan)).toLowerCase() === 'scene' ? path.basename(path.dirname(path.resolve(a.adegan))) : path.basename(a.adegan);
  a.keluar = path.resolve(a.keluar || path.join('D:/Unlayer/render', `${nama}-${a.lebar}`));
  return a;
}

// Server statis hanya di 127.0.0.1. Setiap rute dikunci ke akarnya supaya ../ tidak bisa keluar folder.
export function mulaiServer(folderAdegan) {
  const akar = { ...AKAR, adegan: folderAdegan, episode: path.dirname(folderAdegan), aset: dirAset() };   // aset = gudang produksi/aset.mjs
  const server = http.createServer((req, res) => {
    const url = new URL(req.url, 'http://x');
    let [, rute, ...sisa] = decodeURIComponent(url.pathname).split('/');
    let file;
    if (!rute) file = path.join(AKAR.kit, 'halaman.html');
    else if (akar[rute]) {
      file = path.resolve(akar[rute], ...sisa);
      if (file !== akar[rute] && !file.startsWith(akar[rute] + path.sep)) file = null;
    }
    if (!file || !fs.existsSync(file) || !fs.statSync(file).isFile()) { res.writeHead(404); res.end('tidak ada'); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    fs.createReadStream(file).pipe(res);
  });
  return new Promise((ok, gagal) => {
    server.on('error', gagal);
    server.listen(0, '127.0.0.1', () => ok({ port: server.address().port, tutup: () => server.close() }));
  });
}

// Chrome headless lewat pipa CDP: pesan JSON dipisah \0 di fd 3 (tulis) dan fd 4 (baca).
export async function bukaChrome(pakaiGpu) {
  const exe = process.env.CHROME_BIN || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
  if (!fs.existsSync(exe)) throw new Error(`Chrome tidak ditemukan di ${exe}. Set env CHROME_BIN ke chrome.exe.`);
  // profil sementara di D: (C: hampir penuh), dihapus saat selesai
  const induk = fs.existsSync('D:/') ? 'D:/Unlayer/.chrome' : path.join(process.env.TEMP || '.', 'unlayer-chrome');
  fs.mkdirSync(induk, { recursive: true });
  const profil = fs.mkdtempSync(path.join(induk, 'profil-'));
  const args = ['--headless=new', '--disable-extensions', '--no-first-run', '--no-default-browser-check', '--disable-background-networking',
    '--disable-gpu-watchdog', '--mute-audio', '--hide-scrollbars', '--disable-background-timer-throttling', '--disable-renderer-backgrounding',
    '--remote-debugging-pipe', '--user-data-dir=' + profil,
    ...(pakaiGpu ? ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader']),
    'about:blank'];
  const chrome = spawn(exe, args, { windowsHide: true, stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'] });
  const tunggu = new Map();
  let nomor = 0, sisa = '', putus = null;
  const lepas = (e) => { putus = e; for (const j of tunggu.values()) { clearTimeout(j.timer); j.gagal(e); } tunggu.clear(); };
  chrome.on('error', lepas); chrome.on('exit', () => lepas(new Error('Chrome tertutup.')));
  chrome.stdio[3].on('error', lepas);
  chrome.stdio[4].setEncoding('utf8');
  chrome.stdio[4].on('data', (d) => {
    sisa += d;
    for (let akhir = sisa.indexOf('\0'); akhir >= 0; akhir = sisa.indexOf('\0')) {
      const pesan = JSON.parse(sisa.slice(0, akhir)); sisa = sisa.slice(akhir + 1);
      const j = tunggu.get(pesan.id); if (!j) continue;
      tunggu.delete(pesan.id); clearTimeout(j.timer);
      if (pesan.error) j.gagal(new Error(pesan.error.message)); else j.ok(pesan.result);
    }
  });
  const kirim = (method, params = {}, sessionId) => putus ? Promise.reject(putus) : new Promise((ok, gagal) => {
    const id = ++nomor, timer = setTimeout(() => { tunggu.delete(id); gagal(new Error('Waktu habis: ' + method)); }, 300000);
    tunggu.set(id, { ok, gagal, timer });
    chrome.stdio[3].write(JSON.stringify({ id, sessionId, method, params }) + '\0');
  });
  const tutup = () => { chrome.kill(); setTimeout(() => fs.rmSync(profil, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 }), 800); };
  try {
    const { targetInfos } = await kirim('Target.getTargets');
    const { sessionId } = await kirim('Target.attachToTarget', { targetId: targetInfos.find((t) => t.type === 'page').targetId, flatten: true });
    const evaluasi = async (expression) => {
      const r = await kirim('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }, sessionId);
      if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
      return r.result.value;
    };
    const buka = async (url) => {
      await kirim('Page.navigate', { url }, sessionId);
      const batas = Date.now() + 120000;
      while (Date.now() < batas) {
        const s = await evaluasi('({siap: !!window.ready, gagal: window.failure || null})').catch(() => ({}));
        if (s.gagal) throw new Error('Adegan gagal dimuat:\n' + s.gagal);
        if (s.siap) return evaluasi('window.info');
        await new Promise((r) => setTimeout(r, 100));
      }
      throw new Error('Adegan tidak selesai dimuat dalam 2 menit.');
    };
    return { evaluasi, buka, tutup };
  } catch (e) { tutup(); throw e; }
}

// Sidik adegan + kit: kalau kode berubah, frame lama tidak boleh dicampur dengan frame baru tanpa disengaja.
function sidik(folderAdegan) {
  const h = crypto.createHash('sha1');
  for (const d of [folderAdegan, AKAR.kit]) {
    for (const f of fs.readdirSync(d, { recursive: true }).filter((f) => /\.(js|mjs|json|html)$/.test(f)).sort()) h.update(f).update(fs.readFileSync(path.join(d, f)));
  }
  return h.digest('hex').slice(0, 16);
}

async function main() {
  const a = bacaArgumen(process.argv.slice(2));
  if (a.bantuan) { console.log(BANTUAN); return; }
  if (!fs.existsSync(path.join(a.adegan, 'adegan.js'))) throw new Error(`Tidak ada adegan.js di ${a.adegan}`);
  const srv = await mulaiServer(a.adegan);
  const alamat = `http://127.0.0.1:${srv.port}/?w=${a.lebar}&s=${a.sampel}`;
  if (a.pratinjau) {
    console.log(`Pratinjau jalan. Buka di Chrome:\n  ${alamat.replace(/s=\d+/, 's=2')}&ui=1\n  (tambah &aman=1 untuk melihat zona aman). Ctrl+C untuk berhenti.`);
    return;
  }
  let b, info, modeGpu = a.gpu !== 'tidak';
  try {
    try { b = await bukaChrome(modeGpu); info = await b.buka(alamat); }
    catch (e) {
      if (a.gpu !== 'auto') throw e;
      console.log(`GPU gagal (${e.message.split('\n')[0]}), pindah ke SwiftShader (lebih lambat).`);
      b?.tutup(); modeGpu = false; b = await bukaChrome(false); info = await b.buka(alamat);
    }
    console.log(`Adegan: ${info.judul || path.basename(a.adegan)} · ${info.frames} frame · ${info.fps} fps · ${a.lebar}x${a.lebar * 16 / 9} · ${a.sampel} sampel`);
    console.log(`Penggambar: ${info.gpu}`);
    const dari = Math.max(0, a.dari ?? 0), sampai = Math.min(info.frames - 1, a.sampai ?? info.frames - 1);
    fs.mkdirSync(a.keluar, { recursive: true });
    const manifesFile = path.join(a.keluar, 'render.json');
    const manifes = { lebar: a.lebar, sampel: a.sampel, fps: info.fps, frames: info.frames, adegan: a.adegan, sidik: sidik(a.adegan) };
    const jpg = () => fs.readdirSync(a.keluar).filter((f) => /^\d{5}\.jpg$/.test(f));
    if (a.timpa) for (const f of jpg()) fs.unlinkSync(path.join(a.keluar, f));
    else if (fs.existsSync(manifesFile) && jpg().length) {
      const lama = JSON.parse(fs.readFileSync(manifesFile, 'utf8'));
      if (lama.lebar !== manifes.lebar || lama.sampel !== manifes.sampel || lama.fps !== manifes.fps) throw new Error(`Folder ${a.keluar} berisi frame ${lama.lebar}px/${lama.sampel} sampel. Pakai folder lain atau --timpa.`);
      if (lama.sidik !== manifes.sidik && !a.ulang) throw new Error(`Adegan atau kit berubah sejak frame di ${a.keluar} dibuat. Pakai --timpa (mulai baru) atau --ulang dengan --dari/--sampai (render ulang rentang itu saja).`);
    }
    fs.writeFileSync(manifesFile, JSON.stringify(manifes, null, 1));
    const mulai = Date.now(); let jumlah = 0;
    for (let i = dari; i <= sampai; i++) {
      const tujuan = path.join(a.keluar, String(i).padStart(5, '0') + '.jpg');
      if (!a.ulang && fs.existsSync(tujuan)) continue;
      const b64 = await b.evaluasi(`(()=>{window.renderAt(${i});return document.querySelector('canvas').toDataURL('image/jpeg',${a.kualitas}).split(',')[1]})()`);
      fs.writeFileSync(tujuan + '.tmp', Buffer.from(b64, 'base64')); fs.renameSync(tujuan + '.tmp', tujuan);
      jumlah++;
      if (jumlah % 30 === 0 || i === sampai) {
        const fps = jumlah / ((Date.now() - mulai) / 1000);
        console.log(`frame ${i}/${sampai} · ${fps.toFixed(2)} frame/dtk · sisa ±${Math.ceil((sampai - i) / fps)} dtk`);
      }
    }
    const detik = (Date.now() - mulai) / 1000;
    console.log(`Selesai: ${jumlah} frame dalam ${detik.toFixed(1)} dtk (${jumlah ? (jumlah / detik).toFixed(2) : 0} frame/dtk, ${modeGpu ? 'GPU' : 'SwiftShader'}) -> ${a.keluar}`);
  } finally { b?.tutup(); srv.tutup(); }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main().catch((e) => { console.error(e.message); process.exitCode = 1; });
