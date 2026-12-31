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

/** Harga tertinggi yang wajar di IDX, sama dengan batas di validation.ts. */
const MAX_IDX_PRICE = 50_000;

/**
 * Harga rata-rata boleh berdesimal, jadi titik hanya dianggap ribuan bila
 * bentuknya baku ("1.250") dan hasilnya masih di rentang harga IDX.
 * "1250.500" tetap 1250,5 dan "436.250" tetap 436,25.
 */
export function parseIdAverage(raw: string): number {
  const text = raw.trim();
  if (/^[1-9]\d{0,2}\.\d{3}$/.test(text)) {
    const grouped = Number(text.replace(".", ""));
    if (grouped <= MAX_IDX_PRICE) return grouped;
  }
  return Number(text);
}
