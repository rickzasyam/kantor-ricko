// CLI Task Control Unlayer untuk karyawan (dan Pak Ricko). Karyawan memanggilnya dari
// karyawan/<id> sebagai: node ../../tools/unlayer.mjs <perintah>
// Semua aturan ada di kantor-3d/studio.mjs; file ini hanya membaca argumen dan mencetak.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const S = await import(pathToFileURL(path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'kantor-3d', 'studio.mjs')).href)

const PAKAI = `Pemakaian: node tools/unlayer.mjs <perintah>
  daftar [--semua]
  lihat <ID>
  baru --judul "<t>" [--topik "<satu baris>"] [--pic <id>] [--tenggat YYYY-MM-DD]
  tahap <ID> <tahap> [--pic <id>] [--versi vNN] [--catatan "<t>"]     tahap: ${S.TAHAP.map(t => t.id).join(' | ')}
  minta-oke <ID> <gerbang> --versi vNN [--file <path>] [--catatan "<t>"]   gerbang: ${S.GERBANG.join(' | ')}
  putus <ID> <gerbang> --versi vNN setuju|revisi|tolak [--catatan "<t>"]
  oke <ID> <gerbang>                       cetak versi yang disetujui, atau BELUM (exit 1)
  tayang <ID> <kanal> --status <s> [--url <u>] [--waktu <iso>] [--catatan "<t>"]   kanal: ${S.KANAL.join(' | ')}
  unggah <ID> instagram|facebook|youtube|tiktok|meta|semua [--video <mp4>] [--caption-file <txt>] [--coba ya]
                                           unggah otomatis lewat API; wajib oke final, caption dari publish.md
  tautan-shopee <ID> <link produk shopee.co.id> [--kanal semua|tiktok,instagram,...]
                                           link affiliate Shopee per kanal (kunci di kartu Shopee), dicatat di riwayat episode
  metrik <ID> <kanal> --tayangan N [--suka N --komentar N --bagikan N --simpan N --klik N --komisi N]
  tarik-metrik <ID> [youtube|instagram|semua]   tarik tayangan/suka/komentar dari kanal (baca saja) lalu catat ke metrik
  catat <ID> "<pesan>"
  jadwal | jadwal tambah --karyawan <id> --nama "<t>" --hari 1,5 --jam HH:MM --perintah "<t>" | jadwal hapus <n> | jadwal aktif <n> ya|tidak
  siapkan
  tunggu [--maks-jam 12]
  kabar-terakhir                           salinan kabar terakhir penjaga (kalau keluaran penjaga kosong atau hilang)
Opsi umum: --oleh <id> (bawaan: nama folder karyawan, atau ricko)`

class Pakai extends Error {}

// "--x nilai" menjadi opsi, sisanya posisional
function urai(argumen) {
  const opsi = {}, pos = []
  for (let i = 0; i < argumen.length; i++) {
    if (argumen[i].startsWith('--')) {
      const k = argumen[i].slice(2)
      if (i + 1 >= argumen.length) throw new Pakai(`Opsi --${k} butuh nilai.`)
      opsi[k] = argumen[++i]
    } else pos.push(argumen[i])
  }
  return { opsi, pos }
}
const butuh = (cond, pesan) => { if (!cond) throw new Pakai(pesan) }
const tabel = (baris, kolom) => {
  const lebar = kolom.map((k, i) => Math.max(k.length, ...baris.map(b => String(b[i]).length)))
  return [kolom, ...baris].map(b => b.map((c, i) => String(c).padEnd(lebar[i])).join('  ').trimEnd()).join('\n')
}
const tgl = t => t ? t.slice(0, 16).replace('T', ' ') : '-'
const HARI = ['', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min']

async function jalankan() {
  const [perintah, ...sisa] = process.argv.slice(2)
  if (!perintah || perintah === 'bantuan' || perintah === '--help') { console.log(PAKAI); return perintah ? 0 : 2 }
  const semua = sisa.includes('--semua'), { opsi, pos } = urai(sisa.filter(a => a !== '--semua')), oleh = opsi.oleh
  const db = S.buka()
  try {
    switch (perintah) {
      case 'daftar': {
        const e = S.daftarEpisode(db, semua)
        console.log(e.length ? tabel(e.map(x => [x.id, x.judul, x.tahap, x.pic || '-', x.versi || '-', x.tenggat || '-', x.menunggu ? `${x.menunggu} menunggu` : '-']), ['ID', 'JUDUL', 'TAHAP', 'PIC', 'VERSI', 'TENGGAT', 'OKE']) : 'Belum ada episode aktif.')
        return 0
      }
      case 'lihat': {
        butuh(pos[0], 'lihat <ID>')
        const r = S.lihat(db, pos[0]), e = r.episode
        console.log(`${e.id}  ${e.judul}\nTahap: ${e.tahap}   PIC: ${e.pic || '-'}   Versi: ${e.versi || '-'}   Tenggat: ${e.tenggat || '-'}\nTopik: ${e.topik || '-'}\nFolder: ${e.folder || '-'}\nCatatan: ${e.catatan || '-'}`)
        console.log('\nPersetujuan:' + (r.persetujuan.length ? '\n' + r.persetujuan.map(p => `  #${p.id} ${p.gerbang} ${p.versi} [${p.status}] diminta ${p.diminta_oleh} ${tgl(p.diminta)}${p.file ? ' file ' + p.file : ''}${p.catatan_putus ? ' catatan: ' + p.catatan_putus : ''}`).join('\n') : ' -'))
        console.log('Tayang:' + (r.tayang.length ? '\n' + r.tayang.map(t => `  ${t.kanal}: ${t.status}${t.url ? ' ' + t.url : ''}${t.waktu ? ' (' + tgl(t.waktu) + ')' : ''}`).join('\n') : ' -'))
        console.log('Log terakhir:' + (r.log.length ? '\n' + r.log.map(l => `  ${tgl(l.waktu)} ${l.oleh}: ${l.pesan}`).join('\n') : ' -'))
        return 0
      }
      case 'baru': {
        butuh(opsi.judul, 'baru --judul "<t>" [--topik ..] [--pic ..] [--tenggat ..]')
        const r = S.baru(db, { judul: opsi.judul, topik: opsi.topik, pic: opsi.pic, tenggat: opsi.tenggat, oleh })
        console.log(`${r.id}\nFolder: ${r.folder}\nMedia: ${r.media}`)
        if (r.peringatan) console.error('Peringatan: ' + r.peringatan)
        return 0
      }
      case 'tahap':
        butuh(pos.length === 2, 'tahap <ID> <tahap> [--pic ..] [--versi ..] [--catatan ..]')
        S.setTahap(db, pos[0], pos[1], { pic: opsi.pic, versi: opsi.versi, catatan: opsi.catatan, oleh })
        console.log(`${S.idEpisode(pos[0])} sekarang di tahap ${pos[1]}.`)
        return 0
      case 'minta-oke':
        butuh(pos.length === 2 && opsi.versi, 'minta-oke <ID> <gerbang> --versi vNN [--file ..] [--catatan ..]')
        S.cekRingkas(db, pos[0], pos[1], opsi.versi)
        S.mintaOke(db, pos[0], pos[1], { versi: opsi.versi, file: opsi.file, catatan: opsi.catatan, oleh })
        console.log(`Permintaan ${pos[1]} ${opsi.versi} untuk ${S.idEpisode(pos[0])} dicatat. Kabari Pak Ricko di Discord, lalu tunggu keputusannya.`)
        return 0
      case 'putus': {
        butuh(pos.length === 3 && opsi.versi, 'putus <ID> <gerbang> --versi vNN setuju|revisi|tolak [--catatan ..]')
        const t = S.putus(db, pos[0], pos[1], opsi.versi, pos[2], { catatan: opsi.catatan, oleh })
        console.log(`Tercatat: ${pos[1]} ${opsi.versi} = ${pos[2].toUpperCase()}.${t ? ' Tahap pindah ke ' + t + '.' : ''}`)
        return 0
      }
      case 'oke': {
        butuh(pos.length === 2, 'oke <ID> <gerbang>')
        const v = S.oke(db, pos[0], pos[1])
        console.log(v ?? 'BELUM')
        return v ? 0 : 1
      }
      case 'tayang':
        butuh(pos.length === 2 && opsi.status, 'tayang <ID> <kanal> --status <s> [--url ..] [--waktu ..] [--catatan ..]')
        S.setTayang(db, pos[0], pos[1], { status: opsi.status, url: opsi.url, waktu: opsi.waktu, catatan: opsi.catatan, oleh })
        console.log(`${S.idEpisode(pos[0])} ${pos[1]}: ${opsi.status}.`)
        return 0
      case 'unggah': {
        butuh(pos.length === 2, 'unggah <ID> instagram|facebook|youtube|tiktok|meta|semua [--video <mp4>] [--caption-file <txt>] [--coba ya]')
        const modul = n => import(pathToFileURL(path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'kantor-3d', n)).href)
        const M = await modul('meta.mjs'), Y = await modul('youtube.mjs'), T = await modul('tiktok.mjs')
        const PENGUNGGAH = { instagram: M, facebook: M, youtube: Y, tiktok: T }
        const daftarKanal = { meta: M.KANAL_META, semua: Object.keys(PENGUNGGAH) }[pos[1]] ?? [pos[1]]
        butuh(daftarKanal.every(k => PENGUNGGAH[k]), 'Unggah otomatis tersedia untuk instagram, facebook, youtube, tiktok (meta = IG+FB, semua = keempatnya).')
        const r = S.lihat(db, pos[0]), e = r.episode
        const v = S.oke(db, e.id, 'final')
        if (!v) throw new Error(`${e.id} belum oke final dari Pak Ricko: tidak boleh diunggah.`)
        // Video harus versi yang di-oke: nama berkasnya memuat _vNN yang disetujui.
        const video = opsi.video ? path.resolve(opsi.video) : path.join(e.folder || '', 'renders', `${e.id}_${v}.mp4`)
        if (!path.basename(video).includes(`_${v}`)) throw new Error(`Video ${path.basename(video)} bukan versi yang di-oke (${v}).`)
        if (!fs.existsSync(video)) throw new Error(`Video tidak ada: ${video}`)
        const publish = opsi['caption-file'] ? null : path.join(e.folder || '', 'publish.md')
        for (const k of daftarKanal) {
          // Sudah tayang, atau sudah terunggah tapi menunggu (private YouTube, draf TikTok): jangan unggah dobel.
          const ada = r.tayang.find(t => t.kanal === k && (t.status === 'tayang' || t.status === 'dijadwalkan'))
          if (ada) { console.log(`${k}: sudah terunggah (${ada.status}), dilewati: ${ada.url || 'tanpa URL'}`); continue }
          const caption = publish ? M.captionPublish(fs.existsSync(publish) ? fs.readFileSync(publish, 'utf8') : '', k) : fs.readFileSync(opsi['caption-file'], 'utf8').trim()
          if (!caption) throw new Error(`Caption ${k} tidak ditemukan${publish ? ` di ${publish} (bagian "## ${k} ...", baris Caption:)` : ''}.`)
          if (opsi.coba) { console.log(`[coba] ${k}: ${video}\n--- caption ---\n${caption}\n---------------`); continue }
          console.log(`${k}: mengunggah ${path.basename(video)} ...`)
          const hasil = await PENGUNGGAH[k].unggahKe(k, { video, caption })
          if (hasil.draf) {   // TikTok: video ada di inbox, Pak Ricko menempel caption lalu menekan Post
            S.setTayang(db, e.id, k, { status: 'dijadwalkan', catatan: `draf di inbox TikTok (${v}); Pak Ricko tempel caption lalu Post`, oleh })
            console.log(`${k}: terkirim ke draf/inbox TikTok. Kirim caption ini ke Pak Ricko untuk ditempel saat menekan Post:\n--- caption ---\n${caption}\n---------------\nSetelah tayang, catat URL-nya: tayang ${e.id} tiktok --status tayang --url <url>`)
          } else if (hasil.privat) {   // proyek Google belum lolos audit YouTube: video dikunci private
            S.setTayang(db, e.id, k, { status: 'dijadwalkan', url: hasil.url, catatan: `terunggah PRIVATE lewat API (${v}); Pak Ricko ubah ke Public di YouTube Studio`, oleh })
            console.log(`${k}: terunggah tapi PRIVATE ${hasil.url}. Minta Pak Ricko mengubahnya ke Public di YouTube Studio.`)
          } else {
            S.setTayang(db, e.id, k, { status: 'tayang', url: hasil.url, catatan: `otomatis lewat API (${v})`, oleh })
            console.log(`${k}: tayang ${hasil.url}`)
          }
        }
        return 0
      }
      case 'tautan-shopee': {
        butuh(pos.length === 2, 'tautan-shopee <ID> <link produk shopee.co.id> [--kanal semua|tiktok,instagram,...]')
        const { tautanShopee } = await import(pathToFileURL(path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'kantor-3d', 'shopee.mjs')).href)
        const e = S.lihat(db, pos[0]).episode
        const daftarKanal = !opsi.kanal || opsi.kanal === 'semua' ? S.KANAL : opsi.kanal.split(',')
        butuh(daftarKanal.every(k => S.KANAL.includes(k)), `Kanal: ${S.KANAL.join(', ')} atau semua.`)
        // Satu link per kanal (sub ID = episode + kanal) supaya laporan klik Shopee menunjukkan kanal mana yang menjual.
        const hasil = []
        for (const k of daftarKanal) hasil.push([k, await tautanShopee(pos[1], [e.id, k])])
        S.catat(db, e.id, `tautan Shopee untuk ${pos[1]}: ${hasil.map(([k, t]) => `${k} ${t}`).join(', ')}`, oleh)
        console.log(hasil.map(([k, t]) => `${k}: ${t}`).join('\n') + '\nTempel di publish.md (bagian tiap kanal). Untuk TikTok, link di caption tidak bisa diklik: pakai link di bio.')
        return 0
      }
      case 'metrik': {
        butuh(pos.length === 2, 'metrik <ID> <kanal> --tayangan N [...]')
        S.catatMetrik(db, pos[0], pos[1], opsi, oleh)
        console.log('Metrik dicatat.')
        return 0
      }
      case 'tarik-metrik': {
        butuh(pos.length >= 1 && pos.length <= 2, 'tarik-metrik <ID> [youtube|instagram|semua]')
        const TM = await import(pathToFileURL(path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'kantor-3d', 'tarik-metrik.mjs')).href)
        const kanalDipilih = !pos[1] || pos[1] === 'semua' ? TM.KANAL_TARIK : [pos[1]]
        butuh(kanalDipilih.every(k => TM.KANAL_TARIK.includes(k)), `Tarik otomatis baru untuk: ${TM.KANAL_TARIK.join(', ')} (Facebook dan TikTok menunggu izin API).`)
        const r = S.lihat(db, pos[0])
        let gagal = 0
        for (const k of kanalDipilih) {
          const t = r.tayang.find(x => x.kanal === k && x.status === 'tayang' && x.url)
          if (!t) { console.log(`${k}: belum tayang atau tanpa URL, dilewati`); continue }
          try {
            const angka = await TM.tarik(k, t.url)
            S.catatMetrik(db, r.episode.id, k, angka, oleh)
            console.log(`${k}: ${Object.entries(angka).map(([n, v]) => `${n} ${v}`).join(', ')}`)
          } catch (err) { gagal++; console.log(`${k}: GAGAL ${err.message}`) }
        }
        return gagal ? 1 : 0
      }
      case 'catat':
        butuh(pos.length >= 2, 'catat <ID> "<pesan>"')
        S.catat(db, pos[0], pos.slice(1).join(' '), oleh)
        console.log('Dicatat.')
        return 0
      case 'jadwal': {
        const [sub, n, nilai] = pos
        if (!sub) {
          const j = S.daftarJadwal(db)
          console.log(j.length ? tabel(j.map(x => [x.id, x.karyawan, x.nama, x.hari ? x.hari.split(',').map(h => HARI[h]).join(',') : 'tiap hari', x.jam, tgl(x.terakhir), x.aktif ? 'ya' : 'tidak']), ['#', 'KARYAWAN', 'NAMA', 'HARI', 'JAM', 'TERAKHIR', 'AKTIF']) : 'Belum ada jadwal.')
        } else if (sub === 'tambah') {
          butuh(opsi.karyawan && opsi.nama && opsi.jam && opsi.perintah, 'jadwal tambah --karyawan <id> --nama "<t>" [--hari 1,5] --jam HH:MM --perintah "<t>"')
          console.log(`Jadwal #${S.tambahJadwal(db, { ...opsi, oleh })} ditambahkan.`)
        } else if (sub === 'hapus') { butuh(n, 'jadwal hapus <n>'); S.hapusJadwal(db, n, oleh); console.log('Jadwal dihapus.') }
        else if (sub === 'aktif') { butuh(n && ['ya', 'tidak'].includes(nilai), 'jadwal aktif <n> ya|tidak'); S.aktifkanJadwal(db, n, nilai === 'ya', oleh); console.log(`Jadwal #${n} ${nilai === 'ya' ? 'aktif' : 'dimatikan'}.`) }
        else throw new Pakai('Sub-perintah jadwal tidak dikenal.')
        return 0
      }
      case 'siapkan': {
        const h = S.siapkan(db)
        console.log(h.length ? h.join('\n') : 'Sudah siap (tidak ada yang perlu diubah).')
        return 0
      }
      case 'tunggu': {
        const jam = opsi['maks-jam'] === undefined ? 12 : Number(opsi['maks-jam'])
        butuh(jam > 0 && Number.isFinite(jam), 'tunggu [--maks-jam 12]')
        const teks = await S.tunggu(db, { maksJam: jam })
        // keluaran kosong harus selalu berarti "keluaran hilang", jadi penjaga yang digantikan pun bersuara
        console.log(teks ?? 'Penjaga ini digantikan penjaga yang lebih baru. Tidak ada kabar, tidak perlu dijalankan lagi.')
        return 0
      }
      case 'kabar-terakhir': {
        console.log(S.kabarTerakhir() || 'Belum ada kabar dari penjaga.')
        return 0
      }
      default: throw new Pakai(`Perintah tidak dikenal: ${perintah}`)
    }
  } catch (e) {
    if (e instanceof Pakai) { console.error(e.message + '\n\n' + PAKAI); return 2 }
    console.error('Gagal: ' + e.message)
    return 1
  } finally { try { db.close() } catch {} }
}

process.exitCode = await jalankan()
