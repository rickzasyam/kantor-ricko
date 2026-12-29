#!/usr/bin/env node
// sfx.mjs: pencarian bank Foley SFX CC0 (D:\Unlayer\aset\sfx) dan penyusunan trek sfx.wav tersinkron waktu.
// Dipakai Ujang agar SFX episode memakai rekaman Foley asli berlisensi CC0 sebelum jatuh ke sintesis FFmpeg.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { dirAset } from './aset.mjs';

export function dirSfx() {
  return path.resolve(process.env.UNLAYER_SFX || path.join(dirAset(), 'sfx'));
}

export function bacaKatalog(dir = dirSfx()) {
  const f = path.join(dir, 'katalog.json');
  if (!fs.existsSync(f)) return { jumlah: 0, berkas: [] };
  return JSON.parse(fs.readFileSync(f, 'utf8'));
}

export function cariSfx(kata = '', dir = dirSfx()) {
  const kat = bacaKatalog(dir);
  const token = String(kata).toLowerCase().trim().split(/\s+/).filter(Boolean);
  if (!token.length) return kat.berkas;
  return kat.berkas.filter((b) => {
    const teks = `${b.file} ${b.nama || ''} ${b.kategori || ''} ${b.judul || ''}`.toLowerCase();
    return token.every((tk) => teks.includes(tk));
  });
}

/**
 * Bangun argumen FFmpeg untuk menyusun daftar isyarat SFX (cues) menjadi satu file WAV 48 kHz stereo.
 * Tiap item: { file, detik, volumeDb?, potong?, mulaiSumber? }
 */
export function bangunGrafSfx(cues, durasi, dirDasar = dirSfx()) {
  if (!Array.isArray(cues) || !cues.length) throw new Error('Daftar isyarat SFX (cues) tidak boleh kosong.');
  if (!Number.isFinite(durasi) || durasi <= 0) throw new Error('--durasi harus angka > 0 (detik).');

  const masuk = [];
  const rantai = [];
  const label = [];

  cues.forEach((c, idx) => {
    if (!c.file) throw new Error(`Isyarat SFX #${idx + 1} tidak memiliki bidang "file".`);
    const detik = Number(c.detik ?? 0);
    if (!Number.isFinite(detik) || detik < 0) throw new Error(`Isyarat SFX #${idx + 1}: detik harus >= 0.`);
    const filePath = path.isAbsolute(c.file) ? c.file : path.join(dirDasar, c.file);
    masuk.push('-i', filePath);

    const filter = ['aresample=48000', 'aformat=sample_fmts=fltp:channel_layouts=stereo'];
    if (c.mulaiSumber !== undefined || c.potong !== undefined) {
      const s0 = Math.max(0, Number(c.mulaiSumber ?? 0));
      const trim = c.potong !== undefined ? `atrim=start=${s0}:duration=${Math.max(0.05, Number(c.potong))}` : `atrim=start=${s0}`;
      filter.push(trim, 'asetpts=PTS-STARTPTS');
    }
    if (c.volumeDb !== undefined && Number.isFinite(Number(c.volumeDb))) {
      filter.push(`volume=${Number(c.volumeDb)}dB`);
    }
    const tundaMs = Math.round(detik * 1000);
    if (tundaMs > 0) filter.push(`adelay=${tundaMs}|${tundaMs}`);
    const outTag = `[s${idx}]`;
    rantai.push(`[${idx}:a]${filter.join(',')}${outTag}`);
    label.push(outTag);
  });

  // hening sepanjang durasi, bukan `apad` tak berujung: apad+atrim bisa berputar terus di ffmpeg 9 (masukan .ogg)
  rantai.push(`anullsrc=r=48000:cl=stereo:d=${durasi}[hening]`);
  rantai.push(`${label.join('')}[hening]amix=inputs=${label.length + 1}:normalize=0:duration=longest,atrim=0:${durasi}[aout]`);
  return { masuk, graf: rantai.join(';') };
}

const BANTUAN = `Pakai: node produksi/sfx.mjs <perintah>
  daftar                                      ringkasan kategori bank Foley CC0
  cari <kata> [--batas 25]                    cari berkas Foley CC0 di D:\\Unlayer\\aset\\sfx
  susun <cues.json> --keluar <sfx.wav> --durasi N   rakit trek SFX 48 kHz stereo dari daftar JSON`;

function main() {
  const [cmd, ...rest] = process.argv.slice(2);
  if (!cmd || cmd === '--bantuan' || cmd === '-h') { console.log(BANTUAN); return; }

  if (cmd === 'daftar') {
    const kat = bacaKatalog();
    if (!kat.berkas.length) { console.log(`Bank SFX kosong di ${dirSfx()}.`); return; }
    const hit = {};
    for (const b of kat.berkas) hit[b.kategori] = (hit[b.kategori] || 0) + 1;
    console.log(`Bank Foley SFX CC0 (${dirSfx()}): ${kat.berkas.length} berkas`);
    for (const [k, n] of Object.entries(hit)) console.log(`  - ${k}: ${n} berkas`);
    return;
  }

  if (cmd === 'cari') {
    let batas = 25;
    const kata = [];
    for (let i = 0; i < rest.length; i++) {
      if (rest[i] === '--batas') batas = Number(rest[++i]) || 25;
      else kata.push(rest[i]);
    }
    const hasil = cariSfx(kata.join(' '));
    console.log(`Ditemukan ${hasil.length} berkas CC0${hasil.length > batas ? ` (menampilkan ${batas} teratas)` : ''}:`);
    for (const b of hasil.slice(0, batas)) {
      console.log(`  ${b.file}  [${b.lisensi} · ${b.sumber}]`);
    }
    return;
  }

  if (cmd === 'susun') {
    const specFile = rest[0];
    let keluar = '', durasi = 0;
    for (let i = 1; i < rest.length; i++) {
      if (rest[i] === '--keluar') keluar = rest[++i];
      else if (rest[i] === '--durasi') durasi = Number(rest[++i]);
    }
    if (!specFile || !keluar || !durasi) throw new Error(BANTUAN);
    const cues = JSON.parse(fs.readFileSync(specFile, 'utf8'));
    const { masuk, graf } = bangunGrafSfx(cues, durasi);
    fs.mkdirSync(path.dirname(path.resolve(keluar)), { recursive: true });
    const args = ['-y', ...masuk, '-filter_complex', graf, '-map', '[aout]', '-ac', '2', '-ar', '48000', '-c:a', 'pcm_s16le', keluar];
    const r = spawnSync('ffmpeg', args, { stdio: 'inherit', timeout: 120000 });
    if (r.error?.code === 'ETIMEDOUT') throw new Error(`ffmpeg lebih dari 2 menit menyusun SFX, dihentikan. Berkas ${keluar} tidak lengkap, jangan dipakai.`);
    if (r.status !== 0) throw new Error(`ffmpeg gagal menyusun SFX (kode ${r.status}).`);
    console.log(`Trek SFX tersusun (${cues.length} isyarat, ${durasi} dtk) -> ${keluar}`);
    return;
  }

  throw new Error(`Perintah tidak dikenal: ${cmd}\n${BANTUAN}`);
}

if (import.meta.main) {
  try { main(); } catch (e) { console.error(e.message); process.exitCode = 1; }
}
