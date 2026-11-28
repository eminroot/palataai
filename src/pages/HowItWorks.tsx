import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { MotionConfig, motion } from "framer-motion";
import { Activity, BedSingle, BellRing, Cctv, Check, ClipboardCheck, DoorOpen, EyeOff, Hand, Network, Router, Server, ShieldCheck, Smartphone, WifiOff } from "lucide-react";
import { LpHero, LpPage } from "@/components/lp/LpChrome";
import { Float, HealthMock } from "@/components/lp/mocks";
import { Btn, Count, Eyebrow, Rv, useInOnce } from "@/components/lp/primitives";
import CameraFeed from "@/components/cctv/CameraFeed";
import { cameraOf, type WardEvent } from "@/data/ward";
import { BRAND } from "@/lib/brand";
import { useLang } from "@/i18n";
import "@/styles/how.css";

/**
 * How Palata turns a camera into an answered alert, as one flow: five steps between a
 * camera on the ceiling and a nurse at the bedside, zig-zagging down the page and joined by
 * arrows that draw themselves, each with a picture that plays out what the step does.
 */

/** Count up 1..n once `on`, one step every `every` ms: the pictures' sequences. */
function useSequence(on: boolean, n: number, every: number, start = 300): number {
  const [done, setDone] = useState(0);
  useEffect(() => {
    if (!on) return undefined;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      setDone(n);
      return undefined;
    }
    const timers = Array.from({ length: n }, (_, i) => window.setTimeout(() => setDone(i + 1), start + every * i));
    return () => timers.forEach((t) => window.clearTimeout(t));
  }, [on, n, every, start]);
  return done;
}

const pop = { type: "spring" as const, stiffness: 380, damping: 20 };

type Item = { icon: React.ElementType; label: string };

/** Icon tiles in a row, lit one after another. */
function Tiles({ items, done }: { items: Item[]; done: number }) {
  return (
    <div className={"hw-tiles" + (items.length > 4 ? " hw-tiles--many" : "")} style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}>
      {items.map((it, i) => (
        <div key={it.label} className={"hw-tile" + (i < done ? " is-done" : i === done ? " is-now" : "")}>
          <span className="hw-tile__ico">
            <it.icon />
            <i className="hw-tile__ok">
              <Check />
            </i>
          </span>
          <span className="hw-tile__t">{it.label}</span>
        </div>
      ))}
    </div>
  );
}

function Progress({ value }: { value: number }) {
  return (
    <span className="hw-progress" aria-hidden="true">
      <i style={{ width: `${Math.round(value * 100)}%` }} />
    </span>
  );
}

/** A fixed event for the pictures: seen `ago` seconds before the page opened. */
function useDemoEvent(kind: WardEvent["kind"], ago = 12): WardEvent {
  return useMemo(
    () => ({ id: `how-${kind}`, kind, patientId: "p02", roomId: "3b-02", cameraId: "cam-3b-02", at: Date.now() - ago * 1000, status: "open", confidence: 0.91 }),
    [kind, ago],
  );
}

/* ------------------------------------------------------------------ 1. connect */

function ConnectVisual() {
  const { t } = useLang();
  const items: Item[] = [
    { icon: Cctv, label: t("Cameras", "Kameralar") },
    { icon: Router, label: t("Recorder", "Qeydiyyatçı") },
    { icon: Network, label: t("Network", "Şəbəkə") },
    { icon: Server, label: t("Server", "Server") },
  ];
  const [ref, on] = useInOnce<HTMLDivElement>();
  const done = useSequence(on, items.length + 1, 600);
  const linked = done > items.length;
  return (
    <div ref={ref} className="hw-vis">
      <Float>
        <div className="lp-panel__top">
          <span className="v-mico v-mico--sm">
            <Cctv />
          </span>
          <div className="lp-panel__k" style={{ alignSelf: "center" }}>
            {t("Ward 3B", "3B şöbəsi")}
          </div>
          <span className={"lp-tag " + (linked ? "lp-tag--ok" : "lp-tag--warn")} style={{ marginLeft: "auto" }}>
            {linked ? t("10 of 10 cameras", "10 kameradan 10-u") : t("Connecting", "Qoşulur")}
          </span>
        </div>
        <Tiles items={items} done={done} />
        <Progress value={Math.min(done, items.length) / items.length} />
        <motion.div
          className="hw-stamp"
          initial={{ opacity: 0, scale: 1.5, rotate: -16 }}
          animate={linked ? { opacity: 1, scale: 1, rotate: -6 } : { opacity: 0, scale: 1.5, rotate: -16 }}
          transition={pop}
        >
          <Check /> {t("Connected", "Qoşuldu")}
        </motion.div>
      </Float>
    </div>
  );
}

/* ------------------------------------------------------------------ 2. map the room */

function MapVisual() {
  const { t } = useLang();
  const items: Item[] = [
    { icon: BedSingle, label: t("Bed zone", "Çarpayı zonası") },
    { icon: DoorOpen, label: t("Door", "Qapı") },
    { icon: EyeOff, label: t("Bathroom masked", "Hamam gizlədilib") },
  ];
  const [ref, on] = useInOnce<HTMLDivElement>();
  const done = useSequence(on, items.length, 650, 500);
  const cam = cameraOf("cam-3b-06")!;
  return (
    <div ref={ref} className="hw-vis">
      <Float style={{ padding: 10 }}>
        <div className={"vg-howmap" + (done ? " is-on" : "")}>
          <CameraFeed camera={cam} size="mini" event={null} still privacy="clear" zones={done > 0} />
        </div>
        <div style={{ padding: "12px 6px 4px" }}>
          <Tiles items={items} done={done} />
        </div>
      </Float>
    </div>
  );
}

/* ------------------------------------------------------------------ 3. something is seen */

function SeenVisual() {
  const { t } = useLang();
  const [ref, on] = useInOnce<HTMLDivElement>();
  const ev = useDemoEvent("bed-exit");
  const cam = cameraOf("cam-3b-02")!;
  return (
    <div ref={ref} className="hw-vis">
      <Float style={{ padding: 10 }}>
        <CameraFeed camera={cam} size="mini" event={on ? ev : null} still privacy="clear" />
        <div className="lp-brk__row" style={{ padding: "12px 6px 4px", fontSize: 13 }}>
          <span>{t("Legs over the edge of the bed zone", "Ayaqlar çarpayı zonasının kənarından sallanır")}</span>
          <b style={{ marginLeft: "auto" }}>
            <Count to={91} on={on} post="%" />
          </b>
        </div>
      </Float>
    </div>
  );
}

/* ------------------------------------------------------------------ 4. the right nurse */

function AlertVisual() {
  const { t } = useLang();
  const ladder: [string, string, string][] = [
    [t("0 s", "0 san"), t("Nərmin Q., her nurse", "Nərmin Q., öz tibb bacısı"), t("Phone and station", "Telefon və post")],
    [t("2 min", "2 dəq"), t("Leyla İ., charge nurse", "Leyla İ., baş tibb bacısı"), t("If nobody answered", "Cavab verilməsə")],
    [t("At once", "Dərhal"), t("Every nurse on the ward", "Şöbədəki bütün tibb bacıları"), t("For a fall", "Yıxılmada")],
  ];
  const [ref, on] = useInOnce<HTMLDivElement>();
  const done = useSequence(on, ladder.length, 520, 300);
  return (
    <div ref={ref} className="hw-vis">
      <Float>
        <div className="lp-panel__top">
          <span className="v-mico v-mico--sm">
            <Smartphone />
          </span>
          <div style={{ minWidth: 0 }}>
            <div className="lp-panel__k">{t("Bed exit · Room 2", "Qalxma · Palata 2")}</div>
            <div className="lp-panel__d">{t("Sevda K., 91 · sent in 1.2 s", "Sevda K., 91 · 1.2 san-də göndərildi")}</div>
          </div>
          <span className="lp-tag lp-tag--stop" style={{ marginLeft: "auto" }}>
            {t("High", "Yüksək")}
          </span>
        </div>
        <div className="vg-ladder">
          {ladder.map(([time, who, how], i) => (
            <motion.div key={time} className="vg-ladder__row" initial={{ opacity: 0.25 }} animate={{ opacity: i < done ? 1 : 0.25 }}>
              <code>{time}</code>
              <span>
                <b>{who}</b>
                <em>{how}</em>
              </span>
            </motion.div>
          ))}
        </div>
      </Float>
    </div>
  );
}

/* ------------------------------------------------------------------ 5. a nurse goes */

function CloseVisual() {
  const { t } = useLang();
  const [ref, on] = useInOnce<HTMLDivElement>();
  const done = useSequence(on, 3, 700, 400);
  return (
    <div ref={ref} className="hw-vis" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      <Float>
        <div className="vg-mockbtns">
          <span className={done >= 1 ? "is-primary" : ""}>{t("On my way", "Yoldayam")}</span>
          <span>{t("False alarm", "Yanlış siqnal")}</span>
        </div>
        <motion.div initial={{ opacity: 0, y: 6 }} animate={done >= 2 ? { opacity: 1, y: 0 } : { opacity: 0, y: 6 }} className="vg-closed">
          <ClipboardCheck />
          <span>
            <b>{t("Helped to the toilet and back to bed", "Tualetə aparıldı və çarpayıya qaytarıldı")}</b>
            <em>{t("Closed by Nərmin Q. · answered in 38 s", "Nərmin Q. bağladı · 38 san-də cavab")}</em>
          </span>
        </motion.div>
      </Float>
      <motion.div initial={{ opacity: 0 }} animate={done >= 3 ? { opacity: 1 } : { opacity: 0 }}>
        <Float style={{ padding: "12px 16px" }}>
          <div className="lp-brk__row" style={{ fontSize: 13 }}>
            <Hand style={{ width: 14, height: 14 }} />
            <span>{t("A false alarm retunes the room for the next night", "Yanlış siqnal palatanı növbəti gecə üçün tənzimləyir")}</span>
          </div>
        </Float>
      </motion.div>
    </div>
  );
}

/* ------------------------------------------------------------------ layout helpers */

/** The width of an element, kept up to date. */
function useWidth<T extends HTMLElement>(): [React.RefObject<T>, number] {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    setWidth(el.clientWidth);
    if (typeof ResizeObserver === "undefined") return undefined;
    const ro = new ResizeObserver(() => setWidth(el.clientWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, width];
}

/** Whether the window is as narrow as the one-column layout in how.css. */
function useNarrow(query = "(max-width: 960px)"): boolean {
  const [narrow, setNarrow] = useState(() => typeof window !== "undefined" && Boolean(window.matchMedia?.(query).matches));
  useEffect(() => {
    const mq = window.matchMedia?.(query);
    if (!mq) return undefined;
    const update = () => setNarrow(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, [query]);
  return narrow;
}

const GAP = 56;
const RISE = 132;

/** An arrow from one step's picture to the next, drawn as it comes into view. */
function Connector({ from, icon: Icon }: { from: "left" | "right"; icon: React.ElementType }) {
  const [seen, on] = useInOnce<HTMLDivElement>();
  const [box, w] = useWidth<HTMLDivElement>();
  const stacked = useNarrow();
  const centre = (side: "left" | "right") => (side === "left" ? (w - GAP) / 4 : w - (w - GAP) / 4);
  const x1 = stacked ? 26 : centre(from);
  const x2 = stacked ? 26 : centre(from === "left" ? "right" : "left");
  const rise = stacked ? 96 : RISE;
  const mid = rise / 2;
  const r = 26;
  const dir = x2 < x1 ? -1 : 1;
  const d = stacked
    ? `M ${x1} 0 V ${rise - 6}`
    : `M ${x1} 0 V ${mid - r} Q ${x1} ${mid} ${x1 + dir * r} ${mid} H ${x2 - dir * r} Q ${x2} ${mid} ${x2} ${mid + r} V ${rise - 6}`;
  return (
    <div ref={seen} className={"hw-conn" + (on ? " is-on" : "")} aria-hidden="true">
      <div ref={box} className="hw-conn__box">
        {w ? (
          <svg width={w} height={rise} viewBox={`0 0 ${w} ${rise}`}>
            <path d={d} className="hw-conn__base" />
            <path d={d} className="hw-conn__draw" pathLength={1} />
            <path d={`M ${x2 - 7} ${rise - 14} L ${x2} ${rise - 5} L ${x2 + 7} ${rise - 14}`} className="hw-conn__head" />
            <circle r="6" className="hw-conn__dot">
              <animateMotion dur="2.6s" repeatCount="indefinite" path={d} />
            </circle>
          </svg>
        ) : null}
        {w ? (
          <span className="hw-conn__chip" style={{ left: stacked ? x1 : (x1 + x2) / 2, top: mid }}>
            <Icon />
          </span>
        ) : null}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ the flow */

type StepData = {
  id: string;
  short: [string, string];
  title: [string, string];
  line: [string, string];
  Visual: () => React.ReactElement;
  /** What this step hands to the next one, on the arrow between them. */
  hands: React.ElementType;
};

const STEPS: StepData[] = [
  {
    id: "connect",
    short: ["Cameras connected", "Kameralar qoşulur"],
    title: ["The cameras are connected", "Kameralar qoşulur"],
    line: ["The streams the hospital's recorder already has, read over its own network.", "Xəstəxananın qeydiyyatçısındakı mövcud yayımlar öz şəbəkəsi ilə oxunur."],
    Visual: ConnectVisual,
    hands: Cctv,
  },
  {
    id: "map",
    short: ["Rooms mapped", "Palatalar planlanır"],
    title: ["Each room is mapped", "Hər palata planlanır"],
    line: ["Bed and door zones drawn once. Bathrooms are masked and never watched.", "Çarpayı və qapı zonaları bir dəfə çəkilir. Hamamlar gizlədilir və heç vaxt izlənmir."],
    Visual: MapVisual,
    hands: BedSingle,
  },
  {
    id: "seen",
    short: ["Something seen", "Hal görülür"],
    title: ["Something is seen", "Hal görülür"],
    line: ["A patient sits up, stands, falls or lies still too long.", "Xəstə oturur, ayağa qalxır, yıxılır və ya çox uzun hərəkətsiz qalır."],
    Visual: SeenVisual,
    hands: Activity,
  },
  {
    id: "alert",
    short: ["Nurse told", "Xəbər gedir"],
    title: ["The right nurse is told", "Doğru tibb bacısına xəbər gedir"],
    line: ["Their nurse first, the charge nurse after two minutes, everyone for a fall.", "Əvvəl öz tibb bacısına, iki dəqiqədən sonra baş tibb bacısına, yıxılmada isə hamıya."],
    Visual: AlertVisual,
    hands: BellRing,
  },
  {
    id: "close",
    short: ["Answered", "Cavablanır"],
    title: ["A nurse goes, and closes it", "Tibb bacısı gedir və bağlayır"],
    line: ["A person always decides. The note becomes the shift report.", "Qərarı həmişə insan verir. Qeyd növbə hesabatına düşür."],
    Visual: CloseVisual,
    hands: ClipboardCheck,
  },
];

function Step({ n, step, flip }: { n: number; step: StepData; flip: boolean }) {
  const { lang } = useLang();
  const [ref, on] = useInOnce<HTMLElement>();
  const Visual = step.Visual;
  const L = (p: [string, string]) => (lang === "az" ? p[1] : p[0]);
  return (
    <article id={step.id} ref={ref} className={"hw-step" + (flip ? " hw-step--flip" : "") + (on ? " is-on" : "")}>
      <div className="hw-step__text">
        <span className="hw-step__num" aria-hidden="true">
          {String(n).padStart(2, "0")}
        </span>
        <Rv as="h2" className="lp-d4 hw-step__title">
          {L(step.title)}
        </Rv>
        <Rv as="p" delay={80} className="lp-lead hw-step__body">
          {L(step.line)}
        </Rv>
      </div>
      <div className="hw-step__vis">
        <Visual />
      </div>
    </article>
  );
}

export default function HowItWorks() {
  const { t, lang } = useLang();
  return (
    <MotionConfig reducedMotion="user">
      <LpPage>
        <LpHero
          eyebrow={<Eyebrow icon={ShieldCheck}>{t("How it works", "Necə işləyir")}</Eyebrow>}
          title={t("From a camera on the ceiling to a nurse at the bedside.", "Tavandakı kameradan çarpayı başındakı tibb bacısına.")}
          wide
        >
          <Btn to="/dashboard" label={t("Try the demo ward", "Demo şöbəni sınayın")} variant="lime" size="lg" />
          <Btn href="#connect" label={t("Follow the steps", "Addımlara baxın")} variant="quiet" size="lg" />
        </LpHero>

        <section className="lp-sec hw-pipewrap">
          <div className="lp-shell">
            <Rv as="nav" className="hw-pipe" aria-label={t("The five steps", "Beş addım")}>
              {STEPS.map((s, i) => (
                <a key={s.id} href={`#${s.id}`} className="hw-pipe__step" style={{ "--i": i } as React.CSSProperties}>
                  <b>{i + 1}</b>
                  <span>{lang === "az" ? s.short[1] : s.short[0]}</span>
                </a>
              ))}
            </Rv>
          </div>
        </section>

        <section className="lp-sec hw-flow">
          <div className="lp-shell">
            {STEPS.map((s, i) => (
              <React.Fragment key={s.id}>
                <Step n={i + 1} step={s} flip={i % 2 === 1} />
                {i < STEPS.length - 1 ? <Connector from={i % 2 === 0 ? "right" : "left"} icon={s.hands} /> : null}
              </React.Fragment>
            ))}
          </div>
        </section>

        <section className="lp-sec lp-sec--tight">
          <div className="lp-shell hw-stop">
            <div>
              <Rv>
                <Eyebrow icon={WifiOff} tone="flat">
                  {t("If a camera stops", "Kamera dayansa")}
                </Eyebrow>
              </Rv>
              <Rv as="h2" delay={60} className="lp-d4">
                {t("The ward knows at once", "Şöbə dərhal bilir")}
              </Rv>
            </div>
            <Rv delay={140} className="hw-stop__vis">
              <HealthMock />
            </Rv>
          </div>
        </section>

        <section className="ph-sec ph-sec--tight">
          <div className="lp-shell">
            <Rv className="ph-band">
              <div>
                <h2>{t("See it on the demo ward", "Demo şöbədə baxın")}</h2>
                <p>{t(`Raise an alert on ${BRAND} and answer it.`, `${BRAND}-da xəbərdarlıq yaradın və cavablandırın.`)}</p>
              </div>
              <div className="ph-band__acts">
                <Btn to="/dashboard" label={t("Try the demo", "Demonu sınayın")} variant="lime" size="lg" />
              </div>
            </Rv>
          </div>
        </section>
      </LpPage>
    </MotionConfig>
  );
}
