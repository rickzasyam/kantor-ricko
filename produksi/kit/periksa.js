// Pemeriksa adegan tanpa render (dipanggil cek-adegan.mjs lewat window.periksa()).
// Adegan dijalankan frame demi frame hanya dengan update(t) + overlay ke kanvas bayangan, lalu dicatat:
// kamera yang meloncat, benda yang tampak 1-2 frame saja / melompat / membesar sesaat, dan label yang berkedip,
// muncul lagi, atau tidak pernah hilang. Gambar diam tidak bisa menunjukkan kesalahan seperti ini; render juga
// tidak perlu dijalankan untuk menemukannya.
import { analisis } from './periksa-hitung.js';

export function periksa(S, api, { frames, fps, timing }) {
  const label = new Map();   // teks -> Uint8Array tampak per frame
  let fKini = 0;
  S.catatLabel = (teks) => {
    if (!label.has(teks)) label.set(teks, new Uint8Array(frames));
    label.get(teks)[fKini] = 1;
  };
  const kanvas = new OffscreenCanvas(S.W, S.H), ctx = kanvas.getContext('2d');
  const benda = new Map();   // mesh -> { nama, tampak, skala, x, y, z }
  const kamera = new Float32Array(frames * 3);
  const p = new S.THREE.Vector3(), q = new S.THREE.Quaternion(), s = new S.THREE.Vector3();

  for (let f = 0; f < frames; f++) {
    fKini = f;
    const t = f / fps;
    api.update(t, S);
    S.scene.updateMatrixWorld(true);
    S.camera.getWorldPosition(p); kamera.set([p.x, p.y, p.z], f * 3);
    S.scene.traverse((o) => {
      if (!o.isMesh && !o.isPoints && !o.isLine && !o.isSprite) return;
      let c = benda.get(o);
      if (!c) benda.set(o, c = { nama: namaBenda(o), tampak: new Uint8Array(frames), skala: new Float32Array(frames), pos: new Float32Array(frames * 3) });
      c.tampak[f] = terlihat(o) ? 1 : 0;
      o.matrixWorld.decompose(p, q, s);
      c.skala[f] = Math.max(Math.abs(s.x), Math.abs(s.y), Math.abs(s.z));
      c.pos.set([p.x, p.y, p.z], f * 3);
    });
    if (api.overlay) { ctx.clearRect(0, 0, S.W, S.H); ctx.save(); api.overlay(ctx, t, S.W, S.H); ctx.restore(); }
  }
  delete S.catatLabel;
  return analisis({
    frames, fps,
    durasiNarasi: timing?.durasi ?? null,
    kamera,
    benda: [...benda.values()],
    label: [...label.entries()].map(([teks, tampak]) => ({ teks, tampak })),
  });
}

function terlihat(o) {
  for (let x = o; x; x = x.parent) if (!x.visible) return false;
  const m = [].concat(o.material || []);
  return m.some((b) => b.visible !== false && !(b.transparent && b.opacity < 0.02));
}

// Nama yang bisa dicari di adegan.js: nama benda, kalau kosong nama induk terdekat.
function namaBenda(o) {
  const jalur = [];
  for (let x = o; x && x.type !== 'Scene'; x = x.parent) if (x.name) { jalur.unshift(x.name); if (jalur.length === 2) break; }
  return jalur.join('/') || `${o.type} tanpa nama (#${o.id})`;
}
