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
import { useAuth } from "@/contexts/AuthContext";
import { useWard } from "@/contexts/WardContext";
import { PATIENTS, wardOf } from "@/data/ward";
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
   The landing splash — the animated welcome a first-time visitor sees.

   The wordmark assembles letter by letter, one line says what the
   product is, and three cards rise to say how — each with a small
   drawing that moves once: cameras come online, the frame is read, the
   alert goes out. Then the two choices. Entrance only; nothing loops.
   ============================================================ */

function LandingIntro({ next, skip, total }: IntroControls) {
  const word = BRAND.split("");
  const cards = [
    {
      icon: Cctv,
      title: "Your cameras",
      body: "The CCTV a ward already has, read over the hospital's own network.",
      art: (
        <>
          {[44, 62, 52, 70, 58, 76, 88].map((h, i) => (
            <motion.i
              key={i}
              className={"tsp__bar" + (i === 6 ? " is-hi" : "")}
              initial={{ height: "8%" }}
              animate={{ height: `${h}%` }}
              transition={{ duration: 0.9, ease: EASE, delay: 1.55 + i * 0.05 }}
            />
          ))}
        </>
      ),
    },
    {
      icon: ScanEye,
      title: "Every bed watched",
      body: "Falls, bed exits and patients lying still too long, seen as they happen.",
      art: (
        <div className="tsp__meter">
          {[
            [100, "#2fb38e"],
            [72, "#6aa5e0"],
            [38, "#e0c5b6"],
          ].map(([w, c], i) => (
            <span key={i}>
              <motion.i
                style={{ background: c as string }}
                initial={{ width: "0%" }}
                animate={{ width: `${w}%` }}
                transition={{ duration: 1.1, ease: EASE, delay: 1.7 + i * 0.12 }}
              />
            </span>
          ))}
        </div>
      ),
    },
    {
      icon: BellRing,
      lime: true,
      title: "The right nurse, now",
      body: "An alert in seconds, and the video never leaves the building.",
      art: (
        <div className="tsp__lines">
          {[64, 92, 78].map((w, i) => (
            <motion.i
              key={i}
              initial={{ width: "0%" }}
              animate={{ width: `${w}%` }}
              transition={{ duration: 0.7, ease: "easeOut", delay: 1.85 + i * 0.22 }}
            />
          ))}
        </div>
      ),
    },
  ];

  return (
    <div className="tsp">
      <motion.span
        className="tsp__eyebrow"
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: EASE, delay: 0.1 }}
      >
        <i />
        Welcome, it's your first visit
      </motion.span>

      <h1 className="tsp__word" aria-label={BRAND}>
        {word.map((ch, i) => (
          <motion.span
            key={i}
            aria-hidden="true"
            initial={{ opacity: 0, y: "55%", rotate: 8, filter: "blur(10px)" }}
            animate={{ opacity: 1, y: "0%", rotate: 0, filter: "blur(0px)" }}
            transition={{ duration: 0.8, ease: EASE, delay: 0.25 + i * 0.055 }}
          >
            {ch}
          </motion.span>
        ))}
      </h1>

      <motion.p
        className="tsp__lead"
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, ease: EASE, delay: 0.95 }}
      >
        Patient safety from the cameras a hospital already has: every bed watched, and the right nurse told in seconds.
      </motion.p>

      <div className="tsp__cards">
        {cards.map((c, i) => (
          <motion.div
            key={c.title}
            className="tsp__card"
            initial={{ opacity: 0, y: 34, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.8, ease: EASE, delay: 1.25 + i * 0.12 }}
          >
            <div className="tsp__card-top">
              <span className={"tsp__card-icon" + (c.lime ? " is-lime" : "")}>
                <c.icon size={17} />
              </span>
              <span className="tsp__card-step">0{i + 1}</span>
            </div>
            <b>{c.title}</b>
            <p>{c.body}</p>
            <div className="tsp__card-art" aria-hidden="true">
              {c.art}
            </div>
          </motion.div>
        ))}
      </div>

      <motion.div
        className="tsp__acts"
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: EASE, delay: 2.15 }}
      >
        <button className="tour-btn" style={{ height: 48, padding: "0 20px", fontSize: 15 }} onClick={next} ref={focusOnce}>
          <span>Show me around</span>
          <Arrow width={16} height={16} />
        </button>
        <button className="tsp__skip" onClick={skip}>
          Skip, I'll explore myself
        </button>
      </motion.div>
      <motion.p
        className="tsp__hint"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.6, delay: 2.5 }}
      >
        {total} quick stops · about a minute · press Esc to leave
      </motion.p>
    </div>
  );
}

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
  const { events, live, wardId } = useWard();
  const patients = PATIENTS.filter((p) => p.wardId === wardId);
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
  const { user } = useAuth();
  const name = user?.firstName || user?.email?.split("@")[0] || "there";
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
          Welcome, {name}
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

export const LANDING_TOUR: TourDef = {
  id: "landing",
  version: 3,
  scope: (path) => path === "/",
  steps: [
    { id: "intro", title: "Welcome", body: null, intro: (c) => <LandingIntro {...c} /> },
    {
      id: "nav",
      target: '[data-tour="lp-nav"]',
      icon: Compass,
      title: "Find your way",
      body: "How it works, what the cameras watch for, the ward plan, hospitals and the FAQ. The bar follows you and turns dark over dark sections.",
      radius: 24,
    },
    {
      id: "cta",
      target: '[data-tour="lp-cta"]',
      icon: Rocket,
      title: "Try it in a minute",
      body: "Sign in as a demo nurse and answer a simulated alert on a sample ward. No sign-up needed.",
      radius: 20,
    },
    {
      id: "arc",
      target: '[data-tour="lp-arc"]',
      icon: Layers,
      title: "What it watches for",
      body: "Falls, bed exits, turns that are due, wandering and more. Each card opens how it works.",
      radius: 24,
    },
    {
      id: "cards",
      target: '[data-tour="lp-cards"]',
      icon: ShieldCheck,
      title: "Switched on per patient",
      body: "Each patient is watched only for what their care plan asks, so nurses hear only about what matters.",
      radius: 28,
    },
    {
      id: "how",
      target: '[data-tour="lp-how"]',
      icon: Workflow,
      title: "Four steps",
      body: "Connect the cameras, watch every bed, alert the nurse, close and record.",
      radius: 24,
    },
    {
      id: "map",
      target: '[data-tour="lp-map"]',
      icon: MapIcon,
      title: "The ward plan",
      body: "Every room in the state the console sees it. A room that needs someone pulses red; hover one for its patients.",
      radius: 24,
    },
    {
      id: "faq",
      target: '[data-tour="lp-faq"]',
      icon: MessagesSquare,
      title: "Questions, answered",
      body: "What nurses, families and hospital IT ask first.",
      radius: 24,
    },
    {
      id: "start",
      target: '[data-tour="lp-nav-start"]',
      icon: Rocket,
      title: "Ready when you are",
      body: "Open the demo from here. You can replay this tour any time from the link in the footer.",
      radius: 14,
      next: "Finish",
    },
  ],
};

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
      body: "Rooms where they really are, coloured by what they need. Click one for its camera and patients.",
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
