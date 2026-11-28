import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AppState } from "react-native";
import type { Text, Tx } from "./i18n";

/**
 * The ward server's API, as the phone uses it. The shapes mirror server/roster.ts and
 * server/alerts.ts in the console's repository.
 */
export type Severity = "urgent" | "high" | "routine";
export type Status = "open" | "acknowledged" | "resolved" | "false";
export type Risk = "unassessed" | "high" | "medium" | "low";

export interface Ward { id: string; name: Tx; specialty: Tx; floor: number; charge: string; nurses: string[] }
export interface Room { id: string; wardId: string; name: Tx; short: string; kind: string; cameraId: string }
export interface Bed { id: string; roomId: string; label: Tx; patientId: string | null }
export interface Camera {
  id: string; name: Tx; wardId: string; roomId: string; feed: string; video: string | null;
  status: "online" | "lagging" | "offline"; fps: number; lastFrameSec: number | null;
}
export interface Patient {
  id: string; name: string; age: number; sex: "F" | "M" | null; photo: string | null;
  wardId: string; roomId: string; bedId: string; nurse: string; risk: Risk; morse: number | null;
  reason: Tx; mobility: Tx; walking: Tx | null; cognition: Tx | null; procedure: Text | null;
  head: { label: Tx; notes: Text } | null; drugs: Text | null; allergies: Text | null;
  lines: Tx[]; notes: Tx[]; admittedDaysAgo: number;
}
export interface WardData {
  now: number; wards: Ward[]; rooms: Room[]; beds: Bed[]; cameras: Camera[]; patients: Patient[];
  outcomes: Record<string, Tx[]>;
}
export interface Alert {
  id: string; kind: string; wardId: string; roomId: string; cameraId: string; bedId: string | null;
  patientId: string | null; at: number; status: Status; confidence: number;
  ackAt?: number; ackBy?: string; resolvedAt?: number; outcome?: Text; simulated?: boolean;
  summary: { title: Tx; label: Tx; severity: Severity; room: Tx; bed: Tx | null; ward: Tx; patient: string | null };
}

export const isActive = (a: Alert) => a.status === "open" || a.status === "acknowledged";

/** A path on the ward server ("/video/3b-06.mp4") as a URL the phone can load. Admission photos are already data URLs. */
export const media = (server: string, p: string | null | undefined) => (!p ? "" : /^(data:|https?:)/.test(p) ? p : server + p);

async function json<T>(url: string, init?: RequestInit): Promise<T> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 8000);
  try {
    const res = await fetch(url, { ...init, signal: ctrl.signal });
    if (!res.ok) throw new Error(String(res.status));
    return (await res.json()) as T;
  } finally {
    clearTimeout(timer);
  }
}

export const fetchWard = (server: string) => json<WardData>(`${server}/api/ward`);

const post = (url: string, body: unknown) =>
  json<Alert>(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

export const acknowledge = (server: string, id: string, by: string) => post(`${server}/api/alerts/${id}/ack`, { by });
export const closeAlert = (server: string, id: string, by: string, outcome: Text, falseAlarm = false) =>
  post(`${server}/api/alerts/${id}/resolve`, { by, outcome, falseAlarm });

/** Runs `f` when the app comes back to the foreground. */
function useOnResume(f: () => void) {
  const ref = useRef(f);
  ref.current = f;
  useEffect(() => {
    const sub = AppState.addEventListener("change", (s) => s === "active" && ref.current());
    return () => sub.remove();
  }, []);
}

/** Ward data: patients, rooms, beds and cameras. Fetched on start, every minute, and when the app comes back. */
export function useWardData(server: string) {
  const [data, setData] = useState<WardData | null>(null);
  const load = useCallback(() => {
    fetchWard(server).then(setData).catch(() => undefined);
  }, [server]);
  useEffect(() => {
    load();
    const timer = setInterval(load, 60_000);
    return () => clearInterval(timer);
  }, [load]);
  useOnResume(load);
  return data;
}

export type Link = "connecting" | "live" | "down";

/**
 * The ward's alerts, asked for every two seconds. On the hospital Wi-Fi that is quick and
 * simple, and needs nothing that Expo Go lacks. `onNew` hears only alerts that appear after
 * the first answer, so an old fall does not ring again when the app is reopened.
 */
export function useAlerts(server: string, onNew: (a: Alert) => void) {
  const [alerts, setAlerts] = useState<Record<string, Alert>>({});
  const [link, setLink] = useState<Link>("connecting");
  const [offset, setOffset] = useState(0);
  const known = useRef<Set<string> | null>(null);
  const failures = useRef(0);
  const onNewRef = useRef(onNew);
  onNewRef.current = onNew;

  const poll = useCallback(async () => {
    try {
      // Every ward: for the demonstration, any nurse's phone hears every alert.
      const d = await json<{ now: number; alerts: Alert[] }>(`${server}/api/alerts`);
      failures.current = 0;
      setLink("live");
      setOffset(d.now - Date.now());
      setAlerts(Object.fromEntries(d.alerts.map((a) => [a.id, a])));
      const first = !known.current;
      known.current ??= new Set();
      for (const a of d.alerts) {
        if (known.current.has(a.id)) continue;
        known.current.add(a.id);
        if (!first && a.status === "open") onNewRef.current(a);
      }
    } catch {
      failures.current += 1;
      if (failures.current >= 2) setLink("down");
    }
  }, [server]);

  useEffect(() => {
    void poll();
    const timer = setInterval(() => void poll(), 2000);
    return () => clearInterval(timer);
  }, [poll]);
  useOnResume(() => void poll());

  const merge = useCallback((a: Alert) => setAlerts((m) => ({ ...m, [a.id]: a })), []);
  const list = useMemo(() => Object.values(alerts).sort((a, b) => b.at - a.at), [alerts]);
  return { alerts: list, link, merge, offset };
}

/* ---------- time ---------- */

/** 0:42, 12:05, 1:02:10 since a moment. */
export function stopwatch(since: number, now: number) {
  const s = Math.max(0, Math.floor((now - since) / 1000));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = String(s % 60).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${sec}` : `${m}:${sec}`;
}

export const clock = (at: number) => {
  const d = new Date(at);
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
};

export function useNow(every = 1000) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), every);
    return () => clearInterval(t);
  }, [every]);
  return now;
}
