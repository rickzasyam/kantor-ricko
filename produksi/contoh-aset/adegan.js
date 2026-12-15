// CONTOH gudang aset: teras rumah di malam hari, dirakit dari aset jadi (bukan kotak polos) supaya mendekati
// patokan Kitabedah. Satuan meter. Aset diambil dulu ke gudang (sekali saja per PC):
//   node produksi/aset.mjs ambil tekstur:beige_wall_001 tekstur:brown_floor_tiles tekstur:asphalt_02 tekstur:clay_roof_tiles \
//     hdri:kloppenheim_07_puresky polyhaven:potted_plant_01 polyhaven:potted_plant_02 polyhaven:plastic_broom \
//     polyhaven:industrial_wall_lamp polyhaven:exterior_aircon_unit polyhaven:GreenChair_01 \
//     simready:bucket_utility_gray_a01 sketchfab:057405f6dd1247ab88dc8e26ee9da462
// Render: node produksi/render.mjs produksi/contoh-aset --lebar 720 --sampel 8
import * as THREE from 'three';
import { lampuSorot, lampuArah } from 'kit/panggung.js';
import { jalurKamera, terapkan } from 'kit/kamera.js';
import { muatModel, pasangHdri, bahanTekstur } from 'kit/aset.js';

const kotak = (induk, ukuran, bahan, pos, putar = [0, 0, 0]) => {
  const m = new THREE.Mesh(new THREE.BoxGeometry(...ukuran), bahan);
  m.position.set(...pos); m.rotation.set(...putar); m.castShadow = m.receiveShadow = true; induk.add(m); return m;
};
const taruh = (induk, model, pos, putarY = 0) => { model.position.set(...pos); model.rotation.y = putarY; induk.add(model); return model; };
// bola lampu: lebih terang dari ambang bloom, jadi berpendar seperti lampu pilar di video Kitabedah
const bolam = (warna, daya) => new THREE.MeshBasicMaterial({ color: new THREE.Color(warna).multiplyScalar(daya) });

export default {
  judul: 'Contoh · gudang aset (teras malam)',
  durasi: 4,
  render: { latar: '#101418', eksposur: 1.15, bloom: 0.08 },
  async bangun(S) {
    const g = new THREE.Group(); S.scene.add(g);
    await pasangHdri(S, 'hdri/kloppenheim_07_puresky-2k.hdr', { latar: true, intensitas: 0.6, intensitasLatar: 0.3 });

    const [dinding, lantai, aspal, genteng] = await Promise.all([
      bahanTekstur('tekstur/beige_wall_001', { ulang: [4, 1.5] }),
      bahanTekstur('tekstur/brown_floor_tiles', { ulang: [5, 3] }),
      bahanTekstur('tekstur/asphalt_02', { ulang: [8, 6] }),
      bahanTekstur('tekstur/clay_roof_tiles', { ulang: [5, 2] }),
    ]);
    const pilar = await bahanTekstur('tekstur/beige_wall_001', { ulang: [0.4, 1], warna: '#d8cfc2' });
    const kayu = new THREE.MeshStandardMaterial({ color: '#3b2f27', roughness: 0.55 });
    const kaca = new THREE.MeshStandardMaterial({ color: '#0d1218', roughness: 0.05, metalness: 0.3, emissive: '#f0c890', emissiveIntensity: 0.18 });
    const besi = new THREE.MeshStandardMaterial({ color: '#1c1d1f', roughness: 0.4, metalness: 0.8 });

    // jalan, teras, rumah, atap
    kotak(g, [24, 0.02, 14], aspal, [0, -0.01, 9]);
    kotak(g, [9, 0.15, 4], lantai, [0, 0.075, 2]);
    kotak(g, [9, 3, 0.2], dinding, [0, 1.5, -0.1]);
    kotak(g, [1.0, 2.1, 0.06], kayu, [-1.6, 1.2, 0.03]);
    kotak(g, [1.6, 1.2, 0.05], kaca, [1.5, 1.6, 0.03]);
    for (const x of [0.7, 2.3]) kotak(g, [0.06, 1.3, 0.08], kayu, [x, 1.6, 0.05]);
    kotak(g, [1.7, 0.08, 0.1], kayu, [1.5, 2.25, 0.05]);
    kotak(g, [9.6, 0.12, 4.6], genteng, [0, 3.35, 1.6], [0.32, 0, 0]);

    // pagar: dinding rendah + pilar berlampu, celah gerbang di tengah
    for (const [x, lebar] of [[-3.1, 2.8], [3.1, 2.8]]) {
      kotak(g, [lebar, 0.9, 0.2], pilar, [x, 0.6, 4.2]);
      for (let i = -1; i <= 1; i++) kotak(g, [0.03, 0.6, 0.03], besi, [x + i * 0.9, 1.35, 4.2]);
      kotak(g, [lebar, 0.04, 0.05], besi, [x, 1.66, 4.2]);
    }
    for (const x of [-4.5, -1.6, 1.6, 4.5]) {
      kotak(g, [0.38, 1.6, 0.38], pilar, [x, 0.95, 4.2]);
      kotak(g, [0.26, 0.26, 0.26], bolam('#ffcf8a', 2.2), [x, 1.9, 4.2]);
      const l = new THREE.PointLight('#ffc47a', 5, 8, 2); l.position.set(x, 1.95, 4.35); g.add(l);
    }

    // properti dari gudang aset
    const [pot1, pot2, sapu, lampu, ac, kursi, ember, motor] = await Promise.all([
      muatModel('polyhaven/potted_plant_01/potted_plant_01.gltf'),
      muatModel('polyhaven/potted_plant_02/potted_plant_02.gltf'),
      muatModel('polyhaven/plastic_broom/plastic_broom.gltf'),
      muatModel('polyhaven/industrial_wall_lamp/industrial_wall_lamp.gltf'),
      muatModel('polyhaven/exterior_aircon_unit/exterior_aircon_unit.gltf'),
      muatModel('polyhaven/GreenChair_01/GreenChair_01.gltf'),
      muatModel('simready/bucket_utility_gray_a01.glb'),
      muatModel('sketchfab/057405f6dd1247ab88dc8e26ee9da462/scene.gltf', { tinggi: 1.1 }),
    ]);
    taruh(g, pot1, [-3.6, 0.15, 0.6]); taruh(g, pot2, [3.7, 0.15, 0.7], 1);
    taruh(g, sapu, [-2.6, 0.15, 0.15], 0.3).rotation.z = 0.18;
    taruh(g, lampu, [-0.8, 2.15, 0.02]);
    taruh(g, ac, [3.4, 0.15, 0.45], -0.2);
    taruh(g, kursi, [0.4, 0.15, 1.0], 0.5);
    taruh(g, ember, [-2.1, 0.15, 0.5]);
    taruh(g, motor, [-2.4, 0.15, 2.2], 1.35);

    // cahaya: lampu teras hangat (bayangan utama) + bulan biru redup
    const bolamTeras = kotak(g, [0.1, 0.1, 0.1], bolam('#ffd9a0', 3), [-0.8, 2.3, 0.35]);
    bolamTeras.castShadow = false;
    lampuSorot(S, { pos: [-0.8, 2.5, 0.6], sasaran: [0, 0, 2.5], warna: '#ffbf73', daya: 70, sudut: 1.1, penumbra: 0.9, lembut: 0.15, jauh: 15 });
    lampuArah(S, { pos: [-8, 12, 10], sasaran: [0, 0, 2], warna: '#9fb4d8', daya: 0.25, ukuran: 8, lembut: 0.4 });

    const kamera = jalurKamera([[0, [3.2, 2.3, 13.5], [0, 1.4, 1.8], 40], [4, [1.6, 1.9, 10.5], [-0.4, 1.2, 1.8], 40]]);
    return {
      update(t) { terapkan(S.camera, kamera(t)); },
    };
  },
};
