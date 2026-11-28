import React from "react";
import { motion } from "framer-motion";
import {
  Bell,
  BellRing,
  Building2,
  Cctv,
  Check,
  Compass,
  EyeOff,
  LayoutDashboard,
  LayoutGrid,
  Layers,
  Map as MapIcon,
  MessagesSquare,
  Rocket,
  ScanEye,
  Search,
  ShieldCheck,
  UsersRound,
  Video,
  Workflow,
  Zap,
} from "lucide-react";
import { Arrow } from "@/components/lp/primitives";
import { useStation } from "@/contexts/StationContext";
import { useWard } from "@/contexts/WardContext";
import { wardOf } from "@/data/ward";
import { BRAND } from "@/lib/brand";
import { pick } from "@/i18n";
import { DESTINATIONS, SETTINGS, isLive } from "@/components/layout/nav";
import type { IntroControls, TourDef } from "./Tour";

const EASE = [0.16, 1, 0.3, 1] as const;

/** Focus the primary button once, without scrolling to it: `autoFocus` scrolled a tall
 *  splash down and hid its top behind the window edge. */
const focusOnce = (el: HTMLButtonElement | null) => {
  if (el && !el.dataset.focused) {
    el.dataset.focused = "1";
    el.focus({ preventScroll: true });
  }
};

/* ============================================================
   The console welcome — the first time someone signs in.

   A dark panel with the ward's beds drawn as three arcs (in bed, up or
   sitting, needs someone) that sweep in and count up, and on the right
   what the tour will cover.
   ============================================================ */

const SHARES = [
  { key: "rest", label: "In bed", color: "#2fb38e" },
  { key: "up", label: "Up or sitting", color: "#6aa5e0" },
  { key: "need", label: "Needs someone", color: "#e0c5b6" },
] as const;

function BedRing() {
  const { events, live, wardId, patients: roster } = useWard();
  const patients = roster.filter((p) => p.wardId === wardId);
  const need = new Set(events.filter((e) => e.status === "open" || e.status === "acknowledged").map((e) => e.patientId));
  const t = { rest: 0, up: 0, need: 0 };
  for (const p of patients) {
    if (need.has(p.id)) t.need++;
    else if (["sitting", "out-of-bed", "away"].includes(live[p.id]?.state ?? p.state)) t.up++;
    else t.rest++;
  }
  const total = patients.length;
  const r = 78;
  const c = 2 * Math.PI * r;
  const gap = total > 0 ? 8 : 0;
  let offset = 0;

  return (
    <div className="tsc__ringwrap">
      <svg viewBox="0 0 200 200" width="220" height="220" aria-hidden="true">
        <circle cx="100" cy="100" r={r} fill="none" stroke="rgba(255,255,255,.08)" strokeWidth="12" />
        {SHARES.map((s, i) => {
          const part = t[s.key];
          if (!total || !part) return null;
          const len = Math.max(0, (c * part) / total - gap);
          const rot = (offset / c) * 360 - 90;
          offset += (c * part) / total;
          return (
            <g key={s.key} transform={`rotate(${rot} 100 100)`}>
              <motion.circle
                cx="100"
                cy="100"
                r={r}
                fill="none"
                stroke={s.color}
                strokeWidth="12"
                strokeLinecap="round"
                initial={{ strokeDasharray: `0 ${c}` }}
                animate={{ strokeDasharray: `${len} ${c}` }}
                transition={{ duration: 1.2, ease: EASE, delay: 0.45 + i * 0.18 }}
              />
            </g>
          );
        })}
      </svg>
      <div className="tsc__ringval">
        <b>{total} beds</b>
        <span>{pick(wardOf(wardId)?.name)}</span>
      </div>
    </div>
  );
}

function ConsoleIntro({ next, skip, total }: IntroControls) {
  const { displayName } = useStation();
  const items = ["What needs someone right now", "Every camera on one wall", "Patients, turns and the ward plan", "Search, alerts and this tour"];
  return (
    <motion.div
      className="tsc"
      initial={{ opacity: 0, y: 24, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.6, ease: EASE }}
    >
      <div className="tsc__art">
        <BedRing />
        <div className="tsc__legend">
          {SHARES.map((s) => (
            <span key={s.key}>
              <i style={{ background: s.color }} />
              {s.label}
            </span>
          ))}
        </div>
      </div>
      <div className="tsc__body">
        <motion.span className="tsc__hello" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }}>
          Welcome, {displayName}
        </motion.span>
        <motion.h2
          className="tsc__title"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: EASE, delay: 0.25 }}
        >
          This is your ward on {BRAND}.
        </motion.h2>
        <motion.p
          className="tsc__sub"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: EASE, delay: 0.35 }}
        >
          A {total}-step tour of what is where, about a minute. The patients and alerts are samples; new alerts are simulated so you
          can answer them.
        </motion.p>
        <ul className="tsc__list">
          {items.map((t, i) => (
            <motion.li
              key={t}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.45, ease: EASE, delay: 0.55 + i * 0.1 }}
            >
              <i>
                <Check strokeWidth={2.4} />
              </i>
              {t}
            </motion.li>
          ))}
        </ul>
        <motion.div
          className="tsc__acts"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 1.0 }}
        >
          <button className="tour-btn" style={{ height: 44 }} onClick={next} ref={focusOnce}>
            <span>Start the tour</span>
            <Arrow width={15} height={15} />
          </button>
          <button className="tsp__skip" onClick={skip}>
            I'll explore on my own
          </button>
        </motion.div>
      </div>
    </motion.div>
  );
}

/* ============================================================
   The tours.
   ============================================================ */

export const APP_TOUR: TourDef = {
  id: "console",
  version: 2,
  scope: (path) => [...DESTINATIONS, SETTINGS].some((d) => isLive(path, { ...d, end: false })),
  steps: [
    { id: "intro", title: "Welcome", body: null, splash: "console", intro: (c) => <ConsoleIntro {...c} /> },
    {
      id: "nav",
      target: '[data-tour="nav"]',
      icon: Compass,
      title: "Your navigation",
      body: "Everything lives in this rail. The lime tile marks where you are; the number on Alerts is what is waiting.",
      radius: 14,
      pad: 4,
      placement: "right",
    },
    {
      id: "waiting",
      target: '[data-tour="waiting"]',
      icon: BellRing,
      title: "Needs someone now",
      body: "Every alert still waiting, with a running clock. Tap “On my way” to take it; open it to see the room and close it.",
      radius: 18,
      pad: 4,
    },
    {
      id: "simulate",
      target: '[data-tour="simulate"]',
      icon: Zap,
      title: "Raise one yourself",
      body: "The cameras are not connected yet, so alerts are simulated. This button raises one now; another comes every minute or so.",
      radius: 14,
      pad: 4,
    },
    {
      id: "nav-live",
      target: '[data-tour="nav-live"]',
      icon: Cctv,
      title: "Live cameras",
      body: "Every camera on the ward, with beds, doors and people outlined. A room that needs someone is ringed in red.",
      placement: "right",
      pad: 4,
      radius: 14,
    },
    {
      id: "nav-patients",
      target: '[data-tour="nav-patients"]',
      icon: UsersRound,
      title: "Patients",
      body: "Fall risk, what each patient is watched for, and a turning clock for those who need turning.",
      placement: "right",
      pad: 4,
      radius: 14,
    },
    {
      id: "nav-map",
      target: '[data-tour="nav-map"]',
      icon: MapIcon,
      title: "The ward plan",
      body: "Select a room on the floor drawing to see its patients, alerts and camera.",
      placement: "right",
      pad: 4,
      radius: 14,
    },
    {
      id: "search",
      target: '[data-tour="search"]',
      icon: Search,
      title: "Search everything",
      body: (
        <>
          Jump to any patient, room or camera by name. Press <kbd>/</kbd> from anywhere to focus it.
        </>
      ),
      radius: 22,
      pad: 4,
    },
    {
      id: "ward",
      target: '[data-tour="ward"]',
      icon: Video,
      title: "Your ward",
      body: "Switch between the wards you work on. Everything in the console follows it.",
      radius: 20,
      pad: 4,
    },
    {
      id: "alerts",
      target: '[data-tour="alerts"]',
      icon: Bell,
      title: "Alerts, from anywhere",
      body: "What is waiting, from any page. New alerts also pop up in the corner as they come in.",
      radius: 22,
      pad: 4,
    },
    {
      id: "help",
      target: '[data-tour="help"]',
      icon: EyeOff,
      title: "Replay any time",
      body: "This tour lives here, with how the cameras keep patients private. That's everything.",
      radius: 22,
      pad: 4,
      next: "Done",
    },
  ],
};
