// Tautan affiliate Shopee untuk Unlayer lewat Shopee Affiliate Open API (GraphQL, mutation generateShortLink).
// Kunci (App ID + secret) diisi Pak Ricko di kartu Shopee halaman Channels; karyawan tidak pernah memegang login Shopee.
// Alamat API bisa diganti env KANTOR_SHOPEE_API untuk uji.
import crypto from 'node:crypto'
import { kredensial } from './kanal.mjs'

const API = () => process.env.KANTOR_SHOPEE_API ?? 'https://open-api.affiliate.shopee.co.id/graphql'

/** Tanda tangan aturan Shopee: SHA256(AppId + Timestamp + isi permintaan + Secret), heksadesimal huruf kecil. */
export const tandaTangan = (appId, waktu, isi, secret) => crypto.createHash('sha256').update(`${appId}${waktu}${isi}${secret}`).digest('hex')

// Sub ID muncul di laporan klik Shopee; dibatasi huruf/angka supaya tidak ditolak (UNL-002 -> UNL002).
const subId = s => String(s).replace(/[^A-Za-z0-9]/g, '').slice(0, 50)

/** Ubah link produk Shopee biasa jadi link affiliate pendek. subIds (maks. 5) dipakai untuk melacak episode/kanal. */
export async function tautanShopee(asal, subIds = []) {
  let u
  try { u = new URL(asal) } catch { throw new Error(`Link produk tidak sah: ${asal}`) }
  if (u.protocol !== 'https:' || !/(^|\.)shopee\.co\.id$|(^|\.)shp\.ee$/.test(u.hostname)) throw new Error('Link produk harus link Shopee Indonesia (https://shopee.co.id/...).')
  const { app_id: appId, app_secret: secret } = kredensial('shopee')
  if (!appId || !secret) throw new Error('Kunci Shopee belum diisi: Pak Ricko perlu mengisi App ID dan App secret di kartu Shopee, halaman Channels.')
  // JSON.stringify menghasilkan string GraphQL yang sah (tanda kutip dan garis miring ter-escape).
  const sub = subIds.map(subId).filter(Boolean).slice(0, 5)
  const isi = JSON.stringify({ query: `mutation{generateShortLink(input:{originUrl:${JSON.stringify(asal)}${sub.length ? `,subIds:${JSON.stringify(sub)}` : ''}}){shortLink}}` })
  const waktu = Math.floor(Date.now() / 1000)
  const res = await fetch(API(), { method: 'POST', body: isi, headers: { 'Content-Type': 'application/json', Authorization: `SHA256 Credential=${appId}, Timestamp=${waktu}, Signature=${tandaTangan(appId, waktu, isi, secret)}` } })
  const d = await res.json().catch(() => ({}))
  const galat = d.errors?.[0]
  if (!res.ok || galat) {
    const kode = galat?.extensions?.code, arti = { 10020: 'tanda tangan ditolak: cek App ID/secret dan jam PC', 10030: 'batas permintaan terlampaui, coba lagi nanti', 11000: 'Shopee menolak link ini' }[kode]
    throw new Error(`Shopee: ${galat?.extensions?.message || galat?.message || 'HTTP ' + res.status}${kode ? ` (kode ${kode}${arti ? ', ' + arti : ''})` : ''}`.split(secret).join('***'))
  }
  const pendek = d.data?.generateShortLink?.shortLink
  if (!pendek) throw new Error('Shopee tidak mengembalikan link pendek.')
  return pendek
}
