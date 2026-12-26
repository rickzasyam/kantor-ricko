// TEMPLAT adegan Unlayer. Salin folder templat\ menjadi "Episode NNN - Judul\" lalu ganti isinya.
// Aturan sutradara: satu ide per shot, gerak kamera pelan dan beralasan, tahan 0,5-1 dtk setelah tiap pengungkapan,
// hook di 1-2 dtk pertama, label Indonesia maks 3 kata. Semua gerak = fungsi murni dari t (detik).
import * as THREE from 'three';
import { segmen, selubung, kurva, ketukan } from 'kit/waktu.js';
import { panggungGelap } from 'kit/studio.js';
import { bajaSikat, plastikMengilap } from 'kit/bahan.js';
import { lathe, kotakBulat, pasang } from 'kit/bentuk.js';
import { buatMeledak } from 'kit/meledak.js';
import { orbit, rangkaianShot, terapkan } from 'kit/kamera.js';
import { label, judul, zonaAman } from 'kit/label.js';

const AKSEN = '#3f8fd6';   // satu warna aksen per episode

export default {
  judul: 'Templat · ganti judul',
  durasi: 8,               // samakan dengan durasi narasi (audio/timing.json) + ekor
  render: { bloom: 0.02 }, // latar hitam menonjolkan pendar; naikkan hanya untuk benda yang memang menyala
  async bangun(S, { timing }) {
    S.aksen = AKSEN;
    // ketukan narasi: dari ../audio/timing.json (suara.mjs); angka cadangan dipakai sebelum suara ada
    const k = ketukan(timing, { B01: 2.5, B02: 5 });
    const tBuka = k('B02').mulai;

    panggungGelap(S, { pusat: [0, 0.8, 0], skala: 2 });   // gaya baku: seperti foto, bukan kartun (unlayer/STANDAR.md bagian 5)
    const benda = new THREE.Group(); S.scene.add(benda);
    const badan = pasang(benda, lathe([[0, 0], [0.8, 0, 0.1], [0.8, 1.2, 0.05], [0, 1.2]]), bajaSikat(), [0, 0, 0], 'Badan');
    const tutup = new THREE.Group(); benda.add(tutup);
    pasang(tutup, kotakBulat(1.0, 0.18, 1.0, 0.08), plastikMengilap('#1c1b1a'), [0, 1.3, 0], 'Tutup');

    const bongkar = buatMeledak([{ objek: tutup, arah: [0, 1, 0], jarak: 0.7, urutan: 0 }]);
    const kamera = rangkaianShot([
      { mulai: 0, kamera: orbit({ pusat: [0, 0.8, 0], jarak: [9, 8], tinggi: [2.6, 2.4], sudut: [0.55, 0.45], waktu: [0, tBuka] }) },
      { mulai: tBuka, kamera: orbit({ pusat: [0, 1.0, 0], jarak: [8, 7.5], tinggi: [2.4, 2.8], sudut: [0.45, 0.35], waktu: [tBuka, k('B02').selesai] }) },
    ]);

    return {
      update(t) {
        terapkan(S.camera, kamera(t), { bukaan: 0.01 });
        bongkar.atur(t, tBuka + 0.2, 99);   // 99 = tidak dipasang kembali di klip ini
      },
      overlay(ctx, t, W, H) {
        judul(ctx, S, { baris: ['Judul hook', 'baris aksen?'], aksenBaris: 1, warna: '#ffffff', t, masuk: 0.1, keluar: tBuka - 0.1, y: 0.145 });
        label(ctx, S, { teks: 'Tutup', jangkar: tutup, di: [0.5, 1.3, 0], ke: [0.72, 0.3], kotak: false, t, masuk: tBuka + 1.2, keluar: 99 });
        if (S.zonaAman) zonaAman(ctx, W, H);
      },
    };
  },
};
