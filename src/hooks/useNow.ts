import { useSyncExternalStore } from "react";
import { getLang } from "@/i18n";

/**
 * The current time, re-read every `ms` milliseconds. One timer per interval is shared by
 * every component that asks, so twelve camera clocks tick together and cost one timer.
 */
type Store = {
  now: number;
  timer: number | null;
  subs: Set<() => void>;
  /** Stable per interval: a new function each render would make React resubscribe on
   *  every render, and a resubscribe that restarts the clock renders again, forever. */
  subscribe: (cb: () => void) => () => void;
  get: () => number;
};
const stores = new Map<number, Store>();

function storeFor(ms: number): Store {
  const found = stores.get(ms);
  if (found) return found;
  const s: Store = {
    now: Date.now(),
    timer: null,
    subs: new Set(),
    subscribe: (cb) => {
      s.subs.add(cb);
      if (s.timer === null) {
        s.timer = window.setInterval(() => {
          s.now = Date.now();
          s.subs.forEach((f) => f());
        }, ms);
      }
      return () => {
        s.subs.delete(cb);
        if (!s.subs.size && s.timer !== null) {
          window.clearInterval(s.timer);
          s.timer = null;
        }
      };
    },
    // While nobody listens the clock stands still; the first reader after that gets the
    // time as it is, not as it was when the last listener left.
    get: () => {
      if (s.timer === null && Date.now() - s.now >= ms) s.now = Date.now();
      return s.now;
    },
  };
  stores.set(ms, s);
  return s;
}

export function useNow(ms = 1000): number {
  const s = storeFor(ms);
  return useSyncExternalStore(s.subscribe, s.get, s.get);
}

const AZ_MONTHS = ["yan", "fev", "mar", "apr", "may", "iyn", "iyl", "avq", "sen", "okt", "noy", "dek"];

/** "42 s", "3 min", "1 h 05 min", "2 days"; in Azerbaijani "42 san", "3 dəq", "1 saat 05 dəq", "2 gün". */
export function since(from: number, now = Date.now()): string {
  const az = getLang() === "az";
  const sec = Math.max(0, Math.round((now - from) / 1000));
  if (sec < 60) return az ? `${sec} san` : `${sec} s`;
  const min = Math.floor(sec / 60);
  if (min < 60) return az ? `${min} dəq` : `${min} min`;
  const h = Math.floor(min / 60);
  const mm = String(min % 60).padStart(2, "0");
  if (h < 24) return az ? `${h} saat ${mm} dəq` : `${h} h ${mm} min`;
  const d = Math.floor(h / 24);
  return az ? `${d} gün` : `${d} day${d === 1 ? "" : "s"}`;
}

/** "0:42", "12:05": a running stopwatch. */
export function stopwatch(from: number, now = Date.now()): string {
  const sec = Math.max(0, Math.floor((now - from) / 1000));
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  return h ? `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}` : `${m}:${String(s).padStart(2, "0")}`;
}

/** "38 s", "1 min 12 s": a response time. */
export function seconds(sec: number): string {
  const az = getLang() === "az";
  const s = Math.round(sec);
  if (s < 60) return az ? `${s} san` : `${s} s`;
  const m = Math.floor(s / 60);
  const r = s % 60;
  if (az) return r ? `${m} dəq ${r} san` : `${m} dəq`;
  return r ? `${m} min ${r} s` : `${m} min`;
}

export const clock = (t: number, withSeconds = false) =>
  new Date(t).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", ...(withSeconds ? { second: "2-digit" } : {}) });

/** "12 Nov" or "12 noy". */
export const shortDate = (t: number) => {
  const d = new Date(t);
  return getLang() === "az" ? `${d.getDate()} ${AZ_MONTHS[d.getMonth()]}` : d.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
};

/** Which day an event belongs to, as a nurse would say it. */
export const dayLabel = (t: number) => {
  const az = getLang() === "az";
  const d = new Date(t);
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);
  if (d.toDateString() === today.toDateString()) return az ? "Bu gün" : "Today";
  if (d.toDateString() === yesterday.toDateString()) return az ? "Dünən" : "Yesterday";
  return shortDate(t);
};

export const dayAndTime = (t: number) => `${dayLabel(t)}, ${clock(t)}`;
