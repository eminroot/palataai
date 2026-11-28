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
  simulate: (opts?: { patientId?: string; kind?: DetectionKey }) => WardEvent | null;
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
    },
    [patch, me],
  );

  const resolve = useCallback(
    (id: string, outcome: Tx | string) => {
      const now = Date.now();
      const e = eventsRef.current.find((x) => x.id === id);
      patch(id, (x) => ({ ...x, status: "resolved", ackAt: x.ackAt ?? now, ackBy: x.ackBy ?? me, resolvedAt: now, outcome }));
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

  const simulate = useCallback(
    (opts: { patientId?: string; kind?: DetectionKey } = {}) => {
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
      const ev: WardEvent = {
        id: `sim-${now}-${++counter}`,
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
      const after = STATE_AFTER[kind];
      if (after) setLive((l) => ({ ...l, [p!.id]: { ...l[p!.id], state: after } }));

      const d = detectionOf(kind)!;
      const room = roomOf(p.roomId);
      toast.custom((id) => (
        <button className="ward-toast" onClick={() => {
          toast.dismiss(id);
          navigate(`/alerts?e=${ev.id}`);
        }}>
          <Avatar name={p.name} photo={p.photo} size={44} dot="red" />
          <span className="ward-toast__say">
            <strong>{pick(d.title)} · {pick(room?.name)}</strong>
            <span>{p.name} · {pick(SEVERITY[d.severity].label)}</span>
            <em>{pick(both("Tap to see the room, camera and care plan", "Palatanı, kameranı və qulluq planını görmək üçün toxunun"))}</em>
          </span>
        </button>
      ), { duration: d.severity === "urgent" ? 12000 : 7000 });
      return ev;
    },
    [wardId, navigate, patients, patientOf, roomOf],
  );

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
        if (open < 3 && document.visibilityState === "visible") simulateRef.current();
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
