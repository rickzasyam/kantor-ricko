// LABEL: semua teks di layar digambar di lapisan 2D (tajam pada resolusi apa pun) dan ditambatkan ke titik 3D.
// Aturan rumah: maksimal ~3 kata, besar, di dalam zona aman 9:16 (bebas dari 14% atas dan 22% bawah tempat UI
// platform, dan di atas pita subtitle). Label muncul dengan garis penunjuk yang "digambar" dari bendanya.
import * as THREE from 'three';
import { selubung, segmen, kurva, jepit } from './waktu.js';

// Zona dalam pecahan tinggi/lebar layar. Subtitle (subtitle.mjs) duduk di pita [subtitleAtas, 1 - bawah].
export const ZONA = { atas: 0.14, bawah: 0.22, sisi: 0.06, subtitleAtas: 0.66 };
export const WARNA = { tinta: '#1c1a17', kertas: '#f7f3ec', kartu: 'rgba(28,26,23,0.9)', garis: 'rgba(250,247,242,0.95)' };
const FONT = '"Inter Unlayer", "Segoe UI", sans-serif';
const v = new THREE.Vector3();

// Titik 3D (array, Vector3, atau Object3D) -> piksel layar. `di` = offset lokal pada Object3D.
export function proyeksi(kamera, titik, W, H, di = null) {
  if (titik.isObject3D) { titik.updateWorldMatrix(true, false); v.set(...(di || [0, 0, 0])).applyMatrix4(titik.matrixWorld); }
  else if (titik.isVector3) v.copy(titik); else v.set(...titik);
  v.project(kamera);
  return { x: (v.x * 0.5 + 0.5) * W, y: (-v.y * 0.5 + 0.5) * H, depan: v.z < 1 };
}
function kotakBulat(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }

// label(ctx, S, { teks, jangkar, di, ke:[fx, fy], t, masuk, keluar, aksen })
//  jangkar = titik 3D yang ditunjuk, ke = posisi kartu (pecahan layar, dijepit ke zona aman).
//  kotak: false = gaya STANDAR bagian 5: teks putih dan garis tipis tanpa kartu; ket = baris kecil kuning (sumber, "ilustrasi").
export function label(ctx, S, o) {
  const { W, H } = S, u = W / 1080, t = o.t;
  const tampak = selubung(t, o.masuk, o.keluar, 0.5, 0.3);
  if (tampak <= 0) return;
  const a = proyeksi(S.camera, o.jangkar, W, H, o.di);
  if (!a.depan) return;
  S.catatLabel?.(o.teks);   // untuk cek-adegan.mjs
  const aksen = o.aksen || S.aksen || '#ff9a3c', polos = o.kotak === false;
  ctx.save();
  ctx.font = `800 ${Math.round((polos ? 38 : 46) * u)}px ${FONT}`;
  const lebarTeks = ctx.measureText(o.teks).width, pw = lebarTeks + (polos ? 28 : 56) * u, ph = (polos ? 48 : 78) * u;
  let kx = jepit(o.ke[0] * W - pw / 2, ZONA.sisi * W, W * (1 - ZONA.sisi) - pw), ky = jepit(o.ke[1] * H - ph / 2, ZONA.atas * H, ZONA.subtitleAtas * H - ph);
  const kanan = a.x > kx + pw / 2; // jangkar di kanan kartu -> garis keluar dari sisi kanan kartu
  const ujung = { x: kanan ? kx + pw : kx, y: ky + ph / 2 };
  const siku = { x: ujung.x + (kanan ? 1 : -1) * 34 * u, y: ujung.y };
  // garis: digambar dari benda ke kartu (0..0.35 dtk), kartu menyusul
  const uGaris = segmen(t, o.masuk, o.masuk + 0.4, kurva.halus), uKartu = segmen(t, o.masuk + 0.22, o.masuk + 0.6, kurva.keluar);
  ctx.globalAlpha = tampak;
  ctx.shadowColor = 'rgba(0,0,0,0.35)'; ctx.shadowBlur = 6 * u;
  const p1 = { x: a.x + (siku.x - a.x) * Math.min(1, uGaris * 1.6), y: a.y + (siku.y - a.y) * Math.min(1, uGaris * 1.6) };
  ctx.strokeStyle = WARNA.garis; ctx.lineWidth = (polos ? 2.2 : 3.2) * u; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(p1.x, p1.y);
  if (uGaris > 0.62) { const k = (uGaris - 0.62) / 0.38; ctx.lineTo(siku.x + (ujung.x - siku.x) * k, siku.y); }
  ctx.stroke();
  // titik jangkar: aksen dengan cincin putih
  const rTitik = 10 * u * kurva.keluarBalik(segmen(t, o.masuk, o.masuk + 0.3));
  ctx.beginPath(); ctx.arc(a.x, a.y, polos ? rTitik * 0.6 : rTitik + 3.5 * u, 0, Math.PI * 2); ctx.fillStyle = WARNA.garis; ctx.fill();
  if (!polos) { ctx.beginPath(); ctx.arc(a.x, a.y, rTitik, 0, Math.PI * 2); ctx.fillStyle = aksen; ctx.fill(); }
  if (polos && uKartu > 0) {
    ctx.globalAlpha = tampak * uKartu; ctx.shadowBlur = 14 * u; ctx.shadowColor = 'rgba(0,0,0,0.8)';
    ctx.textBaseline = 'middle'; ctx.textAlign = kanan ? 'right' : 'left';
    const tx = kanan ? kx + pw - 14 * u : kx + 14 * u;
    ctx.fillStyle = '#ffffff'; ctx.fillText(o.teks, tx, ky + ph / 2);
    if (o.ket) { ctx.font = `600 ${Math.round(30 * u)}px ${FONT}`; ctx.fillStyle = '#ffb469'; ctx.fillText(o.ket, tx, ky + ph / 2 + 42 * u); }
  } else if (uKartu > 0) { // kartu
    ctx.globalAlpha = tampak * uKartu;
    const geser = (1 - uKartu) * 18 * u * (kanan ? 1 : -1);
    ctx.shadowBlur = 18 * u; ctx.shadowColor = 'rgba(0,0,0,0.28)';
    kotakBulat(ctx, kx + geser, ky, pw, ph, 16 * u); ctx.fillStyle = WARNA.kartu; ctx.fill();
    ctx.shadowBlur = 0;
    kotakBulat(ctx, kx + geser + (kanan ? pw - 8 * u : 0), ky + 18 * u, 8 * u, ph - 36 * u, 4 * u); ctx.fillStyle = aksen; ctx.fill();
    ctx.fillStyle = WARNA.kertas; ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
    ctx.fillText(o.teks, kx + geser + 28 * u, ky + ph / 2 + 2 * u);
  }
  ctx.restore();
}

// judul(ctx, S, { baris: ['Kenapa presto', 'lebih cepat?'], aksenBaris: 0, t, masuk, keluar, y: pecahan tinggi })
// Tiap baris naik dari balik garis dasar (mask) bergiliran: tipografi tenang ala dokumenter, bukan "melompat".
export function judul(ctx, S, o) {
  const { W, H } = S, u = W / 1080, t = o.t;
  const tampak = selubung(t, o.masuk, o.keluar, 0.01, 0.35);
  if (tampak <= 0) return;
  S.catatLabel?.(o.baris.join(' '));
  const ukuran = (o.ukuran || 96) * u, tinggiBaris = ukuran * 1.08, y0 = (o.y ?? 0.17) * H;
  ctx.save();
  ctx.font = `800 ${Math.round(ukuran)}px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  o.baris.forEach((teks, i) => {
    const uB = segmen(t, o.masuk + i * 0.12, o.masuk + i * 0.12 + 0.55, kurva.keluarKuint);
    const yB = y0 + (i + 1) * tinggiBaris;
    ctx.save();
    ctx.beginPath(); ctx.rect(0, yB - tinggiBaris, W, tinggiBaris + ukuran * 0.25); ctx.clip();
    ctx.globalAlpha = tampak;
    ctx.fillStyle = i === o.aksenBaris ? (o.aksen || S.aksen) : (o.warna || WARNA.tinta);
    ctx.fillText(teks, W / 2, yB + (1 - uB) * tinggiBaris);
    ctx.restore();
  });
  ctx.restore();
}

// meter(ctx, S, { x, y (pecahan), baris: [{ nama, nilai 0..1, teks }], t, masuk, keluar })
// Panel indikator untuk simulasi mekanisme (tekanan, suhu, kecepatan). Nilai diturunkan dari state yang sama
// dengan gerak 3D-nya, supaya angka dan gambar tidak pernah berselisih.
export function meter(ctx, S, o) {
  const { W, H } = S, u = W / 1080, t = o.t;
  const tampak = selubung(t, o.masuk, o.keluar, 0.45, 0.3);
  if (tampak <= 0) return;
  S.catatLabel?.('meter: ' + o.baris.map((b) => b.nama).join(', '));
  const aksen = o.aksen || S.aksen, lebar = (o.lebar || 400) * u, tb = 118 * u, pad = 26 * u;
  const tinggi = pad * 2 + o.baris.length * tb - 18 * u;
  const x = jepit(o.x * W, ZONA.sisi * W, W * (1 - ZONA.sisi) - lebar), y = jepit(o.y * H, ZONA.atas * H, ZONA.subtitleAtas * H - tinggi);
  const naik = (1 - kurva.keluar(segmen(t, o.masuk, o.masuk + 0.45))) * 24 * u;
  ctx.save();
  ctx.globalAlpha = tampak;
  ctx.shadowBlur = 22 * u; ctx.shadowColor = 'rgba(0,0,0,0.25)';
  kotakBulat(ctx, x, y + naik, lebar, tinggi, 20 * u); ctx.fillStyle = WARNA.kartu; ctx.fill();
  ctx.shadowBlur = 0;
  o.baris.forEach((b, i) => {
    const by = y + naik + pad + i * tb;
    ctx.font = `600 ${Math.round(28 * u)}px ${FONT}`; ctx.fillStyle = 'rgba(247,243,236,0.72)'; ctx.textBaseline = 'top'; ctx.textAlign = 'left';
    ctx.fillText(b.nama.toUpperCase(), x + pad, by);
    ctx.font = `800 ${Math.round(44 * u)}px ${FONT}`; ctx.fillStyle = WARNA.kertas; ctx.textAlign = 'right';
    ctx.fillText(b.teks, x + lebar - pad, by - 8 * u);
    const bw = lebar - pad * 2, byBar = by + 58 * u;
    kotakBulat(ctx, x + pad, byBar, bw, 12 * u, 6 * u); ctx.fillStyle = 'rgba(247,243,236,0.16)'; ctx.fill();
    kotakBulat(ctx, x + pad, byBar, Math.max(12 * u, bw * jepit(b.nilai)), 12 * u, 6 * u); ctx.fillStyle = aksen; ctx.fill();
  });
  ctx.restore();
}

// kartuCek(ctx, S, { x, y, judul, item: [{ teks, status: 'ok'|'gagal'|'tunggu', masuk? }], t, masuk, keluar })
// Kartu status/checklist hidup ala dokumenter sains (mis. "Percikan ✓ / Bensin ✓ / Udara ✗") yang berubah mengikuti cerita.
export function kartuCek(ctx, S, o) {
  const { W, H } = S, u = W / 1080, t = o.t;
  const tampak = selubung(t, o.masuk, o.keluar, 0.35, 0.25);
  if (tampak <= 0) return;
  S.catatLabel?.('kartuCek: ' + (o.judul || o.item.map((x) => x.teks).join(', ')));
  const lebar = (o.lebar || 440) * u, pad = 24 * u, barisT = 56 * u, judulT = o.judul ? 44 * u : 0;
  const tinggi = pad * 2 + judulT + o.item.length * barisT;
  const x = jepit(o.x * W, ZONA.sisi * W, W * (1 - ZONA.sisi) - lebar);
  const y = jepit(o.y * H, ZONA.atas * H, ZONA.subtitleAtas * H - tinggi);
  const naik = (1 - kurva.keluar(segmen(t, o.masuk, o.masuk + 0.35))) * 18 * u;
  const warnaStatus = { ok: '#4ec982', gagal: '#ef6155', tunggu: 'rgba(247,243,236,0.42)' };
  const simbolStatus = { ok: '✓', gagal: '✗', tunggu: '•' };
  ctx.save();
  ctx.globalAlpha = tampak;
  ctx.shadowBlur = 20 * u; ctx.shadowColor = 'rgba(0,0,0,0.28)';
  kotakBulat(ctx, x, y + naik, lebar, tinggi, 18 * u); ctx.fillStyle = WARNA.kartu; ctx.fill();
  ctx.shadowBlur = 0;
  if (o.judul) {
    ctx.font = `800 ${Math.round(28 * u)}px ${FONT}`; ctx.fillStyle = o.aksen || S.aksen || '#ff9a3c';
    ctx.textBaseline = 'top'; ctx.textAlign = 'left';
    ctx.fillText(o.judul.toUpperCase(), x + pad, y + naik + pad);
  }
  o.item.forEach((it, i) => {
    const aktif = it.masuk === undefined ? true : t >= it.masuk;
    const status = aktif ? (it.status || 'ok') : 'tunggu';
    const iy = y + naik + pad + judulT + i * barisT + barisT / 2;
    const w = warnaStatus[status] || warnaStatus.tunggu;
    // Lencana bulat status di sisi kiri
    ctx.beginPath(); ctx.arc(x + pad + 18 * u, iy, 17 * u, 0, Math.PI * 2);
    ctx.fillStyle = status === 'tunggu' ? 'rgba(247,243,236,0.12)' : w; ctx.fill();
    ctx.font = `800 ${Math.round(24 * u)}px ${FONT}`;
    ctx.fillStyle = status === 'tunggu' ? 'rgba(247,243,236,0.55)' : WARNA.tinta;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(simbolStatus[status] || '•', x + pad + 18 * u, iy + 1 * u);
    // Teks butir
    ctx.font = `700 ${Math.round(32 * u)}px ${FONT}`;
    ctx.fillStyle = status === 'tunggu' ? 'rgba(247,243,236,0.50)' : WARNA.kertas;
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText(it.teks, x + pad + 48 * u, iy + 1 * u);
  });
  ctx.restore();
}

// Garis bantu QC: area yang tertutup UI platform (merah) dan pita subtitle (biru). Aktif dengan ?aman=1.
export function zonaAman(ctx, W, H) {
  ctx.save();
  ctx.fillStyle = 'rgba(255,0,0,0.18)'; ctx.fillRect(0, 0, W, ZONA.atas * H); ctx.fillRect(0, (1 - ZONA.bawah) * H, W, ZONA.bawah * H);
  ctx.strokeStyle = 'rgba(60,140,255,0.9)'; ctx.lineWidth = 2; ctx.strokeRect(ZONA.sisi * W, ZONA.subtitleAtas * H, W * (1 - 2 * ZONA.sisi), (1 - ZONA.bawah - ZONA.subtitleAtas) * H);
  ctx.restore();
}
