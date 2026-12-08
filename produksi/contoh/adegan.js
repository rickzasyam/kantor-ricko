// CONTOH: panci presto, klip uji 19,5 detik yang memakai kelima teknik kit.
// Klaim sengaja sederhana dan benar: tutup terkunci + karet perapat -> uap tidak bisa keluar -> tekanan naik ->
// titik didih air naik (sekitar 120 °C pada tekanan sekitar 2 atm) -> uap mengangkat pemberat, kelebihan uap dibuang.
// Satuan: 1 unit = 10 cm. Panci berdiameter 24 cm. Sumbu y ke atas, kamera melihat dari depan-kanan.
import * as THREE from 'three';
import { segmen, selubung, kurva, jepit, campur, derau, hash, ketukan } from 'kit/waktu.js';
import { pasangStudio } from 'kit/studio.js';
import { bajaSikat, bajaPoles, aluminium, karet, plastikMengilap, plastikMatte, air } from 'kit/bahan.js';
import { lathe, juring, kotakBulat, pasang } from 'kit/bentuk.js';
import { buatMeledak } from 'kit/meledak.js';
import { buatXray } from 'kit/xray.js';
import { buatPotong } from 'kit/potong.js';
import { partikel, aliran, uap, api, cahayaPanas } from 'kit/mekanisme.js';
import { jalurKamera, rangkaianShot, terapkan } from 'kit/kamera.js';
import { label, judul, meter, zonaAman } from 'kit/label.js';

const AKSEN = '#f0892b';                      // satu warna aksen per episode: jingga panas/tekanan
const Y0 = 0.56, R = 1.2, TB = 0.035, RI = R - TB, H = 1.45, AIR = 0.62;
const SUDUT_GAGANG = (225 * Math.PI) / 180;   // gagang mengarah ke belakang-kiri, menjauhi kamera
const KUNCI = Math.PI / 6;                    // putaran tutup dari terkunci ke terbuka (30 derajat)

export default {
  judul: 'Contoh · Panci presto (uji 5 teknik)',
  durasi: 19.5,
  render: { latar: '#bdb4a7' },
  async bangun(S, { timing }) {
    S.aksen = AKSEN;
    // ketukan narasi: dari timing.json; cadangan dipakai kalau file belum ada
    const k = ketukan(timing, { B01: 2.3, B02: 4.4, B03: 2.3, B04: 2.9, B05: 3.2, B06: 2.9 });
    const tBongkar = k('B02').mulai, tXray = k('B03').mulai, tPotong = k('B04').mulai, tTekanan = k('B05').mulai, tAngkat = k('B06').mulai;

    const studio = pasangStudio(S, { pusat: [0, 1.3, 0] });

    // ---------------------------------------------------------------- kompor (tidak ikut dipotong)
    const kompor = new THREE.Group(); S.scene.add(kompor);
    const enamel = plastikMengilap('#151413', { roughness: 0.3 }), besi = new THREE.MeshPhysicalMaterial({ color: '#2a2827', metalness: 0.7, roughness: 0.55 });
    pasang(kompor, lathe([[0, 0], [1.6, 0, 0.06], [1.6, 0.15, 0.05], [0, 0.15]], 96), enamel, [0, 0, 0], 'Pelat kompor');
    pasang(kompor, lathe([[0, 0.15], [0.47, 0.15, 0.02], [0.45, 0.29, 0.02], [0, 0.29]], 64), besi, [0, 0, 0], 'Kepala tungku');
    pasang(kompor, lathe([[0, 0.29], [0.39, 0.29, 0.01], [0.37, 0.33, 0.03], [0, 0.345]], 64), enamel, [0, 0, 0], 'Tutup tungku');
    for (let i = 0; i < 5; i++) {
      const g = new THREE.Group(); g.rotation.y = -(i / 5) * Math.PI * 2 - 0.3; kompor.add(g);
      pasang(g, kotakBulat(1.0, 0.07, 0.07, 0.025), besi, [1.0, Y0 - 0.035, 0]);
      pasang(g, kotakBulat(0.07, 0.42, 0.07, 0.025), besi, [1.46, 0.36, 0]);
    }
    const nyala = api({ pusat: [0, 0.29, 0], jari: 0.45, jumlah: 30, tinggi: 0.17 });
    kompor.add(nyala.grup);

    // ---------------------------------------------------------------- panci presto
    const presto = new THREE.Group(); presto.position.y = Y0; S.scene.add(presto);
    const baja = bajaSikat(), bajaTutup = bajaSikat({ color: '#c9cccf' }), poles = bajaPoles(), bajaAlas = bajaPoles({ roughness: 0.25 });
    const alu = aluminium({ color: '#c7c9cc' }), bakelit = plastikMengilap('#1c1b1a'), karetM = karet(), silikon = plastikMatte('#3b3734');
    const airM = air();

    const badan = pasang(presto, lathe([[0, 0.062], [R, 0.062, 0.17], [R, H - 0.07, 0.02], [R + 0.022, H - 0.035, 0.012], [R + 0.022, H, 0.01], [RI, H, 0.008], [RI, 0.097, 0.13], [0, 0.097]], 128), baja, [0, 0, 0], 'Badan panci');
    // alas berlapis: aluminium (penghantar panas) diapit baja. Berdampingan, tidak bersarang (syarat potongan padat).
    const alas = new THREE.Group(); presto.add(alas);
    const pelatAlas = pasang(alas, lathe([[0, 0], [1.02, 0, 0.008], [1.02, 0.012, 0.004], [0, 0.012]], 96), bajaAlas, [0, 0, 0], 'Pelat alas');
    const intiAlas = pasang(alas, lathe([[0, 0.012], [1.0, 0.012, 0.008], [0.98, 0.062, 0.01], [0, 0.062]], 96), alu, [0, 0, 0], 'Inti aluminium');
    const panas = [cahayaPanas(bajaAlas, '#ff5a14', 0.9), cahayaPanas(alu, '#ff6a1f', 0.7)];
    // tonjolan kunci bayonet di bibir panci (6 buah)
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; pasang(presto, juring(R + 0.001, R + 0.13, a - 0.27, a + 0.27, H - 0.13, 0.03), baja, [0, 0, 0], 'Tonjolan kunci panci'); }
    // gagang badan
    const gagangBadan = new THREE.Group(); gagangBadan.rotation.y = -SUDUT_GAGANG; presto.add(gagangBadan);
    pasang(gagangBadan, kotakBulat(0.24, 0.12, 0.2, 0.03), poles, [R + 0.1, H - 0.24, 0]);
    pasang(gagangBadan, kotakBulat(1.15, 0.15, 0.2, 0.07), bakelit, [R + 0.78, H - 0.21, 0]).rotation.z = 0.06;

    const air_ = pasang(presto, lathe([[0, 0.0975], [RI - 0.0015, 0.0975, 0.12], [RI - 0.0015, AIR, 0.004], [0, AIR]], 96), airM, [0, 0, 0], 'Air');
    air_.castShadow = false; air_.userData.warnaPotong = '#86bfcc';

    const gasket = new THREE.Group(); presto.add(gasket);
    const cincinKaret = pasang(gasket, lathe([[R - 0.07, H + 0.002], [R + 0.14, H + 0.002, 0.012], [R + 0.14, H + 0.035, 0.012], [R - 0.07, H + 0.035]].concat([[R - 0.07, H + 0.002]]), 96), karetM, [0, 0, 0], 'Karet perapat');

    const tutup = new THREE.Group(); presto.add(tutup);
    const lempeng = pasang(tutup, lathe([[0.056, H + 0.175], [0.8, H + 0.115, 0.35], [R + 0.03, H + 0.036, 0.03], [R + 0.165, H + 0.036, 0.015], [R + 0.165, H - 0.17, 0.01],
      [R + 0.2, H - 0.17, 0.01], [R + 0.2, H + 0.03, 0.05], [R + 0.05, H + 0.072, 0.04], [0.8, H + 0.15, 0.35], [0.056, H + 0.21], [0.056, H + 0.175]], 128), bajaTutup, [0, 0, 0], 'Tutup');
    // tonjolan kunci di rok tutup: sejajar dengan tonjolan panci saat terkunci (masuk ke bawahnya)
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; pasang(tutup, juring(R + 0.03, R + 0.166, a - 0.25, a + 0.25, H - 0.165, 0.03), bajaTutup, [0, 0, 0], 'Tonjolan kunci tutup'); }
    const pipa = pasang(tutup, lathe([[0.022, H + 0.14], [0.0555, H + 0.14, 0.005], [0.0555, H + 0.4, 0.006], [0.034, H + 0.43, 0.004], [0.022, H + 0.43, 0.003], [0.022, H + 0.14]], 48), poles, [0, 0, 0], 'Pipa uap');
    const katup = new THREE.Group(); katup.position.set(-0.36, H + 0.168, -0.36); tutup.add(katup);
    pasang(katup, lathe([[0, 0], [0.085, 0, 0.004], [0.085, 0.016, 0.004], [0, 0.016]], 40), poles, [0, 0, 0], 'Ring katup');
    pasang(katup, lathe([[0, 0.016], [0.052, 0.016, 0.004], [0.05, 0.06, 0.02], [0, 0.072]], 40), silikon, [0, 0, 0], 'Katup pengaman');
    const gagangTutup = new THREE.Group(); gagangTutup.rotation.y = -SUDUT_GAGANG; tutup.add(gagangTutup);
    pasang(gagangTutup, kotakBulat(0.3, 0.06, 0.16, 0.025), poles, [R + 0.24, H + 0.035, 0]);
    pasang(gagangTutup, kotakBulat(1.05, 0.13, 0.19, 0.06), bakelit, [R + 0.84, H + 0.06, 0]).rotation.z = 0.04;

    const pemberat = new THREE.Group(); pemberat.position.y = H + 0.432; presto.add(pemberat);
    pasang(pemberat, lathe([[0.065, -0.14], [0.15, -0.14, 0.02], [0.15, 0.05, 0.05], [0.085, 0.09, 0.02], [0.085, 0.15, 0.035], [0, 0.165], [0, 0], [0.065, 0, 0.01], [0.065, -0.14]], 64), poles, [0, 0, 0], 'Pemberat');

    // ---------------------------------------------------------------- mekanisme (ilustrasi)
    const butirPanas = new THREE.MeshStandardMaterial({ color: '#ffb47a', emissive: new THREE.Color(AKSEN).multiplyScalar(1.6), roughness: 0.4 });
    const konveksi = [-1, 1].map((s) => {
      const k = new THREE.CatmullRomCurve3([[0.12, 0.16], [0.22, 0.5], [0.7, 0.56], [1.02, 0.36], [0.62, 0.15]].map(([x, y]) => new THREE.Vector3(s * x, y, -0.18)), true);
      const a = aliran(k, { jumlah: 12, kecepatan: 0.22, ukuran: 0.03, bahan: butirPanas });
      presto.add(a.mesh); return a;
    });
    const bahanGelembung = new THREE.MeshPhysicalMaterial({ color: '#eef8fa', metalness: 0.2, roughness: 0.05, clearcoat: 1 });
    const gelembung = partikel({ jumlah: 70, ukuran: 1, bahan: bahanGelembung, posisi: (i, t, o) => {
      const hidup = 1.4 + hash(i, 1) * 0.6, u = ((t / hidup + hash(i, 2)) % 1), lahir = Math.floor(t / hidup + hash(i, 2));
      const a = hash(i, lahir) * Math.PI * 2, r = Math.sqrt(hash(i + 50, lahir)) * 0.95;
      o.p.set(Math.cos(a) * r + derau(t * 2 + i, 1) * 0.02, 0.11 + u * (AIR - 0.13), Math.sin(a) * r);
      o.s = (hash(i, 9) < keadaan.didih ? 1 : 0) * (0.008 + 0.02 * hash(i, 4)) * (0.6 + 0.6 * u) * Math.min(1, (1 - u) * 10);
    } });
    presto.add(gelembung.mesh);
    const keadaan = { didih: 0 };
    // uap di ruang atas: lahir di permukaan air, naik dan berputar sampai tutup
    const uapDalam = uap({ jumlah: 220, hidup: 1.9, arah: [0, 0.38, 0], sebar: 0.35, ukuran: [0.12, 0.4], alfa: 0.62, terang: 0.98, warna: '#e4e9ec',
      asal: (i, v) => { const a = hash(i, 21) * Math.PI * 2, r = Math.sqrt(hash(i, 22)) * 0.95; v.set(Math.cos(a) * r, AIR + 0.03, Math.sin(a) * r); } });
    presto.add(uapDalam.mesh);
    // uap naik di dalam pipa (terlihat di potongan): gumpalan kecil yang cepat, dari ruang uap ke ujung pipa
    const uapPipa = uap({ jumlah: 70, hidup: 0.55, arah: [0, 1.25, 0], sebar: 0.012, ukuran: [0.03, 0.05], alfa: 0.75, terang: 1.15,
      asal: (i, v) => v.set((hash(i, 41) - 0.5) * 0.02, H - 0.25, -0.012 - hash(i, 42) * 0.008) });
    presto.add(uapPipa.mesh);
    // semburan uap dari bawah pemberat saat terangkat
    const semburan = uap({ jumlah: 90, hidup: 0.9, sebar: 0.08, ukuran: [0.04, 0.26], alfa: 0.6, terang: 1.1,
      asal: (i, v) => { const a = hash(i, 31) * Math.PI * 2; v.set(Math.cos(a) * 0.15, pemberat.position.y - 0.13, Math.sin(a) * 0.15); },
      arahFn: (i, v) => { const a = hash(i, 31) * Math.PI * 2, c = 0.5 + 0.4 * hash(i, 32); v.set(Math.cos(a) * c, 0.25 + 0.2 * hash(i, 33), Math.sin(a) * c); } });
    presto.add(semburan.mesh);

    // ---------------------------------------------------------------- teknik
    const bongkar = buatMeledak([
      { objek: pemberat, arah: [0, 1, 0], jarak: 1.0, urutan: 0 },
      { objek: tutup, arah: [0, 1, 0], jarak: 0.62, urutan: 1, putar: { sumbu: [0, 1, 0], sudut: KUNCI } },
      { objek: gasket, arah: [0, 1, 0], jarak: 0.3, urutan: 2 },
    ], { jeda: 0.22, lama: 0.95 });
    const xray = [badan, alas, tutup, pemberat].map((o) => buatXray(o, { warna: '#d7ebff' }));
    // potongan: buang setengah depan (z > 0) DAN di atas garis sapuan -> irisan menyapu dari atas ke bawah
    const potong = buatPotong(presto, { bidang: [{ normal: [0, 0, -1], d: 1e6 }, { normal: [0, -1, 0], d: 1e6 }], warnaTepi: AKSEN, lebarTepi: 0.014 });
    for (const u of [uapDalam, uapPipa]) Object.assign(u.bahan, { clippingPlanes: potong.bidang, clipIntersection: true, clipping: true });

    // posisi kamera dalam bentuk sutradara: sudut (derajat dari depan, + = ke kanan), naik (tinggi mata di atas titik
    // bidik), jarak, titik bidik [x, y, z]
    const kam = (t, sudut, naik, jarak, bidik, fov = 30) => {
      const a = (sudut * Math.PI) / 180;
      return [t, [bidik[0] + Math.sin(a) * jarak, bidik[1] + naik, bidik[2] + Math.cos(a) * jarak], bidik, fov];
    };
    const SEGEL = [R + 0.06, Y0 + H, 0];          // titik di muka potong tempat karet terjepit
    const kamera = rangkaianShot([
      // hook: dorong pelan ke benda utuh
      { mulai: 0, kamera: jalurKamera([kam(0, 32, 2.1, 13.4, [0, 1.5, 0]), kam(tBongkar, 30, 2.0, 12.4, [0, 1.5, 0])]) },
      // bongkar: mundur dan naik supaya tumpukan bagian muat, lalu kembali saat terpasang
      { mulai: tBongkar, kamera: jalurKamera([kam(tBongkar, 30, 2.0, 12.4, [0, 1.5, 0]), kam(tBongkar + 1.3, 31, 2.4, 14.2, [0, 2.0, 0]), kam(tXray - 0.7, 30, 2.35, 14.0, [0, 1.95, 0]), kam(tXray, 28, 1.85, 12.0, [0, 1.45, 0])]) },
      // X-ray: dorong ke badan panci
      { mulai: tXray, kamera: jalurKamera([kam(tXray, 28, 1.85, 12.0, [0, 1.45, 0]), kam(tPotong, 22, 1.6, 10.0, [0, 1.3, 0])]) },
      // potongan: irisan menyapu, lalu kamera mendekat ke bibir panci yang dijepit karet (satu ide: tertutup rapat)
      { mulai: tPotong, kamera: jalurKamera([kam(tPotong, 22, 1.6, 10.0, [0, 1.3, 0]), kam(tPotong + 1.2, 16, 1.2, 8.8, [0.45, 1.6, 0]), kam(tPotong + 2.4, 10, 0.45, 2.6, SEGEL), kam(tTekanan, 9, 0.42, 2.4, SEGEL)]) },
      // tekanan: mundur ke potongan utuh supaya ruang uap dan indikator terlihat bersama
      { mulai: tTekanan, kamera: jalurKamera([kam(tTekanan, 9, 0.42, 2.4, SEGEL), kam(tTekanan + 1.3, 12, 1.5, 9.0, [0, 1.35, 0]), kam(tAngkat, 11, 1.55, 8.6, [0, 1.38, 0])]) },
      // makro: dorong ke pipa uap dan pemberat
      { mulai: tAngkat, kamera: jalurKamera([kam(tAngkat, 11, 1.55, 8.6, [0, 1.38, 0]), kam(tAngkat + 1.8, 16, 0.42, 2.3, [0, 2.4, 0]), kam(19.5, 18, 0.4, 2.0, [0, 2.42, 0])]) },
    ]);
    const tekanan = (t) => segmen(t, tTekanan - 0.3, tAngkat, kurva.halus);
    const titik = new THREE.Vector3();

    return {
      update(t) {
        const kk = kamera(t);
        // bukaan sebanding jarak: kabur latar terasa sama di shot lebar maupun makro
        terapkan(S.camera, kk, { bukaan: 0.0011 * Math.hypot(kk.pos[0] - kk.sasaran[0], kk.pos[1] - kk.sasaran[1], kk.pos[2] - kk.sasaran[2]) });
        // kompor menyala sejak awal; dasar panci berpendar saat bagian dalam diperlihatkan
        nyala.atur(t, 1);
        const pendar = 0.25 + 0.75 * segmen(t, tXray, tXray + 1.5);
        panas.forEach((p) => p.atur(pendar * 0.5));
        bongkar.atur(t, tBongkar + 0.05, tXray - 1.25);
        // X-ray: masuk di awal B03, keluar sebelum potongan mulai (keduanya tidak ditumpuk)
        const px = selubung(t, tXray + 0.1, tPotong + 0.25, 0.75, 0.5);
        xray.forEach((x) => x.atur(px));
        // latar makin gelap di makro supaya muka potong pemberat yang terang tetap kontras
        studio.redup(1 - 0.5 * selubung(t, tXray, 99, 0.7, 0.4) - 0.22 * segmen(t, tAngkat, tAngkat + 1.5));
        // potongan: setengah depan dibuang, garis sapuan turun dari atas pemberat ke bawah alas
        const uSapu = segmen(t, tPotong + 0.1, tPotong + 1.4, kurva.halus);
        potong.setelD(0, t > tPotong ? 0 : 1e6);
        potong.setelD(1, t > tPotong ? campur(Y0 + H + 0.65, Y0 - 0.1, uSapu) : 1e6);
        potong.tepi(t > tPotong ? 0.25 + 0.75 * (1 - segmen(t, tPotong + 1.3, tPotong + 2.0)) : 0);
        potong.perbarui();
        // mekanisme: panas -> gelembung & arus konveksi -> uap -> tekanan -> pemberat terangkat
        const p = tekanan(t);
        keadaan.didih = 0.15 + 0.85 * segmen(t, tXray + 0.5, tTekanan + 1.5);
        gelembung.atur(t);
        konveksi.forEach((a) => a.atur(t, segmen(t, tXray + 0.6, tXray + 1.6)));
        uapDalam.atur(t, segmen(t, tXray + 0.8, tPotong + 0.5) * (0.35 + 0.65 * p));
        uapPipa.atur(t, segmen(t, tAngkat - 0.4, tAngkat + 0.2));
        const angkat = segmen(t, tAngkat + 0.25, tAngkat + 0.55, kurva.keluar);
        if (angkat > 0) {
          pemberat.position.y += 0.06 * angkat + angkat * 0.006 * derau(t * 17, 3);
          pemberat.rotation.z = angkat * 0.035 * derau(t * 9, 4); pemberat.rotation.x = angkat * 0.03 * derau(t * 8, 5);
        } else pemberat.rotation.set(0, 0, 0);
        semburan.atur(t, angkat);
      },
      overlay(ctx, t, W, H_) {
        judul(ctx, S, { baris: ['Kenapa presto', 'lebih cepat?'], aksenBaris: 1, t, masuk: 0.12, keluar: tBongkar - 0.05, y: 0.145 });
        label(ctx, S, { teks: 'Pemberat', jangkar: pemberat, di: [0.15, 0.06, 0], ke: [0.75, 0.2], t, masuk: tBongkar + 0.55, keluar: tXray - 1.3 });
        const aL = Math.PI / 3;
        label(ctx, S, { teks: 'Kunci tutup', jangkar: tutup, di: [Math.cos(aL) * (R + 0.18), H - 0.15, Math.sin(aL) * (R + 0.18)], ke: [0.73, 0.5], t, masuk: tBongkar + 0.95, keluar: tXray - 1.3 });
        label(ctx, S, { teks: 'Karet perapat', jangkar: gasket, di: [Math.cos(1.2) * (R + 0.12), H + 0.02, Math.sin(1.2) * (R + 0.12)], ke: [0.3, 0.6], t, masuk: tBongkar + 1.4, keluar: tXray - 1.3 });
        label(ctx, S, { teks: 'Air', jangkar: presto, di: [-0.45, 0.4, 0.3], ke: [0.25, 0.53], t, masuk: tXray + 0.9, keluar: tPotong });
        label(ctx, S, { teks: 'Ruang uap', jangkar: presto, di: [0.35, 1.05, 0.2], ke: [0.74, 0.3], t, masuk: tXray + 1.2, keluar: tPotong });
        label(ctx, S, { teks: 'Tertutup rapat', jangkar: gasket, di: [R + 0.06, H + 0.02, 0.002], ke: [0.68, 0.26], t, masuk: tPotong + 2.2, keluar: tTekanan + 0.1 });
        label(ctx, S, { teks: 'Tekanan naik', jangkar: presto, di: [-0.4, 1.05, -0.05], ke: [0.27, 0.27], t, masuk: tTekanan + 1.1, keluar: tAngkat - 0.1 });
        const p = tekanan(t);
        meter(ctx, S, { x: 0.94, y: 0.18, lebar: 380, t, masuk: tTekanan + 0.9, keluar: tAngkat + 0.3, baris: [
          { nama: 'Tekanan', nilai: p, teks: `${(1 + p).toFixed(1).replace('.', ',')} atm` },
          { nama: 'Titik didih', nilai: p, teks: `${Math.round(100 + 20 * p)}°C` },
        ] });
        label(ctx, S, { teks: 'Uap angkat pemberat', jangkar: pemberat, di: [-0.15, -0.08, 0.05], ke: [0.5, 0.2], t, masuk: tAngkat + 0.9, keluar: 19.4 });
        if (S.zonaAman) zonaAman(ctx, W, H_);
      },
    };
  },
};
