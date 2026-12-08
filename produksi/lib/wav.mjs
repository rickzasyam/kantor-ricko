// WAV PCM 16-bit mono: baca, tulis, buang sunyi di ujung. Cukup untuk keluaran TTS (24 kHz, mono, 16-bit).

// Buffer -> { sampleRate, sampel: Int16Array }. Tanpa header RIFF dianggap PCM mentah (audio/l16) dengan laju cadangan.
export function bacaWav(buf, lajuCadangan = 24000) {
  if (buf.length < 12 || buf.toString('ascii', 0, 4) !== 'RIFF' || buf.toString('ascii', 8, 12) !== 'WAVE') {
    return { sampleRate: lajuCadangan, sampel: keInt16(buf) };
  }
  let laju = lajuCadangan, kanal = 1, bit = 16, data = null;
  for (let p = 12; p + 8 <= buf.length;) {
    const id = buf.toString('ascii', p, p + 4), n = buf.readUInt32LE(p + 4);
    if (id === 'fmt ') {
      if (buf.readUInt16LE(p + 8) !== 1) throw new Error('WAV bukan PCM biasa');
      kanal = buf.readUInt16LE(p + 10); laju = buf.readUInt32LE(p + 12); bit = buf.readUInt16LE(p + 22);
    } else if (id === 'data') data = buf.subarray(p + 8, Math.min(buf.length, p + 8 + n));
    p += 8 + n + (n & 1);
  }
  if (!data) throw new Error('WAV tanpa potongan data');
  if (bit !== 16) throw new Error(`WAV ${bit}-bit belum didukung (hanya 16-bit)`);
  let s = keInt16(data);
  if (kanal > 1) s = s.filter((_, i) => i % kanal === 0);   // shortcut: ambil kanal kiri saja; TTS selalu mono
  return { sampleRate: laju, sampel: s };
}

const keInt16 = (b) => {
  const s = new Int16Array(b.length >> 1);
  for (let i = 0; i < s.length; i++) s[i] = b.readInt16LE(i * 2);
  return s;
};

export function tulisWav(sampel, sampleRate) {
  const b = Buffer.alloc(44 + sampel.length * 2);
  b.write('RIFF', 0, 'ascii'); b.writeUInt32LE(36 + sampel.length * 2, 4); b.write('WAVEfmt ', 8, 'ascii');
  b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(sampleRate, 24);
  b.writeUInt32LE(sampleRate * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34);
  b.write('data', 36, 'ascii'); b.writeUInt32LE(sampel.length * 2, 40);
  for (let i = 0; i < sampel.length; i++) b.writeInt16LE(sampel[i], 44 + i * 2);
  return b;
}

// Buang sunyi di awal dan akhir (di bawah ambang, relatif ke skala penuh), sisakan bantalan pendek supaya napas tidak terpotong.
export function potongSunyi(sampel, sampleRate, { ambang = 0.012, bantal = 0.04 } = {}) {
  const batas = ambang * 32768, pad = Math.round(bantal * sampleRate);
  let a = 0, z = sampel.length - 1;
  while (a < sampel.length && Math.abs(sampel[a]) < batas) a++;
  while (z > a && Math.abs(sampel[z]) < batas) z--;
  if (a >= sampel.length) return sampel.subarray(0, 0);
  return sampel.subarray(Math.max(0, a - pad), Math.min(sampel.length, z + 1 + pad));
}
