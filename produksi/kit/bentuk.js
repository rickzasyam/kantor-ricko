// BENTUK: pembantu geometri prosedural. Prinsip: semua benda dibuat TERTUTUP (supaya potongan punya muka padat)
// dan sudutnya dibulatkan (benda pabrik tidak pernah bersudut tajam sempurna; tepi bulat menangkap kilau lampu).
import * as THREE from 'three';

// profilBulat([[r, y, jariSudut], ...], segmenSudut) -> daftar Vector2 dengan sudut dibulatkan (fillet).
// Untuk lathe: urutkan titik melawan arah jarum jam di bidang (r, y): dasar luar -> dinding luar naik -> atas ->
// dinding dalam turun -> dasar dalam ke sumbu. Dengan urutan ini normal menghadap ke luar benda.
export function profilBulat(titik, seg = 6) {
  const out = [], n = titik.length;
  for (let i = 0; i < n; i++) {
    const [x, y, r = 0] = titik[i];
    if (!r || i === 0 || i === n - 1) { out.push(new THREE.Vector2(x, y)); continue; }
    const p = new THREE.Vector2(x, y), a = new THREE.Vector2(...titik[i - 1]), b = new THREE.Vector2(...titik[i + 1]);
    const da = a.clone().sub(p), db = b.clone().sub(p), la = da.length(), lb = db.length();
    da.normalize(); db.normalize();
    const sudut = Math.acos(THREE.MathUtils.clamp(da.dot(db), -1, 1));
    const jarak = Math.min(r / Math.tan(sudut / 2), la * 0.5, lb * 0.5);
    const p1 = p.clone().addScaledVector(da, jarak), p2 = p.clone().addScaledVector(db, jarak);
    // kurva Bezier kuadrat dengan titik kendali di sudut: cukup dekat dengan busur dan selalu mulus
    for (let k = 0; k <= seg; k++) {
      const u = k / seg, w0 = (1 - u) * (1 - u), w1 = 2 * u * (1 - u), w2 = u * u;
      out.push(new THREE.Vector2(w0 * p1.x + w1 * p.x + w2 * p2.x, w0 * p1.y + w1 * p.y + w2 * p2.y));
    }
  }
  return out;
}
// Benda putar (badan panci, tutup, pipa) dari profil. Titik di sumbu (r=0) diberi r kecil supaya normal tidak rusak.
export function lathe(titik, seg = 96, seg2 = 6) {
  const pts = profilBulat(titik, seg2).map((p) => new THREE.Vector2(Math.max(p.x, 1e-4), p.y));
  return new THREE.LatheGeometry(pts, seg);
}
// Juring cincin (tonjolan kunci, sirip): sektor r1..r2, sudut a0..a1 (radian, 0 = +x, bertambah menuju +z),
// tebal ke atas mulai y0. Padat dan tertutup.
export function juring(r1, r2, a0, a1, y0, tebal, seg = 16) {
  const s = new THREE.Shape();
  s.absarc(0, 0, r2, a0, a1, false); s.absarc(0, 0, r1, a1, a0, true); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: tebal, bevelEnabled: true, bevelThickness: Math.min(0.006, tebal * 0.2), bevelSize: Math.min(0.006, tebal * 0.2), bevelSegments: 2, curveSegments: seg });
  // bentuk di bidang XY diekstrusi ke +z; putar 90 derajat di X: titik (cos a, sin a) jatuh di (x, z), ekstrusi ke -y
  g.rotateX(Math.PI / 2); g.translate(0, y0 + tebal, 0);
  return g;
}
// Kotak bertepi bulat di tengah titik asal (dari stage.js Episode 001). r = jari tepi, seg = kehalusan.
export function kotakBulat(w, h, d, r = 0.05, seg = 5) {
  r = Math.max(1e-4, Math.min(r, w / 2, h / 2, d / 2));
  const N = 2 * seg + 1, g = new THREE.BoxGeometry(2, 2, 2, N, N, N), p = g.attributes.position, nrm = g.attributes.normal;
  const half = [w / 2 - r, h / 2 - r, d / 2 - r], v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    const c = [p.getX(i), p.getY(i), p.getZ(i)], inner = [0, 0, 0], a = [0, 0, 0];
    for (let k = 0; k < 3; k++) {
      const idx = Math.round(((c[k] + 1) * N) / 2), side = idx <= seg ? -1 : 1;
      a[k] = idx <= seg ? -(1 - idx / seg) : (idx - seg - 1) / seg; inner[k] = side * half[k];
    }
    v.set(Math.tan((a[0] * Math.PI) / 4), Math.tan((a[1] * Math.PI) / 4), Math.tan((a[2] * Math.PI) / 4)).normalize();
    p.setXYZ(i, inner[0] + v.x * r, inner[1] + v.y * r, inner[2] + v.z * r); nrm.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeBoundingBox(); g.computeBoundingSphere();
  return g;
}
// Tempel mesh ke induk dengan bayangan aktif. Semua benda adegan sebaiknya lewat sini.
export function pasang(induk, geo, bahan, pos = [0, 0, 0], nama = '') {
  const m = new THREE.Mesh(geo, bahan);
  m.position.set(...pos); m.castShadow = m.receiveShadow = true; m.name = nama;
  induk.add(m);
  return m;
}
