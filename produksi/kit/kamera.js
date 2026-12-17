// KAMERA: gerak kamera pelan, termotivasi, dan ber-easing. Semua fungsi menerima waktu t dan mengembalikan
// { pos, sasaran, fov }. Tidak ada goyangan acak: kalau kamera bergerak, gerak itu menjelaskan sesuatu
// (mendorong ke bagian yang disebut narasi, mengitari untuk memperlihatkan bentuk, mundur untuk konteks).
import { jalur, segmen, kurva as K, campur } from './waktu.js';

// Satu gerak menerus melewati beberapa titik: [[t, [x,y,z], [sx,sy,sz], fov], ...]. Pelan di awal dan akhir saja.
// Dua key = dolly/dorong sederhana.
export function jalurKamera(keys) {
  const f = jalur(keys.map(([t, p, s, fov]) => [t, [...p, ...s, fov ?? 30]]));
  return (t) => { const v = f(t); return { pos: v.slice(0, 3), sasaran: v.slice(3, 6), fov: v[6] }; };
}

// Mengitari pusat dari sudut a0 ke a1 (radian, 0 = di depan +z) selama [t0, t1], tinggi dan jarak boleh berubah.
export function orbit({ pusat = [0, 0, 0], jarak = [6, 6], tinggi = [1, 1], sudut = [0, 0.3], waktu = [0, 4], fov = 30, kurva = K.halus, sasaranY = null }) {
  return (t) => {
    const u = segmen(t, waktu[0], waktu[1], kurva), a = campur(sudut[0], sudut[1], u), r = campur(jarak[0], jarak[1], u);
    const sy = sasaranY ? campur(sasaranY[0], sasaranY[1], u) : pusat[1];
    return { pos: [pusat[0] + Math.sin(a) * r, campur(tinggi[0], tinggi[1], u), pusat[2] + Math.cos(a) * r], sasaran: [pusat[0], sy, pusat[2]], fov: Array.isArray(fov) ? campur(fov[0], fov[1], u) : fov };
  };
}

// Daftar shot berurutan: [{ mulai, kamera: f }]. Pergantian shot = potong keras di batas (tanpa transisi acak).
export function rangkaianShot(daftar) {
  return (t) => { let s = daftar[0]; for (const d of daftar) if (t >= d.mulai) s = d; return s.kamera(t); };
}

// Getaran mikro deterministik untuk memberi bobot fisik pada benturan (stempel, mesin brebet, katup menutup).
// Di luar rentang [mulai, mulai + durasi], hasil dikembalikan utuh tanpa perubahan.
export function getarKamera(k, t, { mulai = 0, durasi = 0.28, kuat = 0.018, frekuensi = 34, sumbu = [1, 0.85, 0.2] } = {}) {
  const dt = t - mulai;
  if (dt < 0 || dt > durasi || durasi <= 0 || kuat <= 0) return k;
  const u = dt / durasi;
  // Meluruh cepat seperti redaman pegas agar terasa hentakan nyata, bukan kamera goyang terus-menerus
  const amp = kuat * Math.exp(-u * 4.5) * (1 - u);
  const dx = Math.sin(dt * frekuensi * 6.283) * amp * sumbu[0];
  const dy = Math.cos(dt * frekuensi * 7.539 + 0.7) * amp * sumbu[1];
  const dz = Math.sin(dt * frekuensi * 5.026 + 1.4) * amp * sumbu[2];
  return {
    pos: [k.pos[0] + dx, k.pos[1] + dy, k.pos[2] + dz],
    sasaran: [k.sasaran[0] + dx * 0.45, k.sasaran[1] + dy * 0.45, k.sasaran[2] + dz * 0.45],
    fov: k.fov,
  };
}

// Pasang hasil ke kamera three. bukaan = jari-jari lensa (0 = semua tajam); fokus = jarak fokus atau titik [x,y,z].
export function terapkan(kamera, k, { bukaan = 0, fokus = null } = {}) {
  kamera.position.set(...k.pos); kamera.up.set(0, 1, 0); kamera.lookAt(...k.sasaran);
  if (k.fov !== kamera.fov) { kamera.fov = k.fov; kamera.updateProjectionMatrix(); }
  const f = fokus ?? k.sasaran;
  kamera.userData.fokus = typeof f === 'number' ? f : Math.hypot(f[0] - k.pos[0], f[1] - k.pos[1], f[2] - k.pos[2]);
  kamera.userData.bukaan = bukaan;
  kamera.updateMatrixWorld();
}
