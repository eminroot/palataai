import React, { useState } from "react";
import { Check, X } from "lucide-react";
import { OUTCOMES, type WardEvent } from "@/data/ward";
import { useWard } from "@/contexts/WardContext";
import { both, useLang, type Tx } from "@/i18n";

/** Closing an event: one of the usual notes for its kind, or a note of one's own, or a
 *  false alarm. The usual notes are kept in both languages. */
export default function CloseForm({ event: e }: { event: WardEvent }) {
  const { resolve, markFalse } = useWard();
  const { t, tx } = useLang();
  const [picked, setPicked] = useState<Tx | null>(null);
  const [note, setNote] = useState("");
  const outcomes = OUTCOMES[e.kind] ?? [];
  const text = picked ? tx(picked) : note;

  return (
    <div className="closeform">
      <div className="closeform__chips">
        {outcomes.map((o) => (
          <button
            key={o.en}
            type="button"
            className={"closeform__chip" + (picked === o ? " is-on" : "")}
            onClick={() => {
              setPicked(picked === o ? null : o);
              setNote("");
            }}
          >
            {tx(o)}
          </button>
        ))}
      </div>
      <textarea
        className="closeform__note"
        rows={2}
        value={picked ? tx(picked) : note}
        onChange={(x) => {
          setPicked(null);
          setNote(x.target.value);
        }}
        placeholder={t("What happened?", "Nə baş verdi?")}
        aria-label={t("What happened?", "Nə baş verdi?")}
      />
      <div className="closeform__acts">
        <button className="btn btn--primary" disabled={!text.trim()} onClick={() => resolve(e.id, picked ?? note.trim())}>
          <Check />
          {t("Close", "Bağla")}
        </button>
        <button className="btn btn--ghost" onClick={() => markFalse(e.id, both("False alarm, marked by the nurse", "Yanlış siqnal, tibb bacısı qeyd edib"))}>
          <X />
          {t("False alarm", "Yanlış siqnal")}
        </button>
      </div>
    </div>
  );
}
