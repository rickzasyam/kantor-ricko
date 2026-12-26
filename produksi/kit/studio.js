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

// panggungGelap(S, { pusat, skala: ukuran benda kira-kira (unit), daya, sudutKunci }): bawaan gaya "seperti foto"
// (unlayer/STANDAR.md bagian 5). Latar hitam, garis tepi dingin dan hangat dari belakang, satu kunci miring yang sempit
// supaya mata ke bagian yang dibahas. Sengaja tanpa lampu isi: cahaya rata dari segala arah itulah yang terlihat kartun.
// daya: 1 = logam dan plastik mengilap, sekitar 3 = benda gelap atau basah (karet, aspal, batu, tanah).
export function panggungGelap(S, o = {}) {
  const sk = o.skala || 1, kali = o.daya ?? 1, [x, y, z] = o.pusat || [0, 0.8 * sk, 0], di = (a, b, c) => [x + a * sk, y + b * sk, z + c * sk];
  const sorot = (pos, sasaran, warna, daya, sudut, lembut, lain) => lampuSorot(S, { pos, sasaran, warna, daya: daya * kali * sk * sk, sudut, penumbra: 0.95, lembut: lembut * sk, dekat: 0.3 * sk, jauh: 9 * sk, peta: 2048, ...lain });
  S.scene.background = new THREE.Color('#010203');
  lingkungan(S, { atas: '#0c1218', horizon: '#05070a', bawah: '#010101', intensitas: o.intensitasPantulan ?? 0.7 + 0.5 * kali, panel: [
    { pos: [-7, 7, -8], ukuran: [9, 2.2], warna: '#cfe4ff', daya: 9 },   // garis tepi dingin
    { pos: [9, 4, -5], ukuran: [1.6, 7], warna: '#ffb46a', daya: 9 },    // garis tepi hangat
    { pos: [-8, 3, 7], ukuran: [2, 7], warna: '#e6f0ff', daya: 2.6 },    // kilau tipis di sisi kunci
    { pos: [4, 9, 4], ukuran: [5, 2], warna: '#ffffff', daya: 1.6 },
  ] });
  return {
    tepi: sorot(di(-2.6, 2.95, -2.1), di(0, 0.2, -0.3), '#dcebff', 70, 0.42, 0.32),
    hangat: sorot(di(2.9, 1.95, -1.5), di(0.1, 0.35, -0.3), '#ff9f4d', 32, 0.42, 0.2),
    kunci: sorot(di(-2.5, 1, 1.75), [x, y, z], '#fff1e0', 72, o.sudutKunci ?? 0.3, 0.3, { normalBias: 0.004 }),
    langit: lampuLangit(S, { daya: 0.55, warna: '#9fb6d0', ukuran: 1.6 * sk, pusat: di(0, 0, -0.3), jarak: 6 * sk, sebaran: 0.95 }),
  };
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
