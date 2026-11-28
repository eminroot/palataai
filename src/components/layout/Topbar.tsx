import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { Bell, BookOpen, CircleHelp, Compass, LogOut, Search, Settings as SettingsIcon, UserRound, Video } from "lucide-react";
import { ROLE_LABEL, useAuth } from "@/contexts/AuthContext";
import { activeEvents, escalated, useWard } from "@/contexts/WardContext";
import { useTour } from "@/components/tour/Tour";
import { APP_TOUR } from "@/components/tour/tours";
import { CAMERAS, PATIENTS, WARDS, patientOf, roomOf } from "@/data/ward";
import { DETECTIONS, detectionOf } from "@/data/detections";
import { BRAND } from "@/lib/brand";
import { since, useNow } from "@/hooks/useNow";
import { LangSwitch, useLang } from "@/i18n";
import Logo from "@/components/palata/Logo";
import { SETTINGS, destinationsFor } from "./nav";

const POP = {
  initial: { opacity: 0, y: -6 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -6 },
  transition: { duration: 0.16, ease: [0.22, 0.8, 0.3, 1] },
} as const;

export function initials(name = "") {
  const parts = name.trim().split(/[\s._@-]+/).filter(Boolean);
  if (!parts.length) return "P";
  return (parts[0][0] + (parts[1]?.[0] || "")).toUpperCase();
}

type Result = { key: string; label: string; meta: string; to: string; icon: React.ElementType };

export default function Topbar() {
  const navigate = useNavigate();
  const { user, signOut, accountType } = useAuth();
  const { events, wardId, setWardId } = useWard();
  const { t, tx } = useLang();
  const { start } = useTour();
  const now = useNow(5000);
  const waiting = activeEvents(events);
  const open = waiting.filter((e) => e.status === "open");

  const [query, setQuery] = useState("");
  const [cursor, setCursor] = useState(0);
  const [openPop, setOpenPop] = useState<null | "help" | "alerts" | "menu">(null);
  const rootRef = useRef<HTMLElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // One outside-click listener closes whichever popover is open.
  useEffect(() => {
    if (!openPop && !query) return;
    const onDown = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) {
        setOpenPop(null);
        setQuery("");
      }
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [openPop, query]);

  // "/" focuses search from anywhere that is not already a text field.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (e.key === "/" && !/INPUT|TEXTAREA|SELECT/.test(tag) && !(e.target as HTMLElement)?.isContentEditable) {
        e.preventDefault();
        inputRef.current?.focus();
      }
      if (e.key === "Escape") setOpenPop(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const results: Result[] = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (q.length < 1) return [];
    const pages = [...destinationsFor(accountType), SETTINGS]
      .filter((d) => `${d.label.en} ${d.label.az} ${d.keywords || ""}`.toLowerCase().includes(q))
      .slice(0, 4)
      .map((d) => ({ key: d.to, label: tx(d.label), meta: t("Page", "Səhifə"), to: d.to, icon: d.icon }));
    const patients = PATIENTS.filter((p) => `${p.name} ${tx(p.reason)} ${tx(roomOf(p.roomId)?.name)}`.toLowerCase().includes(q))
      .slice(0, 5)
      .map((p) => ({ key: `p-${p.id}`, label: p.name, meta: `${tx(roomOf(p.roomId)?.name)} · ${tx(p.reason)}`, to: `/patients/${p.id}`, icon: UserRound }));
    const cams = CAMERAS.filter((c) => tx(c.name).toLowerCase().includes(q))
      .slice(0, 4)
      .map((c) => ({ key: `c-${c.id}`, label: tx(c.name), meta: t("Camera", "Kamera"), to: `/live/${c.id}`, icon: Video }));
    const kinds = DETECTIONS.filter((d) => `${tx(d.label)} ${tx(d.title)}`.toLowerCase().includes(q))
      .slice(0, 3)
      .map((d) => ({ key: `k-${d.key}`, label: tx(d.title), meta: t("Alerts", "Xəbərdarlıqlar"), to: `/alerts?kind=${d.key}`, icon: d.icon }));
    return [...pages, ...patients, ...cams, ...kinds];
  }, [query, accountType, t, tx]);

  useEffect(() => setCursor(0), [query]);

  const go = (to: string) => {
    setQuery("");
    setOpenPop(null);
    inputRef.current?.blur();
    navigate(to);
  };

  const replayTour = () => {
    setOpenPop(null);
    navigate("/dashboard");
    window.setTimeout(() => start(APP_TOUR), 250);
  };

  const displayName = user?.displayName || user?.email?.split("@")[0] || t("Account", "Hesab");
  const role = tx(ROLE_LABEL[accountType ?? "nurse"]);

  return (
    <header className="topbar" ref={rootRef}>
      <Link to="/dashboard" className="brand" aria-label={BRAND}>
        <Logo size={28} />
      </Link>

      <div className="topbar__search-wrap" data-tour="search">
        <label className="topbar__search">
          <Search size={15} strokeWidth={1.6} />
          <input
            ref={inputRef}
            placeholder={t("Search patients, rooms, cameras", "Xəstə, palata, kamera axtarın")}
            aria-label={t("Search", "Axtarış")}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") {
                e.preventDefault();
                setCursor((c) => Math.min(c + 1, results.length - 1));
              } else if (e.key === "ArrowUp") {
                e.preventDefault();
                setCursor((c) => Math.max(c - 1, 0));
              } else if (e.key === "Enter" && results[cursor]) {
                go(results[cursor].to);
              } else if (e.key === "Escape") {
                setQuery("");
                inputRef.current?.blur();
              }
            }}
          />
          {!query && <span className="topbar__kbd">/</span>}
        </label>
        <AnimatePresence>
          {query.trim() && (
            <motion.div className="popover popover--search" {...POP}>
              {results.length === 0 ? (
                <div className="popover__empty">{t(`Nothing matches “${query}”.`, `“${query}” üzrə heç nə tapılmadı.`)}</div>
              ) : (
                results.map((r, i) => (
                  <button key={r.key} className={"popover__row" + (i === cursor ? " is-active" : "")} onMouseEnter={() => setCursor(i)} onClick={() => go(r.to)}>
                    <r.icon size={15} strokeWidth={1.6} />
                    <span className="grow">
                      <span className="popover__title">{r.label}</span>
                      <span className="popover__meta">{r.meta}</span>
                    </span>
                  </button>
                ))
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className="topbar-meta">
        <label className="vg-wardpick optional" data-tour="ward">
          <span className="vg-wardpick__dot" aria-hidden="true" />
          <select value={wardId} onChange={(e) => setWardId(e.target.value)} aria-label={t("Ward", "Şöbə")}>
            {WARDS.map((w) => (
              <option key={w.id} value={w.id}>
                {tx(w.name)} · {tx(w.specialty)}
              </option>
            ))}
          </select>
        </label>

        <LangSwitch className="optional" />

        <div className="topbar__pop-anchor">
          <button className="topbar__icon-btn" aria-label={t("Help", "Kömək")} aria-expanded={openPop === "help"} data-tour="help" onClick={() => setOpenPop(openPop === "help" ? null : "help")}>
            <CircleHelp size={17} strokeWidth={1.6} />
          </button>
          <AnimatePresence>
            {openPop === "help" && (
              <motion.div className="popover popover--right" {...POP}>
                <button className="popover__row" onClick={replayTour}>
                  <Compass size={15} />
                  <span className="popover__title">{t("Replay the tour", "Turu yenidən izlə")}</span>
                </button>
                <button className="popover__row" onClick={() => go("/how-it-works")}>
                  <BookOpen size={15} />
                  <span className="popover__title">{t(`How ${BRAND} works`, `${BRAND} necə işləyir`)}</span>
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="topbar__pop-anchor">
          <button
            className="topbar__icon-btn"
            aria-label={t(`Alerts waiting: ${open.length}`, `Gözləyən xəbərdarlıq: ${open.length}`)}
            aria-expanded={openPop === "alerts"}
            data-tour="alerts"
            onClick={() => setOpenPop(openPop === "alerts" ? null : "alerts")}
          >
            <Bell size={17} strokeWidth={1.6} />
            {open.length > 0 && <span className="topbar__notif-dot" />}
          </button>
          <AnimatePresence>
            {openPop === "alerts" && (
              <motion.div className="popover popover--right" {...POP}>
                {waiting.length === 0 ? (
                  <div className="popover__empty">{t("Nothing waiting.", "Gözləyən yoxdur.")}</div>
                ) : (
                  waiting.slice(0, 8).map((e) => {
                    const d = detectionOf(e.kind);
                    const p = patientOf(e.patientId);
                    const tone = escalated(e, now) || d?.severity !== "routine" ? "stop" : "warn";
                    return (
                      <button key={e.id} className="popover__row" onClick={() => go(`/alerts?e=${e.id}`)}>
                        <span className={`popover__dot popover__dot--${tone}`} data-tone={tone} />
                        <span className="grow">
                          <span className="popover__title">
                            {d ? tx(d.title) : ""} · {tx(roomOf(e.roomId)?.name)}
                          </span>
                          <span className="popover__meta">
                            {p?.name} · {since(e.at, now)}
                            {e.status === "acknowledged" ? ` · ${e.ackBy}` : ""}
                          </span>
                        </span>
                      </button>
                    );
                  })
                )}
                <div className="popover__rule" />
                <button className="popover__row" onClick={() => go("/alerts")}>
                  <Bell size={15} />
                  <span className="popover__title">{t("All alerts", "Bütün xəbərdarlıqlar")}</span>
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="topbar__pop-anchor">
          <button className="topbar__avatar" aria-expanded={openPop === "menu"} aria-label={t("Account", "Hesab")} onClick={() => setOpenPop(openPop === "menu" ? null : "menu")}>
            <span className="topbar__avatar-img">{initials(displayName)}</span>
            <span className="topbar__avatar-text">
              <span className="topbar__avatar-name">{displayName}</span>
              <span className="topbar__avatar-role">{role}</span>
            </span>
          </button>
          <AnimatePresence>
            {openPop === "menu" && (
              <motion.div className="popover popover--right" {...POP}>
                <div className="popover__label" style={{ overflow: "hidden", textOverflow: "ellipsis" }}>
                  {user?.email}
                </div>
                <button className="popover__row" onClick={() => go("/settings")}>
                  <SettingsIcon size={15} />
                  <span className="popover__title">{t("Settings", "Parametrlər")}</span>
                </button>
                <div className="popover__rule" />
                <button
                  className="popover__row popover__row--danger"
                  onClick={async () => {
                    setOpenPop(null);
                    await signOut();
                    navigate("/login", { replace: true });
                  }}
                >
                  <LogOut size={15} />
                  <span className="popover__title" style={{ color: "inherit" }}>
                    {t("Sign out", "Çıxış")}
                  </span>
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </header>
  );
}
