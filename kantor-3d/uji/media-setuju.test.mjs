// Uji pemilihan video pratinjau terbaru untuk kartu persetujuan (Needs you & Production).
import test from 'node:test'
import assert from 'node:assert/strict'
import { pilihVideoPersetujuan, labelVarian, cocokVersi } from '../web/erp/media-setuju.js'

const vid = (nama, menitLalu = 0) => ({
  nama,
  path: `G:\\My Drive\\Kantor Ricko\\03 Unlayer\\Ep\\renders\\${nama}`,
  ukuran: 12_000_000,
  diubah: new Date(Date.now() - menitLalu * 60_000).toISOString(),
})

test('pilihVideoPersetujuan: gerbang topik atau tanpa render mengembalikan null', () => {
  assert.equal(pilihVideoPersetujuan({ gerbang: 'topik', versi: 'v01', file: 'ringkas-topik-v01.md' }, [vid('previz-v01.mp4')]), null)
  assert.equal(pilihVideoPersetujuan({ gerbang: 'storyboard', versi: 'v01', file: 'ringkas-storyboard-v01.md' }, []), null)
})

test('pilihVideoPersetujuan: final v08 memilih video utama bukan turunan fakta/cuplikan yang mtime-nya lebih baru', () => {
  const render = [
    vid('UNL-018_v08-fakta.mp4', 1),
    vid('UNL-018_v08-cuplikan.mp4', 2),
    vid('UNL-018_v08-pembuka-B.mp4', 5),
    vid('UNL-018_v08.mp4', 10),
    vid('previz-v07-pembuka-B.mp4', 180),
    vid('previz-v07.mp4', 181),
  ]
  const hasil = pilihVideoPersetujuan({ gerbang: 'final', versi: 'v08', file: 'ringkas-final-v08.md', catatan: 'QC LULUS 86/100' }, render)
  assert.equal(hasil.utama.nama, 'UNL-018_v08.mp4')
  assert.deepEqual(hasil.pendamping.map(v => [v.nama, v.label]), [
    ['UNL-018_v08-pembuka-B.mp4', 'Opening B'],
    ['UNL-018_v08-cuplikan.mp4', 'Clip'],
    ['UNL-018_v08-fakta.mp4', 'Fact'],
  ])
})

test('pilihVideoPersetujuan: final dengan pola turunan UNL-014-cuplikan_v08.mp4 ikut dikenali sebagai pendamping', () => {
  const render = [
    vid('UNL-014-fakta_v08.mp4', 1),
    vid('UNL-014-cuplikan_v08.mp4', 2),
    vid('UNL-014-IG_v08.mp4', 3),
    vid('UNL-014_v08.mp4', 5),
    vid('UNL-014_v07.mp4', 500),
  ]
  const hasil = pilihVideoPersetujuan({ gerbang: 'final', versi: 'v08', file: 'ringkas-final-v08.md' }, render)
  assert.equal(hasil.utama.nama, 'UNL-014_v08.mp4')
  assert.deepEqual(hasil.pendamping.map(v => v.label), ['Clip', 'Fact', 'IG'])
})

test('pilihVideoPersetujuan: storyboard v02 tetap memilih previz terbaru (previz-v03) bukan pembuka-B atau previz-v02 lama', () => {
  const render = [
    vid('previz-v03-pembuka-B.mp4', 1),
    vid('previz-v03.mp4', 2),
    vid('previz-v02-pembuka-B.mp4', 60),
    vid('previz-v02.mp4', 61),
  ]
  const denganCatatan = pilihVideoPersetujuan({ gerbang: 'storyboard', versi: 'v02', catatan: 'tuntas: previz-v03 (35 dtk)' }, render)
  assert.equal(denganCatatan.utama.nama, 'previz-v03.mp4')
  assert.deepEqual(denganCatatan.pendamping.map(v => v.nama), ['previz-v03-pembuka-B.mp4'])

  const tanpaCatatan = pilihVideoPersetujuan({ gerbang: 'storyboard', versi: 'v02', catatan: 'reset besar' }, render)
  assert.equal(tanpaCatatan.utama.nama, 'previz-v03.mp4')
  assert.deepEqual(tanpaCatatan.pendamping.map(v => v.nama), ['previz-v03-pembuka-B.mp4'])
})

test('pilihVideoPersetujuan: lampiran p.file berupa .mp4 selalu diutamakan + deduplikasi lintas folder', () => {
  const sama1 = { nama: 'UNL-001_v04.mp4', path: 'D:\\Unlayer\\UNL-001\\renders\\UNL-001_v04.mp4', ukuran: 10, diubah: '2026-12-17T08:00:00Z' }
  const sama2 = { nama: 'UNL-001_v04.mp4', path: 'G:\\Drive\\Ep1\\renders\\UNL-001_v04.mp4', ukuran: 10, diubah: '2026-12-17T07:00:00Z' }
  const hasil = pilihVideoPersetujuan({ gerbang: 'final', versi: 'v04', file: sama1.path }, [sama2, sama1])
  assert.equal(hasil.utama.path, sama1.path)
  assert.equal(hasil.pendamping.length, 0)
  assert.equal(cocokVersi('UNL-018_v080.mp4', 'v08'), false)
  assert.equal(labelVarian('previz-v10-pembuka-B.mp4', 'previz-v10.mp4'), 'Opening B')
})
