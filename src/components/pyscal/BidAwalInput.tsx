import { useEffect, useState, type KeyboardEvent, type ReactNode, type Ref } from "react";
import {
  createBidDraft,
  editBidDraft,
  isBidDraftInvalid,
  settleBidDraft,
  syncBidDraft,
} from "@/lib/number-input";
import { validateBid, type FieldStatus } from "@/lib/validation";

interface Props {
  value: number;
  label: string;
  inputRef?: Ref<HTMLInputElement>;
  onChange: (value: number) => void;
  onKeyDown?: (e: KeyboardEvent<HTMLInputElement>) => void;
  renderHint: (id: string, status: FieldStatus) => ReactNode;
}

const HINT_ID = "pyscal-hint-bid-awal";

/** Kolom Bid Awal: isi kosong atau tidak sah hanya draf, jadi tabel tetap tampil. */
export function BidAwalInput({ value, label, inputRef, onChange, onKeyDown, renderHint }: Props) {
  const [draft, setDraft] = useState(() => createBidDraft(value));
  useEffect(() => {
    setDraft((current) => syncBidDraft(current, value));
  }, [value]);

  const invalid = isBidDraftInvalid(draft);
  const status = validateBid(invalid ? (draft.text.trim() ? Number(draft.text) : NaN) : value);

  return (
    <>
      <input
        ref={inputRef}
        className="if"
        type="number"
        value={draft.text}
        min={1}
        inputMode="decimal"
        enterKeyHint="next"
        aria-label={label}
        aria-invalid={!!status.error}
        aria-describedby={HINT_ID}
        onChange={(e) => {
          const next = editBidDraft(draft, e.target.value);
          if (isBidDraftInvalid(next)) return setDraft(next);
          // "1.250" ditulis ulang jadi 1250 supaya tombol panah bawaan tidak membaca 1,25.
          const grouped = Number(next.text) !== next.value;
          setDraft(grouped ? createBidDraft(next.value) : next);
          onChange(next.value);
        }}
        onBlur={() => setDraft((current) => settleBidDraft(current))}
        data-kbdnav="setup"
        onKeyDown={onKeyDown}
      />
      {renderHint(HINT_ID, status)}
    </>
  );
}
