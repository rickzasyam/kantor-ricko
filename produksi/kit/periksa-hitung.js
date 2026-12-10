// Hitungan pemeriksa adegan, murni (tanpa three.js) supaya bisa diuji di Node.
// Masukan: rekaman per frame dari periksa.js. Keluaran: temuan [{ tingkat, jenis, siapa, pesan, detik }].
// tingkat 'masalah' = hampir pasti salah; 'cek' = bisa disengaja (potong keras, partikel), lihat frame-nya.

const MAKS_DETIK = 4;   // per temuan, cukup beberapa contoh detik

export function analisis({ frames, fps, durasiNarasi, kamera, benda, label }) {
  const temuan = [], dtk = (f) => +(f / fps).toFixed(2);
  const tambah = (tingkat, jenis, siapa, pesan, fs) => temuan.push({ tingkat, jenis, siapa, pesan, detik: fs.slice(0, MAKS_DETIK).map(dtk), jumlah: fs.length });

  if (durasiNarasi && durasiNarasi > frames / fps + 0.01)
    tambah('masalah', 'durasi', 'adegan', `Narasi ${durasiNarasi.toFixed(2)} dtk lebih panjang dari adegan ${(frames / fps).toFixed(2)} dtk: ekor narasi terpotong. Samakan durasi di adegan.js.`, []);

  // Kamera: langkah per frame yang jauh lebih besar dari langkah di sekitarnya = loncatan (atau potong keras).
  const lompat = loncatan(langkah(kamera, frames), 6, 1e-4);
  if (lompat.length) tambah('cek', 'kamera', 'kamera', 'Kamera meloncat dalam satu frame. Wajar kalau ini potong keras antar shot; kalau tidak, ada key kamera yang salah.', lompat);

  for (const b of benda) {
    const runs = rentang(b.tampak);
    const kedip = runs.filter(([a, z]) => z - a + 1 <= 2 && a > 0 && z < frames - 1).map(([a]) => a);
    if (kedip.length) tambah('masalah', 'kedip', b.nama, 'Benda tampak hanya 1-2 frame lalu hilang (muncul sesaat).', kedip);
    if (!runs.length) continue;
    const st = langkah(b.pos, frames).map((d, f) => (b.tampak[f] && b.tampak[f - 1] ? d : 0));
    const lp = loncatan(st, 8, 0.02);
    if (lp.length) tambah('cek', 'loncat', b.nama, 'Benda melompat dalam satu frame (gerak tidak mulus). Wajar untuk partikel yang mengulang; selain itu periksa key-nya.', lp);
    const besar = [];
    for (let f = 2; f < frames - 2; f++) {
      if (!b.tampak[f]) continue;
      const sekitar = Math.max(b.skala[f - 2], b.skala[f + 2]);
      if (b.skala[f] > 1.3 * sekitar && b.skala[f] >= b.skala[f - 1] && b.skala[f] >= b.skala[f + 1] && sekitar > 0) besar.push(f);
    }
    if (besar.length) tambah('cek', 'membesar', b.nama, 'Ukuran benda memuncak sesaat (1-2 frame). Lihat frame puncaknya: kilatan atau pop bisa menembus wadahnya.', besar);
  }

  for (const l of label) {
    const runs = rentang(l.tampak);
    const kedip = runs.filter(([a, z]) => z - a + 1 <= 3).map(([a]) => a);
    if (kedip.length) tambah('masalah', 'label', l.teks, 'Label hanya tampak 1-3 frame (tidak terbaca, terlihat seperti kedipan).', kedip);
    if (runs.length > 1) tambah('cek', 'label', l.teks, `Label muncul ${runs.length} kali. Sengaja? Kalau tidak, waktu masuk/keluarnya tumpang tindih.`, runs.map(([a]) => a));
    const akhir = runs.at(-1);
    if (akhir && akhir[1] === frames - 1 && akhir[0] > 0) tambah('cek', 'label', l.teks, 'Label tidak pernah hilang sampai akhir video. Lupa memberi waktu keluar?', [akhir[0]]);
  }

  const urut = { masalah: 0, cek: 1 };
  temuan.sort((a, b) => urut[a.tingkat] - urut[b.tingkat] || (a.detik[0] ?? 0) - (b.detik[0] ?? 0));
  return { frames, durasi: +(frames / fps).toFixed(2), benda: benda.length, label: label.length, temuan };
}

// Jarak pindah per frame dari rekaman posisi [x0,y0,z0,x1,...]; frame 0 = 0.
export function langkah(pos, frames) {
  const d = new Float32Array(frames);
  for (let f = 1; f < frames; f++) d[f] = Math.hypot(pos[f * 3] - pos[f * 3 - 3], pos[f * 3 + 1] - pos[f * 3 - 2], pos[f * 3 + 2] - pos[f * 3 - 1]);
  return d;
}

// Frame yang langkahnya > kali x langkah terbesar tetangga dekatnya (2 frame kiri-kanan) dan > minimum.
export function loncatan(d, kali, minimum) {
  const hasil = [];
  for (let f = 1; f < d.length; f++) {
    if (d[f] <= minimum) continue;
    let tetangga = 0;
    for (const g of [f - 2, f - 1, f + 1, f + 2]) if (g >= 1 && g < d.length) tetangga = Math.max(tetangga, d[g]);
    if (d[f] > kali * Math.max(tetangga, minimum / kali)) hasil.push(f);
  }
  return hasil;
}

// [0,1,1,0,1] -> [[1,2],[4,4]]
export function rentang(a) {
  const r = [];
  for (let f = 0; f < a.length; f++) if (a[f] && !a[f - 1]) { let z = f; while (z + 1 < a.length && a[z + 1]) z++; r.push([f, z]); }
  return r;
}
