// KARAKTER: figurin manusia bergaya matte editorial (Fern/Hoog style) berambut simpel & ringan + rig tangan close-up.
// Dipakai saat cerita memang butuh interaksi manusia (Jalur 2: pembuka situasional; Jalur 3: cerita sosial/What If),
// bukan dipaksa di semua video benda murni. Tinggi baku ~1,70 m (sol sepatu menapak y = 0, menghadap +Z).
import * as THREE from 'three';
import { kotakBulat, lathe, pasang } from './bentuk.js';
import {
  WARNA_KULIT,
  GAYA_RAMBUT,
  PERAN_KARAKTER,
  DAFTAR_POSE,
  POSE_JARI,
  DAFTAR_EKSPRESI,
  EKSPRESI_BAKU_POSE,
  hitungPose,
  campurPose,
  hitungPoseJari,
  hitungEkspresi,
} from './karakter-pose.js';

export {
  WARNA_KULIT,
  GAYA_RAMBUT,
  PERAN_KARAKTER,
  DAFTAR_POSE,
  POSE_JARI,
  DAFTAR_EKSPRESI,
  EKSPRESI_BAKU_POSE,
  hitungPose,
  campurPose,
  hitungPoseJari,
  hitungEkspresi,
};

const matKulit = (warna) =>
  new THREE.MeshPhysicalMaterial({
    color: warna,
    roughness: 0.72,
    metalness: 0,
    sheen: 0.28,
    sheenRoughness: 0.78,
    sheenColor: new THREE.Color('#f4dcc8'),
  });

const matKain = (warna, sisi = THREE.FrontSide) =>
  new THREE.MeshPhysicalMaterial({
    color: warna,
    roughness: 0.88,
    metalness: 0,
    sheen: 0.36,
    sheenRoughness: 0.88,
    sheenColor: new THREE.Color('#ffffff'),
    side: sisi,
  });

const matRambut = (warna) =>
  new THREE.MeshPhysicalMaterial({
    color: warna,
    roughness: 0.64,
    metalness: 0,
    sheen: 0.22,
    sheenRoughness: 0.68,
    sheenColor: new THREE.Color('#d8cfc6'),
  });

const matSepatu = (warna) => new THREE.MeshStandardMaterial({ color: warna, roughness: 0.54, metalness: 0.04 });
const matKuningan = () => new THREE.MeshStandardMaterial({ color: '#c8a25a', roughness: 0.30, metalness: 0.86 });

// Profil halus berbasis kurva spline agar permukaan badan & kain bebas garis patahan horizontal.
function latheHalus(titikXY, segmenPutar = 36, segmenKurva = 28) {
  const kurva = new THREE.SplineCurve(titikXY.map(([x, y]) => new THREE.Vector2(x, y)));
  const g = new THREE.LatheGeometry(kurva.getPoints(segmenKurva), segmenPutar);
  g.computeVertexNormals();
  return g;
}

// Tudung rambut miring ke belakang: garis rambut jatuh rapi di atas dahi, melingkari pelipis, dan menutup tengkuk.
// Pusat batok kepala di [0, 0.145, 0] skala (0.89, 1.08, 0.96) * 0.094 -> jari (0.084, 0.102, 0.090).
function buatKapRambut(induk, mat, o = {}) {
  const r = o.r ?? 0.103;
  const phi = o.phi ?? Math.PI * 0.55;
  const kap = pasang(
    induk,
    new THREE.SphereGeometry(r, 32, 22, 0, Math.PI * 2, 0, phi),
    mat,
    [0, o.y ?? 0.146, o.z ?? -0.004]
  );
  kap.scale.set(o.sx ?? 0.93, o.sy ?? 1.11, o.sz ?? 1.01);
  kap.rotation.x = o.rotX ?? -0.56;
  return kap;
}

// Bangun rambut simpel (2-8 mesh ringan) di sekitar kepala ovoid. Jika memakai helm/topi ketat, rambut bagian atas dirapikan.
function bangunRambut(induk, gaya, warna, pakaiTopiKetat = false) {
  if (!gaya || gaya === 'botak') return;
  const g = new THREE.Group();
  g.name = 'rambut';
  const m = matRambut(warna);

  if (pakaiTopiKetat && gaya !== 'hijab' && gaya !== 'wig-voc') {
    // Hanya tudung bawah & pelipis tipis agar tidak menembus helm atau topi bengkel
    buatKapRambut(g, m, { r: 0.099, phi: Math.PI * 0.54, rotX: -0.62 });
    induk.add(g);
    return;
  }

  if (gaya === 'pendek') {
    // Potongan pendek rapi menyatu mulus ke ubun-ubun (tanpa gundukan terpisah) + poni samping lembut
    buatKapRambut(g, m, { r: 0.104, phi: Math.PI * 0.55, rotX: -0.54 });
    const jambul = pasang(g, new THREE.SphereGeometry(0.072, 22, 16), m, [-0.014, 0.208, 0.022]);
    jambul.scale.set(1.16, 0.62, 1.08);
    jambul.rotation.set(-0.20, -0.12, 0.14);
    for (const sx of [-1, 1]) {
      const pelipis = pasang(g, new THREE.CapsuleGeometry(0.010, 0.028, 6, 10), m, [sx * 0.082, 0.148, 0.014]);
      pelipis.scale.set(0.65, 1.0, 1.15);
      pelipis.rotation.set(0.18, 0, -sx * 0.08);
    }
  } else if (gaya === 'klimis') {
    // Sisir belakang rapi berkontur ramping ala pekerja kantoran
    buatKapRambut(g, m, { r: 0.103, phi: Math.PI * 0.53, rotX: -0.56 });
    const sisir = pasang(g, new THREE.SphereGeometry(0.074, 24, 16), m, [-0.008, 0.212, 0.014]);
    sisir.scale.set(1.10, 0.56, 1.24);
    sisir.rotation.set(-0.24, -0.05, 0.06);
  } else if (gaya === 'ikal') {
    // Mahkota rambut ikal lembut (semua gumpalan bertumpu rapi di atas garis dahi)
    buatKapRambut(g, m, { r: 0.104, phi: Math.PI * 0.56, rotX: -0.54 });
    const gumpal = [
      [-0.048, 0.218, 0.032, 0.042],
      [0.006, 0.228, 0.038, 0.046],
      [0.054, 0.216, 0.026, 0.040],
      [-0.074, 0.188, -0.010, 0.044],
      [0.074, 0.188, -0.010, 0.044],
      [-0.046, 0.208, -0.054, 0.048],
      [0.046, 0.208, -0.054, 0.048],
      [0.0, 0.162, -0.078, 0.052],
    ];
    for (const [gx, gy, gz, gr] of gumpal) {
      pasang(g, new THREE.SphereGeometry(gr, 18, 14), m, [gx, gy, gz]);
    }
  } else if (gaya === 'bob') {
    // Rambut sebahu membingkai rahang dari samping-belakang + poni melengkung rapi di atas dahi
    buatKapRambut(g, m, { r: 0.105, phi: Math.PI * 0.55, rotX: -0.54 });
    for (const sx of [-1, 1]) {
      const sisi = pasang(g, new THREE.CapsuleGeometry(0.038, 0.125, 10, 16), m, [sx * 0.084, 0.106, -0.020]);
      sisi.scale.set(0.68, 1.0, 1.26);
      sisi.rotation.set(0.08, 0, sx * 0.09);
    }
    const blk = pasang(g, new THREE.CapsuleGeometry(0.070, 0.115, 10, 18), m, [0, 0.108, -0.055]);
    blk.scale.set(1.24, 1.0, 0.68);
    const poni = pasang(g, new THREE.SphereGeometry(0.062, 20, 14), m, [0.020, 0.208, 0.044]);
    poni.scale.set(1.22, 0.46, 0.72);
    poni.rotation.set(0.22, 0.12, -0.20);
  } else if (gaya === 'kuncir') {
    // Rambut ditarik rapi ke belakang + ikat kain + ekor kuncir melengkung
    buatKapRambut(g, m, { r: 0.103, phi: Math.PI * 0.56, rotX: -0.56 });
    const ikat = pasang(g, new THREE.TorusGeometry(0.026, 0.0085, 10, 18), matKain('#c98752'), [0, 0.146, -0.104]);
    ikat.rotation.x = 0.25;
    const ekor = pasang(
      g,
      latheHalus(
        [
          [0.001, 0.0],
          [0.022, -0.005],
          [0.036, -0.060],
          [0.031, -0.135],
          [0.014, -0.195],
          [0.001, -0.210],
        ],
        22,
        20
      ),
      m,
      [0, 0.142, -0.112]
    );
    ekor.rotation.x = 0.24;
  } else if (gaya === 'hijab') {
    // Kerudung kain matte modern: tudung melingkar rapi di belakang wajah + bingkai oval + juntai bahu mulus
    const kain = matKain(warna);
    buatKapRambut(g, kain, { r: 0.108, phi: Math.PI * 0.60, rotX: -0.60, y: 0.150, z: -0.014, sx: 0.96, sy: 1.09, sz: 1.03 });
    const bingkai = pasang(g, new THREE.TorusGeometry(0.084, 0.016, 14, 30), kain, [0, 0.146, 0.016]);
    bingkai.scale.set(0.95, 1.12, 0.85);
    bingkai.rotation.x = -0.20;
    const juntai = pasang(
      g,
      latheHalus(
        [
          [0.001, -0.145],
          [0.162, -0.142],
          [0.148, -0.065],
          [0.098, 0.020],
          [0.082, 0.064],
          [0.001, 0.064],
        ],
        32,
        20
      ),
      kain,
      [0, 0.014, -0.006]
    );
    juntai.scale.set(1.12, 1.0, 0.86);
  } else if (gaya === 'wig-voc') {
    // Wig putih ikal abad 17 khas pejabat VOC: tudung belakang + gulungan ikal di sisi kiri-kanan
    const w = matRambut(warna || '#ebe6dc');
    buatKapRambut(g, w, { r: 0.103, phi: Math.PI * 0.54, rotX: -0.56 });
    for (const sx of [-1, 1]) {
      const atasSisi = pasang(g, new THREE.SphereGeometry(0.044, 16, 12), w, [sx * 0.040, 0.218, 0.018]);
      atasSisi.scale.set(1.0, 0.62, 1.15);
      for (let i = 0; i < 3; i++) {
        const rol = pasang(
          g,
          new THREE.SphereGeometry(0.036 - i * 0.0025, 16, 12),
          w,
          [sx * (0.092 + i * 0.005), 0.155 - i * 0.048, -0.014 - i * 0.006]
        );
        rol.scale.set(0.84, 0.90, 1.24);
      }
    }
    const blk = pasang(g, new THREE.CapsuleGeometry(0.064, 0.115, 8, 16), w, [0, 0.105, -0.056]);
    blk.scale.set(1.24, 1.0, 0.70);
  }

  induk.add(g);
}

// Bangun topi / helm modular pas di atas kepala ovoid (puncak y = 0.246).
function bangunTopi(induk, jenis) {
  if (!jenis) return;
  const g = new THREE.Group();
  g.name = `topi_${jenis}`;

  if (jenis === 'tricorn') {
    const felt = matKain('#1d242e');
    const emas = matKuningan();
    pasang(g, new THREE.CylinderGeometry(0.084, 0.096, 0.076, 26), felt, [0, 0.254, -0.006]);
    const sh = new THREE.Shape();
    sh.moveTo(0, 0.178);
    sh.quadraticCurveTo(0.15, 0.055, 0.162, -0.125);
    sh.quadraticCurveTo(0, -0.152, -0.162, -0.125);
    sh.quadraticCurveTo(-0.15, 0.055, 0, 0.178);
    const tepiGeo = new THREE.ExtrudeGeometry(sh, { depth: 0.012, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 2 });
    tepiGeo.rotateX(Math.PI / 2);
    pasang(g, tepiGeo, felt, [0, 0.230, -0.004]);
    for (const [ang, x, z] of [[0, 0, -0.106], [2.1, 0.095, 0.048], [-2.1, -0.095, 0.048]]) {
      const lipat = pasang(g, kotakBulat(0.18, 0.048, 0.013, 0.005, 2), felt, [x, 0.248, z]);
      lipat.rotation.y = ang;
      lipat.rotation.x = 0.22;
      const lis = pasang(g, kotakBulat(0.178, 0.009, 0.015, 0.003, 2), emas, [x, 0.270, z]);
      lis.rotation.y = ang;
      lis.rotation.x = 0.22;
    }
    pasang(g, new THREE.CylinderGeometry(0.097, 0.099, 0.016, 26), emas, [0, 0.235, -0.006]);
  } else if (jenis === 'topi-lebar') {
    const felt = matKain('#332820');
    pasang(g, new THREE.CylinderGeometry(0.080, 0.096, 0.088, 26), felt, [0, 0.262, -0.006]);
    pasang(g, new THREE.CylinderGeometry(0.178, 0.184, 0.013, 28), felt, [0, 0.224, -0.006]);
    pasang(g, new THREE.CylinderGeometry(0.098, 0.099, 0.016, 26), matKuningan(), [0, 0.236, -0.006]);
  } else if (jenis === 'topi-bengkel') {
    const kain = matKain('#273545');
    buatKapRambut(g, kain, { r: 0.106, phi: Math.PI * 0.48, rotX: -0.32, y: 0.154, z: -0.005, sx: 0.94, sy: 1.09, sz: 1.02 });
    const pet = pasang(g, kotakBulat(0.145, 0.010, 0.092, 0.005, 3), kain, [0, 0.194, 0.096]);
    pet.rotation.x = 0.10;
  } else if (jenis === 'helm') {
    const cangkang = new THREE.MeshPhysicalMaterial({ color: '#2b333d', roughness: 0.28, metalness: 0.08, clearcoat: 0.68, clearcoatRoughness: 0.18 });
    const visor = new THREE.MeshPhysicalMaterial({ color: '#1b2430', roughness: 0.08, transparent: true, opacity: 0.50, clearcoat: 0.9 });
    const kubah = pasang(g, new THREE.SphereGeometry(0.116, 28, 20, 0, Math.PI * 2, 0, Math.PI * 0.62), cangkang, [0, 0.158, -0.008]);
    kubah.scale.set(0.98, 1.04, 1.05);
    kubah.rotation.x = -0.22;
    const kaca = pasang(g, new THREE.CylinderGeometry(0.118, 0.116, 0.072, 24, 1, true, -Math.PI * 0.36, Math.PI * 0.72), visor, [0, 0.156, 0.004]);
    kaca.castShadow = false;
  }

  induk.add(g);
}

// Proyeksi titik (x, y) tepat ke permukaan depan batok kepala ovoid [0, 0.145, 0] agar garis wajah menempel rapi tanpa mengambang.
function titikWajah(x, y, lebih = 0.0028) {
  const rx = 0.094 * 0.89;
  const ry = 0.094 * 1.08;
  const rz = 0.094 * 0.96;
  const ny = (y - 0.145) / ry;
  const nx = x / rx;
  const sisa = Math.max(0.02, 1 - nx * nx - ny * ny);
  return new THREE.Vector3(x, y, rz * Math.sqrt(sisa) + lebih);
}

// Bangun wajah emotikon sederhana: mata titik kecil, garis hidung tipis, alis dinamis, & 6 preset mulut ekspresif.
function bangunWajahMinimal(kepala, warnaRambut) {
  const mGaris = new THREE.MeshStandardMaterial({ color: '#241e1a', roughness: 0.56 });
  const mHidung = new THREE.MeshStandardMaterial({ color: '#5c4030', roughness: 0.65 });
  const mAlis = matRambut(warnaRambut || '#241e1a');

  // Mata titik kecil di permukaan wajah
  for (const sx of [-1, 1]) {
    const pMata = titikWajah(sx * 0.030, 0.153, 0.0012);
    const mata = pasang(kepala, new THREE.SphereGeometry(0.0080, 14, 12), mGaris, [pMata.x, pMata.y, pMata.z]);
    mata.scale.set(0.92, 1.12, 0.48);
  }

  // Garis hidung halus bergaya emotikon/ilustrasi (garis vertikal tipis + lengkung ujung lembut)
  const kurvaHidung = new THREE.CatmullRomCurve3([
    titikWajah(0.0, 0.146, 0.0030),
    titikWajah(0.0, 0.135, 0.0048),
    titikWajah(0.001, 0.126, 0.0052),
    titikWajah(-0.005, 0.123, 0.0036),
  ]);
  const garisHidung = pasang(kepala, new THREE.TubeGeometry(kurvaHidung, 14, 0.0023, 8, false), mHidung, [0, 0, 0], 'garisHidung');
  garisHidung.castShadow = false;

  // Alis kanan (-X) & kiri (+X) dalam grup sendi agar bisa naik/turun/miring mengikuti ekspresi
  const buatAlis = (sx, nama) => {
    const pAlis = titikWajah(sx * 0.030, 0.172, 0.0020);
    const g = new THREE.Group();
    g.name = nama;
    g.position.set(pAlis.x, pAlis.y, pAlis.z);
    g.userData.yDasar = pAlis.y;
    const bilah = pasang(g, kotakBulat(0.023, 0.0046, 0.0046, 0.002, 2), mAlis, [0, 0, 0]);
    bilah.castShadow = false;
    kepala.add(g);
    return g;
  };
  const alisKanan = buatAlis(-1, 'alisKanan');
  const alisKiri = buatAlis(1, 'alisKiri');

  // 6 bentuk mulut emotikon yang menempel rapi di kontur wajah
  const buatGarisMulut = (titikXY, r = 0.0028) => {
    const kurva = new THREE.CatmullRomCurve3(titikXY.map(([x, y]) => titikWajah(x, y, 0.0026)));
    const m = pasang(kepala, new THREE.TubeGeometry(kurva, 16, r, 8, false), mGaris, [0, 0, 0]);
    m.castShadow = false;
    // Bulatkan kedua ujung garis mulut agar rapi seperti coretan pena
    for (const pt of [titikXY[0], titikXY[titikXY.length - 1]]) {
      const p = titikWajah(pt[0], pt[1], 0.0026);
      const ujung = pasang(m, new THREE.SphereGeometry(r, 8, 8), mGaris, [p.x, p.y, p.z]);
      ujung.castShadow = false;
    }
    return m;
  };

  const pKaget = titikWajah(0, 0.104, 0.0026);
  const mulutKaget = pasang(kepala, new THREE.TorusGeometry(0.0088, 0.0027, 10, 20), mGaris, [pKaget.x, pKaget.y, pKaget.z]);
  mulutKaget.scale.set(0.86, 1.12, 0.65);
  mulutKaget.rotation.x = 0.32;
  mulutKaget.castShadow = false;

  const mulut = {
    netral: buatGarisMulut([[-0.015, 0.106], [0, 0.103], [0.015, 0.106]]),
    senyum: buatGarisMulut([[-0.022, 0.110], [-0.011, 0.103], [0, 0.101], [0.011, 0.103], [0.022, 0.110]]),
    bingung: buatGarisMulut([[-0.018, 0.103], [-0.005, 0.107], [0.007, 0.104], [0.019, 0.108]]),
    lemas: buatGarisMulut([[-0.019, 0.100], [0, 0.107], [0.019, 0.100]]),
    kaget: mulutKaget,
    serius: buatGarisMulut([[-0.017, 0.105], [0, 0.105], [0.017, 0.105]]),
  };

  return { alisKanan, alisKiri, mulut };
}

/**
 * Bangun karakter manusia bergaya matte editorial berambut simpel & sendi lengkap.
 * Mengembalikan { akar, sendi, peganganKiri, peganganKanan, tinggi, aturPose(pose), setPose(nama, t, opsi), setEkspresi(nama) }.
 */
export function buatKarakter(opsi = {}) {
  const peranNama = opsi.peran && PERAN_KARAKTER[opsi.peran] ? opsi.peran : 'warga';
  const cfg = Object.assign({}, PERAN_KARAKTER[peranNama], opsi);
  const warnaKulit = WARNA_KULIT[cfg.warnaKulit] ?? cfg.warnaKulit ?? WARNA_KULIT.sawo;
  const wajah = cfg.wajah ?? 'minimal'; // 'minimal' (bawaan: mata titik, garis hidung, mulut emotikon) | 'editorial' (polos)

  const akar = new THREE.Group();
  akar.name = opsi.nama || `karakter_${peranNama}`;

  const mKulit = matKulit(warnaKulit);
  const mBaju = matKain(cfg.warnaBaju);
  const mCelana = matKain(cfg.warnaCelana);
  const mSepatu = matSepatu(cfg.warnaSepatu);
  const mPutih = matKain('#f2ede2');
  const mEmas = matKuningan();

  // ── PINGGUL (y = 0.885 m; sol sepatu menapak tepat di y = 0.00) ────────────────────────
  const pinggul = new THREE.Group();
  pinggul.name = 'pinggul';
  pinggul.position.set(0, 0.885, 0);
  akar.add(pinggul);

  // Pangkal celana ramping selaras dengan paha (tanpa tonjolan mencolok)
  const panggul = pasang(pinggul, new THREE.CylinderGeometry(0.128, 0.120, 0.115, 28), mCelana, [0, -0.042, 0], 'panggul');
  panggul.scale.set(1.02, 1.0, 0.64);

  // ── TORSO (profil spline mulus bebas garis patahan, hem baju menutupi pinggang) ────────
  const torso = new THREE.Group();
  torso.name = 'torso';
  torso.position.set(0, 0.015, 0);
  pinggul.add(torso);

  const badanGeo = latheHalus(
    [
      [0.001, -0.068],
      [0.130, -0.066],
      [0.138, -0.045],
      [0.138, 0.060],
      [0.144, 0.190],
      [0.158, 0.340],
      [0.150, 0.425],
      [0.098, 0.474],
      [0.050, 0.496],
      [0.001, 0.496],
    ],
    38,
    34
  );
  const badan = pasang(torso, badanGeo, mBaju, [0, 0, 0], 'badan');
  badan.scale.set(1.04, 1.0, 0.64);

  // Detail kostum di torso
  if (cfg.kerah) {
    const kerah = pasang(torso, new THREE.TorusGeometry(0.056, 0.012, 12, 26), mBaju, [0, 0.484, 0.004]);
    kerah.rotation.x = Math.PI / 2 + 0.12;
  }
  if (cfg.tunik) {
    const hem = pasang(
      torso,
      latheHalus(
        [
          [0.001, -0.220],
          [0.168, -0.216],
          [0.158, -0.140],
          [0.142, -0.055],
          [0.138, 0.040],
          [0.001, 0.040],
        ],
        36,
        26
      ),
      mBaju,
      [0, 0.0, 0]
    );
    hem.scale.set(1.045, 1.0, 0.655);
  }
  if (cfg.lanyard) {
    const mTali = matKain(cfg.warnaLanyard || '#b8723d');
    const kurvaTali = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.054, 0.482, 0.022),
      new THREE.Vector3(-0.042, 0.375, 0.112),
      new THREE.Vector3(0, 0.255, 0.112),
      new THREE.Vector3(0.042, 0.375, 0.112),
      new THREE.Vector3(0.054, 0.482, 0.022),
    ]);
    pasang(torso, new THREE.TubeGeometry(kurvaTali, 24, 0.0056, 8, false), mTali, [0, 0, 0], 'taliLanyard');
    pasang(torso, kotakBulat(0.062, 0.088, 0.007, 0.003, 2), mPutih, [0, 0.204, 0.110], 'kartuDada');
    pasang(torso, kotakBulat(0.052, 0.018, 0.008, 0.002, 2), mTali, [0, 0.231, 0.112]);
  }
  if (cfg.jasPanjang) {
    // Jas panjang pejabat VOC: rompi krem-emas + kancing kuningan + ekor jas melingkar terbuka di depan
    const mRompi = matKain(cfg.warnaRompi || '#c7a467');
    const rompi = pasang(torso, kotakBulat(0.102, 0.35, 0.026, 0.012, 3), mRompi, [0, 0.205, 0.095]);
    rompi.scale.set(1, 1, 0.75);
    for (let i = 0; i < 4; i++) {
      pasang(torso, new THREE.SphereGeometry(0.0082, 10, 8), mEmas, [0, 0.315 - i * 0.068, 0.109]);
    }
    for (const sx of [-1, 1]) {
      const kerahJas = pasang(torso, kotakBulat(0.034, 0.24, 0.016, 0.006, 2), mEmas, [sx * 0.062, 0.31, 0.094]);
      kerahJas.rotation.z = sx * 0.15;
    }
    // Rok jas belah depan melingkari samping & belakang panggul (ramping, tidak seperti kantong kotak)
    const mJasDouble = matKain(cfg.warnaBaju, THREE.DoubleSide);
    const ekorJas = pasang(
      torso,
      new THREE.CylinderGeometry(0.140, 0.172, 0.30, 32, 1, true, Math.PI * 0.22, Math.PI * 1.56),
      mJasDouble,
      [0, -0.185, 0]
    );
    ekorJas.scale.set(1.04, 1.0, 0.68);
  }
  if (cfg.jabot) {
    for (let i = 0; i < 3; i++) {
      const renda = pasang(torso, kotakBulat(0.052 - i * 0.008, 0.034, 0.018, 0.008, 3), mPutih, [0, 0.436 - i * 0.026, 0.096 + i * 0.004]);
      renda.rotation.x = -0.14;
    }
  }
  if (cfg.selempang) {
    // Sabuk kulit + selempang melingkari dada & punggung dengan jarak aman dari permukaan baju
    const mKulitSabuk = matSepatu('#2b2018');
    const sabuk = pasang(torso, new THREE.CylinderGeometry(0.145, 0.145, 0.038, 30), mKulitSabuk, [0, -0.01, 0]);
    sabuk.scale.set(1.05, 1, 0.67);
    pasang(torso, kotakBulat(0.048, 0.044, 0.016, 0.005, 2), mEmas, [0, -0.01, 0.104]);
    const kurvaSl = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.118, 0.456, 0.048),
      new THREE.Vector3(-0.062, 0.365, 0.116),
      new THREE.Vector3(0.036, 0.180, 0.114),
      new THREE.Vector3(0.144, -0.010, 0.030),
      new THREE.Vector3(0.036, 0.180, -0.114),
      new THREE.Vector3(-0.062, 0.365, -0.116),
      new THREE.Vector3(-0.118, 0.456, 0.048),
    ]);
    pasang(torso, new THREE.TubeGeometry(kurvaSl, 36, 0.014, 10, false), mKulitSabuk, [0, 0, 0], 'selempang');
  }

  // ── LEHER & KEPALA (y lokal = 0.485 m di torso) ────────────────────────────────────────
  const kepala = new THREE.Group();
  kepala.name = 'kepala';
  kepala.position.set(0, 0.485, 0);
  torso.add(kepala);

  pasang(kepala, new THREE.CylinderGeometry(0.039, 0.046, 0.095, 22), mKulit, [0, 0.030, -0.004], 'leher');

  const batok = pasang(kepala, new THREE.SphereGeometry(0.094, 34, 26), mKulit, [0, 0.145, 0], 'batokKepala');
  batok.scale.set(0.89, 1.08, 0.96);

  for (const sx of [-1, 1]) {
    const tel = pasang(kepala, new THREE.SphereGeometry(0.018, 12, 10), mKulit, [sx * 0.082, 0.138, -0.006]);
    tel.scale.set(0.52, 1.25, 0.82);
  }
  let fiturWajah = null;
  if (wajah === 'minimal') {
    // Sedikit tonjolan lembut di bawah garis hidung agar tetap berdimensi saat tampak samping
    const hidungTipis = pasang(kepala, new THREE.CapsuleGeometry(0.0068, 0.010, 6, 10), mKulit, [0, 0.132, 0.088]);
    hidungTipis.rotation.x = -0.20;
    fiturWajah = bangunWajahMinimal(kepala, cfg.warnaRambut);
  } else {
    const hidung = pasang(kepala, new THREE.CapsuleGeometry(0.009, 0.014, 6, 10), mKulit, [0, 0.134, 0.089]);
    hidung.rotation.x = -0.22;
  }

  const topiKetat = cfg.topi === 'helm' || cfg.topi === 'topi-bengkel';
  bangunRambut(kepala, cfg.rambut, cfg.warnaRambut, topiKetat);
  bangunTopi(kepala, cfg.topi);

  // ── LENGAN KANAN (-X) & KIRI (+X) ──────────────────────────────────────────────────────
  function buatLengan(sisi) {
    const nama = sisi < 0 ? 'Kanan' : 'Kiri';
    const bahu = new THREE.Group();
    bahu.name = `bahu${nama}`;
    bahu.position.set(sisi * 0.154, 0.415, 0);
    torso.add(bahu);

    pasang(bahu, new THREE.CapsuleGeometry(0.042, 0.210, 12, 20), mBaju, [0, -0.115, 0]);

    const siku = new THREE.Group();
    siku.name = `siku${nama}`;
    siku.position.set(0, -0.238, 0);
    bahu.add(siku);

    const mBawah = cfg.lenganPendek ? mKulit : mBaju;
    pasang(siku, new THREE.CapsuleGeometry(0.038, 0.195, 12, 20), mBawah, [0, -0.105, 0]);
    if (!cfg.lenganPendek && cfg.jasPanjang) {
      pasang(siku, new THREE.CylinderGeometry(0.040, 0.039, 0.026, 20), mPutih, [0, -0.210, 0]);
    }

    const pergelangan = new THREE.Group();
    pergelangan.name = `pergelangan${nama}`;
    pergelangan.position.set(0, -0.226, 0);
    siku.add(pergelangan);

    const telapak = pasang(pergelangan, new THREE.SphereGeometry(0.030, 16, 12), mKulit, [0, -0.028, 0.004]);
    telapak.scale.set(0.84, 1.25, 0.56);
    const jariPad = pasang(pergelangan, new THREE.CapsuleGeometry(0.020, 0.026, 8, 14), mKulit, [0, -0.072, 0.011]);
    jariPad.scale.set(1.05, 1.0, 0.62);
    jariPad.rotation.x = -0.26;
    const jempol = pasang(pergelangan, new THREE.CapsuleGeometry(0.0085, 0.024, 6, 12), mKulit, [-sisi * 0.024, -0.034, 0.016]);
    jempol.rotation.set(-0.35, 0, sisi * 0.45);

    const pegangan = new THREE.Group();
    pegangan.name = `pegangan${nama}`;
    pegangan.position.set(0, -0.056, 0.030);
    pegangan.rotation.x = Math.PI / 2;
    pergelangan.add(pegangan);

    return { bahu, siku, pergelangan, pegangan };
  }

  const lenganKanan = buatLengan(-1);
  const lenganKiri = buatLengan(1);

  // ── KAKI KANAN (-X) & KIRI (+X): menapak tepat di y = 0.00 ────────────────────────────
  function buatKaki(sisi) {
    const nama = sisi < 0 ? 'Kanan' : 'Kiri';
    const paha = new THREE.Group();
    paha.name = `paha${nama}`;
    paha.position.set(sisi * 0.076, -0.050, 0);
    pinggul.add(paha);

    pasang(paha, new THREE.CapsuleGeometry(0.053, 0.335, 12, 20), mCelana, [0, -0.185, 0]);

    const lutut = new THREE.Group();
    lutut.name = `lutut${nama}`;
    lutut.position.set(0, -0.380, 0);
    paha.add(lutut);

    pasang(lutut, new THREE.CapsuleGeometry(0.046, 0.345, 12, 20), mCelana, [0, -0.185, 0]);

    // Sol menapak di y = 0.00 (0.885 - 0.050 - 0.380 - 0.380 - 0.075 = 0.000)
    const kaki = new THREE.Group();
    kaki.name = `kaki${nama}`;
    kaki.position.set(0, -0.380, 0);
    lutut.add(kaki);

    pasang(kaki, kotakBulat(0.078, 0.056, 0.172, 0.024, 4), mSepatu, [0, -0.036, 0.036], `sepatu${nama}`);
    pasang(kaki, kotakBulat(0.082, 0.016, 0.176, 0.006, 2), matSepatu('#1c1917'), [0, -0.067, 0.036]);

    return { paha, lutut, kaki };
  }

  const kakiKanan = buatKaki(-1);
  const kakiKiri = buatKaki(1);

  const sendi = {
    pinggul,
    torso,
    kepala,
    bahuKanan: lenganKanan.bahu,
    sikuKanan: lenganKanan.siku,
    pergelanganKanan: lenganKanan.pergelangan,
    bahuKiri: lenganKiri.bahu,
    sikuKiri: lenganKiri.siku,
    pergelanganKiri: lenganKiri.pergelangan,
    pahaKanan: kakiKanan.paha,
    lututKanan: kakiKanan.lutut,
    pahaKiri: kakiKiri.paha,
    lututKiri: kakiKiri.lutut,
  };

  if (opsi.tinggi) akar.scale.setScalar(opsi.tinggi / 1.70);

  const kar = {
    akar,
    sendi,
    wajah,
    fiturWajah,
    peganganKanan: lenganKanan.pegangan,
    peganganKiri: lenganKiri.pegangan,
    tinggi: opsi.tinggi ?? 1.70,
    aturPose(p) {
      aturPose(kar, p);
    },
    setPose(nama, t = 0, o = {}) {
      poseKarakter(kar, nama, t, o);
    },
    setEkspresi(nama) {
      aturEkspresi(kar, nama);
    },
  };
  const poseAwal = opsi.pose ?? 'diam';
  poseKarakter(kar, poseAwal, 0, opsi.ekspresi ? { ekspresi: opsi.ekspresi } : {});
  return kar;
}

/** Atur ekspresi wajah emotikon ('netral' | 'senyum' | 'bingung' | 'lemas' | 'kaget' | 'serius'). */
export function aturEkspresi(kar, nama = 'netral') {
  if (!kar.fiturWajah) return;
  const e = hitungEkspresi(nama);
  const { alisKanan, alisKiri, mulut } = kar.fiturWajah;
  alisKanan.position.y = alisKanan.userData.yDasar + e.alisKananY;
  alisKanan.rotation.z = e.alisKananZ;
  alisKiri.position.y = alisKiri.userData.yDasar + e.alisKiriY;
  alisKiri.rotation.z = e.alisKiriZ;
  for (const [kunci, mesh] of Object.entries(mulut)) {
    mesh.visible = kunci === e.nama;
  }
}

/** Terapkan objek sudut pose (hasil hitungPose / campurPose) ke sendi karakter. */
export function aturPose(kar, p) {
  const s = kar.sendi;
  s.pinggul.position.y = 0.885 + (p.pinggulY ?? 0);
  s.pinggul.position.z = p.pinggulZ ?? 0;
  s.torso.rotation.set(p.torsoX ?? 0, p.torsoY ?? 0, p.torsoZ ?? 0);
  s.kepala.rotation.set(p.kepalaX ?? 0, p.kepalaY ?? 0, p.kepalaZ ?? 0);
  s.bahuKanan.rotation.set(p.bahuKananX ?? 0, p.bahuKananY ?? 0, p.bahuKananZ ?? -0.07);
  s.sikuKanan.rotation.x = p.sikuKananX ?? -0.14;
  s.bahuKiri.rotation.set(p.bahuKiriX ?? 0, p.bahuKiriY ?? 0, p.bahuKiriZ ?? 0.07);
  s.sikuKiri.rotation.x = p.sikuKiriX ?? -0.14;
  s.pahaKanan.rotation.set(p.pahaKananX ?? 0, 0, p.pahaKananZ ?? -0.015);
  s.lututKanan.rotation.x = p.lututKananX ?? 0;
  s.pahaKiri.rotation.set(p.pahaKiriX ?? 0, 0, p.pahaKiriZ ?? 0.015);
  s.lututKiri.rotation.x = p.lututKiriX ?? 0;
}

/** Atur pose karakter berdasarkan nama preset pada waktu t (+ otomatis set ekspresi bawaan pose kecuali ditimpa). */
export function poseKarakter(kar, nama = 'diam', t = 0, opsi = {}) {
  aturPose(kar, hitungPose(nama, t, opsi));
  if (kar.fiturWajah && opsi.ekspresi !== false) {
    aturEkspresi(kar, opsi.ekspresi ?? EKSPRESI_BAKU_POSE[nama] ?? 'netral');
  }
}

/** Transisi mulus dari poseA ke poseB dengan faktor u [0..1] pada waktu t. */
export function transisiPose(kar, poseA, poseB, u, t = 0, opsiA = {}, opsiB = {}) {
  aturPose(kar, campurPose(hitungPose(poseA, t, opsiA), hitungPose(poseB, t, opsiB), u));
  if (kar.fiturWajah) {
    const eksp = u < 0.5 ? (opsiA.ekspresi ?? EKSPRESI_BAKU_POSE[poseA] ?? 'netral') : (opsiB.ekspresi ?? EKSPRESI_BAKU_POSE[poseB] ?? 'netral');
    aturEkspresi(kar, eksp);
  }
}

/**
 * Rig tangan & lengan bawah close-up yang natural (5 jari 2 ruas + buku jari halus + manset kain + titik pegangan).
 * Satuan baku meter (ujung jari menghadap +Z, telapak menghadap -Y). Gunakan `skala` (mis. 10 untuk scene 1 dm).
 */
export function buatTanganHalus(opsi = {}) {
  const sisi = opsi.sisi === -1 ? -1 : 1; // 1 = tangan kanan, -1 = tangan kiri
  const warnaKulit = WARNA_KULIT[opsi.warnaKulit] ?? opsi.warnaKulit ?? WARNA_KULIT.sawo;
  const warnaLengan = opsi.warnaLengan ?? '#3f5264';
  const mKulit = matKulit(warnaKulit);
  const mLengan = matKain(warnaLengan);
  const mManset = matKain(opsi.warnaManset ?? '#e8e2d7');

  const akar = new THREE.Group();
  akar.name = opsi.nama || (sisi > 0 ? 'tanganKananHalus' : 'tanganKiriHalus');

  const lenganBawah = pasang(akar, new THREE.CylinderGeometry(0.031, 0.044, 0.28, 24), mLengan, [0, 0, -0.155]);
  lenganBawah.rotation.x = Math.PI / 2;
  const manset = pasang(akar, new THREE.CylinderGeometry(0.034, 0.037, 0.038, 24), mManset, [0, 0, -0.032]);
  manset.rotation.x = Math.PI / 2;
  pasang(akar, new THREE.SphereGeometry(0.029, 18, 14), mKulit, [0, -0.002, 0.002]).scale.set(1.12, 0.78, 1.0);

  const telapak = new THREE.Group();
  telapak.name = 'telapak';
  akar.add(telapak);

  pasang(telapak, kotakBulat(0.084, 0.025, 0.092, 0.012, 5), mKulit, [0, 0, 0.052], 'punggungTelapak');
  const bantalan = pasang(telapak, new THREE.SphereGeometry(0.026, 16, 12), mKulit, [-sisi * 0.026, -0.008, 0.038]);
  bantalan.scale.set(0.95, 0.65, 1.35);

  const spekJari = [
    { nama: 'telunjuk', x: -sisi * 0.030, p1: 0.042, p2: 0.034, r: 0.0092 },
    { nama: 'tengah', x: -sisi * 0.010, p1: 0.048, p2: 0.038, r: 0.0096 },
    { nama: 'manis', x: sisi * 0.010, p1: 0.044, p2: 0.035, r: 0.0092 },
    { nama: 'kelingking', x: sisi * 0.029, p1: 0.034, p2: 0.027, r: 0.0080 },
  ];

  const jari = [];

  const ibuPangkal = new THREE.Group();
  ibuPangkal.name = 'ibuJari_pangkal';
  ibuPangkal.position.set(-sisi * 0.041, -0.006, 0.032);
  ibuPangkal.rotation.set(0.18, -sisi * 0.62, sisi * 0.35);
  telapak.add(ibuPangkal);
  const ibu1 = pasang(ibuPangkal, new THREE.CapsuleGeometry(0.0108, 0.026, 8, 14), mKulit, [0, 0, 0.017]);
  ibu1.rotation.x = Math.PI / 2;
  const ibuUjung = new THREE.Group();
  ibuUjung.name = 'ibuJari_ujung';
  ibuUjung.position.set(0, 0, 0.032);
  ibuPangkal.add(ibuUjung);
  const ibu2 = pasang(ibuUjung, new THREE.CapsuleGeometry(0.0096, 0.022, 8, 14), mKulit, [0, 0, 0.013]);
  ibu2.rotation.x = Math.PI / 2;
  jari.push({ pangkal: ibuPangkal, ujung: ibuUjung, ibuJari: true, sisi });

  for (const s of spekJari) {
    const pangkal = new THREE.Group();
    pangkal.name = `${s.nama}_pangkal`;
    pangkal.position.set(s.x, 0, 0.094);
    telapak.add(pangkal);
    pasang(pangkal, new THREE.SphereGeometry(s.r * 1.02, 12, 10), mKulit, [0, 0, 0]);
    const m1 = pasang(pangkal, new THREE.CapsuleGeometry(s.r, s.p1 - s.r, 8, 14), mKulit, [0, 0, s.p1 / 2]);
    m1.rotation.x = Math.PI / 2;
    const ujung = new THREE.Group();
    ujung.name = `${s.nama}_ujung`;
    ujung.position.set(0, 0, s.p1);
    pangkal.add(ujung);
    const m2 = pasang(ujung, new THREE.CapsuleGeometry(s.r * 0.88, s.p2 - s.r * 0.88, 8, 14), mKulit, [0, 0, s.p2 / 2]);
    m2.rotation.x = Math.PI / 2;
    jari.push({ pangkal, ujung, ibuJari: false, sisi });
  }

  const pegangan = new THREE.Group();
  pegangan.name = 'pegangan';
  pegangan.position.set(0, -0.036, 0.072);
  telapak.add(pegangan);

  if (opsi.skala) akar.scale.setScalar(opsi.skala);

  const tangan = {
    akar,
    telapak,
    jari,
    pegangan,
    aturJari(nama, intensitas = 1) {
      aturJari(tangan, nama, intensitas);
    },
  };
  aturJari(tangan, opsi.pose ?? 'santai', 1);
  return tangan;
}

/** Atur pose 5 jari pada rig tangan close-up (buka / santai / genggam / cubit / tunjuk / semprot). */
export function aturJari(tangan, nama = 'santai', intensitas = 1) {
  const sudut = hitungPoseJari(nama, intensitas);
  tangan.jari.forEach((j, i) => {
    const [a, b] = sudut[i];
    if (j.ibuJari) {
      j.pangkal.rotation.set(0.18 + a * 0.65, -j.sisi * (0.62 - a * 0.42), j.sisi * (0.35 + a * 0.35));
      j.ujung.rotation.x = b * 0.85;
    } else {
      j.pangkal.rotation.x = a;
      j.ujung.rotation.x = b;
    }
  });
}
