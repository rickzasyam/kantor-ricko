// POTONG (cutaway): bidang potong beranimasi yang mengiris benda, dengan muka potong PADAT (bukan rongga tembus).
//
// Cara kerjanya (tanpa stencil): tiap mesh yang dipotong mendapat "kembaran" yang hanya menggambar sisi belakang
// (BackSide). Bila benda tertutup diiris, mata yang melihat ke celah irisan menabrak sisi belakang dinding benda itu
// sendiri; kembaran itu diwarnai rata dan diberi normal = normal bidang potong, sehingga terbaca sebagai muka potong
// yang padat dan tersinari. Syaratnya: benda harus TERTUTUP (profil lathe tertutup, silinder bertutup) dan benda yang
// berbeda tidak boleh saling tumpang-tindih (susun lapisan berdampingan, bukan bersarang).
// Garis tepi potong menyala warna aksen selama bidang bergerak, lalu meredup, supaya penonton melihat "pisau"-nya.
import * as THREE from 'three';

const MAKS = 3; // jumlah bidang maksimum (cukup untuk potongan setengah + sapuan atas-bawah + satu ekstra)

// buatPotong(akar, { bidang: [{ normal:[x,y,z], d }], irisan, warnaTepi, lebarTepi, warnaPotong, campurPotong })
// Titik dipertahankan bila normal·p + d >= 0. irisan=true (bawaan bila >1 bidang): yang dibuang hanya bagian yang
// melanggar SEMUA bidang (mis. setengah depan DAN di atas garis sapuan -> potongan menyapu dari atas ke bawah).
export function buatPotong(akar, o = {}) {
  const bidang = (o.bidang || [{ normal: [0, 0, -1], d: 0 }]).slice(0, MAKS).map((b) => new THREE.Plane(new THREE.Vector3(...b.normal).normalize(), b.d));
  const irisan = o.irisan ?? bidang.length > 1;
  const seragam = {
    uBidang: { value: Array.from({ length: MAKS }, () => new THREE.Vector4(0, 0, 0, 1e6)) },
    uTepi: { value: 0 }, uLebarTepi: { value: o.lebarTepi ?? 0.012 }, uWarnaTepi: { value: new THREE.Color(o.warnaTepi || '#ff9a3c') },
  };
  const DEF = `#define JUMLAH_BIDANG ${bidang.length}\n#define IRISAN ${irisan ? 1 : 0}\n`;
  const varyingV = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vPosDunia;')
      .replace('#include <project_vertex>', `#include <project_vertex>
        vec4 pdPot = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          pdPot = instanceMatrix * pdPot;
        #endif
        vPosDunia = (modelMatrix * pdPot).xyz;`);
  };
  const deklarasiF = DEF + 'varying vec3 vPosDunia; uniform vec4 uBidang[3]; uniform float uTepi, uLebarTepi; uniform vec3 uWarnaTepi;\n';

  // Bahan benda: dipotong oleh bidang, plus garis tepi menyala di dekat bidang (hanya di batas bagian yang dibuang).
  const terapkan = (bahan) => {
    if (bahan.userData.potong) return bahan;
    const sebelumnya = bahan.onBeforeCompile;
    bahan.clippingPlanes = bidang; bahan.clipIntersection = irisan; bahan.clipShadows = true;
    bahan.onBeforeCompile = (sh, r) => {
      sebelumnya?.call(bahan, sh, r);
      Object.assign(sh.uniforms, seragam); varyingV(sh);
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + deklarasiF)
        .replace('#include <opaque_fragment>', `
          float tepiPot = 0.0;
          for (int i = 0; i < JUMLAH_BIDANG; i++) {
            float di = dot(uBidang[i].xyz, vPosDunia) + uBidang[i].w;
            float lain = 1.0;
            for (int j = 0; j < JUMLAH_BIDANG; j++) { if (j == i) continue; float dj = dot(uBidang[j].xyz, vPosDunia) + uBidang[j].w; lain *= IRISAN == 1 ? step(dj, 0.0) : step(0.0, dj); }
            tepiPot = max(tepiPot, (1.0 - smoothstep(0.0, uLebarTepi, abs(di))) * lain);
          }
          outgoingLight += uWarnaTepi * tepiPot * uTepi * 3.0;
          #include <opaque_fragment>`);
    };
    const kunci = bahan.customProgramCacheKey.bind(bahan);
    bahan.customProgramCacheKey = () => kunci() + '|potong' + bidang.length + irisan;
    bahan.userData.potong = true; bahan.needsUpdate = true;
    return bahan;
  };

  // Bahan muka potong: sisi belakang, warna rata sedikit diwarnai, normal = normal bidang yang dilalui mata.
  const bahanTutup = (sumber, warnaKhusus) => {
    const warna = warnaKhusus ? new THREE.Color(warnaKhusus) : new THREE.Color(sumber.color || '#999').lerp(new THREE.Color(o.warnaPotong || '#e9b48a'), o.campurPotong ?? 0.18);
    const b = new THREE.MeshStandardMaterial({ color: warna, roughness: Math.max(0.45, sumber.roughness ?? 0.5), metalness: Math.min(0.55, sumber.metalness ?? 0),
      side: THREE.BackSide, clippingPlanes: bidang, clipIntersection: irisan, clipShadows: true,
      transparent: !!sumber.transparent && (sumber.opacity ?? 1) < 1, opacity: sumber.opacity ?? 1 });
    b.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, seragam); varyingV(sh);
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + deklarasiF)
        .replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
          // bidang tempat sinar mata masuk ke benda: keluar dari daerah buangan (irisan) = t terkecil,
          // masuk ke daerah tersisa (gabungan) = t terbesar, di antara bidang yang sedang "dimasuki" sinar
          vec3 arah = normalize(vPosDunia - cameraPosition);
          float tPilih = IRISAN == 1 ? 1e9 : -1e9; vec3 nPilih = uBidang[0].xyz;
          for (int i = 0; i < JUMLAH_BIDANG; i++) {
            float nd = dot(uBidang[i].xyz, arah);
            if (nd > 1e-5) {
              float tt = -(dot(uBidang[i].xyz, cameraPosition) + uBidang[i].w) / nd;
              if (IRISAN == 1 ? tt < tPilih : tt > tPilih) { tPilih = tt; nPilih = uBidang[i].xyz; }
            }
          }
          normal = normalize((viewMatrix * vec4(-nPilih, 0.0)).xyz);
          nonPerturbedNormal = normal;`);
    };
    b.customProgramCacheKey = () => 'tutupPotong' + bidang.length + irisan;
    return b;
  };

  const sudah = new Set();
  const pasang = (m) => {
    if (!m.isMesh || m.userData.tutupPotong || m.userData.tanpaPotong || sudah.has(m)) return;
    sudah.add(m);
    const daftar = [m.material, ...(m.userData.bahanLain || [])];
    for (const b of daftar) terapkan(b);
    if (m.userData.tanpaTutup) return;
    // userData.warnaPotong pada mesh = warna muka potong khusus (mis. air biru, bukan warna bahannya yang hampir putih)
    const tutup = new THREE.Mesh(m.geometry, bahanTutup(m.material, m.userData.warnaPotong));
    tutup.userData.tutupPotong = true; tutup.castShadow = false; tutup.receiveShadow = true; tutup.name = (m.name || 'mesh') + ' (muka potong)';
    m.userData.tutup = tutup;
    m.add(tutup);
  };
  akar.traverse(pasang);

  const api = {
    bidang, terapkan,
    // atur(i, normal, d) atau setel konstanta saja: api.setelD(i, d)
    setelD(i, d) { bidang[i].constant = d; },
    // kecerahan garis tepi 0..1 (naikkan saat bidang bergerak, turunkan saat diam)
    tepi(k) { seragam.uTepi.value = k; },
    // panggil sekali per frame setelah bidang diatur, supaya shader tahu posisi bidang di dunia
    perbarui() { bidang.forEach((p, i) => seragam.uBidang.value[i].set(p.normal.x, p.normal.y, p.normal.z, p.constant)); },
    // sembunyikan/tampilkan potongan seluruhnya tanpa membangun ulang shader
    aktif(ya) { for (const p of bidang) if (!ya) p.constant = 1e6; },
    // tambahkan mesh baru (mis. dibuat setelah potong dipasang)
    tambah(objek) { objek.traverse(pasang); },
  };
  api.perbarui();
  return api;
}
