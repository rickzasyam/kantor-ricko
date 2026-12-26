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
  baru --judul "<t>" [--topik "<satu baris>"] [--pic <id>] [--tenggat YYYY-MM-DD] [--format <f>] [--pilar <p>]
  dna <ID> [--format <f>] [--pilar <p>]    labeli DNA episode agar analitik pola bisa mengelompokkannya
  tahap <ID> <tahap> [--pic <id>] [--versi vNN] [--catatan "<t>"]     tahap: ${S.TAHAP.map(t => t.id).join(' | ')}
  minta-oke <ID> <gerbang> --versi vNN [--file <path>] [--catatan "<t>"]   gerbang: ${S.GERBANG.join(' | ')}
  putus <ID> <gerbang> --versi vNN setuju|revisi|tolak [--catatan "<t>"]
  oke <ID> <gerbang>                       cetak versi yang disetujui, atau BELUM (exit 1)
  tayang <ID> <kanal> --status ${S.STATUS_TAYANG.join('|')} [--jenis <j>] [--hook A|B] [--tipe-hook <t>] [--detik-mekanisme N] [--pola-penutup "<t>"] [--hipotesis "<t>"] [--url <u>] [--waktu <iso>] [--catatan "<t>"] [--berkas <file/folder>] [--caption-file <txt>]   kanal: ${S.KANAL.join(' | ')}
                                           jenis postingan: ${S.JENIS_POSTING.join(' | ')} (bawaan utama; carousel hanya instagram)
  unggah <ID> instagram|facebook|youtube|tiktok|meta|semua [--jenis cuplikan|fakta --video <mp4> --caption-file <txt>] [--hook A|B] [--coba ya]
                                           unggah otomatis lewat API; wajib oke final, caption dari publish.md (turunan: caption dari file)
  tautan-shopee <ID> <link produk shopee.co.id> [--kanal semua|tiktok,instagram,...]
                                           link affiliate Shopee per kanal (kunci di kartu Shopee), dicatat di riwayat episode
  metrik <ID> <kanal> [--jenis <j>] --tayangan N [--suka N --komentar N --bagikan N --simpan N --klik N --komisi N --follower N --reach N --durasi-tonton N --retensi N --skip-3dtk N]
                                           --follower = follower baru dari postingan itu (analitik postingan)
  follower [<kanal> <jumlah>]              catat / lihat jumlah follower akun per kanal (target TikTok 600, Instagram 1.000)
  tarik-metrik [<ID>|semua] [kanal|semua]   tarik angka postingan + retensi + follower akun dari kanal (baca saja)
  panen-komentar [<ID>|semua] [kanal|semua] [--simpan ya]   tarik komentar terbaru dari YouTube/Instagram/Facebook
  analitik-pola [--json ya]                ringkasan pola performa lintas kanal, format, pilar, hook, dan durasi
  eksperimen | eksperimen tambah --variabel <v> --hipotesis "<t>" [--episode UNL-NNN] | eksperimen tutup <n> --status terbukti|gagal|batal --hasil "<t>" --pelajaran "<t>"
  biaya [semua]                            biaya API berbayar bulan ini + per episode (token dan Rupiah)
  biaya catat --layanan <l> [--model <m>] [--episode <ID>] [--token-masuk N --token-keluar N | --rupiah N] [--keterangan "<t>"]
                                           pemakaian API berbayar di luar narasi (narasi Gemini dicatat otomatis oleh produksi/suara.mjs)
  biaya tarif [<model> --masuk Rp --keluar Rp]   tarif Rupiah per 1 juta token dari halaman harga resmi
  biaya hapus <n>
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
        console.log(`${e.id}  ${e.judul}${e.nomor ? `  (Bongkar #${e.nomor})` : ''}\nTahap: ${e.tahap}   PIC: ${e.pic || '-'}   Versi: ${e.versi || '-'}   Tenggat: ${e.tenggat || '-'}\nTopik: ${e.topik || '-'}\nFolder: ${e.folder || '-'}\nCatatan: ${e.catatan || '-'}`)
        console.log('\nPersetujuan:' + (r.persetujuan.length ? '\n' + r.persetujuan.map(p => `  #${p.id} ${p.gerbang} ${p.versi} [${p.status}] diminta ${p.diminta_oleh} ${tgl(p.diminta)}${p.file ? ' file ' + p.file : ''}${p.catatan_putus ? ' catatan: ' + p.catatan_putus : ''}`).join('\n') : ' -'))
        console.log('Tayang:' + (r.tayang.length ? '\n' + r.tayang.map(t => `  ${t.kanal}${t.jenis === 'utama' ? '' : ' ' + t.jenis}${t.hook ? ' [hook ' + t.hook + ']' : ''}: ${t.status}${t.url ? ' ' + t.url : ''}${t.waktu ? ' (' + tgl(t.waktu) + ')' : ''}`).join('\n') : ' -'))
        console.log('Log terakhir:' + (r.log.length ? '\n' + r.log.map(l => `  ${tgl(l.waktu)} ${l.oleh}: ${l.pesan}`).join('\n') : ' -'))
        return 0
      }
      case 'baru': {
        butuh(opsi.judul, 'baru --judul "<t>" [--topik ..] [--pic ..] [--tenggat ..] [--format ..] [--pilar ..]')
        const r = S.baru(db, { judul: opsi.judul, topik: opsi.topik, pic: opsi.pic, tenggat: opsi.tenggat, format: opsi.format, pilar: opsi.pilar, oleh })
        console.log(`${r.id}\nFolder: ${r.folder}\nMedia: ${r.media}`)
        if (r.peringatan) console.error('Peringatan: ' + r.peringatan)
        return 0
      }
      case 'dna':
        butuh(pos.length === 1, 'dna <ID> [--format <f>] [--pilar <p>]')
        S.setDna(db, pos[0], { format: opsi.format, pilar: opsi.pilar, oleh })
        console.log(`DNA ${S.idEpisode(pos[0])} diperbarui.`)
        return 0
      case 'tahap':
        butuh(pos.length === 2, 'tahap <ID> <tahap> [--pic ..] [--versi ..] [--catatan ..] [--izin ..]')
        S.setTahap(db, pos[0], pos[1], { pic: opsi.pic, versi: opsi.versi, catatan: opsi.catatan, izin: opsi.izin, oleh })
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
        butuh(pos.length === 2 && opsi.status, 'tayang <ID> <kanal> --status <s> [--jenis ..] [--hook ..] [--tipe-hook ..] [--detik-mekanisme N] [--pola-penutup ..] [--hipotesis ..] [--url ..] [--waktu ..] [--catatan ..] [--berkas <file/folder>] [--caption-file <txt>]')
        S.setTayang(db, pos[0], pos[1], { status: opsi.status, jenis: opsi.jenis, hook: opsi.hook, url: opsi.url, waktu: opsi.waktu, catatan: opsi.catatan, oleh,
          tipeHook: opsi['tipe-hook'] ?? '', detikMekanisme: opsi['detik-mekanisme'] !== undefined ? Number(opsi['detik-mekanisme']) : null,
          polaPenutup: opsi['pola-penutup'] ?? '', hipotesis: opsi.hipotesis ?? '',
          berkas: opsi.berkas ? path.resolve(opsi.berkas) : '', caption: opsi['caption-file'] ? fs.readFileSync(opsi['caption-file'], 'utf8') : '' })
        console.log(`${S.idEpisode(pos[0])} ${pos[1]}${opsi.jenis && opsi.jenis !== 'utama' ? ' ' + opsi.jenis : ''}: ${opsi.status}.`)
        return 0
      case 'unggah': {
        butuh(pos.length === 2, 'unggah <ID> instagram|facebook|youtube|tiktok|meta|semua [--jenis ..] [--video <mp4>] [--gambar <folder>] [--caption-file <txt>] [--coba ya]')
        const modul = n => import(pathToFileURL(path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'kantor-3d', n)).href)
        const M = await modul('meta.mjs'), Y = await modul('youtube.mjs'), T = await modul('tiktok.mjs')
        const PENGUNGGAH = { instagram: M, facebook: M, youtube: Y, tiktok: T }
        const daftarKanal = { meta: M.KANAL_META, semua: Object.keys(PENGUNGGAH) }[pos[1]] ?? [pos[1]]
        butuh(daftarKanal.every(k => PENGUNGGAH[k]), 'Unggah otomatis tersedia untuk instagram, facebook, youtube, tiktok (meta = IG+FB, semua = keempatnya).')
        const r = S.lihat(db, pos[0]), e = r.episode, jenis = opsi.jenis ?? 'utama', hook = opsi.hook
        butuh(S.JENIS_POSTING.includes(jenis), `Jenis postingan: ${S.JENIS_POSTING.join(', ')}`)
        butuh(jenis !== 'carousel' || (pos[1] === 'instagram' && opsi['caption-file']), 'Carousel hanya ke Instagram: unggah <ID> instagram --jenis carousel --caption-file <txt> [--gambar <folder slide>] (bawaan: renders/, berkas *carousel_vNN_*.png versi oke final).')
        // turunan tidak punya nama berkas baku atau bagian publish.md sendiri
        butuh(jenis === 'utama' || jenis === 'carousel' || (opsi.video && opsi['caption-file']), 'Postingan turunan butuh --video <mp4> dan --caption-file <txt>.')
        const v = S.oke(db, e.id, 'final')
        if (!v) throw new Error(`${e.id} belum oke final dari Pak Ricko: tidak boleh diunggah.`)
        let video, gambar
        if (jenis === 'carousel') {   // slide versi yang di-oke saja, urut nama (_01, _02, ...)
          const asal = path.resolve(opsi.gambar ?? path.join(e.folder || '', 'renders'))
          gambar = fs.readdirSync(asal).filter(f => /\.(png|jpe?g)$/i.test(f) && f.includes(`carousel_${v}`)).sort().map(f => path.join(asal, f))
          if (gambar.length < 2 || gambar.length > 10) throw new Error(`Carousel butuh 2-10 gambar *carousel_${v}_NN.png di ${asal}; ketemu ${gambar.length}.`)
        } else {
          // Video harus versi yang di-oke: nama berkasnya memuat _vNN yang disetujui.
          video = opsi.video ? path.resolve(opsi.video) : path.join(e.folder || '', 'renders', `${e.id}_${v}.mp4`)
          if (!path.basename(video).includes(`_${v}`)) throw new Error(`Video ${path.basename(video)} bukan versi yang di-oke (${v}).`)
          if (!fs.existsSync(video)) throw new Error(`Video tidak ada: ${video}`)
        }
        // aset 3D CC BY wajib disebut pembuatnya: di halaman Credits situs (produksi/aset.mjs kredit), bukan di caption
        const kredit = path.join(e.folder || '', 'kredit.md')
        if (fs.existsSync(kredit) && fs.readFileSync(kredit, 'utf8').includes('CC BY')) {
          const A = await import(pathToFileURL(path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'produksi', 'aset.mjs')).href)
          const situs = fs.existsSync(A.fileKreditSitus()) ? JSON.parse(fs.readFileSync(A.fileKreditSitus(), 'utf8')).aset : []
          if (!situs.some(a => a.episode?.includes(e.id))) throw new Error(`${e.id} memakai aset CC BY tapi kreditnya belum ada di ${A.URL_KREDIT}. Jalankan dulu: node produksi\\aset.mjs kredit "<folder scene>"`)
        }
        const isi = gambar ? `${gambar.length} slide carousel` : path.basename(video)
        const publish = opsi['caption-file'] ? null : path.join(e.folder || '', 'publish.md')
        for (const k of daftarKanal) {
          // Sudah tayang, atau sudah terunggah tapi menunggu (private YouTube, draf TikTok): jangan unggah dobel.
          // Kunci per episode+kanal+jenis dipegang selama unggah, lalu baca ulang status: dua sesi yang mulai bersamaan tidak bisa sama-sama lolos (carousel UNL-014 dobel, 15 Des).
          const lepas = opsi.coba ? () => {} : S.kunciUnggah(e.id, k, jenis)
          if (!lepas) { console.log(`${k}: ${jenis} sedang diunggah sesi lain, dilewati (kunci di ${path.join(S.dirKantor(), 'kunci')}; kalau macet >15 menit akan dibuka sendiri).`); continue }
          try {
          const ada = S.lihat(db, e.id).tayang.find(t => t.kanal === k && t.jenis === jenis && S.TERKIRIM.includes(t.status))
          if (ada?.status === 'periksa') { console.log(`${k}: dilewati. ${S.caraPeriksa(ada)}`); continue }
          if (ada) { console.log(`${k}: sudah terunggah (${ada.status}), dilewati: ${ada.url || 'tanpa URL'}`); continue }
          const mentah = publish ? M.captionPublish(fs.existsSync(publish) ? fs.readFileSync(publish, 'utf8') : '', k) : fs.readFileSync(opsi['caption-file'], 'utf8').trim()
          // shortcut: nomor dihitung sebelum unggah dan baru disimpan saat perintah terbit dikirim; aman selama hanya satu orang mengunggah sekaligus
          const caption = mentah && S.captionBernomor(mentah, S.nomorTayang(db, e.id))
          if (!caption) throw new Error(`Caption ${k} tidak ditemukan${publish ? ` di ${publish} (bagian "## ${k} ...", baris Caption:)` : ''}.`)
          if (opsi.coba) { console.log(`[coba] ${k}: ${gambar ? gambar.join(', ') : video}\n--- caption ---\n${caption}\n---------------`); continue }
          console.log(`${k}: mengunggah ${isi} ...`)
          // baris Label: publish.md (konten AI / komersial) ikut tampil di Home supaya setelannya tidak terlupa
          const label = publish && fs.existsSync(publish) ? (fs.readFileSync(publish, 'utf8').split(/^(?=## )/m).find(b => new RegExp(`^## +${k}`, 'i').test(b))?.match(/^Label:[ \t]*(.+)$/m)?.[1] ?? '').trim() : ''
          const akhirLabel = label ? '; Label: ' + label : ''
          let terkirim = false
          const posting = { jenis, hook, caption, berkas: video, durasi: (video && S.durasiMp4(video)) || null, oleh }
          const terbit = () => { S.setTayang(db, e.id, k, { ...posting, status: 'periksa', catatan: `terkirim (${v}), jawaban ${k} belum tercatat${akhirLabel}` }); terkirim = true }
          let hasil
          try { hasil = await PENGUNGGAH[k].unggahKe(k, { video, caption, gambar, terbit }) } catch (x) {
            if (!terkirim) throw x
            if (x.ditolak) { S.setTayang(db, e.id, k, { ...posting, status: 'gagal', catatan: x.message }); throw x }
            S.catat(db, e.id, `${k}: jawaban hilang sesudah terkirim, perlu diperiksa: ${x.message}`, oleh)
            throw new Error(`${k}: ${x.message}\n${S.caraPeriksa({ episode: e.id, kanal: k, jenis })}`)
          }
          if (hasil.draf) {   // TikTok: video ada di inbox, Pak Ricko menempel caption lalu menekan Post
            S.setTayang(db, e.id, k, { ...posting, status: 'dijadwalkan', catatan: `draf di inbox TikTok (${v}); tempel caption lalu Post${akhirLabel}` })
            console.log(`${k}: terkirim ke draf/inbox TikTok. Kirim caption ini ke Pak Ricko untuk ditempel saat menekan Post:\n--- caption ---\n${caption}\n---------------\nCaption dan file tampil di Home Pak Ricko (Ready to post). Setelah ia menekan Post, server Kantor 3D menemukan videonya di akun TikTok dan mencatatnya tayang sendiri.`)
          } else if (hasil.privat) {   // proyek Google belum lolos audit YouTube: video dikunci private
            S.setTayang(db, e.id, k, { ...posting, status: 'dijadwalkan', url: hasil.url, catatan: `terunggah PRIVATE lewat API (${v}); Pak Ricko ubah ke Public di YouTube Studio` })
            console.log(`${k}: terunggah tapi PRIVATE ${hasil.url}. Minta Pak Ricko mengubahnya ke Public di YouTube Studio.`)
          } else {
            S.setTayang(db, e.id, k, { status: 'tayang', jenis, hook, url: hasil.url, catatan: `otomatis lewat API (${v}${hasil.ringan ? ', versi 720p' : ''})`, oleh })
            console.log(`${k}: tayang ${hasil.url}`)
          }
          } finally { lepas() }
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
        butuh(pos.length === 2, 'metrik <ID> <kanal> [--jenis ..] --tayangan N [...]')
        S.catatMetrik(db, pos[0], pos[1], opsi, oleh)
        console.log('Metrik dicatat.')
        return 0
      }
      case 'follower': {
        if (pos.length) { butuh(pos.length === 2, 'follower <kanal> <jumlah>'); S.catatFollower(db, pos[0], pos[1], oleh) }
        const semuaF = S.daftarFollower(db)
        console.log(tabel(S.KANAL.map(k => {
          const baris = semuaF.filter(x => x.kanal === k), akhir = baris.at(-1)
          const minggu = baris.filter(x => Date.parse(x.diambil) <= Date.parse(akhir?.diambil) - 7 * 864e5).at(-1)
          const target = S.TARGET_FOLLOWER[k]
          return [k, akhir ? akhir.jumlah : '-', minggu ? (akhir.jumlah - minggu.jumlah >= 0 ? '+' : '') + (akhir.jumlah - minggu.jumlah) : '-', target ?? '-', target && akhir ? Math.max(0, target - akhir.jumlah) : '-', tgl(akhir?.diambil)]
        }), ['KANAL', 'FOLLOWER', '7 HARI', 'TARGET', 'KURANG', 'DICEK']))
        return 0
      }
      case 'tarik-metrik': {
        // tanpa ID = semua postingan yang tayang, lalu jumlah follower akun tiap kanal; hanya membaca
        butuh(pos.length <= 2, 'tarik-metrik [<ID>|semua] [youtube|instagram|facebook|tiktok|semua]')
        const TM = await import(pathToFileURL(path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'kantor-3d', 'tarik-metrik.mjs')).href)
        const kanalDipilih = !pos[1] || pos[1] === 'semua' ? TM.KANAL_TARIK : [pos[1]]
        butuh(kanalDipilih.every(k => TM.KANAL_TARIK.includes(k)), `Tarik otomatis untuk: ${TM.KANAL_TARIK.join(', ')}.`)
        const semuaEp = !pos[0] || pos[0] === 'semua', id = semuaEp ? '' : S.idEpisode(pos[0])
        const posting = S.ringkasan(db).tayang.filter(t => t.status === 'tayang' && /^https?:\/\//i.test(t.url) && kanalDipilih.includes(t.kanal) && (semuaEp || t.episode === id))
        if (!posting.length) console.log('Belum ada postingan tayang dengan URL untuk kanal itu.')
        let gagal = 0
        for (const t of posting) {
          const label = `${t.episode} ${t.kanal}${t.jenis === 'utama' ? '' : ' ' + t.jenis}`
          try {
            const angka = await TM.tarik(t.kanal, t.url)
            S.catatMetrik(db, t.episode, t.kanal, { ...angka, jenis: t.jenis }, oleh)
            console.log(`${label}: ${Object.entries(angka).map(([n, v]) => `${n} ${v}`).join(', ')}`)
          } catch (err) { gagal++; console.log(`${label}: GAGAL ${err.message}`) }
        }
        if (semuaEp) for (const k of kanalDipilih) {
          try { const n = await TM.tarikFollower(k); S.catatFollower(db, k, n, oleh); console.log(`follower ${k}: ${n}`) }
          catch (err) { gagal++; console.log(`follower ${k}: GAGAL ${err.message}`) }
        }
        return gagal ? 1 : 0
      }
      case 'panen-komentar': {
        butuh(pos.length <= 2, 'panen-komentar [<ID>|semua] [youtube|instagram|facebook|semua] [--simpan ya]')
        const TM = await import(pathToFileURL(path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'kantor-3d', 'tarik-metrik.mjs')).href)
        const kanalDipilih = !pos[1] || pos[1] === 'semua' ? TM.KANAL_KOMENTAR : [pos[1]]
        butuh(kanalDipilih.every(k => TM.KANAL_KOMENTAR.includes(k)), `Panen komentar otomatis untuk: ${TM.KANAL_KOMENTAR.join(', ')}.`)
        const semuaEp = !pos[0] || pos[0] === 'semua', id = semuaEp ? '' : S.idEpisode(pos[0])
        const posting = S.ringkasan(db).tayang.filter(t => t.status === 'tayang' && /^https?:\/\//i.test(t.url) && kanalDipilih.includes(t.kanal) && (semuaEp || t.episode === id))
        const bagian = [`# Panen Komentar Otomatis — ${new Date().toISOString().slice(0, 10)}`, '']
        let total = 0, gagal = 0
        for (const t of posting) {
          const label = `${t.episode} · ${t.kanal}${t.jenis === 'utama' ? '' : ' (' + t.jenis + ')'}`
          try {
            const kom = await TM.tarikKomentar(t.kanal, t.url, { batas: Number(opsi.batas) || 30 })
            S.simpanKomentar(db, t.episode, t.kanal, { jenis: t.jenis, url: t.url, daftar: kom })
            total += kom.length
            bagian.push(`## ${label} (${kom.length} komentar)`, `URL: ${t.url}`, '')
            if (!kom.length) bagian.push('- *(belum ada komentar)*', '')
            else for (const c of kom) bagian.push(`- **${c.penulis}** (${c.suka} suka · ${tgl(c.waktu)}): ${c.teks.replace(/\s+/g, ' ')}`)
            bagian.push('')
          } catch (err) {
            gagal++
            bagian.push(`## ${label} — GAGAL`, `- ${err.message}`, '')
          }
        }
        const keluaran = bagian.join('\n')
        if (opsi.simpan) {
          const dirRiset = path.join(S.dirDrive(), 'Riset Ide')
          fs.mkdirSync(dirRiset, { recursive: true })
          const f = path.join(dirRiset, 'komentar-terbaru.md')
          fs.writeFileSync(f, keluaran, 'utf8')
          console.log(`Tersimpan (${total} komentar): ${f}`)
        } else {
          console.log(keluaran)
        }
        return gagal && !total ? 1 : 0
      }
      case 'analitik-pola': {
        const a = S.analitikPola(db)
        if (opsi.json) { console.log(JSON.stringify(a, null, 2)); return 0 }
        const f = v => v == null ? '-' : String(v)
        const cetakGrup = (judul, list) => {
          if (!list.length) return
          console.log(`\n${judul}:\n` + tabel(list.map(x => [x.nilai, x.n, x.rataViews, x.totalViews, f(x.rataTonton), f(x.rataHold3s), f(x.rataRetensi), f(x.sendsPer1k), f(x.savesPer1k), f(x.followsPer1k)]),
            ['KELOMPOK', 'N', 'RATA VIEW', 'TOTAL', 'TONTON(d)', 'HOLD 3d%', 'RETENSI%', 'SEND/1K', 'SAVE/1K', 'FOL/1K']))
        }
        console.log(`Analitik Pola Unlayer (${a.jumlahPostingan} postingan tercatat)`)
        cetakGrup('Per Kanal', a.perKanal)
        cetakGrup('Per Jenis Postingan', a.perJenis)
        cetakGrup('Per Format', a.perFormat)
        cetakGrup('Per Pilar Topik', a.perPilar)
        cetakGrup('Per Tipe Hook', a.perTipeHook)
        cetakGrup('Per Kelompok Durasi', a.perDurasi)
        if (a.teratas.length) {
          console.log('\nTop 5 Postingan:\n' + tabel(a.teratas.map(x => [x.episode, x.kanal, x.jenis, x.tayangan, f(x.likeRate), f(x.sendsPer1k), f(x.savesPer1k), f(x.followsPer1k), x.judul?.slice(0, 32) || '-']),
            ['EPISODE', 'KANAL', 'JENIS', 'VIEWS', 'LIKE%', 'SEND/1K', 'SAVE/1K', 'FOL/1K', 'JUDUL']))
        }
        if (a.eksperimenAktif.length) {
          console.log('\nEksperimen Aktif:\n' + a.eksperimenAktif.map(e => `  #${e.id} [${e.variabel}] ${e.hipotesis}${e.episode_uji ? ' (' + e.episode_uji + ')' : ''}`).join('\n'))
        }
        return 0
      }
      case 'eksperimen': {
        const [sub, n] = pos
        if (!sub) {
          const list = S.daftarEksperimen(db)
          console.log(list.length ? tabel(list.map(x => [x.id, x.minggu, x.status, x.variabel, x.episode_uji || '-', x.hipotesis.slice(0, 50), x.pelajaran.slice(0, 40) || '-']),
            ['#', 'MINGGU', 'STATUS', 'VARIABEL', 'EPISODE', 'HIPOTESIS', 'PELAJARAN']) : 'Belum ada eksperimen tercatat.')
        } else if (sub === 'tambah') {
          butuh(opsi.variabel && opsi.hipotesis, 'eksperimen tambah --variabel <v> --hipotesis "<t>" [--episode UNL-NNN] [--minggu YYYY-MM-DD]')
          console.log(`Eksperimen #${S.tambahEksperimen(db, { minggu: opsi.minggu, variabel: opsi.variabel, hipotesis: opsi.hipotesis, episodeUji: opsi.episode, oleh })} dibuka.`)
        } else if (sub === 'tutup') {
          butuh(n && opsi.status, 'eksperimen tutup <n> --status terbukti|gagal|batal [--hasil "<t>"] [--pelajaran "<t>"]')
          S.tutupEksperimen(db, n, { status: opsi.status, hasil: opsi.hasil, pelajaran: opsi.pelajaran, oleh })
          console.log(`Eksperimen #${n} ditutup (${opsi.status}).`)
        } else throw new Pakai('Sub-perintah eksperimen: tambah | tutup')
        return 0
      }
      case 'biaya': {
        const [sub, n] = pos, rp = x => x == null ? '-' : 'Rp ' + Math.round(x).toLocaleString('id-ID'), tok = x => x.token_masuk == null && x.token_keluar == null ? 0 : (x.token_masuk ?? 0) + (x.token_keluar ?? 0)
        if (sub === 'catat') {
          const id = S.catatBiaya(db, { layanan: opsi.layanan, rupiah: opsi.rupiah, episode: opsi.episode, model: opsi.model,
            tokenMasuk: opsi['token-masuk'], tokenKeluar: opsi['token-keluar'], keterangan: opsi.keterangan, tanggal: opsi.tanggal, oleh })
          console.log(`Biaya #${id} dicatat.`)
          return 0
        }
        if (sub === 'hapus') { butuh(n, 'biaya hapus <n>'); S.hapusBiaya(db, n, oleh); console.log('Biaya dihapus.'); return 0 }
        if (sub === 'tarif') {
          if (n) { S.aturTarif(db, n, opsi, oleh); console.log('Tarif disimpan.') }
          const t = S.daftarTarif(db)
          console.log(t.length ? tabel(t.map(x => [x.model, rp(x.masuk), rp(x.keluar), tgl(x.diubah)]), ['MODEL', 'MASUK /1JT', 'KELUAR /1JT', 'DIUBAH']) : 'Belum ada tarif.')
          return 0
        }
        butuh(!sub || sub === 'semua', 'biaya [semua] | biaya catat ... | biaya tarif | biaya hapus <n>')
        const b = S.daftarBiaya(db), d = new Date(), awal = new Date(d.getFullYear(), d.getMonth(), 1).getTime()
        const bulan = b.filter(x => Date.parse(x.waktu) >= awal), jumlah = l => l.reduce((a, x) => a + (x.nilai ?? 0), 0)
        const tanpaTarif = new Set(b.filter(x => x.nilai == null).map(x => x.model || x.layanan))
        console.log(`Bulan ini: ${bulan.reduce((a, x) => a + tok(x), 0).toLocaleString('id-ID')} token, ±${rp(jumlah(bulan))}`)
        if (tanpaTarif.size) console.log(`Belum ada tarif untuk: ${[...tanpaTarif].join(', ')} (isi dengan: biaya tarif <model> --masuk Rp --keluar Rp)`)
        const ep = [...new Set(b.filter(x => x.episode).map(x => x.episode))]
        if (ep.length) console.log('\nPer episode:\n' + tabel(ep.map(id => { const l = b.filter(x => x.episode === id); return [id, l.reduce((a, x) => a + tok(x), 0).toLocaleString('id-ID'), '±' + rp(jumlah(l))] }), ['EPISODE', 'TOKEN', 'RUPIAH']))
        const baris = sub === 'semua' ? b : b.slice(0, 15)
        if (baris.length) console.log('\n' + tabel(baris.map(x => [x.id, tgl(x.waktu), x.layanan, x.episode || '-', tok(x).toLocaleString('id-ID'),
          (x.perkiraan && x.nilai != null ? '±' : '') + rp(x.nilai), x.keterangan || x.model]), ['#', 'WAKTU', 'LAYANAN', 'EPISODE', 'TOKEN', 'RUPIAH', 'KETERANGAN']))
        return 0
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
