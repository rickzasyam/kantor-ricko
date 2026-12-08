// STUDIO: tampilan rumah Unlayer. Latar sapuan (cyclorama) hangat-netral tanpa sudut, lampu kunci lembut dari
// kiri-depan, lampu tepi dingin dari belakang-kanan untuk memisahkan siluet dari latar, isi lemah dari kanan,
// dan lampu langit untuk bayangan kontak. Satu fungsi supaya semua episode terlihat satu keluarga.
import * as THREE from 'three';
import { lampuSorot, lampuArah, lampuLangit, lingkungan } from './panggung.js';
import { latarStudio } from './bahan.js';

// Profil latar (y, z): lantai datar ke depan, melengkung halus naik menjadi dinding di belakang.
function geometriLatar(lebar, jariLengkung, zDinding) {
  const titik = [[0, 30], [0, zDinding + jariLengkung]];
  for (let i = 1; i <= 16; i++) { const a = (i / 16) * Math.PI / 2; titik.push([jariLengkung - Math.cos(a) * jariLengkung, zDinding + jariLengkung - Math.sin(a) * jariLengkung]); }
  titik.push([40, zDinding]);
  const pos = [], idx = [];
  titik.forEach(([y, z], i) => { pos.push(-lebar, y, z, lebar, y, z); if (i) { const k = 2 * i; idx.push(k - 2, k - 1, k, k - 1, k + 1, k); } });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}

// pasangStudio(S, { warnaLatar, pusat:[x,y,z] titik bidik lampu, skala: ukuran benda kira-kira (unit) })
export function pasangStudio(S, o = {}) {
  const sk = o.skala || 1, pusat = o.pusat || [0, 0.8 * sk, 0];
  const latar = new THREE.Mesh(geometriLatar(60, 6 * sk, -7 * sk), latarStudio(o.warnaLatar || '#cdc5b9'));
  latar.receiveShadow = true; latar.name = 'Latar studio';
  S.scene.add(latar);
  S.scene.background = new THREE.Color(o.warnaLangit || '#bdb4a7');
  lingkungan(S, { atas: '#ddd7ce', horizon: '#8f877c', bawah: '#2f2b27', intensitas: o.intensitasPantulan ?? 0.9, panel: [
    { pos: [0, 14, 3], ukuran: [12, 7], warna: '#fffaf2', daya: 3.2 },            // softbox atas: kilau lebar di bahu benda
    { pos: [-10, 5, 7], ukuran: [3, 11], warna: '#fff2e0', daya: 7 },             // strip kunci: garis terang vertikal di logam
    { pos: [9, 4, -7], ukuran: [2, 10], warna: '#e8f0ff', daya: 6 },              // strip tepi
    { pos: [0, 1.5, 13], ukuran: [14, 2.5], warna: '#ffffff', daya: 0.9 },        // kartu isi rendah di depan
    { pos: [11, 3, 5], ukuran: [7, 12], warna: '#060606', daya: 1 },              // bendera gelap: bidang hitam untuk kontras logam
    { pos: [-6, 1, -12], ukuran: [14, 8], warna: '#0b0a09', daya: 1 },
  ] });
  const kunci = lampuSorot(S, { pos: [-5.5 * sk, 7.5 * sk, 5.5 * sk], sasaran: pusat, warna: '#fff0dc', daya: o.dayaKunci ?? 95 * sk * sk, sudut: 0.55, penumbra: 0.9, lembut: 0.9 * sk, jauh: 30 * sk, peta: 2048 });
  const tepi = lampuSorot(S, { pos: [5 * sk, 5.5 * sk, -6 * sk], sasaran: pusat, warna: '#e4eeff', daya: o.dayaTepi ?? 90 * sk * sk, sudut: 0.5, penumbra: 0.8, lembut: 0.6 * sk, jauh: 30 * sk, peta: 1024 });
  const isi = lampuArah(S, { pos: [6, 2.5, 6], sasaran: pusat, warna: '#f3efe8', daya: 0.35, bayangan: false });
  const langit = lampuLangit(S, { daya: 0.75, warna: '#f4efe6', ukuran: 3.2 * sk, pusat: [pusat[0], 0, pusat[2]], jarak: 16 * sk, sebaran: 0.9 });
  const warnaLatar = latar.material.color.clone(), warnaLangit = S.scene.background.clone();
  return {
    latar, kunci, tepi, isi, langit,
    // redup(k): 1 = normal, ~0.35 = "lampu studio diredupkan" untuk X-ray/simulasi supaya isi dan partikel menonjol.
    // Hanya latar yang digelapkan; benda tetap disinari lampu kunci yang sama.
    redup(k) { latar.material.color.copy(warnaLatar).multiplyScalar(k); S.scene.background.copy(warnaLangit).multiplyScalar(k); },
  };
}
