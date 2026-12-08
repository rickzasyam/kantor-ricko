// XRAY: cangkang luar memudar menjadi "hantu" fresnel dingin (tepi terang, tengah hampir bening), sementara bagian
// dalam tetap padat dan tersinari. Dipakai untuk menjawab "apa yang ada di dalam" tanpa membongkar benda.
// Tip: redupkan studio (studio.redup) selama X-ray supaya hantu dan isi terbaca jelas di latar terang.
import * as THREE from 'three';

// buatXray(cangkang, { warna, pangkat, kuat }) -> { atur(p) } ; p 0 = benda asli, 1 = hantu penuh.
export function buatXray(cangkang, o = {}) {
  const daftar = [];
  cangkang.traverse((m) => {
    if (!m.isMesh || m.userData.tutupPotong || m.userData.hantu) return;
    const asli = m.material;
    // salinan transparan untuk memudar; ikut bidang potong & shader bila bahan asli sudah dipotong
    const pudar = asli.clone();
    Object.assign(pudar, { transparent: true, depthWrite: false, clippingPlanes: asli.clippingPlanes, clipIntersection: asli.clipIntersection, onBeforeCompile: asli.onBeforeCompile, customProgramCacheKey: asli.customProgramCacheKey });
    const bahanHantu = new THREE.MeshBasicMaterial({ color: new THREE.Color(o.warna || '#cfe6ff'), transparent: true, depthWrite: false, side: THREE.DoubleSide,
      clippingPlanes: asli.clippingPlanes, clipIntersection: asli.clipIntersection });
    bahanHantu.userData.seragam = { uPangkat: { value: o.pangkat ?? 2.2 }, uKuat: { value: o.kuat ?? 1.6 } };
    bahanHantu.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, bahanHantu.userData.seragam);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vNH; varying vec3 vVH;')
        .replace('#include <project_vertex>', '#include <project_vertex>\nvNH = normalize(normalMatrix * normal); vVH = -mvPosition.xyz;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vNH; varying vec3 vVH; uniform float uPangkat, uKuat;')
        .replace('#include <opaque_fragment>', `float fr = pow(1.0 - abs(dot(normalize(vNH), normalize(vVH))), uPangkat);
          outgoingLight = diffuseColor.rgb * (0.25 + uKuat * fr);
          diffuseColor.a *= 0.05 + 0.85 * fr;
          #include <opaque_fragment>`);
    };
    bahanHantu.customProgramCacheKey = () => 'hantuXray';
    const hantu = new THREE.Mesh(m.geometry, bahanHantu);
    hantu.userData.hantu = true; hantu.userData.tanpaTutup = true; hantu.castShadow = false; hantu.renderOrder = 2; hantu.visible = false;
    m.add(hantu);
    // supaya potong.js ikut memotong bahan pudar (bila potong dipasang sesudah X-ray)
    (m.userData.bahanLain ||= []).push(pudar);
    daftar.push({ m, asli, pudar, hantu, bayangan: m.castShadow });
  });
  return {
    atur(p) {
      for (const d of daftar) {
        const aktif = p > 0.001;
        d.m.material = aktif ? d.pudar : d.asli;
        d.pudar.opacity = Math.pow(1 - p, 1.6);
        d.hantu.visible = aktif;
        d.hantu.material.opacity = p;
        d.m.castShadow = d.bayangan && p < 0.5;
        if (d.m.userData.tutup) d.m.userData.tutup.visible = p < 0.5;
      }
    },
  };
}
