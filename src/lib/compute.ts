// PYSCAL compute logic — pure functions.
// Tidak boleh import React / DOM apa pun. Aman dipanggil dari Vitest / SSR.

export const getTickSize = (p: number): number =>
  p < 200 ? 1 : p < 500 ? 2 : p < 2000 ? 5 : p < 5000 ? 10 : 25;

export const ceilTick = (price: number, tick: number): number => {
  const r = Math.ceil(price / tick) * tick;
  return r <= price ? r + tick : r;
};

export const tickUp = (price: number): number => price + getTickSize(price);

export const tickDown = (price: number): number => Math.max(1, price - getTickSize(price - 1));

export function sellPrice(avg: number, targetTicks: number): number {
  let sell = ceilTick(avg, getTickSize(avg));
  let left = targetTicks - 1;
  // Fraksi tetap 25 mulai 5.000, jadi sisanya cukup dikali.
  while (left > 0 && sell < 5000) {
    sell = tickUp(sell);
    left--;
  }
  return left > 0 ? sell + left * getTickSize(sell) : sell;
}

/**
 * Apakah penambahan `lot` di harga `bp` (dengan posisi berjalan aV/aL)
 * masih memenuhi target profit. Tick dihitung dari avg hasil (aturan IDX).
 */
export function checkLot(
  aV: number,
  aL: number,
  bp: number,
  lot: number,
  targetTicks: number,
  profitMul: number,
): boolean {
  const nV = aV + bp * lot;
  const nL = aL + lot;
  const avg = nV / nL;
  const sell = sellPrice(avg, targetTicks);
  return sell >= avg * profitMul;
}

/**
 * Average moves monotonically with lot, but checkLot does not across sell ticks.
 * Visit constant-sell bands in lot order. Within each band only average moves,
 * so binary search is safe. Cost depends on sell bands, not millions of lots.
 */
export function findMinLot(
  aV: number,
  aL: number,
  bp: number,
  minLot: number,
  maxLot: number,
  targetTicks: number,
  profitMul: number,
): number {
  // Di atas batas ini lot + 1 tidak lagi berubah dan pencarian tidak maju.
  const max = Math.min(Math.floor(maxLot), Number.MAX_SAFE_INTEGER);
  const sellAt = (lot: number) => sellPrice((aV + bp * lot) / (aL + lot), targetTicks);
  const passes = (lot: number) => checkLot(aV, aL, bp, lot, targetTicks, profitMul);
  let start = Math.ceil(minLot);
  // Harga sah sampai 50.000 punya kurang dari 3.000 pita. Lebih dari ini berarti
  // masukan tidak wajar, jadi berhenti daripada membekukan halaman.
  for (let bands = 0; start <= max && bands < 5000; bands++) {
    if (passes(start)) return start;
    const sell = sellAt(start);
    let lo = start;
    let hi = max;
    // Find the last integer lot in this constant-sell band.
    while (lo < hi) {
      const mid = lo + Math.ceil((hi - lo) / 2);
      if (sellAt(mid) === sell) lo = mid;
      else hi = mid - 1;
    }
    const end = lo;
    if (passes(end)) {
      lo = start;
      hi = end;
      while (lo < hi) {
        const mid = lo + Math.floor((hi - lo) / 2);
        if (passes(mid)) hi = mid;
        else lo = mid + 1;
      }
      return lo;
    }
    start = end + 1;
  }
  return -1;
}

export interface ExistingPosition {
  avg: number;
  lot: number;
}

export interface ComputeRow {
  layer: number | "E";
  isExisting?: boolean;
  bid: number;
  lot: number;
  avg: number;
  sell: number;
  cost: number;
  pl: number;
  pct: number;
}

export interface ComputeResult {
  results: ComputeRow[];
}

export function computeRows(
  bidPrices: number[],
  baseLot: number,
  targetTicks: number,
  targetProfitPct: number,
  feeBuy: number,
  feeSell: number,
  existing: ExistingPosition | null = null,
  customLots: Array<number | null | undefined> | null = null,
): ComputeResult {
  if (!bidPrices.length || bidPrices[0] <= 0) return { results: [] };
  const profitMul = ((1 + feeBuy) / (1 - feeSell)) * (1 + targetProfitPct / 100);
  const results: ComputeRow[] = [];

  let aV = 0;
  let aL = 0;
  let prevLot = baseLot;

  if (existing && existing.lot > 0 && existing.avg > 0) {
    const avgRaw = existing.avg / (1 + feeBuy);
    aV = avgRaw * existing.lot;
    aL = existing.lot;
    prevLot = existing.lot;

    const sell = sellPrice(avgRaw, targetTicks);
    const cost = aV * 100 * (1 + feeBuy);
    const rev = sell * aL * 100 * (1 - feeSell);
    const pl = rev - cost;
    results.push({
      layer: "E",
      isExisting: true,
      bid: existing.avg,
      lot: existing.lot,
      avg: existing.avg,
      sell,
      cost,
      pl,
      pct: (pl / cost) * 100,
    });
  }

  for (let i = 0; i < bidPrices.length; i++) {
    const bp = bidPrices[i];
    if (bp <= 0) break;

    let layerLot: number;
    if (
      customLots &&
      customLots[i] !== undefined &&
      customLots[i] !== null &&
      (customLots[i] as number) > 0
    ) {
      layerLot = customLots[i] as number;
    } else if (i === 0 && !existing) {
      layerLot = baseLot;
    } else if (i === 0 && existing) {
      const minLot = baseLot;
      const maxLot = Math.max(baseLot * 100000, prevLot * 10000);
      const found = findMinLot(aV, aL, bp, minLot, maxLot, targetTicks, profitMul);
      layerLot = found !== -1 ? found : baseLot;
    } else {
      const minLot = prevLot;
      const maxLot = Math.max(baseLot * 100000, prevLot * 10000);
      const found = findMinLot(aV, aL, bp, minLot, maxLot, targetTicks, profitMul);
      layerLot = found !== -1 ? found : prevLot;
    }

    aV += bp * layerLot;
    aL += layerLot;
    const avg = aV / aL;
    const sell = sellPrice(avg, targetTicks);
    const costLayer = bp * layerLot * 100 * (1 + feeBuy);
    const costAccum = aV * 100 * (1 + feeBuy);
    const rev = sell * aL * 100 * (1 - feeSell);
    const pl = rev - costAccum;

    results.push({
      layer: i + 1,
      bid: bp,
      lot: layerLot,
      avg: avg * (1 + feeBuy),
      sell,
      cost: costLayer,
      pl,
      pct: (pl / costAccum) * 100,
    });
    prevLot = layerLot;
  }
  return { results };
}
