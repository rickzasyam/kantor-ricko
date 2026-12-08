// MEKANISME: fisika yang terlihat bekerja. Partikel mengalir di sepanjang jalur, uap/asap lembut yang naik dan
// mengembang, nyala api, cahaya panas. Semua posisi dihitung dari t (bukan disimulasikan langkah demi langkah),
// jadi frame mana pun bisa dirender sendiri dan hasilnya sama. Partikel adalah ILUSTRASI: skala dan kecepatannya
// dibesarkan supaya terbaca; tandai "ilustrasi" di naskah bila perlu.
import * as THREE from 'three';
import { hash, derau, jepit } from './waktu.js';

const _o = new THREE.Object3D(), _p = new THREE.Vector3();

// partikel({ jumlah, ukuran, bahan, posisi(i, t, keluar) }) -> { mesh, atur(t) }
// posisi() mengisi keluar.p (Vector3) dan keluar.s (skala, 0 = sembunyi). Dasar untuk semua partikel padat.
export function partikel({ jumlah, ukuran = 0.03, bahan, posisi, geometri }) {
  const mesh = new THREE.InstancedMesh(geometri || new THREE.IcosahedronGeometry(1, 2), bahan, jumlah);
  mesh.frustumCulled = false; mesh.castShadow = false; mesh.receiveShadow = false; mesh.userData.tanpaTutup = true;
  const keluar = { p: _p, s: 1 };
  return {
    mesh,
    atur(t) {
      for (let i = 0; i < jumlah; i++) {
        keluar.s = 1; posisi(i, t, keluar);
        _o.position.copy(keluar.p); _o.scale.setScalar(Math.max(1e-5, ukuran * keluar.s)); _o.updateMatrix();
        mesh.setMatrixAt(i, _o.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
}

// aliran(kurva, { jumlah, kecepatan (putaran jalur per detik), ukuran, bahan, lebar }) -> { mesh, atur(t, kuat) }
// Butir bergerak di sepanjang kurva (CatmullRomCurve3), mengecil di kedua ujung. kuat 0..1 = berapa banyak butir aktif.
export function aliran(kurva, o = {}) {
  const jumlah = o.jumlah || 60, kec = o.kecepatan ?? 0.25, lebar = o.lebar ?? 0, nol = o.mulai ?? 0;
  let kuat = 1;
  const p = partikel({ jumlah, ukuran: o.ukuran ?? 0.025, bahan: o.bahan, posisi: (i, t, k) => {
    const u = (((t - nol) * kec + i / jumlah + hash(i, 3) * 0.5 / jumlah) % 1 + 1) % 1;
    kurva.getPointAt(u, k.p);
    if (lebar) k.p.x += (hash(i, 1) - 0.5) * lebar, k.p.z += (hash(i, 2) - 0.5) * lebar;
    // butir muncul bertahap sesuai `kuat`, dan menipis di ujung jalur supaya tidak "meletup"
    k.s = (hash(i, 7) < kuat ? 1 : 0) * Math.min(1, u * 8, (1 - u) * 8) * (0.7 + 0.6 * hash(i, 5));
  } });
  return { mesh: p.mesh, atur(t, k = 1) { kuat = k; p.atur(t); } };
}

// Tekstur gumpalan lembut untuk uap (radial + sedikit derau supaya tidak terlihat seperti bola).
let texUap = null;
function teksturUap() {
  if (texUap) return texUap;
  const n = 128, cv = document.createElement('canvas'); cv.width = cv.height = n;
  const ctx = cv.getContext('2d'), im = ctx.createImageData(n, n);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const dx = x / n - 0.5, dy = y / n - 0.5, r = Math.hypot(dx, dy) * 2;
    const g = Math.pow(jepit(1 - r), 2.2) * (0.8 + 0.4 * (derau(x * 0.11, 1) * derau(y * 0.13, 2) * 0.5 + 0.5));
    const i = (y * n + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = 255; im.data[i + 3] = Math.round(jepit(g) * 255);
  }
  ctx.putImageData(im, 0, 0);
  texUap = new THREE.CanvasTexture(cv);
  return texUap;
}

// uap({ jumlah, asal(i, keluar Vector3), arah:[x,y,z] (unit/dtk) atau arahFn(i, keluar Vector3), sebar, hidup (dtk),
//       ukuran:[awal, akhir], warna, klip })
//  -> { mesh, atur(t, kepadatan 0..1) }. Gumpalan billboard yang lahir di asal(), bergerak searah `arah`, berputar
//  pelan dengan turbulensi, membesar dan memudar. klip = daftar bidang potong (potong.bidang) supaya ikut terpotong.
export function uap(o = {}) {
  const jumlah = o.jumlah || 120, hidup = o.hidup ?? 2.2, arah = new THREE.Vector3(...(o.arah || [0, 0.4, 0]));
  const [u0, u1] = o.ukuran || [0.08, 0.3], sebar = o.sebar ?? 0.15, nol = o.mulai ?? 0;
  const geo = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(1, 1));
  geo.instanceCount = jumlah;
  const aPos = new THREE.InstancedBufferAttribute(new Float32Array(jumlah * 3), 3), aUk = new THREE.InstancedBufferAttribute(new Float32Array(jumlah * 2), 2);
  geo.setAttribute('aPos', aPos); geo.setAttribute('aUk', aUk);
  const bahan = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, clipping: !!o.klip, clippingPlanes: o.klip || null, clipIntersection: o.klipIrisan ?? (o.klip?.length > 1),
    uniforms: { peta: { value: teksturUap() }, warna: { value: new THREE.Color(o.warna || '#f2f4f5').multiplyScalar(o.terang ?? 1) } },
    vertexShader: `#include <common>
      #include <clipping_planes_pars_vertex>
      attribute vec3 aPos; attribute vec2 aUk; varying vec2 vUv; varying float vA;
      void main(){ vUv = uv; vA = aUk.y;
        vec4 mvPosition = modelViewMatrix * vec4(aPos, 1.0);
        float c = cos(aUk.x * 7.0), s = sin(aUk.x * 7.0);
        mvPosition.xy += mat2(c, s, -s, c) * position.xy * aUk.x;
        gl_Position = projectionMatrix * mvPosition;
        #include <clipping_planes_vertex>
      }`,
    fragmentShader: `#include <common>
      #include <clipping_planes_pars_fragment>
      uniform sampler2D peta; uniform vec3 warna; varying vec2 vUv; varying float vA;
      void main(){
        #include <clipping_planes_fragment>
        float a = texture2D(peta, vUv).a * vA; if (a < 0.003) discard;
        gl_FragColor = vec4(warna * (0.86 + 0.14 * vUv.y), a);
      }`,
  });
  const mesh = new THREE.Mesh(geo, bahan);
  mesh.frustumCulled = false; mesh.renderOrder = 3; mesh.userData.tanpaPotong = true;
  const asal = new THREE.Vector3();
  return {
    mesh, bahan,
    atur(t, kepadatan = 1) {
      for (let i = 0; i < jumlah; i++) {
        const fase = hash(i, 11), umur = (((t - nol) / hidup + fase) % 1 + 1) % 1, lahirKe = Math.floor((t - nol) / hidup + fase);
        o.asal ? o.asal(i + lahirKe * 7919, asal) : asal.set(0, 0, 0);
        if (o.arahFn) o.arahFn(i + lahirKe * 7919, arah); // arah per gumpalan (mis. semburan menyebar melingkar)
        const d = umur * hidup, j = i * 3.1 + lahirKe * 1.7;
        const x = asal.x + arah.x * d + derau(t * 0.8 + j, 1) * sebar * umur;
        const y = asal.y + arah.y * d + derau(t * 0.7 + j, 2) * sebar * 0.5 * umur;
        const z = asal.z + arah.z * d + derau(t * 0.9 + j, 3) * sebar * umur;
        aPos.setXYZ(i, x, y, z);
        const aktif = hash(i, 13) < kepadatan ? 1 : 0;
        // tumbuh cepat lalu melambat, pudar di awal dan akhir hidup
        const alfa = aktif * Math.min(1, umur * 6) * Math.pow(1 - umur, 1.3) * (o.alfa ?? 0.55);
        aUk.setXY(i, (u0 + (u1 - u0) * Math.sqrt(umur)) * (0.75 + 0.5 * hash(i, 17)), alfa);
      }
      aPos.needsUpdate = true; aUk.needsUpdate = true;
    },
  };
}

// api({ pusat:[x,y,z], jari, jumlah, tinggi }) -> { grup, atur(t, nyala 0..1) }
// Cincin lidah api kompor gas: biru terang di pangkal, memudar ke ujung, bergetar halus (deterministik).
export function api(o = {}) {
  const jumlah = o.jumlah || 28, jari = o.jari ?? 0.5, tinggi = o.tinggi ?? 0.14;
  const geo = new THREE.ConeGeometry(o.lebar ?? 0.035, 1, 10, 6, true); geo.translate(0, 0.5, 0);
  const bahan = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { kuat: { value: 1 } },
    vertexShader: 'varying float vY; void main(){ vY = position.y; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float kuat; varying float vY;
      void main(){ vec3 inti = vec3(0.55, 0.8, 1.6), luar = vec3(0.12, 0.22, 1.1);
        vec3 c = mix(inti * 2.2, luar, smoothstep(0.0, 0.55, vY)); float a = (1.0 - smoothstep(0.25, 1.0, vY)) * kuat;
        gl_FragColor = vec4(c * a, a); }`,
  });
  const mesh = new THREE.InstancedMesh(geo, bahan, jumlah);
  mesh.position.set(...(o.pusat || [0, 0, 0])); mesh.frustumCulled = false; mesh.userData.tanpaPotong = true;
  return {
    grup: mesh,
    atur(t, nyala = 1) {
      bahan.uniforms.kuat.value = nyala;
      for (let i = 0; i < jumlah; i++) {
        const a = (i / jumlah) * Math.PI * 2, h = tinggi * (0.85 + 0.3 * (derau(t * 9 + i * 1.3, 4) * 0.5 + 0.5)) * (0.3 + 0.7 * nyala);
        _o.position.set(Math.cos(a) * jari, 0, Math.sin(a) * jari);
        // lidah api condong keluar seperti nyala kompor sungguhan
        _o.rotation.set(0, -a, 0); _o.rotateZ(-0.55 - derau(t * 6 + i, 5) * 0.08);
        _o.scale.set(1, h, 1); _o.updateMatrix(); mesh.setMatrixAt(i, _o.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
}

// cahayaPanas(bahan, warna): bahan berpendar perlahan saat dipanaskan (mis. dasar panci). atur(k) dengan k 0..1.
export function cahayaPanas(bahan, warna = '#ff6a1f', kuat = 1.2) {
  const c = new THREE.Color(warna);
  return { atur(k) { bahan.emissive.copy(c).multiplyScalar(k * kuat); } };
}
