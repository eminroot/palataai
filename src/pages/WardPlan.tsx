import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Cctv, Map as MapIcon, MousePointerClick } from "lucide-react";
import { activeEvents, useWard } from "@/contexts/WardContext";
import { Empty, Page, PageHead, Panel, Rise, Seg } from "@/components/console/kit";
import WardMap, { TONE_SAY, roomTone } from "@/components/ward/WardMap";
import CameraFeed from "@/components/cctv/CameraFeed";
import EventRow from "@/components/palata/EventRow";
import { Initials, RiskPill, StatePill } from "@/components/palata/bits";
import { BEDS, WARDS, cameraOf, patientOf, roomOf, wardOf } from "@/data/ward";
import { useNow } from "@/hooks/useNow";
import { useLang } from "@/i18n";

/** The ward's floor plan, full size, with the chosen room beside it. */
export default function WardPlan() {
  const { events, live, wardId, setWardId } = useWard();
  const { t, tx } = useLang();
  const now = useNow(5000);
  const [selected, setSelected] = useState<string | null>(null);
  const ward = wardOf(wardId)!;

  // A room with an event waiting is chosen first, so the panel opens on what matters.
  useEffect(() => {
    const hot = activeEvents(events).find((e) => roomOf(e.roomId)?.wardId === wardId);
    setSelected((s) => (s && roomOf(s)?.wardId === wardId ? s : hot?.roomId ?? null));
  }, [wardId, events]);

  const room = roomOf(selected);
  const cam = room ? cameraOf(room.cameraId) : undefined;
  const beds = room ? BEDS.filter((b) => b.roomId === room.id) : [];
  const roomEvents = room ? activeEvents(events).filter((e) => e.roomId === room.id) : [];

  return (
    <Page>
      <PageHead
        title={t("Ward plan", "Şöbə planı")}
        actions={
          <Seg<string>
            id="ward-pick"
            value={wardId}
            onChange={(id) => {
              setWardId(id);
              setSelected(null);
            }}
            options={WARDS.map((w) => ({ value: w.id, label: tx(w.name) }))}
          />
        }
      />

      <div className="vg-planlayout">
        <Rise>
          <Panel className="vg-planpanel" title={`${tx(ward.specialty)} · ${t(`floor ${ward.floor}`, `${ward.floor}-cü mərtəbə`)}`} icon={MapIcon}>
            <WardMap wardId={wardId} events={events} live={live} now={now} selected={selected} onSelect={setSelected} />
            <div className="wm-legend">
              <span>
                <i className="is-alert" />
                {t("Needs someone", "Kömək lazımdır")}
              </span>
              <span>
                <i className="is-ack" />
                {t("Nurse on the way", "Tibb bacısı yoldadır")}
              </span>
              <span>
                <i className="is-due" />
                {t("Turn due", "Çevirmə vaxtı")}
              </span>
              <span>
                <i className="is-off" />
                {t("Camera down", "Kamera sönüb")}
              </span>
              <span>
                <i className="is-empty" />
                {t("Empty", "Boş")}
              </span>
            </div>
          </Panel>
        </Rise>

        <Rise delay={0.05}>
          {room ? (
            <Panel
              title={tx(room.name)}
              icon={Cctv}
              action={cam ? <Link to={`/live/${cam.id}`} className="link-btn">{t("Camera", "Kamera")}</Link> : null}
            >
              <p className="wm-state">{tx(TONE_SAY[roomTone(room, events, live, now)])}</p>
              {cam ? <CameraFeed camera={cam} to={`/live/${cam.id}`} /> : null}
              {roomEvents.length ? (
                <div className="vg-evlist" style={{ marginTop: 10 }}>
                  {roomEvents.map((e) => (
                    <EventRow key={e.id} event={e} />
                  ))}
                </div>
              ) : null}
              {beds.length ? (
                <ul className="vg-plist" style={{ marginTop: 10 }}>
                  {beds.map((b) => {
                    const p = patientOf(b.patientId);
                    if (!p) {
                      return (
                        <li key={b.id} className="vg-plist__empty">
                          {tx(b.label)} · {t("empty", "boş")}
                        </li>
                      );
                    }
                    return (
                      <li key={b.id}>
                        <Link to={`/patients/${p.id}`} className="vg-prow">
                          <Initials name={p.name} size={36} tone={p.risk} />
                          <span className="vg-prow__say">
                            <b>
                              {p.name}, {p.age}
                            </b>
                            <em>
                              {tx(b.label)} · {tx(p.reason)}
                            </em>
                          </span>
                          <span className="vg-prow__tags vg-prow__tags--stack">
                            <StatePill state={live[p.id]?.state ?? p.state} />
                            <RiskPill risk={p.risk} />
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              ) : null}
            </Panel>
          ) : (
            <Panel>
              <Empty icon={MousePointerClick} title={t("Choose a room", "Palata seçin")} />
            </Panel>
          )}
        </Rise>
      </div>
    </Page>
  );
}
