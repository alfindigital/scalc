import { describe, expect, it } from "vitest";
import {
  parseIdAverage,
  parseIdNumber,
  createBidDraft,
  editBidDraft,
  isBidDraftInvalid,
  syncBidDraft,
  settleBidDraft,
} from "./number-input";

/** Tiru ketik per huruf pada input angka terkendali: nilai hasil ditulis balik ke kolom. */
function typeInto(text: string, parse = parseIdNumber): number {
  let shown = "";
  let value = 0;
  for (const char of text) {
    shown += char;
    if (shown.endsWith(".")) continue; // Browser belum memberi angka utuh.
    value = parse(shown);
    if (Number(shown) !== value) shown = String(value);
  }
  return value;
}

describe("parseIdNumber", () => {
  it("membaca titik ribuan Indonesia", () => {
    expect(parseIdNumber("1.250")).toBe(1250);
    expect(parseIdNumber("10.000.000")).toBe(10_000_000);
  });

  it("menjaga angka biasa", () => {
    expect(parseIdNumber("1250")).toBe(1250);
    expect(parseIdNumber("0.125")).toBe(0.125);
    expect(parseIdNumber("")).toBe(0);
  });

  it("tetap benar saat diketik satu per satu", () => {
    expect(typeInto("1.250")).toBe(1250);
    expect(typeInto("1.500")).toBe(1500);
    expect(typeInto("10.000.000")).toBe(10_000_000);
  });
});

describe("parseIdAverage", () => {
  it("membaca ribuan tanpa merusak desimal", () => {
    expect(parseIdAverage("1.250")).toBe(1250);
    expect(parseIdAverage("12.500")).toBe(12_500);
    expect(parseIdAverage("1250.500")).toBe(1250.5);
    expect(parseIdAverage("436.250")).toBe(436.25);
    expect(parseIdAverage("436.25")).toBe(436.25);
  });

  it("tetap benar saat diketik satu per satu", () => {
    expect(typeInto("1.250", parseIdAverage)).toBe(1250);
    expect(typeInto("1250.500", parseIdAverage)).toBe(1250.5);
    expect(typeInto("436.25", parseIdAverage)).toBe(436.25);
  });
});

describe("draf bid per papan", () => {
  it.each(["", " ", "0", "-10", "abc", "1e", "Infinity"])(
    "ketikan tidak sah %j tetap memakai bid sah terakhir",
    (text) => {
      const draft = editBidDraft(createBidDraft(498), text);
      expect(draft.text).toBe(text);
      expect(draft.value).toBe(498);
      expect(isBidDraftInvalid(draft)).toBe(true);
      expect(settleBidDraft(draft)).toEqual(createBidDraft(498));
    },
  );

  it("mengosongkan lalu mengetik ulang memperbarui hanya nilai sah", () => {
    let draft = createBidDraft(498);
    const changes: number[] = [];
    for (const text of ["", "0", "4", "49", "495"]) {
      draft = editBidDraft(draft, text);
      if (!isBidDraftInvalid(draft)) changes.push(draft.value);
    }
    expect(changes).toEqual([4, 49, 495]);
    expect(draft).toEqual({ text: "495", value: 495 });
    expect(isBidDraftInvalid(draft)).toBe(false);
    expect(settleBidDraft(draft)).toBe(draft);
  });

  it("blur atau Enter memulihkan bid sah terbaru, bukan bid awal", () => {
    const updated = editBidDraft(createBidDraft(498), "496");
    const blank = editBidDraft(updated, "");
    expect(settleBidDraft(blank)).toEqual(createBidDraft(496));
  });

  it("perubahan dari luar mengganti draf kosong maupun draf sah", () => {
    const blank = editBidDraft(createBidDraft(498), "");
    expect(syncBidDraft(blank, 500)).toEqual(createBidDraft(500));
    expect(syncBidDraft(createBidDraft(500), 498)).toEqual(createBidDraft(498));
    expect(syncBidDraft(blank, 1250)).toEqual(createBidDraft(1250));
  });

  it("echo nilai dari induk tidak memotong teks yang sedang diketik", () => {
    const draft = editBidDraft(createBidDraft(498), "1.250");
    expect(draft).toEqual({ text: "1.250", value: 1250 });
    expect(syncBidDraft(draft, 1250)).toBe(draft);
    const blank = editBidDraft(draft, "");
    expect(syncBidDraft(blank, 1250)).toBe(blank);
  });
});
