// Aset jadi dari gudang (node produksi/aset.mjs ambil ...): model GLB/glTF, HDRI, dan tekstur foto.
// Dimuat di bangun() (async) sebelum frame pertama, jadi render tetap urut dan sama tiap kali.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

// model NVIDIA SimReady dan Google Scanned Objects dikompres meshopt
const pemuat = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const simpanan = new Map();
const alamat = (p) => '/aset/' + p.split('/').map(encodeURIComponent).join('/');

// muatModel('simready/kitchenware_kettle_a01.glb', { tinggi: 0.25 }): Group dengan titik nol di tengah bawah.
// Tanpa tinggi/lebar ukurannya apa adanya (SimReady & Google sudah meter; Sketchfab sering tidak, jadi beri tinggi).
// File yang sama dimuat sekali; tiap panggilan dapat salinan (geometri & bahan dipakai bersama).
export async function muatModel(p, o = {}) {
  if (!simpanan.has(p)) simpanan.set(p, pemuat.loadAsync(alamat(p)));
  const m = (await simpanan.get(p)).scene.clone(true);
  m.traverse((c) => { if (c.isMesh) { c.castShadow = o.bayangan !== false; c.receiveShadow = true; } });
  m.updateMatrixWorld(true);
  const kotak = new THREE.Box3().setFromObject(m), uk = kotak.getSize(new THREE.Vector3()), tengah = kotak.getCenter(new THREE.Vector3());
  m.position.set(-tengah.x, -kotak.min.y, -tengah.z);
  const g = new THREE.Group();
  g.name = o.nama || p; g.add(m);
  g.scale.setScalar(o.tinggi ? o.tinggi / uk.y : o.lebar ? o.lebar / Math.max(uk.x, uk.z) : 1);
  return g;
}

// pasangHdri(S, 'hdri/kloppenheim_07_puresky-2k.hdr', { latar: true }): cahaya + pantulan dari foto langit asli.
// putar (radian) memutar arah matahari/lampu; latar = langitnya juga tampil di belakang.
export async function pasangHdri(S, p, o = {}) {
  const tex = await new HDRLoader().loadAsync(alamat(p));
  tex.mapping = THREE.EquirectangularReflectionMapping;
  const pm = new THREE.PMREMGenerator(S.renderer);
  const rt = pm.fromEquirectangular(tex); pm.dispose();
  S.scene.environment = rt.texture;
  S.scene.environmentIntensity = o.intensitas ?? 1;
  S.scene.environmentRotation.y = o.putar || 0;
  if (o.latar) {
    S.scene.background = tex;
    S.scene.backgroundIntensity = o.intensitasLatar ?? o.intensitas ?? 1;
    S.scene.backgroundRotation.y = o.putar || 0;
  }
  return rt.texture;
}

// bahanTekstur('tekstur/red_brick_03', { ulang: [4, 2] }): bahan dari foto permukaan asli (warna + normal + kekasaran).
// ulang = berapa kali tekstur diulang di permukaan; samakan dengan ukuran bidang supaya bata tidak melar.
export async function bahanTekstur(p, o = {}) {
  const tl = new THREE.TextureLoader();
  const [warna, normal, kasar] = await Promise.all(['warna', 'normal', 'kasar'].map((n) => tl.loadAsync(alamat(`${p}/${n}.jpg`))));
  warna.colorSpace = THREE.SRGBColorSpace;
  for (const t of [warna, normal, kasar]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...(o.ulang || [1, 1])); t.anisotropy = 8; }
  return new THREE.MeshStandardMaterial({ map: warna, normalMap: normal, roughnessMap: kasar, roughness: 1, metalness: o.logam ?? 0, color: o.warna || '#ffffff' });
}
