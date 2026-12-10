// Kantor 3D di halaman Office ERP: menjalankan simulasi perilaku, menggerakkan karakter 3D, dan
// memperbarui label tiap frame. Data datang dari koneksi bersama ERP (erp/data.js), bukan koneksi sendiri.
// Dimuat oleh erp/app.js; kalau WebGL gagal, halaman lain tetap jalan.
//
// Hemat untuk PC sederhana: gambar 3D hanya saat halaman Office terlihat (tampilkan(true)) dan tab
// tidak tersembunyi; simulasi yang murah tetap jalan supaya posisi karakter wajar saat dibuka lagi.
//
// Uji dari console browser (window.__kantor):
//   __kantor.interkom({ dari: 'ujang', ke: 'kokom', teks: 'Teh, minta aturan lembur' })
//   __kantor.tidur(true)        paksa semua tidur (kuota habis)
//   __kantor.maju(10)           majukan simulasi 10 detik (untuk tab yang animasinya dijeda)
import { buatDunia } from './dunia.js'
import { Simulasi } from './simulasi.js'
import { buatTokoh, gerakkan, muatModel } from './tokoh.js'
import { buatAntarmuka, kuotaHabis } from './antarmuka.js'
import { KURSI } from './denah.js'
import { toko, dengar } from './erp/data.js'

await muatModel()

const kanvas = document.getElementById('kanvas')
const dunia = buatDunia(kanvas)
const sim = new Simulasi(dunia.peta)
const ui = buatAntarmuka({ dunia, sim })
const tokoh = new Map()
let keadaan = { karyawan: [], kuota: null, rapat: null }, paksaTidur = false, tampil = false

function terima(k) {
  keadaan = k
  sim.urutan = k.karyawan.filter(a => a.id !== 'ricko').map(a => a.id)
  sim.setel(k, paksaTidur || !!kuotaHabis(k.kuota))
  ui.terima(k)
}
terima(toko.keadaan)   // keadaan yang sudah tiba sebelum model 3D selesai dimuat
dengar('state', terima)
dengar('interkom', p => sim.interkom(p))

// Klik karakter = buka karyawan itu di halaman Team.
dunia.padaKlik = (x, y) => {
  const r = kanvas.getBoundingClientRect()
  x -= r.left; y -= r.top          // padaKlik memberi koordinat jendela, proyeksi memberi koordinat kanvas
  let terdekat = null
  for (const o of sim.orang.values()) {
    const p = dunia.proyeksi(o.x, 0.9, o.z)
    const jarak = p ? Math.hypot(p.x - x, p.y - y) : Infinity
    if (jarak < 46 && (!terdekat || jarak < terdekat.jarak)) terdekat = { o, jarak }
  }
  if (terdekat && terdekat.o.id !== 'ricko') location.hash = '#/team/' + terdekat.o.id
}

function selaraskan(t, dt) {
  for (const o of sim.orang.values()) {
    let s = tokoh.get(o.id)
    if (!s) { s = buatTokoh(o.id); dunia.scene.add(s.akar); tokoh.set(o.id, s) }
    gerakkan(s, o, t, dt)
  }
  for (const [id, s] of tokoh) if (!sim.orang.has(id)) { dunia.scene.remove(s.akar); tokoh.delete(id) }
  // Monitor meja menyala saat pemiliknya duduk bekerja di sana.
  for (const k of KURSI) if (k.meja !== undefined) { const o = k.pemilik && sim.orang.get(k.pemilik); dunia.aturLayar(k.meja, !!o && o.pose === 'ketik') }
}

let lalu = performance.now(), waktu = 0
function bingkai(kini) {
  // Stempel waktu rAF pertama bisa lebih awal dari performance.now() saat dimuat: jangan biarkan dt negatif.
  const dt = Math.max(0, Math.min(0.1, (kini - lalu) / 1000))
  lalu = kini; waktu += dt
  sim.langkah(dt)
  if (tampil && !document.hidden) {
    selaraskan(waktu, dt)
    dunia.bingkai(dt, waktu)
    ui.bingkai()
  }
  requestAnimationFrame(bingkai)
}
requestAnimationFrame(bingkai)

/** Kendali dari halaman Office ERP. */
export const kantor = {
  sim, dunia,
  tampilkan(ya) { tampil = !!ya },
  /** Batas rasio piksel (kualitas gambar); setPixelRatio ikut mengatur ulang ukuran kanvas. */
  kualitas(batas) { dunia.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, batas)) },
  label: ya => ui.label(ya),
}

window.__kantor = {
  sim, dunia,
  interkom: p => sim.interkom(p),
  tidur: ya => { paksaTidur = !!ya; terima(keadaan) },
  terima,
  maju: detik => { for (let i = 0; i < detik * 20; i++) sim.langkah(0.05) },
}
