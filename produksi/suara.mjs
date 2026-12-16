#!/usr/bin/env node
// suara.mjs: beats.csv -> narasi Gemini TTS. Satu WAV per ketukan (audio/beats/B01.wav), narasi.wav gabungan,
// dan audio/timing.json berisi mulai/selesai tiap ketukan yang DIUKUR dari audio akhir (adegan & subtitle membacanya).
// Ketukan yang teks/arahan/suara/gaya/modelnya tidak berubah tidak diminta ulang (hemat kuota).
// Kunci: env GEMINI_API_KEY atau %USERPROFILE%\.kantor-ricko\gemini-key.txt. Kunci tidak pernah dicetak.
// Uji tanpa internet: env GEMINI_API_BASE=http://127.0.0.1:<port>/v1beta (server tiruan).
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { bacaCsv } from './lib/csv.mjs';
import { bacaWav, tulisWav, potongSunyi } from './lib/wav.mjs';

export const BAKU = {
  model: 'gemini-3.8-flash-tts',
  suara: 'Fenrir', // suara cowok resmi Unlayer (keputusan Pak Ricko 16 Des 2026); suara cewek resmi: Laomedeia
  gaya: 'Host edukasi santai berbahasa Indonesia: nada medium-cerah, antusias, ritme dinamis, bikin penasaran, bukan dokumenter berat atau iklan',
  base: 'https://generativelanguage.googleapis.com/v1beta',
  jeda: 0.3,     // diam di antara ketukan (detik)
  awal: 0.15,    // diam sebelum ketukan pertama
  ekor: 0.6,     // diam setelah ketukan terakhir
};

const BANTUAN = `Pakai: node produksi/suara.mjs <folder-episode | beats.csv> [pilihan]
  beats.csv dicari di <episode>/scene/beats.csv lalu <episode>/beats.csv. Kolom wajib: id, teks. Opsional: arahan.
  --keluar DIR   folder audio (bawaan <episode>/audio)
  --suara NAMA   suara Gemini (bawaan ${BAKU.suara} = cowok resmi; cewek resmi: Laomedeia)
  --gaya TEKS    gaya bicara untuk semua ketukan (arahan per ketukan ditambahkan di belakangnya)
  --model ID     model TTS (bawaan ${BAKU.model})
  --jeda DETIK   diam di antara ketukan (bawaan ${BAKU.jeda})
  --ulang        minta ulang semua ketukan walau tidak berubah`;

export const FILE_KUNCI = path.join(os.homedir(), '.kantor-ricko', 'gemini-key.txt');

export function bacaKunci(env = process.env, file = FILE_KUNCI) {
  const dariEnv = (env.GEMINI_API_KEY || '').trim();
  if (dariEnv) return dariEnv;
  if (fs.existsSync(file)) {
    const isi = fs.readFileSync(file, 'utf8').replace(/^﻿/, '').trim();
    if (isi) return isi;
  }
  throw new Error(`Kunci Gemini API belum ada.\n` +
    `  1. Buka https://aistudio.google.com/apikey lalu klik "Create API key".\n` +
    `  2. Simpan kuncinya (satu baris saja) di file: ${file}\n` +
    `Tanpa kunci, narasi tidak bisa dibuat. Video tetap bisa dirakit tanpa suara (lihat README produksi).`);
}

// Permintaan Interactions API untuk satu ketukan. Gaya bicara masuk ke speech_metadata, bukan ke teks,
// karena arahan panggung di dalam teks bisa ikut dibacakan.
export function buatPermintaan({ teks, arahan = '', gaya = BAKU.gaya, suara = BAKU.suara, model = BAKU.model, kunci, base = BAKU.base }) {
  const style = [gaya, arahan].map((s) => (s || '').trim()).filter(Boolean).join('. ');
  const isi = { type: 'text', text: teks };
  if (style) isi.annotations = [{ type: 'speech_metadata', style }];
  return {
    url: `${base.replace(/\/+$/, '')}/interactions`,
    init: {
      method: 'POST',
      headers: { 'x-goog-api-key': kunci, 'content-type': 'application/json' },
      body: JSON.stringify({ model, input: [{ type: 'user_input', content: [isi] }], response_format: { type: 'audio' },
        generation_config: { speech_config: [{ voice: suara }] } }),
    },
  };
}

// Jawaban -> Buffer audio (blok audio terakhir dari langkah model_output, base64).
export function ambilAudio(json) {
  const blok = (json?.steps || []).filter((s) => s.type === 'model_output').flatMap((s) => s.content || []).filter((c) => c.type === 'audio' && c.data);
  if (!blok.length) throw new Error('Jawaban Gemini tidak berisi audio' + (json?.error?.message ? `: ${json.error.message}` : '.'));
  return Buffer.from(blok.at(-1).data, 'base64');
}

const SEMENTARA = new Set([429, 500, 502, 503, 504]);
// pakai = penampung token terpakai (bidang usage jawaban Interactions API), untuk catatan biaya.
export async function mintaAudio(permintaan, { coba = 4, jedaUlang = 2000, log = () => {}, pakai } = {}) {
  for (let i = 1; ; i++) {
    let res, teks;
    try { res = await fetch(permintaan.url, permintaan.init); teks = await res.text(); }
    catch (e) { if (i >= coba) throw new Error(`Tidak bisa menghubungi Gemini: ${e.message}`); log(`  koneksi gagal, coba lagi (${i}/${coba})`); await tidur(jedaUlang * 2 ** (i - 1)); continue; }
    let json = null; try { json = JSON.parse(teks); } catch { /* bukan JSON: pakai teks mentah di pesan galat */ }
    if (res.ok) {
      const audio = ambilAudio(json);
      if (pakai) { pakai.permintaan++; pakai.masuk += Number(json?.usage?.total_input_tokens) || 0; pakai.keluar += Number(json?.usage?.total_output_tokens) || 0; }
      return audio;
    }
    const pesan = (json?.error?.message || teks || '').slice(0, 300);
    if (SEMENTARA.has(res.status) && i < coba) { log(`  Gemini sibuk (${res.status}), coba lagi (${i}/${coba})`); await tidur(jedaUlang * 2 ** (i - 1)); continue; }
    const saran = res.status === 400 || res.status === 403 ? ' Periksa isi gemini-key.txt dan nama model/suara.' : res.status === 429 ? ' Kuota habis; tunggu lalu jalankan lagi (ketukan yang sudah jadi tidak diulang).' : '';
    throw new Error(`Gemini menolak (${res.status}): ${pesan}${saran}`);
  }
}
const tidur = (ms) => new Promise((r) => setTimeout(r, ms));

export const sidikKetukan = (b, o) => crypto.createHash('sha1').update(JSON.stringify([b.teks, b.arahan || '', o.suara, o.gaya, o.model])).digest('hex').slice(0, 12);

// Gabungkan ketukan (sampel sudah dipotong sunyinya) menjadi satu narasi + catatan waktu terukur.
export function susunNarasi(ketukan, sampleRate, { jeda = BAKU.jeda, awal = BAKU.awal, ekor = BAKU.ekor } = {}) {
  const diam = (d) => Math.round(d * sampleRate);
  const total = diam(awal) + ketukan.reduce((n, b) => n + b.sampel.length, 0) + diam(jeda) * Math.max(0, ketukan.length - 1) + diam(ekor);
  const out = new Int16Array(total), catatan = [];
  let p = diam(awal);
  ketukan.forEach((b, i) => {
    out.set(b.sampel, p);
    catatan.push({ id: b.id, mulai: bulat(p / sampleRate), selesai: bulat((p + b.sampel.length) / sampleRate) });
    p += b.sampel.length + (i < ketukan.length - 1 ? diam(jeda) : 0);
  });
  return { sampel: out, durasi: bulat(total / sampleRate), catatan };
}
const bulat = (x) => Math.round(x * 1000) / 1000;

export function bacaBeats(csvPath) {
  const baris = bacaCsv(fs.readFileSync(csvPath, 'utf8'));
  const id = new Set();
  baris.forEach((b, i) => {
    if (!b.id || !b.teks) throw new Error(`${path.basename(csvPath)} baris ${i + 2}: kolom id dan teks wajib diisi.`);
    if (id.has(b.id)) throw new Error(`${path.basename(csvPath)}: id ${b.id} dipakai dua kali.`);
    id.add(b.id);
  });
  if (!baris.length) throw new Error(`${csvPath} kosong.`);
  return baris;
}

export function cariBeats(masukan) {
  if (/\.csv$/i.test(masukan)) {
    const dir = path.dirname(path.resolve(masukan));
    return { csv: masukan, keluar: path.basename(dir).toLowerCase() === 'scene' ? path.join(dir, '..', 'audio') : path.join(dir, 'audio') };
  }
  for (const c of [path.join(masukan, 'scene', 'beats.csv'), path.join(masukan, 'beats.csv')]) if (fs.existsSync(c)) return { csv: c, keluar: path.join(masukan, 'audio') };
  throw new Error(`beats.csv tidak ditemukan di ${masukan}\\scene\\ atau ${masukan}\\`);
}

export async function jalankan({ csv, keluar, suara = BAKU.suara, gaya = BAKU.gaya, model = BAKU.model, jeda = BAKU.jeda, ulang = false,
  kunci, base = process.env.GEMINI_API_BASE || BAKU.base, jedaUlang, log = console.log, pakai }) {
  const beats = bacaBeats(csv);
  const dirBeat = path.join(keluar, 'beats');
  const fileTiming = path.join(keluar, 'timing.json');
  const lama = new Map();
  try { for (const b of JSON.parse(fs.readFileSync(fileTiming, 'utf8')).ketukan || []) lama.set(b.id, b.hash); } catch { /* belum ada */ }
  const opsi = { suara, gaya, model };
  const baru = (b) => ulang || lama.get(b.id) !== sidikKetukan(b, opsi) || !fs.existsSync(path.join(dirBeat, `${b.id}.wav`));
  // kunci hanya perlu kalau ada ketukan yang harus diminta; diperiksa sebelum menulis apa pun
  if (beats.some(baru)) kunci ??= bacaKunci();
  fs.mkdirSync(dirBeat, { recursive: true });
  const hasil = [];
  let laju = null;
  for (const b of beats) {
    const hash = sidikKetukan(b, opsi), file = path.join(dirBeat, `${b.id}.wav`);
    if (!baru(b)) log(`${b.id} · sama seperti sebelumnya, dipakai ulang`);
    else {
      const t0 = Date.now();
      const audio = await mintaAudio(buatPermintaan({ teks: b.teks, arahan: b.arahan, gaya, suara, model, kunci, base }), { jedaUlang, log, pakai });
      const w = bacaWav(audio);
      fs.writeFileSync(file, tulisWav(w.sampel, w.sampleRate));
      log(`${b.id} · dibuat (${(w.sampel.length / w.sampleRate).toFixed(1)} dtk audio, ${((Date.now() - t0) / 1000).toFixed(1)} dtk tunggu)`);
    }
    const w = bacaWav(fs.readFileSync(file));
    if (laju && w.sampleRate !== laju) throw new Error(`${b.id}: laju sampel ${w.sampleRate} berbeda dari ketukan lain (${laju}). Jalankan dengan --ulang.`);
    laju = w.sampleRate;
    const sampel = potongSunyi(w.sampel, laju);
    if (!sampel.length) throw new Error(`${b.id}: audio dari Gemini kosong/sunyi.`);
    hasil.push({ ...b, hash, sampel });
  }
  const n = susunNarasi(hasil, laju, { jeda });
  fs.writeFileSync(path.join(keluar, 'narasi.wav'), tulisWav(n.sampel, laju));
  const timing = {
    versi: 1, sampleRate: laju, durasi: n.durasi, jeda, model, suara, gaya,
    ketukan: hasil.map((b, i) => ({ id: b.id, teks: b.teks, arahan: b.arahan || '', ...n.catatan[i], durasi: bulat(n.catatan[i].selesai - n.catatan[i].mulai), file: `beats/${b.id}.wav`, hash: b.hash })),
  };
  fs.writeFileSync(fileTiming, JSON.stringify(timing, null, 1) + '\n');
  log(`Selesai: ${hasil.length} ketukan, narasi ${n.durasi.toFixed(2)} dtk -> ${keluar}`);
  return timing;
}

// Token yang terpakai masuk ke tabel biaya Task Control (tab Expenses), juga kalau proses gagal di tengah jalan.
// Gagal mencatat tidak menggagalkan narasi.
async function catatPakai(csv, model, pakai) {
  try {
    const S = await import(new URL('../kantor-3d/studio.mjs', import.meta.url).href);
    const db = S.buka();
    try {
      S.catatBiaya(db, { layanan: 'gemini', model, episode: S.episodeDariPath(db, path.resolve(csv)), tokenMasuk: pakai.masuk, tokenKeluar: pakai.keluar,
        keterangan: `Narasi TTS, ${pakai.permintaan} permintaan` });
    } finally { db.close(); }
    console.log(`Biaya dicatat: ${(pakai.masuk + pakai.keluar).toLocaleString('id-ID')} token Gemini (lihat: node tools/unlayer.mjs biaya).`);
  } catch (e) { console.error(`Peringatan: pemakaian token tidak tercatat di Task Control: ${e.message}`); }
}

function bacaArgumen(argv) {
  const a = {};
  for (let i = 0; i < argv.length; i++) {
    const x = argv[i], nilai = () => argv[++i];
    if (x === '--keluar') a.keluar = nilai();
    else if (x === '--suara') a.suara = nilai();
    else if (x === '--gaya') a.gaya = nilai();
    else if (x === '--model') a.model = nilai();
    else if (x === '--jeda') a.jeda = Number(nilai());
    else if (x === '--ulang') a.ulang = true;
    else if (x === '--bantuan' || x === '-h' || x === '--help') a.bantuan = true;
    else if (!a.masukan) a.masukan = x;
    else throw new Error(`Pilihan tidak dikenal: ${x}`);
  }
  return a;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const a = bacaArgumen(process.argv.slice(2));
    if (a.bantuan || !a.masukan) { console.log(BANTUAN); process.exit(a.bantuan ? 0 : 1); }
    const { csv, keluar } = cariBeats(a.masukan);
    const pakai = { permintaan: 0, masuk: 0, keluar: 0 };
    try { await jalankan({ ...a, csv, keluar: a.keluar || keluar, pakai }); }
    finally { if (pakai.permintaan) await catatPakai(csv, a.model || BAKU.model, pakai); }
  } catch (e) { console.error(`GAGAL: ${e.message}`); process.exit(1); }
}
