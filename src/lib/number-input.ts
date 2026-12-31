/**
 * Baca isi kolom harga, lot, atau saldo. Titik yang diikuti tepat tiga angka
 * adalah pemisah ribuan ("1.250" = 1250), karena harga dan lot IDX tidak
 * memakai tiga desimal. Jangan dipakai untuk fee atau persen.
 */
export function parseIdNumber(raw: string): number {
  const text = raw.trim();
  if (/^[1-9]\d*(\.\d{3})+$/.test(text)) return Number(text.replace(/\./g, ""));
  return Number(text);
}
