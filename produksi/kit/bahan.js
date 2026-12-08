// BAHAN: material PBR yang terbaca nyata. Aturan rumah: logam selalu metalness 1 dengan kekasaran bervariasi
// (tekstur sikat), plastik dan karet tidak pernah "mainan" (tidak jenuh, ada kilau tipis), air memakai transmisi.
// Tekstur dibuat dari kode (kanvas) supaya tidak ada file aset dan hasil selalu sama.
import * as THREE from 'three';
import { acak } from './waktu.js';

const tekstur = new Map();
// Tekstur abu-abu data (bukan warna) dari fungsi piksel. Disimpan supaya tidak dibuat ulang per bahan.
function teksturData(kunci, w, h, isi, ulang = [1, 1]) {
  if (tekstur.has(kunci)) return tekstur.get(kunci);
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const ctx = cv.getContext('2d'), im = ctx.createImageData(w, h);
  isi(im.data, w, h);
  ctx.putImageData(im, 0, 0);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.NoColorSpace; tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(...ulang);
  tex.anisotropy = 8;
  tekstur.set(kunci, tex);
  return tex;
}
// Garis sikat melingkar: pada geometri lathe, u = keliling, jadi goresan memanjang di arah u (baris tekstur).
export function teksturSikat(kontras = 1) {
  return teksturData('sikat' + kontras, 64, 1024, (d, w, h) => {
    const r = acak('sikat'), baris = Array.from({ length: h }, () => r.antara(-1, 1));
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4, halus = (baris[y] * 0.7 + baris[(y + 1) % h] * 0.3) * 38 * kontras;
      const v = Math.max(0, Math.min(255, 150 + halus + r.antara(-6, 6)));
      d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 255;
    }
  }, [6, 1]);
}
export function teksturBintik(kunci = 'bintik') {
  return teksturData(kunci, 256, 256, (d) => {
    const r = acak(kunci);
    for (let i = 0; i < d.length; i += 4) { const v = 150 + r.antara(-30, 30); d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 255; }
  }, [3, 3]);
}

const fisik = (o, tambahan) => new THREE.MeshPhysicalMaterial(Object.assign(o, tambahan || {}));

// Baja tahan karat disikat (badan panci, wajan). anisotropi memberi kilau memanjang khas logam bubut.
export const bajaSikat = (o = {}) => fisik({ color: '#c3c6c8', metalness: 1, roughness: 0.3, roughnessMap: teksturSikat(1),
  bumpMap: teksturSikat(1), bumpScale: 0.6, anisotropy: 0.4, anisotropyRotation: Math.PI / 2 }, o);
// Baja dipoles (tepi, tombol, pipa): cermin dengan sedikit kekasaran supaya pantulan tidak tajam seperti krom murahan.
export const bajaPoles = (o = {}) => fisik({ color: '#d0d3d6', metalness: 1, roughness: 0.1 }, o);
export const aluminium = (o = {}) => fisik({ color: '#b9bcbf', metalness: 1, roughness: 0.42, roughnessMap: teksturSikat(0.5) }, o);
export const kuningan = (o = {}) => fisik({ color: '#c9a66b', metalness: 1, roughness: 0.28 }, o);
// Karet perapat: gelap, kasar, dengan sheen tipis seperti karet asli (bukan hitam pekat).
export const karet = (o = {}) => fisik({ color: '#2b2a28', metalness: 0, roughness: 0.72, sheen: 0.35, sheenRoughness: 0.6, sheenColor: '#6b6660', bumpMap: teksturBintik('karet'), bumpScale: 0.25 }, o);
export const plastikMatte = (warna = '#2a2826', o = {}) => fisik({ color: warna, metalness: 0, roughness: 0.62, bumpMap: teksturBintik('plastik'), bumpScale: 0.15 }, o);
// Bakelit/gagang: lapisan bening tipis di atas warna, seperti plastik cetak berkualitas.
export const plastikMengilap = (warna = '#1d1c1b', o = {}) => fisik({ color: warna, metalness: 0, roughness: 0.38, clearcoat: 0.8, clearcoatRoughness: 0.18 }, o);
export const kaca = (o = {}) => fisik({ color: '#ffffff', metalness: 0, roughness: 0.03, transmission: 1, thickness: 0.08, ior: 1.5, specularIntensity: 1 }, o);
// Air: transmisi + redaman warna (makin tebal makin biru-hijau), IOR air.
export const air = (o = {}) => fisik({ color: '#d9f1f4', metalness: 0, roughness: 0.04, transmission: 0.92, ior: 1.33, thickness: 1.2,
  attenuationColor: '#4fa6b8', attenuationDistance: 2.2 }, o);
// Benda yang memancarkan cahaya sendiri (api, elemen panas). kuat > 1 supaya kena bloom.
export const pijar = (warna = '#ff7a2a', kuat = 3) => new THREE.MeshBasicMaterial({ color: new THREE.Color(warna).multiplyScalar(kuat), toneMapped: false });
// Latar studio: kain/plester matte hangat. Sengaja kasar supaya tidak memantulkan lampu.
export const latarStudio = (warna = '#d2cabe') => new THREE.MeshStandardMaterial({ color: warna, roughness: 0.95, metalness: 0 });
