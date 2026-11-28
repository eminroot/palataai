import React from "react";
import { BellRing, Cctv, Footprints, Hospital, PackageOpen, Plus, VideoOff } from "lucide-react";
import { useWard, activeEvents } from "@/contexts/WardContext";
import { useLang } from "@/i18n";
import { stateTone } from "@/components/palata/bits";
import { Avatar } from "@/components/ward/people";
import { type Room, type WardEvent, type Patient, cameraOf, wardOf } from "@/data/ward";

/**
 * The ward as it is laid out on the floor: the rooms where they really are on either side of
 * the corridor, each one showing its own camera picture and the faces of the patients in its
 * beds. A room that needs someone is ringed red; a nurse on the way, amber. The nurses'
 * station sits at the end where it is on the ward.
 *
 * Positions come from each room's `plan` box (3B is drawn 1000 x 560, 2A 1000 x 300).
 */

type Live = Record<string, { lastTurnAt: number | null; state?: Patient["state"] }>;
export const TONE_SAY = {
  alert: { en: "Needs assistance", az: "Kömək lazımdır" },
  ack: { en: "Nurse on the way", az: "Tibb bacısı yoldadır" },
  due: { en: "Turn due", az: "Çevirmə vaxtı" },
  off: { en: "Camera offline", az: "Kamera sönüb" },
  unlinked: { en: "No camera assigned", az: "Kamera təyin edilməyib" },
  empty: { en: "Vacant", az: "Boşdur" },
  ok: { en: "All quiet", az: "Sakitdir" },
};
export type Tone = keyof typeof TONE_SAY;

export function roomTone(room: Room, events: WardEvent[], live: Live, now: number, patients: Patient[]): Tone {
  const active = activeEvents(events).filter((e) => e.roomId === room.id);
  if (active.some((e) => e.status === "open")) return "alert";
  if (active.length) return "ack";
  if (!room.cameraId) return "unlinked";
  if (cameraOf(room.cameraId)?.status === "offline") return "off";
  const here = patients.filter((p) => p.roomId === room.id);
  if (here.some((p) => p.turnEvery && live[p.id]?.lastTurnAt && now - live[p.id].lastTurnAt! >= (p.turnEvery - 15) * 60000)) return "due";
  if (!here.length && room.kind !== "corridor") return "empty";
  return "ok";
}

const SIZE: Record<string, [number, number]> = { "3b": [1000, 560], "2a": [1000, 300] };
/** Where the station and the store room are, in the same units as the rooms. */
const FIXED: Record<string, { kind: "station" | "utility"; x: number; y: number; w: number; h: number }[]> = {
  "3b": [
    { kind: "station", x: 30, y: 40, w: 120, h: 190 },
    { kind: "utility", x: 30, y: 330, w: 120, h: 190 },
  ],
  "2a": [{ kind: "station", x: 30, y: 30, w: 120, h: 170 }],
};

const box = (p: { x: number; y: number; w: number; h: number }, [W, H]: [number, number]): React.CSSProperties => ({
  left: `${(p.x / W) * 100}%`,
  top: `${(p.y / H) * 100}%`,
  width: `${(p.w / W) * 100}%`,
  height: `${(p.h / H) * 100}%`,
});

export default function WardMap({
  wardId,
  events,
  live,
  now,
  selected,
  onSelect,
  compact = false,
}: {
  wardId: string;
  events: WardEvent[];
  live: Live;
  now: number;
  selected?: string | null;
  onSelect?: (id: string) => void;
  compact?: boolean;
}) {
  const { t, tx } = useLang();
  const { rooms, bedsIn, patients, patientOf } = useWard();
  const size = SIZE[wardId] ?? [1000, 560];
  const ward = wardOf(wardId);
  const onPlan = rooms.filter((r) => r.wardId === wardId && r.plan.w);
  const press = (room: Room) =>
    onSelect
      ? { onClick: () => onSelect(room.id), "aria-pressed": selected === room.id }
      : { tabIndex: -1 };
  const Tag = onSelect ? "button" : "div";

  return (
    <div className={"wplan" + (compact ? " wplan--compact" : "")} style={{ aspectRatio: `${size[0]} / ${size[1]}` }} role="group" aria-label={t("Ward floor plan", "Şöbənin mərtəbə planı")}>
      {(FIXED[wardId] ?? []).map((f) => (
        <div key={f.kind} className={"wplan-fixed wplan-fixed--" + f.kind} style={box(f, size)}>
          {f.kind === "station" ? <Hospital aria-hidden="true" /> : <PackageOpen aria-hidden="true" />}
          {!compact && (
            <span>
              {f.kind === "station" ? t("Nurses’ station", "Tibb bacısı postu") : t("Store room", "Anbar")}
              {f.kind === "station" && ward ? <em>{t(`${ward.nurses.length} on shift`, `Növbədə ${ward.nurses.length} nəfər`)}</em> : null}
            </span>
          )}
        </div>
      ))}

      {onPlan
        .filter((r) => r.kind === "corridor")
        .map((r) => {
          const tone = roomTone(r, events, live, now, patients);
          const cam = cameraOf(r.cameraId);
          return (
            <Tag key={r.id} className={"wplan-corridor tone-" + tone + (selected === r.id ? " is-selected" : "")} style={box(r.plan, size)} {...press(r)} aria-label={tx(r.name)}>
              <Footprints aria-hidden="true" />
              {!compact && <span>{tx(r.name)}</span>}
              {cam ? <i className={"wplan-cam" + (cam.status === "offline" ? " is-off" : "")} aria-hidden="true" /> : null}
            </Tag>
          );
        })}

      {onPlan
        .filter((r) => r.kind !== "corridor")
        .map((r) => {
          const tone = roomTone(r, events, live, now, patients);
          const cam = cameraOf(r.cameraId);
          const beds = bedsIn(r.id);
          const alert = activeEvents(events).find((e) => e.roomId === r.id);
          const say = [tx(r.name), tx(TONE_SAY[tone]), ...beds.map((b) => patientOf(b.patientId)?.name ?? t("vacant bed", "boş çarpayı"))].join(" · ");
          return (
            <Tag key={r.id} className={"wplan-room tone-" + tone + (selected === r.id ? " is-selected" : "") + (!compact && (tone === "alert" || tone === "ack" || tone === "due") ? " has-flag" : "")} style={box(r.plan, size)} {...press(r)} aria-label={say} title={say}>
              {cam && cam.status !== "offline" ? <img className="wplan-room__img" src={cam.feed} alt="" loading="lazy" draggable={false} /> : <span className="wplan-room__img wplan-room__img--none" />}
              <span className="wplan-room__shade" aria-hidden="true" />
              <span className="wplan-room__top">
                <span className="wplan-room__no">{compact ? r.short : tx(r.name)}</span>
                {cam?.status === "offline" ? (
                  <span className="wplan-room__flag wplan-room__flag--off">
                    <VideoOff aria-hidden="true" />
                  </span>
                ) : tone === "alert" || tone === "ack" || tone === "due" ? (
                  <span className={"wplan-room__flag wplan-room__flag--" + tone}>
                    <BellRing aria-hidden="true" />
                    {!compact && <span>{tx(TONE_SAY[tone])}</span>}
                  </span>
                ) : !compact && cam ? (
                  <span className="wplan-room__live" aria-hidden="true">
                    <Cctv />
                  </span>
                ) : null}
              </span>
              <span className="wplan-room__beds">
                {beds.map((b) => {
                  const p = patientOf(b.patientId);
                  if (!p) {
                    return (
                      <span key={b.id} className="wplan-bed wplan-bed--free">
                        <span className="wplan-bed__free" style={{ width: compact ? 22 : 34, height: compact ? 22 : 34 }}>
                          <Plus aria-hidden="true" />
                        </span>
                        {!compact && beds.length < 3 && <em>{t("Free", "Boş")}</em>}
                      </span>
                    );
                  }
                  const hot = alert?.patientId === p.id;
                  return (
                    <span key={b.id} className={"wplan-bed" + (hot ? " is-hot" : "")}>
                      <Avatar name={p.name} photo={p.photo} size={compact ? 22 : 34} dot={compact ? undefined : stateTone(live[p.id]?.state ?? p.state)} />
                      {!compact && beds.length < 3 && <em>{p.name.split(" ")[0]}</em>}
                    </span>
                  );
                })}
              </span>
            </Tag>
          );
        })}
    </div>
  );
}
