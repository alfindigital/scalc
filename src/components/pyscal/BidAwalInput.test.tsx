// @vitest-environment jsdom
import { act, useState } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { BidAwalInput } from "./BidAwalInput";

let root: Root;
let box: HTMLDivElement;
let committed: number[];
let setOutside: (v: number) => void;

function Host() {
  const [bid, setBid] = useState(100);
  setOutside = setBid;
  return (
    <BidAwalInput
      value={bid}
      label="Bid Awal"
      onChange={(v) => {
        committed.push(v);
        setBid(v);
      }}
      renderHint={(id, s) => <p id={id}>{s.error ?? ""}</p>}
    />
  );
}
const input = () => box.querySelector("input")!;
const type = (text: string) =>
  act(() => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(input(), text);
    input().dispatchEvent(new Event("input", { bubbles: true }));
  });

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  committed = [];
  box = document.body.appendChild(document.createElement("div"));
  root = createRoot(box);
  act(() => root.render(<Host />));
});
afterEach(() => {
  act(() => root.unmount());
  box.remove();
  vi.unstubAllGlobals();
});

it("mengosongkan kolom tidak mengirim nilai 0 dan memberi petunjuk", () => {
  type("");
  expect(input().value).toBe("");
  expect(committed).toEqual([]);
  expect(box.querySelector("p")!.textContent).toBe("Bid wajib diisi angka");
});

it("keluar dari kolom kosong mengembalikan bid terakhir", () => {
  type("");
  act(() => {
    input().dispatchEvent(new FocusEvent("focusout", { bubbles: true }));
  });
  expect(input().value).toBe("100");
  expect(box.querySelector("p")!.textContent).toBe("");
});

it("mengirim bid sah, termasuk sesudah dikosongkan", () => {
  type("");
  type("250");
  expect(committed).toEqual([250]);
  expect(input().value).toBe("250");
});

it("mengikuti perubahan dari luar seperti undo atau preset", () => {
  type("250");
  act(() => setOutside(500));
  expect(input().value).toBe("500");
});

it("menulis ulang titik ribuan agar tombol panah tidak melompat", () => {
  type("1.250");
  expect(committed).toEqual([1250]);
  expect(input().value).toBe("1250");
});
