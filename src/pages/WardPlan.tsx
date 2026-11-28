import { useState } from "react";
import { Link } from "react-router-dom";
import { BellRing, Cctv, ChevronRight, UserPlus } from "lucide-react";
import { activeEvents, useWard } from "@/contexts/WardContext";
import { Page, PageHead } from "@/components/console/kit";
import WardMap, { roomTone, TONE_SAY, type Tone } from "@/components/ward/WardMap";
import CameraFeed from "@/components/cctv/CameraFeed";
import { Badge, RiskBadge, StateBadge, type PillTone } from "@/components/palata/bits";
import { Avatar, CareChips } from "@/components/ward/people";
import { WARDS, cameraOf, wardOf } from "@/data/ward";
import { detectionOf } from "@/data/detections";
import { stopwatch, useNow } from "@/hooks/useNow";
import { useLang } from "@/i18n";

const TONE_PILL: Record<Tone, PillTone> = { alert: "red", ack: "amber", due: "amber", off: "gray", unlinked: "gray", empty: "gray", ok: "green" };

/**
 * The ward plan: the floor as it is, rooms with their own camera pictures and the faces in
 * their beds, and beside it whichever room is picked: its camera live, who is in it, and
 * anything waiting there.
 */
export default function WardPlan() {
  const { events, live, rooms, bedsIn, patientOf, patients, wardId, setWardId } = useWard();
  const { t, tx } = useLang();
  const now = useNow(1000);
  const [selected, select] = useState("");
  const ward = wardOf(wardId)!;
  const locations = rooms.filter((r) => r.wardId === wardId);
  const firstEvent = activeEvents(events).find((e) => locations.some((r) => r.id === e.roomId));
  const room = locations.find((r) => r.id === selected) ?? locations.find((r) => r.id === firstEvent?.roomId) ?? locations[0];
  const active = activeEvents(events).filter((e) => e.roomId === room.id);
  const cam = cameraOf(room.cameraId);
  const beds = bedsIn(room.id);
  const tone = roomTone(room, events, live, now, patients);
  const offPlan = locations.filter((r) => !r.plan.w);
  const counts = locations
    .filter((r) => r.plan.w && r.kind !== "corridor")
    .reduce<Record<string, number>>((m, r) => {
      const k = roomTone(r, events, live, now, patients);
      m[k] = (m[k] ?? 0) + 1;
      return m;
    }, {});

  return (
    <Page className="wd-page">
      <PageHead
        eyebrow={`${tx(ward.name)} · ${t(`Floor ${ward.floor}`, `${ward.floor}-cü mərtəbə`)}`}
        title={t("Ward plan", "Şöbə planı")}
        sub={t("Tap a room to see its camera and the people in it.", "Kamerasını və içindəkiləri görmək üçün palataya toxunun.")}
        actions={
          <div className="wd-seg" role="group" aria-label={t("Ward", "Şöbə")}>
            {WARDS.map((w) => (
              <button
                key={w.id}
                aria-pressed={w.id === wardId}
                onClick={() => {
                  setWardId(w.id);
                  select("");
                }}
              >
                {tx(w.name)}
              </button>
            ))}
          </div>
        }
      />

      <div className="wd-plan">
        <section className="wd-plan__floor" aria-label={t("Floor plan", "Mərtəbə planı")}>
          <WardMap wardId={wardId} events={events} live={live} now={now} selected={room.id} onSelect={select} />
          <ul className="wd-plan__key">
            {(Object.keys(TONE_SAY) as Tone[])
              .filter((k) => counts[k])
              .map((k) => (
                <li key={k}>
                  <Badge tone={TONE_PILL[k]}>
                    {tx(TONE_SAY[k])} · {counts[k]}
                  </Badge>
                </li>
              ))}
          </ul>
          {offPlan.length > 0 && (
            <div className="wd-plan__off">
              <h3>{t("Rooms not on the plan yet", "Hələ plana salınmayan palatalar")}</h3>
              <ul>
                {offPlan.map((r) => (
                  <li key={r.id}>
                    <button className={r.id === room.id ? "is-on" : undefined} onClick={() => select(r.id)}>
                      {tx(r.name)}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>

        <aside className="wd-plan__room" aria-live="polite">
          <header className="wd-plan__roomhead">
            <div>
              <h2>{tx(room.name)}</h2>
              <p>
                {room.kind === "corridor"
                  ? t("Corridor", "Dəhliz")
                  : beds.length === 1
                    ? t("Single room", "Tək nəfərlik palata")
                    : t(`${beds.length} beds`, `${beds.length} çarpayı`)}
              </p>
            </div>
            <Badge tone={TONE_PILL[tone]} pulse={tone === "alert"}>
              {tx(TONE_SAY[tone])}
            </Badge>
          </header>

          {cam ? (
            <CameraFeed camera={cam} to={"/live/" + cam.id} />
          ) : (
            <p className="wd-note">{t("No camera covers this room yet.", "Bu palatanı hələ heç bir kamera əhatə etmir.")}</p>
          )}

          {active.map((e) => {
            const d = detectionOf(e.kind)!;
            return (
              <Link key={e.id} to={"/alerts?e=" + e.id} className={"wd-alertlink wd-alertlink--wide" + (e.status === "open" ? "" : " is-ack")}>
                <BellRing aria-hidden="true" />
                <span>
                  {tx(d.title)}
                  {e.status === "acknowledged" && e.ackBy ? <em> · {t(`${e.ackBy} on the way`, `${e.ackBy} yoldadır`)}</em> : null}
                </span>
                <time>{stopwatch(e.at, now)}</time>
                <ChevronRight aria-hidden="true" />
              </Link>
            );
          })}

          {room.kind !== "corridor" && (
            <ul className="wd-occupants">
              {beds.map((b) => {
                const p = patientOf(b.patientId);
                return (
                  <li key={b.id}>
                    {p ? (
                      <Link to={"/patients/" + p.id} className="wd-occupant">
                        <Avatar name={p.name} photo={p.photo} size={48} />
                        <span className="wd-occupant__say">
                          <b>{p.name}</b>
                          <em>
                            {tx(b.label)} · {t(`${p.age} y`, `${p.age} yaş`)} · {tx(p.reason)}
                          </em>
                          <span className="wd-occupant__tags">
                            <StateBadge state={live[p.id]?.state ?? p.state} />
                            <RiskBadge risk={p.risk} />
                          </span>
                          <CareChips patient={p} max={3} />
                        </span>
                        <ChevronRight aria-hidden="true" className="wd-occupant__go" />
                      </Link>
                    ) : (
                      <div className="wd-free">
                        <span className="wd-free__slot" aria-hidden="true">
                          <UserPlus />
                        </span>
                        <span>
                          <b>{tx(b.label)}</b>
                          <em>{t("Free", "Boşdur")}</em>
                        </span>
                        <Link to={`/patients/new?room=${encodeURIComponent(room.short)}&bed=${encodeURIComponent(b.id)}`} className="wd-link">
                          {t("Admit here", "Bura qəbul et")}
                        </Link>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}

          {cam && (
            <Link to={"/live/" + cam.id} className="wd-link wd-link--block">
              <Cctv aria-hidden="true" />
              {t("Open this camera full screen", "Bu kameranı tam ekranda aç")}
              <ChevronRight aria-hidden="true" />
            </Link>
          )}
        </aside>
      </div>
    </Page>
  );
}
