#!/usr/bin/env node
// subtitle.mjs: audio/timing.json -> narasi.srt (untuk unggah/terjemahan) + narasi.ass (dibakar ke video oleh rakit.mjs).
// Tiap ketukan dipecah jadi potongan beberapa kata (maks 2 baris), waktunya dibagi sebanding jumlah huruf
// di dalam rentang ketukan yang terukur. Letak: di pita subtitle zona aman (66%-78% tinggi layar).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const GAYA = {
  maksKata: 7, maksKar: 38, maksBaris: 22,   // potongan pendek supaya terbaca sekilas di layar ponsel
  ukuran: 96, font: 'Inter Unlayer', margin: 80,   // ukuran libass = tinggi ascent+descent; Inter 96 ~ huruf 1,4x label 46 px
  marginBawah: Math.round(1920 * 0.235),     // dasar teks di 76,5% tinggi: di atas zona bawah 22% (tombol aplikasi)
};

// Teks narasi -> daftar potongan [{ teks, baris: [..] }]. Tag TTS seperti <short pause> dibuang.
export function potongKalimat(teks, g = GAYA) {
  const kata = teks.replace(/<[^>]*>/g, ' ').replace(/[{}\\]/g, '').split(/\s+/).filter(Boolean);
  // frasa = potongan sampai tanda baca (jeda bicara = ganti subtitle); frasa yang terlalu pendek digabung ke berikutnya
  const frasa = [];
  let kini = [];
  for (const k of kata) {
    kini.push(k);
    if (/[.,;:?!]$/.test(k) && kini.join(' ').length >= 12) { frasa.push(kini); kini = []; }
  }
  if (kini.length) frasa.push(kini);
  // frasa panjang dibagi rata (bukan rakus), supaya tidak ada sisa satu-dua kata yatim di potongan terakhir
  return frasa.flatMap((f) => bagiRata(f, Math.max(Math.ceil(f.join(' ').length / g.maksKar), Math.ceil(f.length / g.maksKata))))
    .map((ks) => ({ teks: ks.join(' '), baris: bagiBaris(ks, g.maksBaris) }));
}

function bagiRata(kata, n) {
  if (n <= 1) return [kata];
  const total = kata.join(' ').length, hasil = [];
  let kini = [], dipakai = 0;
  kata.forEach((k, i) => {
    kini.push(k);
    const panjang = kini.join(' ').length, sisaPotong = n - hasil.length - 1;
    if (sisaPotong > 0 && kata.length - i - 1 >= sisaPotong && dipakai + panjang >= (total * (hasil.length + 1)) / n - k.length / 2) {
      hasil.push(kini); dipakai += panjang + 1; kini = [];
    }
  });
  if (kini.length) hasil.push(kini);
  return hasil;
}

// Satu atau dua baris; kalau dua, titik potong dipilih supaya panjang kedua baris paling seimbang.
function bagiBaris(kata, maks) {
  const utuh = kata.join(' ');
  if (utuh.length <= maks || kata.length < 2) return [utuh];
  let terbaik = 1, selisih = Infinity;
  for (let i = 1; i < kata.length; i++) {
    const d = Math.abs(kata.slice(0, i).join(' ').length - kata.slice(i).join(' ').length);
    if (d < selisih) { selisih = d; terbaik = i; }
  }
  return [kata.slice(0, terbaik).join(' '), kata.slice(terbaik).join(' ')];
}

// timing.json -> cue [{ mulai, selesai, baris }]: berurutan tanpa celah di dalam satu ketukan.
export function buatCue(timing, g = GAYA) {
  const cue = [];
  for (const b of timing.ketukan || []) {
    const potong = potongKalimat(b.teks || '', g);
    const bobot = potong.map((p) => p.teks.length + 4), total = bobot.reduce((a, x) => a + x, 0);
    let t = b.mulai;
    potong.forEach((p, i) => {
      const akhir = i === potong.length - 1 ? b.selesai : t + ((b.selesai - b.mulai) * bobot[i]) / total;
      cue.push({ mulai: t, selesai: akhir, baris: p.baris });
      t = akhir;
    });
  }
  return cue;
}

const jam = (d, pemisah, desimal) => {
  const satuan = desimal === 3 ? 1000 : 100, n = Math.round(d * satuan);
  const h = Math.floor(n / (3600 * satuan)), m = Math.floor(n / (60 * satuan)) % 60, s = Math.floor(n / satuan) % 60, f = n % satuan;
  const dua = (x) => String(x).padStart(2, '0');
  return `${desimal === 3 ? dua(h) : h}:${dua(m)}:${dua(s)}${pemisah}${String(f).padStart(desimal, '0')}`;
};

export const keSrt = (cue) => cue.map((c, i) => `${i + 1}\n${jam(c.mulai, ',', 3)} --> ${jam(c.selesai, ',', 3)}\n${c.baris.join('\n')}\n`).join('\n');

export function keAss(cue, g = GAYA) {
  return `[Script Info]
; dibuat produksi/subtitle.mjs
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 2
ScaledBorderAndShadow: yes
YCbCr Matrix: TV.709

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Narasi,${g.font},${g.ukuran},&H00FFFFFF,&H00FFFFFF,&H00141210,&H66000000,-1,0,0,0,100,100,0,0,1,4.5,2,2,${g.margin},${g.margin},${g.marginBawah},1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
${cue.map((c) => `Dialogue: 0,${jam(c.mulai, '.', 2)},${jam(c.selesai, '.', 2)},Narasi,,0,0,0,,${c.baris.join('\\N')}`).join('\n')}
`;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const argv = process.argv.slice(2);
  const i = argv.indexOf('--keluar');
  const keluarArg = i >= 0 ? argv.splice(i, 2)[1] : null;
  const masukan = argv[0];
  if (!masukan) { console.log('Pakai: node produksi/subtitle.mjs <folder-audio | timing.json> [--keluar DIR]\n  Menulis narasi.srt dan narasi.ass di folder yang sama dengan timing.json.'); process.exit(1); }
  const file = masukan.endsWith('.json') ? masukan : path.join(masukan, 'timing.json');
  if (!fs.existsSync(file)) { console.error(`GAGAL: ${file} tidak ada. Jalankan suara.mjs dulu.`); process.exit(1); }
  const cue = buatCue(JSON.parse(fs.readFileSync(file, 'utf8')));
  const keluar = keluarArg || path.dirname(file);
  fs.mkdirSync(keluar, { recursive: true });
  fs.writeFileSync(path.join(keluar, 'narasi.srt'), '\uFEFF' + keSrt(cue));
  fs.writeFileSync(path.join(keluar, 'narasi.ass'), '\uFEFF' + keAss(cue));
  console.log(`Selesai: ${cue.length} potongan subtitle -> ${path.join(keluar, 'narasi.srt')} dan narasi.ass`);
}
