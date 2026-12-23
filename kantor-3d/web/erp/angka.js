// Hitungan angka metrik yang murni (tanpa DOM) supaya bisa diuji di Node.

/** Jumlah kolom k. null = tidak satu pun postingan punya angkanya, supaya "belum tercatat" tidak tampil sebagai nol. */
export function jumlahAda(baris, k) {
  const ada = baris.filter(m => m[k] != null)
  return ada.length ? ada.reduce((s, m) => s + Number(m[k]), 0) : null
}
