import { createContext, useContext, useState, type ReactNode } from "react";
import { useLang } from "@/i18n";

export type StationView = "nurse" | "admin";
type Station = { view: StationView; setView: (v: StationView) => void; staff: string; setStaff: (name: string) => void };
const Context = createContext<Station | null>(null);

function stored(key: string) {
  try { return localStorage.getItem("palata.station." + key) || ""; } catch { return ""; }
}
function remember(key: string, value: string) {
  try { localStorage.setItem("palata.station." + key, value); } catch { /* Session-only station. */ }
}

export function StationProvider({ children }: { children: ReactNode }) {
  const [view, changeView] = useState<StationView>(() => stored("view") === "admin" ? "admin" : "nurse");
  const [staff, changeStaff] = useState(() => stored("staff"));
  return <Context.Provider value={{ view, staff,
    setView(v) { changeView(v); remember("view", v); },
    setStaff(name) { changeStaff(name); remember("staff", name); },
  }}>{children}</Context.Provider>;
}

export function useStation() {
  const value = useContext(Context);
  const { t } = useLang();
  if (!value) throw new Error("StationProvider is required");
  return { ...value, displayName: value.staff || t("Nursing station", "Tibb bacısı postu") };
}
