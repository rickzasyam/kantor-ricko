// KARAKTER-POSE: data peran, palet, gaya rambut, dan hitungan pose deterministik murni dari waktu t.
// Dipisah dari Three.js supaya bisa diuji langsung di Node (produksi/uji/karakter.test.mjs) tanpa browser.
// Konvensi anatomi (karakter menghadap +Z): Kanan di -X (kiri layar), Kiri di +X (kanan layar).
// Rotasi X negatif = lengan/paha maju ke depan (+Z); sikuX negatif = siku menekuk; lututX positif = lutut menekuk alami.
// Rotasi Z menjauh dari badan: bahuKananZ negatif (-), bahuKiriZ positif (+).
import { jepit, kurva } from './waktu.js';

export const WARNA_KULIT = {
  sawo: '#c8936d',
  kuning: '#dcb18a',
  terang: '#e8c4a4',
  gelap: '#9c6c4c',
};

export const GAYA_RAMBUT = ['pendek', 'klimis', 'ikal', 'bob', 'kuncir', 'hijab', 'wig-voc', 'botak'];

export const PERAN_KARAKTER = {
  warga: {
    rambut: 'pendek',
    warnaRambut: '#231e1b',
    warnaKulit: WARNA_KULIT.sawo,
    warnaBaju: '#4c6678',
    warnaCelana: '#343942',
    warnaSepatu: '#d8d2c7',
    kerah: true,
  },
  karyawan: {
    rambut: 'klimis',
    warnaRambut: '#1f1b18',
    warnaKulit: WARNA_KULIT.kuning,
    warnaBaju: '#e9e4da',
    warnaCelana: '#2d3540',
    warnaSepatu: '#2b2420',
    kerah: true,
    lanyard: true,
    warnaLanyard: '#b8723d',
  },
  'petinggi-voc': {
    rambut: 'wig-voc',
    warnaRambut: '#ebe6dc',
    warnaKulit: WARNA_KULIT.terang,
    warnaBaju: '#26384d',
    warnaRompi: '#c7a467',
    warnaCelana: '#2c2927',
    warnaSepatu: '#231d19',
    jasPanjang: true,
    jabot: true,
    topi: 'tricorn',
  },
  'prajurit-voc': {
    rambut: 'pendek',
    warnaRambut: '#36271d',
    warnaKulit: WARNA_KULIT.terang,
    warnaBaju: '#5a4636',
    warnaCelana: '#3a332d',
    warnaSepatu: '#241d18',
    selempang: true,
    topi: 'topi-lebar',
  },
  montir: {
    rambut: 'pendek',
    warnaRambut: '#221d1a',
    warnaKulit: WARNA_KULIT.sawo,
    warnaBaju: '#35506b',
    warnaCelana: '#2b3038',
    warnaSepatu: '#262220',
    kerah: true,
    topi: 'topi-bengkel',
  },
  pengendara: {
    rambut: 'pendek',
    warnaRambut: '#221d1a',
    warnaKulit: WARNA_KULIT.sawo,
    warnaBaju: '#3b4a42',
    warnaCelana: '#2e333c',
    warnaSepatu: '#2c2927',
    kerah: true,
    topi: 'helm',
  },
  ibu: {
    rambut: 'hijab',
    warnaRambut: '#8c6650',
    warnaKulit: WARNA_KULIT.kuning,
    warnaBaju: '#b88360',
    warnaCelana: '#453e3a',
    warnaSepatu: '#3a312c',
    tunik: true,
  },
};

export const DAFTAR_POSE = [
  'diam',
  'jalan',
  'antre',
  'bingung',
  'lemas',
  'menyerahkan',
  'menerima',
  'tap-kartu',
  'menunjuk',
  'stempel',
  'kaget',
  'berkendara',
  'duduk',
];

export const POSE_JARI = ['buka', 'santai', 'genggam', 'cubit', 'tunjuk', 'semprot'];

export const DAFTAR_EKSPRESI = ['netral', 'senyum', 'bingung', 'lemas', 'kaget', 'serius'];

export const EKSPRESI_BAKU_POSE = {
  diam: 'netral',
  jalan: 'netral',
  antre: 'netral',
  bingung: 'bingung',
  lemas: 'lemas',
  menyerahkan: 'senyum',
  menerima: 'senyum',
  'tap-kartu': 'netral',
  menunjuk: 'senyum',
  stempel: 'serius',
  kaget: 'kaget',
  berkendara: 'netral',
  duduk: 'netral',
};

/** Parameter posisi/kemiringan alis (Kanan di -X, Kiri di +X) untuk ekspresi wajah emotikon minimal. */
export function hitungEkspresi(nama = 'netral') {
  const tabel = {
    netral: { alisKananY: 0, alisKananZ: 0.06, alisKiriY: 0, alisKiriZ: -0.06 },
    senyum: { alisKananY: 0.003, alisKananZ: 0.10, alisKiriY: 0.003, alisKiriZ: -0.10 },
    bingung: { alisKananY: 0.006, alisKananZ: 0.20, alisKiriY: -0.002, alisKiriZ: 0.14 },
    lemas: { alisKananY: -0.003, alisKananZ: 0.24, alisKiriY: -0.003, alisKiriZ: -0.24 },
    kaget: { alisKananY: 0.008, alisKananZ: 0.14, alisKiriY: 0.008, alisKiriZ: -0.14 },
    serius: { alisKananY: -0.004, alisKananZ: -0.18, alisKiriY: -0.004, alisKiriZ: 0.18 },
  }[nama];
  if (!tabel) throw new Error(`Ekspresi karakter tidak dikenal: "${nama}". Pilihan: ${DAFTAR_EKSPRESI.join(', ')}`);
  return { nama, ...tabel };
}

// Bentuk baku sudut sendi (radian).
export function poseKosong() {
  return {
    pinggulY: 0,
    pinggulZ: 0,
    torsoX: 0,
    torsoY: 0,
    torsoZ: 0,
    kepalaX: 0,
    kepalaY: 0,
    kepalaZ: 0,
    bahuKananX: 0,
    bahuKananY: 0,
    bahuKananZ: -0.07,
    sikuKananX: -0.14,
    bahuKiriX: 0,
    bahuKiriY: 0,
    bahuKiriZ: 0.07,
    sikuKiriX: -0.14,
    pahaKananX: 0,
    pahaKananZ: -0.015,
    lututKananX: 0,
    pahaKiriX: 0,
    pahaKiriZ: 0.015,
    lututKiriX: 0,
  };
}

/** Hitung sudut sendi untuk pose bernama pada waktu t (detik). Deterministik murni. */
export function hitungPose(nama = 'diam', t = 0, opsi = {}) {
  const s = Math.sin;
  const c = Math.cos;
  const f = opsi.fase ?? 0;
  const tempo = opsi.tempo ?? 1;
  const tt = t * tempo + f;
  const p = poseKosong();

  // Gerak napas halus agar karakter tidak pernah terlihat mati seperti patung.
  const napas = s(tt * 2.1);
  p.pinggulY = napas * 0.004 + 0;
  p.torsoX = napas * 0.012 + 0;
  p.kepalaX = -napas * 0.01 + 0;

  switch (nama) {
    case 'diam':
      p.kepalaY = s(tt * 0.7) * 0.05;
      p.bahuKananZ = -0.08;
      p.bahuKiriZ = 0.08;
      p.sikuKananX = -0.16;
      p.sikuKiriX = -0.16;
      break;

    case 'jalan': {
      const w = tt * 6.2;
      const ayun = s(w);
      p.pinggulY = Math.abs(c(w)) * 0.028 - 0.012;
      p.torsoX = 0.05;
      p.torsoY = ayun * 0.08;
      p.kepalaY = -ayun * 0.04;
      p.pahaKananX = -ayun * 0.46;
      p.pahaKiriX = ayun * 0.46;
      // Lutut menekuk alami ke belakang (tidak pernah negatif)
      p.lututKananX = Math.max(0.04, s(w - 0.8) * 0.56);
      p.lututKiriX = Math.max(0.04, s(w + Math.PI - 0.8) * 0.56);
      p.bahuKananX = ayun * 0.40;
      p.bahuKiriX = -ayun * 0.40;
      p.sikuKananX = -0.20 - Math.max(0, -ayun) * 0.34;
      p.sikuKiriX = -0.20 - Math.max(0, ayun) * 0.34;
      break;
    }

    case 'antre':
      p.pinggulY = napas * 0.004;
      p.torsoZ = s(tt * 0.65) * 0.022;
      p.kepalaY = s(tt * 0.9) * 0.14;
      p.kepalaX = 0.04 + s(tt * 0.5) * 0.03;
      p.bahuKananX = -0.22;
      p.bahuKananZ = -0.05;
      p.sikuKananX = -0.58;
      p.bahuKiriX = -0.25;
      p.bahuKiriZ = 0.05;
      p.sikuKiriX = -0.66;
      break;

    case 'bingung':
      // Kepala miring heran, tangan kanan mengarah ke dagu, tangan kiri terbuka pelan ("hah?").
      p.torsoZ = 0.04;
      p.kepalaZ = -0.22 + s(tt * 1.4) * 0.03;
      p.kepalaX = -0.04;
      p.kepalaY = 0.08 + s(tt * 0.8) * 0.04;
      p.bahuKananX = -0.68;
      p.bahuKananZ = 0.14;
      p.bahuKananY = 0.20;
      p.sikuKananX = -1.22;
      p.bahuKiriX = -0.46;
      p.bahuKiriZ = 0.34;
      p.bahuKiriY = -0.14;
      p.sikuKiriX = -0.78;
      break;

    case 'lemas':
      // Bahu merosot, kepala tertunduk, lutut sedikit kendur.
      p.pinggulY = -0.026 + napas * 0.003;
      p.torsoX = 0.17;
      p.kepalaX = 0.32 + s(tt * 1.1) * 0.02;
      p.kepalaZ = -0.06;
      p.bahuKananX = 0.08;
      p.bahuKananZ = -0.04;
      p.sikuKananX = -0.10;
      p.bahuKiriX = 0.08;
      p.bahuKiriZ = 0.04;
      p.sikuKiriX = -0.10;
      p.pahaKananX = -0.07;
      p.lututKananX = 0.15;
      p.pahaKiriX = -0.07;
      p.lututKiriX = 0.15;
      break;

    case 'menyerahkan': {
      // Condong sedikit, mengulurkan benda di depan perut-dada dengan kedua tangan (lengan bawah hampir datar).
      const ulur = 1 + s(tt * 1.8) * 0.035;
      p.torsoX = 0.09;
      p.kepalaX = 0.06;
      p.bahuKananX = -0.62 * ulur;
      p.bahuKananZ = 0.10;
      p.bahuKananY = 0.16;
      p.sikuKananX = -0.82;
      p.bahuKiriX = -0.58 * ulur;
      p.bahuKiriZ = -0.10;
      p.bahuKiriY = -0.16;
      p.sikuKiriX = -0.84;
      break;
    }

    case 'menerima':
      // Kedua tangan menyambut ke depan, kepala sedikit menunduk mengamati benda.
      p.torsoX = -0.03;
      p.kepalaX = 0.15;
      p.kepalaZ = -0.08 + s(tt * 1.6) * 0.02;
      p.bahuKananX = -0.54;
      p.bahuKananZ = -0.08;
      p.bahuKananY = 0.14;
      p.sikuKananX = -0.88;
      p.bahuKiriX = -0.52;
      p.bahuKiriZ = 0.08;
      p.bahuKiriY = -0.14;
      p.sikuKiriX = -0.88;
      break;

    case 'tap-kartu': {
      // Tangan kanan menjulur menempelkan kartu ID ke scanner di depan kanan; tangan kiri rileks.
      const maju = opsi.progres !== undefined ? kurva.halus(jepit(opsi.progres, 0, 1)) : 0.85 + s(tt * 2.5) * 0.12;
      p.torsoX = 0.07 * maju;
      p.torsoY = 0.14 * maju;
      p.kepalaX = 0.13 * maju;
      p.kepalaY = -0.08 * maju;
      p.bahuKananX = -0.32 - 0.72 * maju;
      p.bahuKananZ = -0.10;
      p.bahuKananY = 0.10;
      p.sikuKananX = -0.58 + 0.24 * maju;
      p.bahuKiriX = 0.08;
      p.bahuKiriZ = 0.10;
      p.sikuKiriX = -0.22;
      break;
    }

    case 'menunjuk':
      // Tangan kanan menunjuk ke depan-atas dengan tegas; tangan kiri rileks di pinggang.
      p.torsoY = 0.10;
      p.kepalaY = -0.08;
      p.kepalaX = -0.04;
      p.bahuKananX = -1.22 + s(tt * 3.2) * 0.04;
      p.bahuKananZ = -0.12;
      p.sikuKananX = -0.22;
      p.bahuKiriX = -0.14;
      p.bahuKiriZ = 0.22;
      p.sikuKiriX = -0.62;
      break;

    case 'stempel': {
      // Gerak mengetok stempel: 0..0.45 angkat tinggi, 0.45..0.68 hentak turun, 0.68..1 tahan & angkat sedikit.
      const k = opsi.progres !== undefined ? jepit(opsi.progres, 0, 1) : (tt % 1.4) / 1.4;
      let angkat;
      if (k < 0.45) angkat = kurva.halus(k / 0.45);
      else if (k < 0.68) angkat = 1 - kurva.masuk((k - 0.45) / 0.23) * 1.18;
      else angkat = -0.18 + kurva.keluar((k - 0.68) / 0.32) * 0.28;
      p.torsoX = 0.14 - angkat * 0.08;
      p.kepalaX = 0.18;
      p.bahuKananX = -0.92 - angkat * 0.75;
      p.bahuKananZ = -0.10;
      p.sikuKananX = -0.65 - Math.max(0, angkat) * 0.40;
      p.bahuKiriX = -0.42;
      p.bahuKiriZ = 0.12;
      p.sikuKiriX = -0.72;
      break;
    }

    case 'kaget':
      p.pinggulY = 0.015;
      p.torsoX = -0.12;
      p.kepalaX = -0.10;
      p.bahuKananX = -0.92;
      p.bahuKananZ = -0.42;
      p.sikuKananX = -0.95;
      p.bahuKiriX = -0.92;
      p.bahuKiriZ = 0.42;
      p.sikuKiriX = -0.95;
      break;

    case 'berkendara': {
      // Duduk di jok motor matik, kedua tangan meraih setang, getaran mesin lembut.
      const getar = s(tt * 18) * 0.005;
      p.pinggulY = -0.28 + getar;
      p.torsoX = 0.15;
      p.kepalaX = -0.10;
      p.pahaKananX = -1.24;
      p.pahaKananZ = -0.14;
      p.lututKananX = 1.24;
      p.pahaKiriX = -1.24;
      p.pahaKiriZ = 0.14;
      p.lututKiriX = 1.24;
      p.bahuKananX = -0.98;
      p.bahuKananZ = -0.12;
      p.sikuKananX = -0.46;
      p.bahuKiriX = -0.98;
      p.bahuKiriZ = 0.12;
      p.sikuKiriX = -0.46;
      break;
    }

    case 'duduk':
      p.pinggulY = -0.32;
      p.torsoX = 0.04;
      p.pahaKananX = -1.46;
      p.pahaKananZ = -0.05;
      p.lututKananX = 1.46;
      p.pahaKiriX = -1.46;
      p.pahaKiriZ = 0.05;
      p.lututKiriX = 1.46;
      p.bahuKananX = -0.40;
      p.bahuKananZ = -0.08;
      p.sikuKananX = -0.80;
      p.bahuKiriX = -0.40;
      p.bahuKiriZ = 0.08;
      p.sikuKiriX = -0.80;
      break;

    default:
      throw new Error(`Pose karakter tidak dikenal: "${nama}". Pilihan: ${DAFTAR_POSE.join(', ')}`);
  }
  return p;
}

/** Campurkan dua objek pose (a -> b) dengan faktor u di [0..1]. */
export function campurPose(a, b, u) {
  const k = jepit(u, 0, 1);
  if (k === 0) return { ...a };
  if (k === 1) return { ...b };
  const out = {};
  for (const key of Object.keys(a)) {
    out[key] = a[key] + (b[key] - a[key]) * k + 0;
  }
  return out;
}

/** Sudut tekukan 5 jari (pangkal, ujung) untuk rig tangan close-up: [ibuJari, telunjuk, tengah, manis, kelingking]. */
export function hitungPoseJari(nama = 'santai', intensitas = 1) {
  const k = jepit(intensitas, 0, 1);
  const dasar = {
    buka: [
      [0.08, 0.05],
      [0.06, 0.05],
      [0.08, 0.06],
      [0.10, 0.08],
      [0.12, 0.10],
    ],
    santai: [
      [0.24, 0.18],
      [0.28, 0.26],
      [0.36, 0.34],
      [0.44, 0.42],
      [0.52, 0.48],
    ],
    genggam: [
      [0.62, 0.58],
      [1.18, 1.12],
      [1.24, 1.18],
      [1.28, 1.22],
      [1.30, 1.24],
    ],
    cubit: [
      [0.68, 0.48],
      [0.74, 0.68],
      [0.42, 0.38],
      [0.52, 0.46],
      [0.60, 0.54],
    ],
    tunjuk: [
      [0.55, 0.45],
      [0.06, 0.04],
      [1.22, 1.18],
      [1.28, 1.24],
      [1.32, 1.26],
    ],
    semprot: [
      [0.48, 0.38],
      [0.36, 0.56],
      [1.18, 1.12],
      [1.24, 1.18],
      [1.28, 1.22],
    ],
  }[nama];
  if (!dasar) throw new Error(`Pose jari tidak dikenal: "${nama}". Pilihan: ${POSE_JARI.join(', ')}`);
  return dasar.map(([a, b]) => [a * k, b * k]);
}
