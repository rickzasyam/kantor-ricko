// MELEDAK (exploded view): bagian-bagian lepas mengikuti sumbu rakitan aslinya, berurutan dan bergiliran,
// ditahan sebentar supaya terbaca, lalu kembali terpasang dengan urutan terbalik (yang terakhir lepas, pertama pasang).
// Bagian yang dikunci dengan putaran (tutup bayonet, tutup ulir) diputar dulu baru diangkat, seperti di dunia nyata.
import * as THREE from 'three';
import { segmen, kurva } from './waktu.js';

// buatMeledak([{ objek, arah:[x,y,z], jarak, urutan, putar: { sumbu:[0,1,0], sudut } }], { jeda, lama, porsiPutar })
//  jeda = selisih mulai antar urutan (detik), lama = durasi gerak satu bagian (detik),
//  porsiPutar = bagian dari `lama` yang dipakai memutar sebelum bergeser.
export function buatMeledak(bagian, o = {}) {
  const jeda = o.jeda ?? 0.18, lama = o.lama ?? 0.9, porsi = o.porsiPutar ?? 0.4;
  const data = bagian.map((b) => ({ ...b, posAwal: b.objek.position.clone(), kuatAwal: b.objek.quaternion.clone(),
    arahV: new THREE.Vector3(...b.arah).normalize(), sumbuV: b.putar ? new THREE.Vector3(...b.putar.sumbu).normalize() : null, urutan: b.urutan ?? 0 }));
  const maks = Math.max(0, ...data.map((d) => d.urutan));
  const q = new THREE.Quaternion();
  // durasi total satu arah (buka atau tutup), berguna untuk menyusun timeline
  const durasi = maks * jeda + lama;
  // tempatkan(d, uPutar, uGeser): 0 = terpasang, 1 = lepas penuh
  const tempatkan = (d, uPutar, uGeser) => {
    d.objek.position.copy(d.posAwal).addScaledVector(d.arahV, d.jarak * uGeser);
    d.objek.quaternion.copy(d.kuatAwal);
    if (d.sumbuV) d.objek.quaternion.premultiply(q.setFromAxisAngle(d.sumbuV, d.putar.sudut * uPutar));
  };
  return {
    durasi,
    // atur(t, buka, tutup): `buka` = detik mulai melepas, `tutup` = detik mulai memasang kembali (boleh null).
    atur(t, buka, tutup = null) {
      for (const d of data) {
        const p = d.sumbuV ? porsi : 0;
        const m0 = buka + d.urutan * jeda;
        let uPutar = segmen(t, m0, m0 + lama * p, kurva.halus), uGeser = segmen(t, m0 + lama * p, m0 + lama, kurva.halus);
        if (tutup != null && t >= tutup) {
          const m1 = tutup + (maks - d.urutan) * jeda;
          uGeser *= 1 - segmen(t, m1, m1 + lama * (1 - p), kurva.halus);
          uPutar *= 1 - segmen(t, m1 + lama * (1 - p), m1 + lama, kurva.halus);
        }
        tempatkan(d, uPutar, uGeser);
      }
    },
    // posisi dunia sebuah bagian saat ini, untuk jangkar label
    bagian: data,
  };
}
