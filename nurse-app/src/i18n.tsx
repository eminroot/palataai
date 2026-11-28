import { createContext, useContext, useMemo, type ReactNode } from "react";

/**
 * Azerbaijani and English, as in the ward console. Strings sit next to the code that shows
 * them as pairs, `t("Cameras", "Kameralar")`; text from the server is `{ en, az }` (or a
 * nurse's own words, a plain string) and is read with `tx()`.
 */
export type Lang = "az" | "en";
export type Tx = { en: string; az: string };
export type Text = string | Tx;

type Ctx = {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: (en: string, az: string) => string;
  tx: (v: Text | null | undefined) => string;
};

const LangCtx = createContext<Ctx | null>(null);

export function LangProvider({ lang, setLang, children }: { lang: Lang; setLang: (l: Lang) => void; children: ReactNode }) {
  const value = useMemo<Ctx>(
    () => ({
      lang,
      setLang,
      t: (en, az) => (lang === "az" ? az : en),
      tx: (v) => (v == null ? "" : typeof v === "string" ? v : v[lang] || v.en),
    }),
    [lang, setLang],
  );
  return <LangCtx.Provider value={value}>{children}</LangCtx.Provider>;
}

export function useLang() {
  const c = useContext(LangCtx);
  if (!c) throw new Error("LangProvider is required");
  return c;
}
