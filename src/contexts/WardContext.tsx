import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { useStation } from "./StationContext";
import { useRoster } from "@/hooks/useRoster";
import { Avatar } from "@/components/ward/people";
import { detectionOf, SEVERITY, type DetectionKey } from "@/data/detections";
import {
  LOADED_AT,
  OUTCOMES,
  PATIENTS,
  SAMPLE_EVENTS,
  cameraForRoom,
  simulatableKinds,
  type Patient,
  type PatientState,
  type WardEvent,
} from "@/data/ward";
import { both, pick, type Tx } from "@/i18n";

/**
 * The ward as the console sees it, live: every event and what nurses did with it, where
 * each patient is, when each was last turned and visited, and the two settings every
 * screen shares (which ward, and whether the privacy blur is on). Frames are shown clear
 * by default; the blur is one switch away.
 *
 * Until the computer vision is connected, events come from the sample day and from a
 * simulation that raises a new one every minute or so, the way the cameras will. It can
 * be switched off in Settings, and any screen can raise one on demand ("Simulate").
 *
 * Falls are the exception: they go through the ward server (server/alerts.ts), which
 * rings every nurse phone on the ward. The console listens to the same server, so a fall
 * raised by the camera model, by `npm run demo:fall` or from another station appears
 * here, and a nurse answering on her phone shows here as the one who went.
 */
export type Privacy = "blur" | "clear";

export type AuditEntry = { at: number; who: string; what: Tx };

type Live = { state: PatientState; lastTurnAt: number | null; lastVisitAt: number };

interface WardCtx extends ReturnType<typeof useRoster> {
  events: WardEvent[];
  live: Record<string, Live>;
  wardId: string;
  setWardId: (id: string) => void;
  privacy: Privacy;
  setPrivacy: (p: Privacy, reason?: string) => void;
  simulation: boolean;
  setSimulation: (on: boolean) => void;
  acknowledge: (id: string) => void;
  resolve: (id: string, outcome: Tx | string) => void;
  markFalse: (id: string, reason?: Tx | string) => void;
  /** Raise a simulated event now. Without arguments, a likely one for a random patient. */
  simulate: (opts?: { patientId?: string; kind?: DetectionKey; background?: boolean }) => WardEvent | null;
  turned: (patientId: string) => void;
  /** What each patient is watched for, as changed in this session. */
  watchOf: (patientId: string) => DetectionKey[];
  setWatch: (patientId: string, kinds: DetectionKey[]) => void;
  audit: AuditEntry[];
}

const Ctx = createContext<WardCtx | undefined>(undefined);

const PREFS = "palata.ward.v1";
const MIN = 60_000;

/** Paths where the simulation runs: the signed-in console, not the public site. */
const CONSOLE = /^\/(dashboard|live|alerts|patients|ward-map|cameras|setup|settings)/;

function readPrefs(): { wardId: string; privacy: Privacy; simulation: boolean } {
  try {
    const p = JSON.parse(localStorage.getItem(PREFS) || "{}");
    return {
      wardId: p.wardId === "2a" ? "2a" : "3b",
      privacy: "clear",
      simulation: p.simulation !== false,
    };
  } catch {
    return { wardId: "3b", privacy: "clear", simulation: true };
  }
}

/** What a patient is doing once an event of this kind has been seen. */
const STATE_AFTER: Partial<Record<DetectionKey, PatientState>> = {
  fall: "out-of-bed",
  "bed-exit": "sitting",
  wandering: "away",
  restless: "in-bed",
  help: "in-bed",
  lines: "in-bed",
};

const initialLive = (): Record<string, Live> =>
  Object.fromEntries(
    PATIENTS.map((p) => [
      p.id,
      {
        state: p.state,
        lastTurnAt: p.lastTurnMin != null ? LOADED_AT - p.lastTurnMin * MIN : null,
        lastVisitAt: LOADED_AT - p.lastVisitMin * MIN,
      },
    ]),
  );

const SEED_AUDIT: AuditEntry[] = [
  { at: LOADED_AT - 41 * MIN, who: "Leyla İ.", what: both("Reviewed the fall clip from Room 8 with the doctor on call", "Palata 8-dəki yıxılma klipinə növbətçi həkimlə baxdı") },
  { at: LOADED_AT - 3.2 * 60 * MIN, who: "Rauf K.", what: both("Set bed exit for Bed 5A to early (sitting up)", "Çarpayı 5A üçün qalxmanı erkən (oturanda) etdi") },
  { at: LOADED_AT - 7.6 * 60 * MIN, who: "Sistem", what: both("Camera 2A · Corridor stopped sending frames; IT told", "2A · Dəhliz kamerası dayandı; İT-yə xəbər verildi") },
  { at: LOADED_AT - 22 * 60 * MIN, who: "Rauf K.", what: both("Exported the night shift report for Ward 3B", "3B şöbəsinin gecə növbəsi hesabatını ixrac etdi") },
];

let counter = 0;

/** Kinds the background simulation sends through the ward server to ring the nurses' phones. */
const PHONE_KINDS: DetectionKey[] = ["fall"];

/** A v4 UUID. `crypto.randomUUID` needs a secure context, and the console is often plain http on the ward network. */
function uuid() {
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  const h = [...b].map((x) => x.toString(16).padStart(2, "0")).join("");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

/** An alert as the ward server sends it, reduced to the console's event. */
function fromServer(a: WardEvent & Record<string, unknown>): WardEvent {
  const { id, kind, patientId, roomId, cameraId, at, status, confidence, ackAt, ackBy, resolvedAt, outcome, simulated } = a;
  return { id, kind, patientId, roomId, cameraId, at, status, confidence, ackAt, ackBy, resolvedAt, outcome, simulated };
}

function post(url: string, body: unknown) {
  return fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
}

/** The kinds a simulated event can be for a patient: their watch list, without rounds. */
const kindsFor = (p: Patient, overrides: Record<string, DetectionKey[]>): DetectionKey[] =>
  (overrides[p.id] ?? simulatableKinds(p)).filter((k) => k !== "rounding");

export function WardProvider({ children }: { children: React.ReactNode }) {
  const { displayName: me } = useStation();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const inConsole = CONSOLE.test(pathname);
  const roster = useRoster(inConsole);
  const { patients, patientOf, roomOf } = roster;
  const prefs = useMemo(readPrefs, []);
  const [events, setEvents] = useState<WardEvent[]>(SAMPLE_EVENTS);
  const [live, setLive] = useState<Record<string, Live>>(initialLive);
  // Patients admitted on this station get a live record too, from the moment they arrived.
  useEffect(() => {
    setLive((l) => {
      const missing = patients.filter((p) => !l[p.id]);
      if (!missing.length) return l;
      const next = { ...l };
      for (const p of missing) {
        const since = p.admittedAt ?? Date.now();
        next[p.id] = { state: p.state, lastTurnAt: p.turnEvery ? since : null, lastVisitAt: since };
      }
      return next;
    });
  }, [patients]);
  const [wardId, setWardIdState] = useState(prefs.wardId);
  const [privacy, setPrivacyState] = useState<Privacy>(prefs.privacy);
  const [simulation, setSimulationState] = useState(prefs.simulation);
  const [audit, setAudit] = useState<AuditEntry[]>(SEED_AUDIT);
  const [watch, setWatchState] = useState<Record<string, DetectionKey[]>>({});
  const watchRef = useRef(watch);
  watchRef.current = watch;
  const eventsRef = useRef(events);
  eventsRef.current = events;
  /** Events the ward server holds; answering one is sent there too. */
  const remote = useRef(new Set<string>());
  /** Raised from this station, so the server's echo is not announced a second time. */
  const raisedHere = useRef(new Set<string>());


  const log = useCallback((what: Tx) => setAudit((a) => [{ at: Date.now(), who: me, what }, ...a].slice(0, 200)), [me]);

  const savePrefs = (next: Partial<{ wardId: string; simulation: boolean }>) => {
    try {
      const cur = JSON.parse(localStorage.getItem(PREFS) || "{}");
      localStorage.setItem(PREFS, JSON.stringify({ ...cur, ...next }));
    } catch {
      /* storage refused */
    }
  };

  const setWardId = useCallback((id: string) => {
    setWardIdState(id);
    savePrefs({ wardId: id });
  }, []);

  const setSimulation = useCallback((on: boolean) => {
    setSimulationState(on);
    savePrefs({ simulation: on });
  }, []);

  const setPrivacy = useCallback(
    (p: Privacy, reason?: string) => {
      setPrivacyState(p);
      log(p === "clear" ? both(`Turned the privacy blur off${reason ? `: ${reason}` : ""}`, "Məxfilik bulanıqlığını söndürdü") : both("Turned the privacy blur on", "Məxfilik bulanıqlığını yandırdı"));
    },
    [log],
  );

  const patch = useCallback((id: string, f: (e: WardEvent) => WardEvent) => {
    setEvents((xs) => xs.map((e) => (e.id === id ? f(e) : e)));
  }, []);

  const acknowledge = useCallback(
    (id: string) => {
      patch(id, (e) => (e.status === "open" ? { ...e, status: "acknowledged", ackAt: Date.now(), ackBy: me } : e));
      if (remote.current.has(id)) void post(`/api/alerts/${id}/ack`, { by: me }).catch(() => undefined);
    },
    [patch, me],
  );

  const resolve = useCallback(
    (id: string, outcome: Tx | string) => {
      const now = Date.now();
      const e = eventsRef.current.find((x) => x.id === id);
      patch(id, (x) => ({ ...x, status: "resolved", ackAt: x.ackAt ?? now, ackBy: x.ackBy ?? me, resolvedAt: now, outcome }));
      if (remote.current.has(id)) void post(`/api/alerts/${id}/resolve`, { by: me, outcome }).catch(() => undefined);
      if (e?.patientId) {
        setLive((l) => {
          const cur = l[e.patientId!];
          if (!cur) return l;
          const turnedNow = e.kind === "stillness";
          return { ...l, [e.patientId!]: { ...cur, state: "in-bed", lastVisitAt: now, lastTurnAt: turnedNow ? now : cur.lastTurnAt } };
        });
      }
    },
    [patch, me],
  );

  const markFalse = useCallback(
    (id: string, reason: Tx | string = both("False alarm", "Yanlış siqnal")) => {
      const now = Date.now();
      patch(id, (x) => ({ ...x, status: "false", ackAt: x.ackAt ?? now, ackBy: x.ackBy ?? me, resolvedAt: now, outcome: reason }));
      if (remote.current.has(id)) void post(`/api/alerts/${id}/resolve`, { by: me, outcome: reason, falseAlarm: true }).catch(() => undefined);
    },
    [patch, me],
  );

  const turned = useCallback((patientId: string) => {
    const now = Date.now();
    setLive((l) => ({ ...l, [patientId]: { ...l[patientId], lastTurnAt: now, lastVisitAt: now } }));
    // A turn closes any open "turning due" event for the patient.
    setEvents((xs) =>
      xs.map((e) =>
        e.patientId === patientId && e.kind === "stillness" && (e.status === "open" || e.status === "acknowledged")
          ? { ...e, status: "resolved", ackAt: e.ackAt ?? now, resolvedAt: now, outcome: OUTCOMES.stillness[0] }
          : e,
      ),
    );
  }, []);

  const watchOf = useCallback((patientId: string) => watch[patientId] ?? patientOf(patientId)?.watch ?? [], [watch, patientOf]);

  const setWatch = useCallback(
    (patientId: string, kinds: DetectionKey[]) => {
      setWatchState((w) => ({ ...w, [patientId]: kinds }));
      const p = patientOf(patientId);
      log(
        both(
          `Changed what ${p?.name ?? "a patient"} is watched for: ${kinds.map((k) => detectionOf(k)?.label.en).join(", ") || "nothing"}`,
          `${p?.name ?? "Xəstə"} üçün izləmə siyahısını dəyişdi: ${kinds.map((k) => detectionOf(k)?.label.az).join(", ") || "heç nə"}`,
        ),
      );
    },
    [log, patientOf],
  );

  /** What the patient is doing once the camera has seen this. */
  const seen = useCallback((ev: WardEvent) => {
    const after = STATE_AFTER[ev.kind];
    if (after && ev.patientId) setLive((l) => (l[ev.patientId!] ? { ...l, [ev.patientId!]: { ...l[ev.patientId!], state: after } } : l));
  }, []);

  /** The toast a new alert raises on this station. */
  const announce = useCallback(
    (ev: WardEvent) => {
      const d = detectionOf(ev.kind);
      const p = patientOf(ev.patientId);
      const room = roomOf(ev.roomId);
      if (!d) return;
      toast.custom((id) => (
        <button className="ward-toast" onClick={() => {
          toast.dismiss(id);
          navigate(`/alerts?e=${ev.id}`);
        }}>
          <Avatar name={p?.name ?? pick(room?.name)} photo={p?.photo} size={44} dot="red" />
          <span className="ward-toast__say">
            <strong>{pick(d.title)} · {pick(room?.name)}</strong>
            <span>{p ? `${p.name} · ` : ""}{pick(SEVERITY[d.severity].label)}</span>
            <em>{pick(both("Tap to see the room, camera and care plan", "Palatanı, kameranı və qulluq planını görmək üçün toxunun"))}</em>
          </span>
        </button>
      ), { duration: d.severity === "urgent" ? 12000 : 7000 });
    },
    [navigate, patientOf, roomOf],
  );

  const simulate = useCallback(
    (opts: { patientId?: string; kind?: DetectionKey; background?: boolean } = {}) => {
      const open = eventsRef.current.filter((e) => e.status === "open");
      let p: Patient | undefined = opts.patientId ? patientOf(opts.patientId) : undefined;
      if (!p) {
        // A patient on the chosen ward without an open event already, weighted to high risk.
        const pool = patients.filter(
          (x) => x.wardId === wardId && cameraForRoom(x.roomId)?.status !== "offline" && !!cameraForRoom(x.roomId) && !open.some((e) => e.patientId === x.id) && kindsFor(x, watchRef.current).length,
        );
        const weighted = pool.flatMap((x) => (x.risk === "high" ? [x, x, x] : x.risk === "medium" ? [x, x] : [x]));
        p = weighted[Math.floor(Math.random() * weighted.length)];
      }
      if (!p || !cameraForRoom(p.roomId) || cameraForRoom(p.roomId)?.status === "offline") return null;
      const allowed = kindsFor(p, watchRef.current);
      if (!allowed.length || (opts.kind && !allowed.includes(opts.kind))) return null;
      const kinds = allowed.filter((k) => k !== "fall" || Math.random() < 0.12);
      const kind = opts.kind ?? kinds[Math.floor(Math.random() * kinds.length)] ?? allowed[0];
      const now = Date.now();
      // A button someone pressed always reaches the phones; the background simulation only for falls.
      const toPhones = !opts.background || PHONE_KINDS.includes(kind);
      const ev: WardEvent = {
        id: toPhones ? uuid() : `sim-${now}-${++counter}`,
        kind,
        patientId: p.id,
        roomId: p.roomId,
        cameraId: cameraForRoom(p.roomId)?.id ?? "",
        at: now,
        status: "open",
        confidence: 0.8 + Math.random() * 0.18,
        simulated: true,
      };
      setEvents((xs) => [ev, ...xs]);
      seen(ev);
      announce(ev);
      if (toPhones) {
        remote.current.add(ev.id);
        raisedHere.current.add(ev.id);
        post("/api/alerts", { ...ev, source: "station" })
          .then(async (res) => {
            if (!res.ok) throw new Error(String(res.status));
            const a = await res.json();
            // The server already had this fall open: keep its alert, not a second one.
            if (a.id !== ev.id) {
              setEvents((xs) => xs.filter((x) => x.id !== ev.id));
              upsertRef.current(a, false);
            }
          })
          .catch(() => remote.current.delete(ev.id));
      }
      return ev;
    },
    [wardId, patients, patientOf, announce, seen],
  );

  /** An alert from the ward server, new or changed. Fresh ones raised elsewhere are announced. */
  const upsert = useCallback(
    (a: WardEvent & Record<string, unknown>, fresh: boolean) => {
      const ev = fromServer(a);
      const known = remote.current.has(ev.id) || eventsRef.current.some((x) => x.id === ev.id);
      remote.current.add(ev.id);
      setEvents((xs) => (xs.some((x) => x.id === ev.id) ? xs.map((x) => (x.id === ev.id ? { ...x, ...ev } : x)) : [ev, ...xs].sort((x, y) => y.at - x.at)));
      if (!known && fresh && ev.status === "open" && !raisedHere.current.has(ev.id)) {
        seen(ev);
        announce(ev);
      }
    },
    [announce, seen],
  );
  const upsertRef = useRef(upsert);
  upsertRef.current = upsert;

  // Listen to the ward server while someone is in the console. The stream starts with what is
  // still waiting and reconnects by itself; only alerts raised after it opened are announced.
  useEffect(() => {
    if (!inConsole || typeof EventSource === "undefined") return;
    let openedAt = Infinity;
    const stream = new EventSource("/api/alerts/stream?app=web");
    stream.addEventListener("hello", (m) => {
      openedAt = Math.min(openedAt, JSON.parse((m as MessageEvent).data).now);
    });
    stream.addEventListener("alert", (m) => {
      const a = JSON.parse((m as MessageEvent).data);
      upsertRef.current(a, a.at >= openedAt);
    });
    fetch("/api/alerts", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => d?.alerts?.forEach((a: WardEvent & Record<string, unknown>) => upsertRef.current(a, false)))
      .catch(() => undefined);
    return () => stream.close();
  }, [inConsole]);

  // The simulation: a new event every 50 to 100 seconds while someone is in the console,
  // never more than three waiting at once.
  const simulateRef = useRef(simulate);
  simulateRef.current = simulate;
  useEffect(() => {
    if (!simulation || !inConsole) return;
    let t = 0;
    const plan = () => {
      t = window.setTimeout(() => {
        const open = eventsRef.current.filter((e) => e.status === "open").length;
        if (open < 3 && document.visibilityState === "visible") simulateRef.current({ background: true });
        plan();
      }, 50_000 + Math.random() * 50_000);
    };
    plan();
    return () => window.clearTimeout(t);
  }, [simulation, inConsole]);

  const value = useMemo<WardCtx>(
    () => ({
      ...roster,
      events,
      live,
      wardId,
      setWardId,
      privacy,
      setPrivacy,
      simulation,
      setSimulation,
      acknowledge,
      resolve,
      markFalse,
      simulate,
      turned,
      watchOf,
      setWatch,
      audit,
    }),
    [roster, events, live, wardId, setWardId, privacy, setPrivacy, simulation, setSimulation, acknowledge, resolve, markFalse, simulate, turned, watchOf, setWatch, audit],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useWard() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useWard must be used inside WardProvider");
  return c;
}

/** Events still waiting for someone: open first, newest first. */
export function activeEvents(events: WardEvent[]) {
  return events
    .filter((e) => e.status === "open" || e.status === "acknowledged")
    .sort((a, b) => Number(b.status === "open") - Number(a.status === "open") || b.at - a.at);
}

/** An open event nobody has answered in two minutes goes to the charge nurse. */
export const escalated = (e: WardEvent, now: number) => e.status === "open" && now - e.at > 2 * MIN;
