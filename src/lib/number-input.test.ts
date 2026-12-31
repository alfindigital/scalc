import { describe, expect, it } from "vitest";
import { parseIdNumber } from "./number-input";

/** Tiru ketik per huruf pada input angka terkendali: nilai hasil ditulis balik ke kolom. */
function typeInto(text: string): number {
  let shown = "";
  let value = 0;
  for (const char of text) {
    shown += char;
    if (shown.endsWith(".")) continue; // Browser belum memberi angka utuh.
    value = parseIdNumber(shown);
    if (Number(shown) !== value) shown = String(value);
  }
  return value;
}

describe("parseIdNumber", () => {
  it("membaca titik ribuan Indonesia", () => {
    expect(parseIdNumber("1.250")).toBe(1250);
    expect(parseIdNumber("10.000.000")).toBe(10_000_000);
  });

  it("menjaga angka biasa dan desimal harga rata-rata", () => {
    expect(parseIdNumber("1250")).toBe(1250);
    expect(parseIdNumber("1250.5")).toBe(1250.5);
    expect(parseIdNumber("436.25")).toBe(436.25);
    expect(parseIdNumber("0.125")).toBe(0.125);
    expect(parseIdNumber("")).toBe(0);
  });

  it("tetap benar saat diketik satu per satu", () => {
    expect(typeInto("1.250")).toBe(1250);
    expect(typeInto("1.500")).toBe(1500);
    expect(typeInto("10.000.000")).toBe(10_000_000);
    expect(typeInto("436.25")).toBe(436.25);
  });
});
