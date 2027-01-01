import { describe, it, expect } from "vitest";
import {
  getTickSize,
  ceilTick,
  tickUp,
  tickDown,
  sellPrice,
  checkLot,
  findMinLot,
  computeRows,
} from "./compute";

describe("getTickSize", () => {
  it("mengikuti band tick IDX", () => {
    expect(getTickSize(50)).toBe(1);
    expect(getTickSize(199)).toBe(1);
    expect(getTickSize(200)).toBe(2);
    expect(getTickSize(499)).toBe(2);
    expect(getTickSize(500)).toBe(5);
    expect(getTickSize(1999)).toBe(5);
    expect(getTickSize(2000)).toBe(10);
    expect(getTickSize(4999)).toBe(10);
    expect(getTickSize(5000)).toBe(25);
    expect(getTickSize(50000)).toBe(25);
  });
});

describe("ceilTick", () => {
  it("naik minimal satu tick di atas harga", () => {
    expect(ceilTick(100, 1)).toBe(101);
    expect(ceilTick(100.4, 1)).toBe(101);
    expect(ceilTick(202, 2)).toBe(204);
    expect(ceilTick(2000, 10)).toBe(2010);
  });
});

describe("checkLot", () => {
  it("true ketika lot besar mendorong avg cukup rendah", () => {
    const profitMul = 1.005;
    expect(checkLot(0, 0, 100, 1_000_000, 1, profitMul)).toBe(true);
  });
  it("false ketika lot terlalu kecil", () => {
    const profitMul = 1.5;
    expect(checkLot(100 * 100, 100, 100, 1, 1, profitMul)).toBe(false);
  });
});

describe("langkah fraksi dan harga jual", () => {
  it.each([
    [200, 199, 202],
    [500, 498, 505],
    [2000, 1995, 2010],
    [5000, 4990, 5025],
  ])("melewati batas %i dengan fraksi sah", (price, down, up) => {
    expect(tickDown(price)).toBe(down);
    expect(tickUp(price)).toBe(up);
    expect(tickUp(down)).toBe(price);
    expect(tickDown(up)).toBe(price);
  });

  it("tidak turun di bawah harga minimum", () => {
    expect(tickDown(1)).toBe(1);
  });

  it("tambah papan selalu turun dari bid terakhir", () => {
    const bids = [500, tickDown(500)];
    bids.push(tickDown(bids[bids.length - 1]));
    expect(bids).toEqual([500, 498, 496]);
    expect(tickDown(5000)).toBe(4990);
  });

  it.each([
    [198, 3, 202],
    [498, 2, 505],
    [1995, 2, 2010],
    [4990, 2, 5025],
    [498.1, 2, 505],
  ])("harga rata-rata %f dengan target %i tick menjual di %i", (avg, ticks, sell) => {
    expect(sellPrice(avg, ticks)).toBe(sell);
    expect(computeRows([avg], 100, ticks, 0.5, 0, 0).results[0].sell).toBe(sell);
    expect(computeRows([avg], 100, ticks, 0.5, 0, 0, { avg, lot: 100 }).results[0].sell).toBe(sell);
  });

  it("checkLot menggunakan harga jual setelah melintasi batas band", () => {
    expect(checkLot(0, 0, 498, 100, 2, 505 / 498)).toBe(true);
    expect(checkLot(0, 0, 498, 100, 2, 506 / 498)).toBe(false);
  });
});

describe("findMinLot", () => {
  const profitMul = ((1 + 0.0015) / (1 - 0.0025)) * 1.005;

  it("memilih 100 lot untuk bid 100 lalu 98, bukan 1655", () => {
    expect(findMinLot(100 * 100, 100, 98, 100, 10_000_000, 1, profitMul)).toBe(100);
    const rows = computeRows([100, 98], 100, 1, 0.5, 0.0015, 0.0025).results;
    expect(rows[1].lot).toBe(100);
    expect(rows[1].pct).toBeGreaterThanOrEqual(0.5);
  });

  it("menggunakan minimum lot dasar untuk posisi existing", () => {
    const rows = computeRows([98], 100, 1, 0.5, 0.0015, 0.0025, {
      avg: 100 * 1.0015,
      lot: 100,
    }).results;
    expect(rows[1].lot).toBe(100);
    expect(rows[1].pct).toBeGreaterThanOrEqual(0.5);
  });

  it("minimum papan berikut tetap lot papan sebelumnya", () => {
    const rows = computeRows([100, 98], 50, 1, 0.5, 0.0015, 0.0025, null, [100, null]).results;
    expect(rows[1].lot).toBe(100);
  });

  it("mengembalikan -1 saat rentang kosong atau tidak ada yang lolos", () => {
    expect(findMinLot(10000, 100, 100, 100, 99, 1, profitMul)).toBe(-1);
    expect(findMinLot(10000, 100, 100, 100, 3000, 1, 1.5)).toBe(-1);
  });

  it("hasil persis sama dengan pemindaian setiap lot pada banyak kombinasi", () => {
    const prices = [98, 100, 199, 200, 498, 500, 1995, 2000, 4990, 5000];
    for (const avg of prices) {
      for (const bp of prices) {
        for (const aL of [0, 1, 100, 700]) {
          for (const minLot of [1, 100, 500]) {
            for (const ticks of [1, 2, 5]) {
              for (const profit of [0, 0.5, 1, 5]) {
                const mul = ((1 + 0.0015) / (1 - 0.0025)) * (1 + profit / 100);
                let expected = -1;
                for (let lot = minLot; lot <= 3000; lot++) {
                  if (checkLot(avg * aL, aL, bp, lot, ticks, mul)) {
                    expected = lot;
                    break;
                  }
                }
                expect(
                  findMinLot(avg * aL, aL, bp, minLot, 3000, ticks, mul),
                  JSON.stringify({ avg, bp, aL, minLot, ticks, profit }),
                ).toBe(expected);
              }
            }
          }
        }
      }
    }
  });
});

describe("computeRows entry mode", () => {
  it("kembali kosong saat bid invalid", () => {
    expect(computeRows([], 100, 1, 0.5, 0.0015, 0.0025).results).toEqual([]);
    expect(computeRows([0], 100, 1, 0.5, 0.0015, 0.0025).results).toEqual([]);
  });

  it("layer 1 pakai baseLot persis", () => {
    const { results } = computeRows([100], 50, 1, 0.5, 0.0015, 0.0025);
    expect(results).toHaveLength(1);
    expect(results[0].layer).toBe(1);
    expect(results[0].lot).toBe(50);
    expect(results[0].bid).toBe(100);
  });

  it("custom lot override pencarian minimum", () => {
    const { results } = computeRows([100, 95], 50, 1, 0.5, 0.0015, 0.0025, null, [50, 77]);
    expect(results[1].lot).toBe(77);
  });

  it("layer berikut menemukan lot yang lulus checkLot", () => {
    const { results } = computeRows([200, 190], 100, 1, 0.5, 0.0015, 0.0025);
    expect(results).toHaveLength(2);
    expect(results[1].lot).toBeGreaterThanOrEqual(100);
    // avg layer 2 harus < bid awal (averaging down)
    expect(results[1].avg).toBeLessThan(200 * 1.01);
  });
});

describe("computeRows position mode", () => {
  it("baris pertama = posisi existing dengan layer 'E'", () => {
    const { results } = computeRows([180], 100, 1, 0.5, 0.0015, 0.0025, { avg: 200, lot: 100 });
    expect(results[0].layer).toBe("E");
    expect(results[0].isExisting).toBe(true);
    expect(results[0].lot).toBe(100);
    expect(results[1].layer).toBe(1);
  });
});

describe("batas ekstrem", () => {
  it("tidak macet saat banyak papan membuat lot sangat besar", () => {
    for (const [bid, ticks, profit, rows] of [
      [1000, 3, 1, 40],
      [100, 1, 0.5, 40],
    ]) {
      const bids = [bid];
      while (bids.length < rows) bids.push(tickDown(bids[bids.length - 1]));
      expect(computeRows(bids, 100, ticks, profit, 0.0015, 0.0025).results).toHaveLength(rows);
    }
  }, 5000);

  it("target tick sangat besar sama dengan melangkah satu per satu", () => {
    for (const avg of [50, 199.5, 498, 1999, 4990, 5000, 48000]) {
      for (const ticks of [1, 2, 7, 1500]) {
        let sell = ceilTick(avg, getTickSize(avg));
        for (let i = 1; i < ticks; i++) sell = tickUp(sell);
        expect(sellPrice(avg, ticks)).toBe(sell);
      }
    }
    expect(Number.isFinite(sellPrice(100, 1e9))).toBe(true);
  }, 5000);
});

it("rata-rata posisi yang tidak wajar tidak membekukan perhitungan", () => {
  const { results } = computeRows([100], 100, 1, 0.5, 0.0015, 0.0025, { avg: 1e12, lot: 1e6 });
  expect(results).toHaveLength(2);
}, 3000);
