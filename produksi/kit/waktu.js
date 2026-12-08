// WAKTU: semua gerak dihitung dari waktu t (detik) saja, tanpa jam dinding atau state antar-frame.
// Karena itu frame mana pun bisa dirender sendirian, dalam urutan apa pun, dan hasilnya selalu sama (frame-exact).
// Modul ini murni hitungan (tanpa three.js) supaya bisa diuji dengan `node --test`.
// Sebagian rumus diadaptasi dari stage.js Episode 001 (kode Pak Ricko lewat Google AI Studio).

export const FPS = 30;
export const frameKeDetik = (i, fps = FPS) => i / fps;
// +1e-6 supaya 0.1*30 = 2.9999999 tetap dibaca frame 3
export const detikKeFrame = (t, fps = FPS) => Math.floor(t * fps + 1e-6);

export const jepit = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const campur = (a, b, u) => a + (b - a) * u;
export const petakan = (x, a, b, c, d) => c + (d - c) * jepit((x - a) / (b - a));

// Kurva easing 0..1 -> 0..1. Default gaya Unlayer: `halus` (masuk-keluar kubik) untuk kamera dan bagian mesin,
// `keluar` untuk benda yang "mendarat", `keluarEkspo` untuk label yang muncul cepat lalu tenang.
export const kurva = {
  linier: (u) => u,
  masuk: (u) => u * u * u,
  keluar: (u) => 1 - Math.pow(1 - u, 3),
  halus: (u) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2),
  halusKuint: (u) => (u < 0.5 ? 16 * u ** 5 : 1 - Math.pow(-2 * u + 2, 5) / 2),
  sinus: (u) => -(Math.cos(Math.PI * u) - 1) / 2,
  keluarKuint: (u) => 1 - Math.pow(1 - u, 5),
  keluarEkspo: (u) => (u >= 1 ? 1 : 1 - Math.pow(2, -10 * u)),
  keluarBalik: (u, s = 1.2) => 1 + (s + 1) * Math.pow(u - 1, 3) + s * Math.pow(u - 1, 2),
};

// Kemajuan t di dalam jendela [a, b] sebagai 0..1, opsional diberi kurva: segmen(t, 2, 3.5, kurva.halus)
export const segmen = (t, a, b, k) => {
  const u = b > a ? jepit((t - a) / (b - a)) : t >= b ? 1 : 0;
  return k ? k(u) : u;
};

// Selubung tampil: naik di [masuk, masuk+naik], tahan, turun di [keluar-turun, keluar]. Untuk label dan efek.
export const selubung = (t, masuk, keluar, naik = 0.35, turun = 0.3) =>
  Math.min(segmen(t, masuk, masuk + naik, kurva.keluar), 1 - segmen(t, keluar - turun, keluar, kurva.masuk));

// Pegas teredam 0 -> 1 mulai t=0 (detik). frek dalam Hz, redam 0..1 (1 = tanpa lewat batas).
export const pegas = (t, frek = 2.2, redam = 0.55) => {
  if (t <= 0) return 0;
  const w = 2 * Math.PI * frek;
  if (redam >= 1) return 1 - Math.exp(-w * t) * (1 + w * t);
  const wd = w * Math.sqrt(1 - redam * redam);
  return 1 - Math.exp(-redam * w * t) * (Math.cos(wd * t) + ((redam * w) / wd) * Math.sin(wd * t));
};

// Trek keyframe: trek([[0, [0,2,8]], [3, [2,2,6], 'halus'], [6, 5]]) -> f(t). Nilai angka atau array.
// Kurva pada key membentuk gerak MENUJU key itu; benda berhenti di tiap key.
export const trek = (keys) => (t) => {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    if (t <= keys[i][0]) {
      const [t0, v0] = keys[i - 1], [t1, v1, e] = keys[i];
      const fn = typeof e === 'function' ? e : kurva[e || 'halus'];
      const u = fn((t - t0) / (t1 - t0));
      return Array.isArray(v0) ? v0.map((a, k) => a + (v1[k] - a) * u) : v0 + (v1 - v0) * u;
    }
  }
  return keys[keys.length - 1][1];
};

// Seperti trek, tetapi nilai mengalir MELEWATI key tengah tanpa berhenti (Hermite kubik dengan kemiringan
// Catmull-Rom), hanya pelan di key pertama dan terakhir. Dipakai untuk kamera: satu gerak panjang yang menerus.
export const jalur = (keys) => {
  const n = keys.length, arr = Array.isArray(keys[0][1]);
  const val = (i) => (arr ? keys[i][1] : [keys[i][1]]), dim = val(0).length;
  const m = keys.map((_, i) => (i === 0 || i === n - 1 ? new Array(dim).fill(0)
    : val(i).map((_, k) => (val(i + 1)[k] - val(i - 1)[k]) / (keys[i + 1][0] - keys[i - 1][0]))));
  return (t) => {
    if (t <= keys[0][0]) return keys[0][1];
    if (t >= keys[n - 1][0]) return keys[n - 1][1];
    let i = 1; while (keys[i][0] < t) i++;
    const t0 = keys[i - 1][0], h = keys[i][0] - t0, u = (t - t0) / h, u2 = u * u, u3 = u2 * u;
    const a = val(i - 1), b = val(i);
    const out = a.map((_, k) => (2 * u3 - 3 * u2 + 1) * a[k] + (u3 - 2 * u2 + u) * h * m[i - 1][k]
      + (-2 * u3 + 3 * u2) * b[k] + (u3 - u2) * h * m[i][k]);
    return arr ? out : out[0];
  };
};

// Acak berbenih (mulberry32): hasil sama di setiap render, jadi partikel tidak "berkedip" antar render ulang.
export const acak = (benih) => {
  let a = (typeof benih === 'string' ? [...benih].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619), 2166136261) : benih * 2654435761) >>> 0;
  const r = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  r.antara = (lo, hi) => lo + (hi - lo) * r();
  r.pilih = (arr) => arr[Math.floor(r() * arr.length)];
  return r;
};
// Hash stabil 0..1 dari sampai tiga angka (variasi per partikel tanpa menyimpan array)
export const hash = (x, y = 0, z = 0) => { const h = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453123; return h - Math.floor(h); };
// Derau nilai 1D halus (untuk goyangan kecil yang tetap deterministik)
export const derau = (x, benih = 0) => {
  const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f);
  return campur(hash(i, benih), hash(i + 1, benih), u) * 2 - 1;
};
export const halton = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };

// Ketukan narasi dari audio/timing.json (hasil suara.mjs). k('B03') -> { mulai, selesai, durasi }.
// `cadangan` = durasi perkiraan per id, dipakai sebelum suara final ada, supaya adegan tetap bisa dipratinjau.
export const ketukan = (timing, cadangan = {}) => {
  const peta = new Map();
  if (timing && Array.isArray(timing.ketukan)) {
    for (const b of timing.ketukan) peta.set(b.id, { mulai: b.mulai, selesai: b.selesai, durasi: b.selesai - b.mulai });
  } else {
    let t = 0;
    for (const [id, d] of Object.entries(cadangan)) { peta.set(id, { mulai: t, selesai: t + d, durasi: d }); t += d; }
  }
  const k = (id) => { const b = peta.get(id); if (!b) throw new Error(`Ketukan ${id} tidak ada di timing.json`); return b; };
  k.semua = peta;
  k.akhir = Math.max(0, ...[...peta.values()].map((b) => b.selesai));
  k.dariTiming = !!(timing && timing.ketukan);
  return k;
};
