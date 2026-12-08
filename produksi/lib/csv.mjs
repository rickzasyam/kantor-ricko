// Pembaca CSV kecil (RFC 4180): BOM, tanda kutip, koma dan baris baru di dalam kutip, "" = kutip.
// Hasil: array objek per baris, kunci = nama kolom di header (kolom tak dikenal ikut, tidak mengganggu).
export function bacaCsv(teks) {
  teks = String(teks).replace(/^﻿/, '');
  const baris = [];
  let sel = '', kolom = [], kutip = false;
  for (let i = 0; i < teks.length; i++) {
    const c = teks[i];
    if (kutip) {
      if (c === '"' && teks[i + 1] === '"') { sel += '"'; i++; }
      else if (c === '"') kutip = false;
      else sel += c;
    } else if (c === '"') kutip = true;
    else if (c === ',') { kolom.push(sel); sel = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && teks[i + 1] === '\n') i++;
      kolom.push(sel); baris.push(kolom); kolom = []; sel = '';
    } else sel += c;
  }
  if (kutip) throw new Error('CSV rusak: ada tanda kutip yang tidak ditutup.');
  if (sel !== '' || kolom.length) { kolom.push(sel); baris.push(kolom); }
  const isi = baris.filter((b) => b.some((s) => s.trim() !== ''));
  if (!isi.length) return [];
  const kepala = isi[0].map((h) => h.trim().toLowerCase());
  return isi.slice(1).map((b) => Object.fromEntries(kepala.map((h, i) => [h, (b[i] ?? '').trim()])));
}
