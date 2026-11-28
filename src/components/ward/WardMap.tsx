import React, { useMemo, useRef, useState } from "react";
import { detectionOf } from "@/data/detections";
import {
  BEDS,
  CAMERAS,
  ROOMS,
  patientOf,
  turnDueIn,
  type Patient,
  type Room,
  type WardEvent,
} from "@/data/ward";
import { activeEvents } from "@/contexts/WardContext";
import { useLang, type Tx } from "@/i18n";

/**
 * A ward's floor plan as an interactive SVG: the rooms either side of the corridor, every
 * bed with its patient's initials, every camera with the cone it sees, and the state of
 * each room drawn on it. A room with an event waiting turns red and pulses, one a nurse
 * is on the way to turns amber, a turn that is due rings it amber, and a camera that is
 * down hatches it, because nobody is watching that room.
 *
 * Hover or focus a room for its patients; click or press Enter to choose it.
 */

export type RoomTone = "alert" | "warn" | "ack" | "due" | "off" | "empty" | "ok";

type LiveMap = Record<string, { state: string; lastTurnAt: number | null; lastVisitAt: number }>;

const SIZE: Record<string, [number, number]> = { "3b": [1000, 560], "2a": [1000, 300] };

/** Spaces on the plan without a camera, drawn for orientation only. */
const FIXED: Record<string, { x: number; y: number; w: number; h: number; label: Tx; dark?: boolean }[]> = {
  "3b": [
    { x: 40, y: 40, w: 110, h: 190, label: { en: "Nurses' station", az: "Tibb bacısı · postu" }, dark: true },
    { x: 40, y: 330, w: 110, h: 190, label: { en: "Sluice · store", az: "Sanitar · anbar" } },
  ],
  "2a": [
    { x: 40, y: 30, w: 110, h: 170, label: { en: "Nurses' station", az: "Tibb bacısı · postu" }, dark: true },
    { x: 740, y: 30, w: 200, h: 170, label: { en: "Plaster room", az: "Gips otağı" } },
  ],
};

function minutesLate(p: Patient, live: LiveMap, now: number) {
  const t = live[p.id]?.lastTurnAt;
  if (!p.turnEvery || t == null) return turnDueIn(p);
  return p.turnEvery - (now - t) / 60_000;
}

export function roomTone(room: Room, events: WardEvent[], live: LiveMap, now: number): RoomTone {
  const active = activeEvents(events).filter((e) => e.roomId === room.id);
  const open = active.filter((e) => e.status === "open");
  if (open.some((e) => detectionOf(e.kind)?.severity !== "routine")) return "alert";
  if (open.length) return "warn";
  if (active.length) return "ack";
  const cam = CAMERAS.find((c) => c.id === room.cameraId);
  if (cam?.status === "offline") return "off";
  const beds = BEDS.filter((b) => b.roomId === room.id);
  const patients = beds.map((b) => patientOf(b.patientId)).filter(Boolean) as Patient[];
  if (room.kind !== "corridor" && !patients.length) return "empty";
  if (patients.some((p) => (minutesLate(p, live, now) ?? 99) <= 15)) return "due";
  return "ok";
}

export const TONE_SAY: Record<RoomTone, Tx> = {
  alert: { en: "Needs someone", az: "Kömək lazımdır" },
  warn: { en: "Reminder", az: "Xatırlatma" },
  ack: { en: "Nurse on the way", az: "Tibb bacısı yoldadır" },
  due: { en: "Turn due soon", az: "Çevirmə vaxtıdır" },
  off: { en: "Camera down", az: "Kamera sönüb" },
  empty: { en: "Empty", az: "Boşdur" },
  ok: { en: "All quiet", az: "Sakitdir" },
};

export default function WardMap({
  wardId,
  events,
  live,
  now,
  selected,
  onSelect,
  compact = false,
  className = "",
}: {
  wardId: string;
  events: WardEvent[];
  live: LiveMap;
  now: number;
  selected?: string | null;
  onSelect?: (roomId: string) => void;
  compact?: boolean;
  className?: string;
}) {
  const { t, tx } = useLang();
  const [w, h] = SIZE[wardId] ?? SIZE["3b"];
  const rooms = ROOMS.filter((r) => r.wardId === wardId);
  const wrap = useRef<HTMLDivElement>(null);
  const [tip, setTip] = useState<{ room: Room; x: number; y: number } | null>(null);
  const tones = useMemo(() => Object.fromEntries(rooms.map((r) => [r.id, roomTone(r, events, live, now)])), [rooms, events, live, now]);

  const corridor = rooms.filter((r) => r.kind === "corridor");
  const corridorBand = corridor.length
    ? {
        x: Math.min(...corridor.map((r) => r.plan.x)) - 20,
        y: corridor[0].plan.y,
        w: Math.max(...corridor.map((r) => r.plan.x + r.plan.w)) - Math.min(...corridor.map((r) => r.plan.x)) + 20,
        h: corridor[0].plan.h,
      }
    : null;

  const showTip = (room: Room, e: React.MouseEvent | React.FocusEvent) => {
    const box = wrap.current?.getBoundingClientRect();
    if (!box) return;
    if ("clientX" in e) setTip({ room, x: e.clientX - box.left, y: e.clientY - box.top });
    else {
      const t = (e.target as Element).getBoundingClientRect();
      setTip({ room, x: t.left - box.left + t.width / 2, y: t.top - box.top + 12 });
    }
  };

  return (
    <div className={"wm" + (compact ? " wm--compact" : "") + " " + className} ref={wrap} onMouseLeave={() => setTip(null)}>
      <svg viewBox={`0 0 ${w} ${h}`} className="wm__svg" role="group" aria-label={t("Ward plan", "Şöbə planı")}>
        <defs>
          <pattern id={`wm-hatch-${wardId}`} width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <rect width="10" height="10" fill="#f0f5fd" />
            <line x1="0" y1="0" x2="0" y2="10" stroke="rgba(15, 31, 61,.14)" strokeWidth="4" />
          </pattern>
        </defs>

        <rect x="10" y="10" width={w - 20} height={h - 20} rx="22" className="wm__floor" />

        {corridorBand ? (
          <g>
            <rect x={corridorBand.x} y={corridorBand.y} width={corridorBand.w} height={corridorBand.h} rx="10" className="wm__corridor" />
            <line
              x1={corridorBand.x + 20}
              x2={corridorBand.x + corridorBand.w - 20}
              y1={corridorBand.y + corridorBand.h / 2}
              y2={corridorBand.y + corridorBand.h / 2}
              className="wm__dash"
            />
            <text x={corridorBand.x + corridorBand.w / 2} y={corridorBand.y + corridorBand.h / 2 - 10} className="wm__corridor-label">
              {t("Corridor", "Dəhliz")}
            </text>
            <g transform={`translate(${corridorBand.x - 4} ${corridorBand.y + corridorBand.h / 2})`} className="wm__exit">
              <path d="M10 -14 L-8 0 L10 14" />
              <text x="16" y="28">
                {t("Exit", "Çıxış")}
              </text>
            </g>
          </g>
        ) : null}

        {(FIXED[wardId] ?? []).map((f) => (
          <g key={f.label.en}>
            <rect x={f.x} y={f.y} width={f.w} height={f.h} rx="12" className={f.dark ? "wm__fixed wm__fixed--dark" : "wm__fixed"} />
            <text x={f.x + f.w / 2} y={f.y + f.h / 2} className={f.dark ? "wm__fixed-label wm__fixed-label--dark" : "wm__fixed-label"}>
              {tx(f.label).split(" · ").map((part, i, all) => (
                <tspan key={part} x={f.x + f.w / 2} dy={i === 0 ? (all.length - 1) * -8 : 16}>
                  {part}
                </tspan>
              ))}
            </text>
          </g>
        ))}

        {rooms
          .filter((r) => r.kind !== "corridor")
          .map((r) => {
            const tone = tones[r.id];
            const beds = BEDS.filter((b) => b.roomId === r.id);
            const { x, y, w: rw, h: rh } = r.plan;
            const bedW = Math.min(52, (rw - 28 - (beds.length - 1) * 10) / Math.max(1, beds.length));
            const bedH = Math.min(82, rh - 82);
            const startX = x + (rw - (beds.length * bedW + (beds.length - 1) * 10)) / 2;
            const cam = CAMERAS.find((c) => c.id === r.cameraId);
            const active = activeEvents(events).filter((e) => e.roomId === r.id);
            const hotPatients = new Set(active.map((e) => e.patientId));
            return (
              <g
                key={r.id}
                className={`wm__room wm__room--${tone}` + (selected === r.id ? " is-selected" : "") + (onSelect ? " is-clickable" : "")}
                tabIndex={onSelect ? 0 : -1}
                role={onSelect ? "button" : undefined}
                aria-label={`${tx(r.name)}: ${tx(TONE_SAY[tone])}`}
                onClick={() => onSelect?.(r.id)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onSelect?.(r.id);
                  }
                }}
                onMouseMove={(e) => showTip(r, e)}
                onFocus={(e) => showTip(r, e)}
                onBlur={() => setTip(null)}
              >
                <rect
                  x={x}
                  y={y}
                  width={rw}
                  height={rh}
                  rx="14"
                  className="wm__box"
                  fill={tone === "off" ? `url(#wm-hatch-${wardId})` : undefined}
                />
                {tone === "alert" || tone === "warn" ? (
                  <rect x={x} y={y} width={rw} height={rh} rx="14" className="wm__pulse" />
                ) : null}
                <text x={x + 14} y={y + 24} className="wm__name">
                  {tx(r.name)}
                </text>
                {!compact ? (
                  <text x={x + 14} y={y + 42} className="wm__sub">
                    {tx(TONE_SAY[tone])}
                  </text>
                ) : null}

                {beds.map((b, i) => {
                  const p = patientOf(b.patientId);
                  const bx = startX + i * (bedW + 10);
                  const by = y + rh - bedH - 16;
                  const hot = p && hotPatients.has(p.id);
                  return (
                    <g key={b.id} className={"wm__bed" + (hot ? " is-hot" : "") + (!p ? " is-empty" : "")}>
                      <rect x={bx} y={by} width={bedW} height={bedH} rx="8" />
                      <rect x={bx + 6} y={by + 6} width={bedW - 12} height={12} rx="4" className="wm__pillow" />
                      {p ? (
                        <>
                          <text x={bx + bedW / 2} y={by + bedH / 2 + 12} className="wm__initials">
                            {p.name
                              .replace(/\./g, "")
                              .split(/\s+/)
                              .map((s) => s[0])
                              .join("")}
                          </text>
                          <circle cx={bx + bedW - 8} cy={by + bedH - 8} r="4" className={`wm__risk wm__risk--${p.risk}`} />
                        </>
                      ) : (
                        <text x={bx + bedW / 2} y={by + bedH / 2 + 12} className="wm__initials wm__initials--empty">
                          —
                        </text>
                      )}
                    </g>
                  );
                })}

                {cam ? (
                  <g className={"wm__cam" + (cam.status !== "online" ? ` is-${cam.status}` : "")} transform={`translate(${x + rw - 20} ${y + 20})`}>
                    <path d="M0 0 L-46 58 L-6 66 Z" className="wm__cone" />
                    <circle r="7" />
                    {cam.status === "offline" ? <line x1="-6" y1="-6" x2="6" y2="6" className="wm__camx" /> : null}
                  </g>
                ) : null}
              </g>
            );
          })}

        {rooms
          .filter((r) => r.kind === "corridor")
          .map((r) => {
            const cam = CAMERAS.find((c) => c.id === r.cameraId);
            const tone = tones[r.id];
            const cx = r.plan.x + r.plan.w - 24;
            const cy = r.plan.y + 18;
            return (
              <g
                key={r.id}
                className={`wm__ccam wm__room--${tone}` + (onSelect ? " is-clickable" : "") + (selected === r.id ? " is-selected" : "")}
                tabIndex={onSelect ? 0 : -1}
                role={onSelect ? "button" : undefined}
                aria-label={`${tx(r.name)}: ${tx(TONE_SAY[tone])}`}
                onClick={() => onSelect?.(r.id)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onSelect?.(r.id);
                  }
                }}
                onMouseMove={(e) => showTip(r, e)}
                onFocus={(e) => showTip(r, e)}
                onBlur={() => setTip(null)}
              >
                <rect x={r.plan.x} y={r.plan.y} width={r.plan.w} height={r.plan.h} rx="10" className="wm__cband" />
                <g className={"wm__cam" + (cam && cam.status !== "online" ? ` is-${cam.status}` : "")} transform={`translate(${cx} ${cy})`}>
                  <path d="M0 0 L-70 34 L-70 -2 Z" className="wm__cone" />
                  <circle r="7" />
                  {cam?.status === "offline" ? <line x1="-6" y1="-6" x2="6" y2="6" className="wm__camx" /> : null}
                </g>
              </g>
            );
          })}
      </svg>

      {tip ? <RoomTip room={tip.room} tone={tones[tip.room.id]} x={tip.x} y={tip.y} events={events} /> : null}
    </div>
  );
}

function RoomTip({ room, tone, x, y, events }: { room: Room; tone: RoomTone; x: number; y: number; events: WardEvent[] }) {
  const { t, tx } = useLang();
  const beds = BEDS.filter((b) => b.roomId === room.id);
  const active = activeEvents(events).filter((e) => e.roomId === room.id);
  const cam = CAMERAS.find((c) => c.id === room.cameraId);
  return (
    <div className="wm__tip" style={{ left: x, top: y }} role="tooltip">
      <b>{tx(room.name)}</b>
      <span className={`wm__tip-tone wm__tip-tone--${tone}`}>{tx(TONE_SAY[tone])}</span>
      {active.map((e) => {
        const d = detectionOf(e.kind);
        const p = patientOf(e.patientId);
        return (
          <span key={e.id} className="wm__tip-row wm__tip-row--hot">
            {d ? tx(d.title) : ""}
            {p ? ` · ${p.name}` : ""}
          </span>
        );
      })}
      {beds.map((b) => {
        const p = patientOf(b.patientId);
        return (
          <span key={b.id} className="wm__tip-row">
            {tx(b.label)}: {p ? `${p.name}, ${p.age}` : t("empty", "boş")}
          </span>
        );
      })}
      {cam ? (
        <span className="wm__tip-cam">
          {cam.status === "online" ? t("Camera online", "Kamera işləyir") : cam.status === "lagging" ? t(`Camera slow, ${cam.fps} fps`, `Kamera yavaşdır, ${cam.fps} kadr/san`) : t("Camera down", "Kamera sönüb")}
        </span>
      ) : null}
    </div>
  );
}
