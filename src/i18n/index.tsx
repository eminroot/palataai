import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

/**
 * Two languages, Azerbaijani and English. Strings live next to the code that shows them,
 * as pairs: `t("Patients", "Xəstələr")`. Text that lives in data (patients, detections)
 * is stored as `{ en, az }` and read with `tx()`.
 *
 * The choice is kept in this browser. Plain helpers that format times read the current
 * language from `getLang()`, so they follow the switch too.
 */
export type Lang = "az" | "en";
export type Tx = { en: string; az: string };

const KEY = "palata.lang";
let current: Lang = readLang();

function readLang(): Lang {
  try {
    const v = localStorage.getItem(KEY);
    return v === "en" || v === "az" ? v : "az";
  } catch {
    return "az";
  }
}

export const getLang = () => current;

/** Pick a language's text outside React (formatters, data builders). */
export const pick = (v: Tx | string | undefined | null, lang: Lang = current): string =>
  v == null ? "" : typeof v === "string" ? v : v[lang] ?? v.en;

/** Both languages in one value, for text built in code. */
export const both = (en: string, az: string): Tx => ({ en, az });

type Ctx = {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: (en: string, az: string) => string;
  tx: (v: Tx | string | undefined | null) => string;
};

const LangContext = createContext<Ctx>({
  lang: current,
  setLang: () => {},
  t: (en, az) => (current === "az" ? az : en),
  tx: (v) => pick(v),
});

export function LangProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>(current);

  const setLang = useCallback((l: Lang) => {
    current = l;
    try {
      localStorage.setItem(KEY, l);
    } catch {
      /* storage refused */
    }
    setLangState(l);
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const value = useMemo<Ctx>(
    () => ({
      lang,
      setLang,
      t: (en, az) => (lang === "az" ? az : en),
      tx: (v) => pick(v, lang),
    }),
    [lang, setLang],
  );

  return <LangContext.Provider value={value}>{children}</LangContext.Provider>;
}

export const useLang = () => useContext(LangContext);

/** Remounts what it wraps when the language changes, so every line is redrawn. */
export function LangKey({ children }: { children: React.ReactNode }) {
  const { lang } = useLang();
  return <React.Fragment key={lang}>{children}</React.Fragment>;
}

/** The AZ | EN switch. */
export function LangSwitch({ tone = "light", className = "" }: { tone?: "light" | "dark"; className?: string }) {
  const { lang, setLang } = useLang();
  return (
    <div className={`ph-lang ph-lang--${tone} ${className}`} role="group" aria-label="Language / Dil">
      {(["az", "en"] as Lang[]).map((l) => (
        <button key={l} type="button" className={lang === l ? "is-on" : ""} aria-pressed={lang === l} onClick={() => setLang(l)}>
          {l.toUpperCase()}
        </button>
      ))}
    </div>
  );
}
