// Contoh gaya "seperti foto, bukan kartun" (unlayer/STANDAR.md bagian 5) untuk topik bukan teknologi:
// roda truk menekan aspal yang fondasinya sudah tergerus air (momen detik 36 UNL-026, dibuat ulang).
// Yang ditiru: panggung gelap dengan satu lampu miring, batu pindaian asli, basah = gelap mengilap, air bening yang
// membiaskan, butiran hanyut pengganti panah, kamera dari tiga perempat ke dekat, label tanpa kotak.
// 1 satuan = 1 m. y=0 permukaan jalan, z=0 muka potong depan, x=-LX muka potong kiri. Bentuk lapisan = ilustrasi.
import * as THREE from 'three';
import { SimplifyModifier } from 'three/addons/modifiers/SimplifyModifier.js';
import { panggungGelap } from 'kit/studio.js';
import { terapkan, jalurKamera } from 'kit/kamera.js';
import { label, zonaAman } from 'kit/label.js';
import { segmen, kurva, acak, derau, jepit, campur, hash } from 'kit/waktu.js';
import { muatModel, bahanTekstur } from 'kit/aset.js';
import { partikel } from 'kit/mekanisme.js';
import { buatRoda, R } from './roda.js';

const LX = 0.82, LZ = 1.15, TA = 0.1, YT = -0.43, YB = -0.86, RX = 0.44, RZ = 0.5, ZC = -0.2;
const rho = (x, z) => Math.hypot(x / RX, (z - ZC) / RZ);
const bukit = (r, l) => { const u = jepit(1 - (r / l) ** 2, 0, 1); return u * u * (3 - 2 * u); };
// derau dua arah; derau(a*x + b*y) satu arah membuat garis miring sejajar di permukaan
const der2 = (x, y, b) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return campur(campur(hash(i, j, b), hash(i + 1, j, b), u), campur(hash(i, j + 1, b), hash(i + 1, j + 1, b), u), v) * 2 - 1; };
const zMuka = (x, y) => 0.007 * der2(x * 9, y * 9, 1) + 0.004 * der2(x * 31, y * 31, 2);   // muka potong tidak rata sempurna
const dasar = (x, z) => -TA - 0.01 - 0.17 * bukit(rho(x, z), 1.18) - 0.006 * der2(x * 22, z * 22, 4);   // muka atas batu, cekung karena tergerus

const DERAU = `float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
vec3 vor(vec2 p){vec2 i=floor(p),f=fract(p),id=vec2(0.);float a=9.,b=9.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y),r=g+vec2(h2(i+g),h2(i+g+37.))-f;float d=dot(r,r);if(d<a){b=a;a=d;id=i+g;}else if(d<b)b=d;}return vec3(sqrt(b)-sqrt(a),h2(id+3.),h2(id+11.));}
float fb(vec2 p){return n2(p)*.55+n2(p*2.3)*.28+n2(p*5.1)*.17;}`;
const U = { uRetak: { value: 0 } };
// Basah = lebih gelap dan lebih licin, bukan biru. Semua bahan memakai aturan yang sama.
// jenis 1 = batu dan pasir (basah di sekitar rongga), 2 = permukaan jalan (genangan), 3 = irisan aspal, 4 = tanah
function basahkan(m, jenis) {
  m.onBeforeCompile = (h) => {
    Object.assign(h.uniforms, U);
    h.vertexShader = 'varying vec3 vP; attribute vec3 asal;\n' + h.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      vec4 wP = vec4(transformed, 1.);
      #ifdef USE_INSTANCING
        wP = instanceMatrix * wP;
      #endif
      vP = ${jenis === 1 || jenis === 4 ? '(modelMatrix * wP).xyz' : 'asal'};`);
    h.fragmentShader = 'varying vec3 vP; uniform float uRetak; float bs = 0.;\n' + DERAU + '\n' + h.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
      ${jenis === 1 ? 'bs = smoothstep(.0,.2,.60+.26*fb(vP.xy*7.+vP.zz*5.)-length(vec2(vP.x*.95,(vP.y+.17)*1.12)));' : ''}
      ${jenis === 2 ? 'bs = smoothstep(.40,.56,fb(vP.xz*2.6+3.7)+.34*exp(-dot(vP.xz-vec2(0.,-.2),vP.xz-vec2(0.,-.2))*7.));' : ''}
      ${jenis === 3 ? `bs = .55+.45*fb(vP.xy*9.);
      { vec2 q = vec2(vP.x+vP.z, vP.y) + .004*vec2(n2(vP.xy*90.), n2(vP.yx*90.+4.)); vec3 a = vor(q*58.), b = vor(q*150.+9.);
        float ma = smoothstep(.12,.19,a.x)*step(.40,a.y), mb = smoothstep(.10,.2,b.x)*step(.3,b.y)*(1.-ma), g = .75+.5*n2(q*900.);
        vec3 ka = mix(vec3(.035,.037,.04), vec3(.15,.145,.135), a.z*a.z), kb = mix(vec3(.03), vec3(.10,.097,.09), b.z*b.z);
        diffuseColor.rgb = (vec3(.007) + ka*ma + kb*mb)*g; }` : ''}
      ${jenis === 4 ? 'bs = .8*smoothstep(.0,.3,.55+.3*fb(vP.xy*5.)-length(vec2(vP.x*.8,(vP.y+.2)*1.0))); diffuseColor.rgb = mix(vec3(dot(diffuseColor.rgb,vec3(.3,.59,.11))), diffuseColor.rgb, .58)*(.7+.6*fb(vP.xy*60.+vP.zz*50.));' : ''}
      ${jenis === 1 ? 'diffuseColor.rgb *= .72+.56*n2(vP.xy*700.+vP.zz*600.);' : ''}
      ${jenis === 2 || jenis === 3 ? `float rt = 0., gp = 0.;
      for (int i = 0; i < 3; i++) {
        float c = i==0 ? .035 : i==1 ? -.37 : .40, buka = i==0 ? smoothstep(.02,-.1,vP.y) : smoothstep(-.1,.0,vP.y);
        float d = abs(vP.x - (c + .06*(n2(vec2(vP.z*7.,float(i)*9.))-.5) + .035*(n2(vec2(vP.y*42.,float(i)*5.+vP.z*3.))-.5) + .012*(n2(vec2(vP.y*150.,vP.z*60.+float(i)))-.5)));
        float w = uRetak * (.0035 + .012*buka) * smoothstep(.62,.30,abs(vP.z+.2));
        gp = max(gp, step(d, w) * step(.0004, w)); rt = max(rt, smoothstep(w+.012, w, d) * step(.0004, w)); }
      if (gp > .5) discard;
      diffuseColor.rgb *= 1. - .55*rt;` : ''}
      diffuseColor.rgb *= mix(1., ${{ 1: '.5', 2: '.42', 3: '.85', 4: '.5' }[jenis]}, bs);`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
      roughnessFactor = mix(roughnessFactor, ${{ 1: '.4', 2: '.04', 3: '.32', 4: '.55' }[jenis]}, bs*${jenis === 2 ? '1.' : '.9'});`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      ${jenis === 2 ? 'normal = normalize(mix(normal, nonPerturbedNormal, smoothstep(.45,.95,bs)*.97));' : ''}`);
  };
  m.customProgramCacheKey = () => 'basah' + jenis; return m;
}

// kisi(nu, nv, f): bidang lengkung dari f(u,v) -> [x,y,z,s,t]; asal = letak sebelum melentur
function kisi(nu, nv, f, bahan) {
  const g = new THREE.PlaneGeometry(1, 1, nu, nv), n = (nu + 1) * (nv + 1), p = g.attributes.position, t = g.attributes.uv, a = new Float32Array(n * 3);
  for (let j = 0, i = 0; j <= nv; j++) for (let k = 0; k <= nu; k++, i++) { const q = f(k / nu, j / nv); p.setXYZ(i, q[0], q[1], q[2]); t.setXY(i, q[3], q[4]); a.set([q[0], q[1], q[2]], i * 3); }
  g.setAttribute('asal', new THREE.BufferAttribute(a, 3)); g.computeVertexNormals();
  const m = new THREE.Mesh(g, bahan); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; return m;
}

export default {
  judul: 'Contoh gaya: jalan berlubang', durasi: 6, fps: 30,
  render: { latar: '#010203', tone: 'agx', eksposur: 1.12, bloom: 0.07, ambangBloom: 1.2, vinyet: 0.3, grain: 0.012, kontras: 1.12, saturasi: 1.06, rana: 0.5 },
  async bangun(S) {
    const { scene, camera } = S, akar = new THREE.Group(); scene.add(akar);
    camera.near = 0.03; camera.far = 40; camera.updateProjectionMatrix();

    // ---------- cahaya: panggung gelap; kunci sempit hanya mengenai muka potong, jadi mata ke rongga dan roda tinggal garis
    panggungGelap(S, { pusat: [0.03, -0.24, 0], daya: 3, sudutKunci: 0.15 });
    { const l = new THREE.PointLight('#cfeeff', 0.55, 1.6, 1.6); l.position.set(0.05, -0.135, -0.62); akar.add(l); }   // dari dalam rongga: air baru terbaca kalau diterangi dari belakang

    // ---------- lapisan jalan
    const [bAtas, bIris, bTanah, bHalus] = await Promise.all([bahanTekstur('tekstur/asphalt_04', { warna: '#7c8087' }), bahanTekstur('tekstur/bicolour_gravel', { warna: '#8f8d89' }), bahanTekstur('tekstur/excavated_soil_wall', { warna: '#8d7a68' }), bahanTekstur('tekstur/bicolour_gravel', { warna: '#5d5852' })]);
    basahkan(bAtas, 2); basahkan(bIris, 3); basahkan(bTanah, 4); basahkan(bHalus, 1); bTanah.normalScale.setScalar(1.6); bIris.normalScale.setScalar(1.4);
    const X = (u) => campur(-LX, LX, u), Z = (v) => campur(-LZ, 0, v);
    const lapis = [
      kisi(280, 170, (u, v) => { const x = X(u), z = Z(v), e = v === 1 ? zMuka(x, 0) : 0; return [x, 0.0016 * der2(x * 70, z * 70, 7) + 0.002 * der2(x * 9, z * 9, 5), z + e, x / 0.8, z / 0.8]; }, bAtas),
      kisi(280, 14, (u, v) => { const x = X(u), y = -TA * v; return [x, y, zMuka(x, y), x / 0.42, y / 0.42]; }, bIris),
      kisi(120, 14, (u, v) => { const z = Z(u), y = -TA * v; return [-LX + zMuka(z, y), y, z, z / 0.42, y / 0.42]; }, bIris),
    ];
    const belakangRetak = kisi(280, 14, (u, v) => { const x = X(u), y = -TA * v; return [x, y, -0.03, x / 0.42 + 0.3, y / 0.42]; }, new THREE.MeshStandardMaterial({ color: '#0b0b0c', roughness: 0.5 })); // dinding dalam retakan: gelap supaya retaknya terbaca
    lapis.push(belakangRetak);
    lapis.forEach((m) => akar.add(m));
    // tanah: tepi bawah patah tak beraturan, seperti bongkahan yang diangkat
    const bawah = (s) => YB + 0.05 * derau(s * 5, 21) + 0.022 * derau(s * 17, 22);
    akar.add(kisi(200, 60, (u, v) => { const x = X(u), y = campur(YT, bawah(x), v), b = 0.016 * der2(x * 7, y * 9, 6) + 0.008 * der2(x * 24, y * 28, 8) + 0.003 * der2(x * 80, y * 80, 9); return [x, y, zMuka(x, y) + b - 0.06 * v ** 6, x / 0.9, y / 0.9]; }, bTanah));
    akar.add(kisi(140, 60, (u, v) => { const z = Z(u), y = campur(YT, bawah(z + 3), v); return [-LX + zMuka(z, y) + 0.016 * der2(z * 7, y * 9, 6) + 0.008 * der2(z * 24, y * 28, 8) + 0.05 * v ** 6, y, z, z / 0.9 + 0.4, y / 0.9]; }, bTanah));
    // pasir halus di sela batu, dan dasar cekungan
    akar.add(kisi(140, 20, (u, v) => { const x = X(u), y = campur(dasar(x, 0) - 0.004, YT - 0.02, v); return [x, y, -0.026, x / 0.7, y / 0.7]; }, bHalus));
    akar.add(kisi(100, 20, (u, v) => { const z = Z(u), y = campur(-TA, YT - 0.02, v); return [-LX + 0.026, y, z, z / 0.7, y / 0.7]; }, bHalus));
    akar.add(kisi(120, 90, (u, v) => { const x = X(u), z = Z(v) - 0.02; return [x, dasar(x, z) - 0.006, z, x / 0.7, z / 0.7]; }, bHalus));

    // ---------- batu pecah: pindaian batu asli (Poly Haven, CC0)
    const jenis = await Promise.all(['moon_rock_02', 'moon_rock_03', 'moon_rock_06', 'moon_rock_07'].map(async (n) => {
      const g = await muatModel(`polyhaven/${n}/${n}.gltf`); g.updateMatrixWorld(true); let m; g.traverse((c) => { if (c.isMesh) m ??= c; });
      const geo = m.geometry.clone().applyMatrix4(m.matrixWorld); geo.center(); geo.computeBoundingSphere(); geo.scale(...Array(3).fill(1 / geo.boundingSphere.radius));
      const b = m.material.clone(); b.color.set('#aba7a1'); b.metalness = 0; return { geo, bahan: basahkan(b, 1) };
    }));
    const r = acak(31), batu = [], cukup = (b) => batu.every((c) => (c.x - b.x) ** 2 + (c.y - b.y) ** 2 + (c.z - b.z) ** 2 > ((c.q + b.q) * 0.66) ** 2);
    const coba = (n, a, b, f) => { for (let i = 0; i < n; i++) { const q = r.antara(a, b), p = f(q); if (!p) continue; const k = { x: p[0], y: p[1], z: p[2], q }; if (cukup(k)) batu.push(k); } };
    const depan = (q) => { const x = r.antara(-LX + q * 0.5, LX), y = r.antara(YT + q * 0.35, -TA - q * 0.6); return y < dasar(x, 0) - q * 0.45 ? [x, y, -q * 0.42 + 0.004] : null; };
    const kiri = (q) => { const z = r.antara(-LZ, -q * 0.5), y = r.antara(YT + q * 0.35, -TA - q * 0.6); return [-LX + q * 0.42 - 0.004, y, z]; };
    const lantai = (q) => { const x = r.antara(-0.55, 0.55), z = r.antara(-0.72, -0.05); return [x, dasar(x, z) - q * 0.2, z]; };
    const pinggir = (q) => { const x = r.antara(-LX, LX), y = r.antara(YB - 0.02, YT); return [x, y, -q * 0.7 - 0.05 * jepit((y - YB) / -0.1 + 1, 0, 1)]; };
    for (const f of [depan, kiri]) { coba(1500, 0.036, 0.05, f); coba(3200, 0.02, 0.032, f); coba(6500, 0.009, 0.017, f); }
    coba(500, 0.024, 0.04, lantai); coba(1600, 0.009, 0.02, lantai); coba(130, 0.008, 0.03, pinggir);
    const o = new THREE.Object3D(), warna = new THREE.Color(), sederhana = new SimplifyModifier();
    for (const [j, J] of jenis.entries()) {
      const kecil = await sederhana.modify(J.geo, Math.floor(J.geo.attributes.position.count * 0.8)); kecil.computeVertexNormals();
      for (const [geo, saring] of [[J.geo, (b) => b.q > 0.022], [kecil, (b) => b.q <= 0.022]]) {
        const isi = batu.filter((b, i) => i % jenis.length === j && saring(b)); if (!isi.length) continue;
        const m = new THREE.InstancedMesh(geo, J.bahan, isi.length); m.castShadow = m.receiveShadow = true; m.frustumCulled = false;
        isi.forEach((b, i) => { o.position.set(b.x, b.y, b.z); o.rotation.set(r() * 6.28, r() * 6.28, r() * 6.28); o.scale.set(b.q * r.antara(0.95, 1.25), b.q * r.antara(0.85, 1.1), b.q * r.antara(0.95, 1.2)); o.updateMatrix(); m.setMatrixAt(i, o.matrix);
          const g = r.antara(0.62, 1.12), h = r.antara(-0.05, 0.06); m.setColorAt(i, warna.setRGB(g * (1 + h), g, g * (1 - h))); });
        akar.add(m);
      }
    }

    // ---------- air di rongga: membias, bukan cat biru
    // shortcut: pembiasan mengambil gambar yang ada di layar, jadi air yang menyentuh tepi layar bergaris tipis di situ; lebarkan gambar lalu potong kalau airnya memenuhi layar
    const bAir = new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.03, metalness: 0, transmission: 1, ior: 1.33, thickness: 0.05, attenuationColor: new THREE.Color('#7fb3b5'), attenuationDistance: 0.22, specularIntensity: 1, side: THREE.DoubleSide });
    let beban = 0;
    const lendut = (x, z) => 0.046 * beban * bukit(rho(x, z), 1.35);
    const NA = 220, NZ = 120, gMuka = new THREE.PlaneGeometry(1, 1, NA, 8), gAtas = new THREE.PlaneGeometry(1, 1, NA, NZ), airMuka = new THREE.Mesh(gMuka, bAir), airAtas = new THREE.Mesh(gAtas, bAir);
    for (const m of [airMuka, airAtas]) { m.frustumCulled = false; m.receiveShadow = true; akar.add(m); }

    const gGaris = new THREE.PlaneGeometry(1, 1, NA, 1), garis = new THREE.Mesh(gGaris, new THREE.MeshBasicMaterial({ color: new THREE.Color('#d8f4ff').multiplyScalar(0.9), transparent: true, opacity: 0.8 })); garis.frustumCulled = false; akar.add(garis);
    // pasir halus yang hanyut: titik kecil menyala tipis, bukan panah
    const hanyut = partikel({ jumlah: 420, ukuran: 1, bahan: new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffd9a0').multiplyScalar(1.5) }), posisi: (i, t, k) => {
      const h = (q) => hash(i, q + 120), arah = h(1) < 0.5 ? -1 : 1, T = 2.2 + 2.6 * h(2), u = ((t * (1 + 1.6 * beban) / T + h(3)) % 1), x = arah * (0.02 + 0.5 * u ** 0.8), z = -0.02 - 0.3 * h(4) ** 2, d = dasar(x, z), m = Math.min(-TA - 0.07 + 0.03 * beban, -TA - lendut(x, z) - 0.006);
      k.p.set(x, campur(d + 0.004, m, 0.12 + 0.75 * h(5) + 0.1 * Math.sin(t * 3 + i)), z); k.s = m - d < 0.012 ? 0 : (0.0007 + 0.0013 * h(6) ** 2) * Math.min(1, u * 8, (1 - u) * 8);
    } });
    akar.add(hanyut.mesh);

    // ---------- roda truk
    const roda = buatRoda(); akar.add(roda.g);

    // ---------- butir: cipratan, tetes, debu
    const bTetes = new THREE.MeshPhysicalMaterial({ color: '#dff2ff', roughness: 0.02, metalness: 0, transparent: true, opacity: 0.55, clearcoat: 1, envMapIntensity: 1.6 });
    const TEKAN = 2.35, G = 5.5;
    const ciprat = partikel({ jumlah: 900, ukuran: 1, bahan: bTetes, posisi: (i, t, k) => {
      const h = (n) => hash(i, n), lahir = TEKAN + 0.75 * h(1), u = t - lahir, c = [0.035, -0.37, 0.4][i % 3], hidup = 0.5;
      if (u < 0 || u > hidup) { k.s = 0; return; }
      const dariAtas = h(2) > 0.15, vx = (h(3) - 0.5) * 0.9, vy = dariAtas ? 0.3 + 0.75 * h(4) ** 2 : 0.05 + 0.35 * h(4), vz = dariAtas ? (h(5) - 0.4) * 0.7 : 0.35 + 0.75 * h(5);
      k.p.set((dariAtas ? c : (h(6) - 0.5) * 0.7) + vx * u, (dariAtas ? 0.0 : -TA - 0.03) + vy * u - 0.5 * G * u * u, (dariAtas ? -0.25 * h(7) : 0.004) + vz * u); k.s = (0.0006 + 0.0022 * h(8) ** 4) * (1 - 0.4 * u / hidup);
    } });
    const tetes = partikel({ jumlah: 18, ukuran: 1, bahan: bTetes, posisi: (i, t, k) => {
      const h = (n) => hash(i, n + 40), T = 1.3 + 1.6 * h(1), u = ((t + 9 * h(2)) % T), x = (h(3) - 0.5) * 1.5, y0 = bawah(x) + 0.01, v = Math.max(0, u - 0.55 * T);
      k.p.set(x, y0 - 0.5 * G * v * v, -0.03 - 0.05 * h(4)); k.s = 0.0036 * (0.7 + 0.5 * h(5)) * Math.min(1, u / (0.5 * T));
    } });
    const debu = partikel({ jumlah: 90, ukuran: 1, bahan: new THREE.MeshBasicMaterial({ color: new THREE.Color('#cfe0f5').multiplyScalar(0.55), transparent: true, opacity: 0.5 }), posisi: (i, t, k) => {
      const h = (n) => hash(i, n + 80); k.p.set((h(1) - 0.5) * 2.6 + 0.03 * Math.sin(t * 0.5 + i), -1 + 2.4 * h(2) + 0.02 * t * h(5), -1.4 + 3.4 * h(3)); k.s = 0.0012 + 0.0022 * h(4) ** 2;
    } });
    [ciprat, tetes, debu].forEach((p) => akar.add(p.mesh));

    const kamera = jalurKamera([[0, [-2.35, 0.72, 4.35], [-0.02, -0.02, -0.25], 27], [1.5, [-2.0, 0.62, 3.75], [0, -0.03, -0.22], 27], [2.9, [-1.0, 0.18, 2.05], [0.02, -0.08, -0.1], 27], [6, [-0.36, -0.03, 1.12], [0.05, -0.135, -0.05], 27]]);
    const asal = lapis.map((m) => m.geometry.attributes.asal.array);
    return {
      update(t) {
        const xr = campur(0.6, 0.0, segmen(t, 0.3, TEKAN + 0.5, kurva.halus));
        beban = bukit(xr / RX, 1.5) * segmen(t, 0.3, TEKAN + 0.6, kurva.halus); U.uRetak.value = segmen(beban, 0.35, 0.98, kurva.halus);
        lapis.forEach((m, k) => { const p = m.geometry.attributes.position, a = asal[k]; for (let i = 0; i < p.count; i++) p.setY(i, a[i * 3 + 1] - lendut(a[i * 3], a[i * 3 + 2])); p.needsUpdate = true; if (k === 0) m.geometry.computeVertexNormals(); });
        // air: rata, naik sedikit saat rongga terhimpit, dan selalu di bawah aspal
        const riak = (x, z) => 0.0022 * beban * Math.sin(x * 38 - t * 13) * Math.cos(z * 31 + t * 9) + 0.0011 * Math.sin(x * 23 + t * 3 + 2 * Math.sin(z * 17)) + 0.0007 * Math.sin(z * 61 - t * 4 + 3 * Math.sin(x * 19 + t)) + 0.0004 * Math.sin(x * 97 + z * 71 + t * 6), muka = (x, z) => Math.min(-TA - 0.066 + 0.03 * beban + riak(x, z), -TA - lendut(x, z) - 0.0015);
        let a = gMuka.attributes.position, i = 0; for (let j = 0; j <= 8; j++) for (let k = 0; k <= NA; k++, i++) { const x = campur(-0.5, 0.5, k / NA), d = dasar(x, 0) - 0.004, m = Math.max(d, muka(x, 0)); a.setXYZ(i, x, campur(m, d, j / 8), 0.001); } a.needsUpdate = true; gMuka.computeVertexNormals();
        { const g = gGaris.attributes.position; for (let k = 0; k <= NA; k++) { const x = campur(-0.5, 0.5, k / NA), d = dasar(x, 0) - 0.006, m = muka(x, 0), e = m > d ? 0.0011 : 0; g.setXYZ(k, x, m + e, 0.0025); g.setXYZ(k + NA + 1, x, m - e, 0.0025); } g.needsUpdate = true; }
        a = gAtas.attributes.position; i = 0; for (let j = 0; j <= NZ; j++) for (let k = 0; k <= NA; k++, i++) { const x = campur(-0.5, 0.5, k / NA), z = campur(-0.78, 0.001, j / NZ); a.setXYZ(i, x, Math.max(muka(x, z), dasar(x, z) - 0.003), z); } a.needsUpdate = true; gAtas.computeVertexNormals();
        roda.atur(xr, R - 0.004 - lendut(xr, ZC), ZC - 0.14);
        ciprat.atur(t); tetes.atur(t); debu.atur(t); hanyut.atur(t);
        const k = kamera(t); terapkan(camera, k, { bukaan: campur(0.014, 0.0075, segmen(t, 1.5, 5)), fokus: [0, -0.12, 0] });
      },
      overlay(ctx, t, W, H) {
        const tunjuk = (teks, ket, jangkar, ke, masuk, keluar) => label(ctx, S, { teks, ket, jangkar, ke, kotak: false, t, masuk, keluar });
        tunjuk('aspal', '', [-0.3, -0.05, 0], [0.14, 0.44], 0.5, 2.2);
        tunjuk('batu fondasi', '', [0.3, -0.3, 0], [0.3, 0.655], 0.9, 2.4);
        tunjuk('rongga berisi air', 'gerakan dilebihkan', [0.1, -0.2, 0], [0.3, 0.62], 3.6, 5.8);
        if (S.zonaAman) zonaAman(ctx, W, H);
      },
    };
  },
};
