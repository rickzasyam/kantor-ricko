#!/usr/bin/env node
// cek-adegan.mjs: periksa adegan SEBELUM render (sekitar setengah menit, tanpa menggambar frame).
// Mencari: narasi lebih panjang dari adegan, kamera meloncat, benda yang tampak 1-2 frame atau melompat atau
// membesar sesaat, label yang berkedip / muncul lagi / tidak pernah hilang. Jalankan setiap adegan.js berubah,
// termasuk setelah perbaikan kecil. Keluar dengan kode 1 kalau ada temuan tingkat "masalah".
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { mulaiServer, bukaChrome } from './render.mjs';

export function tulisLaporan(h) {
  const baris = [`Adegan: ${h.frames} frame (${h.durasi} dtk), ${h.benda} benda, ${h.label} label.`];
  if (!h.temuan.length) return [...baris, 'Bersih: tidak ada temuan.'].join('\n');
  const masalah = h.temuan.filter((t) => t.tingkat === 'masalah').length;
  baris.push(`${masalah} masalah, ${h.temuan.length - masalah} perlu dicek.`, '');
  for (const t of h.temuan) {
    const kapan = t.detik.length ? ` @ ${t.detik.join(', ')} dtk${t.jumlah > t.detik.length ? ` (+${t.jumlah - t.detik.length} lagi)` : ''}` : '';
    baris.push(`${t.tingkat === 'masalah' ? 'MASALAH' : 'cek    '}  [${t.jenis}] ${t.siapa}${kapan}`, `         ${t.pesan}`);
  }
  return baris.join('\n');
}

async function main() {
  const folder = process.argv[2];
  if (!folder) { console.log('Pakai: node produksi/cek-adegan.mjs <folder-adegan>   (folder berisi adegan.js, biasanya <episode>\\scene)'); process.exit(1); }
  const adegan = path.resolve(folder);
  if (!fs.existsSync(path.join(adegan, 'adegan.js'))) throw new Error(`Tidak ada adegan.js di ${adegan}`);
  const srv = await mulaiServer(adegan);
  let b;
  try {
    // lebar kecil + 1 sampel: halaman hanya perlu dimuat, frame tidak digambar
    try { b = await bukaChrome(true); await b.buka(`http://127.0.0.1:${srv.port}/?w=360&s=1`); }
    catch { b?.tutup(); b = await bukaChrome(false); await b.buka(`http://127.0.0.1:${srv.port}/?w=360&s=1`); }
    const h = await b.evaluasi('window.periksa()');
    console.log(tulisLaporan(h));
    if (h.temuan.some((t) => t.tingkat === 'masalah')) process.exitCode = 1;
  } finally { b?.tutup(); srv.tutup(); }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main().catch((e) => { console.error(e.message); process.exitCode = 1; });
