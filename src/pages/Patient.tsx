import React, { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, BellRing, Cctv, ClipboardList, HeartPulse, RotateCw, ScanEye, Timer, UserRound, Zap } from "lucide-react";
import { useWard } from "@/contexts/WardContext";
import { Empty, Meter, Page, PageHead, Panel, Rise } from "@/components/console/kit";
import CameraFeed from "@/components/cctv/CameraFeed";
import EventRow from "@/components/palata/EventRow";
import { Pill, RiskPill, StatePill } from "@/components/palata/bits";
import { DETECTIONS, SEVERITY, type DetectionKey } from "@/data/detections";
import { bedOf, cameraForRoom, patientOf, roomOf, wardOf } from "@/data/ward";
import { since, stopwatch, useNow } from "@/hooks/useNow";
import { useLang } from "@/i18n";
import { TurnChip, turnIn } from "./Dashboard";

/**
 * One patient: their room's camera, what they are watched for (switchable here), their
 * risk scores and care notes, the turning clock for those who are turned, and their events.
 */
export default function PatientPage() {
  const { patientId } = useParams();
  const p = patientOf(patientId);
  const { events, live, turned, simulate, watchOf, setWatch } = useWard();
  const { t, tx } = useLang();
  const now = useNow(1000);
  const [kind, setKind] = useState<string>("");

  if (!p) {
    return (
      <Page>
        <Empty icon={UserRound} title={t("No such patient", "Belə xəstə yoxdur")} action={<Link to="/patients" className="btn btn--ghost">{t("All patients", "Bütün xəstələr")}</Link>} />
      </Page>
    );
  }

  const l = live[p.id];
  const room = roomOf(p.roomId);
  const bed = bedOf(p.bedId);
  const cam = cameraForRoom(p.roomId);
  const mine = events.filter((e) => e.patientId === p.id);
  const watch = watchOf(p.id);
  const m = turnIn(p, l?.lastTurnAt, now);
  const turnPct = p.turnEvery && l?.lastTurnAt ? Math.min(100, ((now - l.lastTurnAt) / (p.turnEvery * 60_000)) * 100) : 0;

  const toggle = (k: DetectionKey) => {
    if (k === "fall") return; // always on
    setWatch(p.id, watch.includes(k) ? watch.filter((x) => x !== k) : [...watch, k]);
  };

  return (
    <Page>
      <PageHead
        eyebrow={`${tx(wardOf(p.wardId)?.name)} · ${tx(room?.name)} · ${tx(bed?.label)}`}
        icon={UserRound}
        title={`${p.name}, ${p.age}`}
        actions={
          <>
            <Link to="/patients" className="btn btn--ghost">
              <ArrowLeft />
              {t("Patients", "Xəstələr")}
            </Link>
            {cam ? (
              <Link to={`/live/${cam.id}`} className="btn btn--primary">
                <Cctv />
                {t("Camera", "Kamera")}
              </Link>
            ) : null}
          </>
        }
      />

      <div className="vg-camview">
        <div className="vg-camview__main">
          {cam ? (
            <Rise>
              <CameraFeed camera={cam} size="large" />
              <div className="vg-camview__bar">
                <span className="vg-camview__state">
                  <StatePill state={l?.state ?? p.state} />
                </span>
                <div className="vg-simpick">
                  <select value={kind} onChange={(e) => setKind(e.target.value)} aria-label={t("Event to simulate", "Simulyasiya ediləcək hal")}>
                    <option value="">{t("Simulate…", "Simulyasiya…")}</option>
                    {watch
                      .filter((k) => k !== "rounding")
                      .map((k) => (
                        <option key={k} value={k}>
                          {tx(DETECTIONS.find((d) => d.key === k)?.title)}
                        </option>
                      ))}
                  </select>
                  <button
                    className="btn btn--primary"
                    disabled={!kind}
                    onClick={() => {
                      simulate({ patientId: p.id, kind: kind as DetectionKey });
                      setKind("");
                    }}
                  >
                    <Zap />
                    {t("Raise", "Yarat")}
                  </button>
                </div>
              </div>
            </Rise>
          ) : null}

          <Rise delay={0.06}>
            <Panel title={t("Events", "Hadisələr")} icon={BellRing}>
              {mine.length ? (
                <div className="vg-evlist">
                  {mine.map((e) => (
                    <EventRow key={e.id} event={e} />
                  ))}
                </div>
              ) : (
                <Empty icon={BellRing} title={t("A quiet day", "Sakit gün")} />
              )}
            </Panel>
          </Rise>
        </div>

        <div className="vg-camview__side">
          {p.turnEvery ? (
            <Rise delay={0.03}>
              <Panel title={t("Turning", "Çevirmə")} icon={Timer} action={m != null ? <TurnChip minutes={m} /> : null}>
                <div className="vg-turn">
                  <div className="vg-turn__big tnum">{l?.lastTurnAt ? stopwatch(l.lastTurnAt, now) : "—"}</div>
                  <div className="vg-turn__k">{t(`since the last turn · every ${p.turnEvery / 60} h`, `son çevirmədən bəri · hər ${p.turnEvery / 60} saatdan bir`)}</div>
                  <Meter value={turnPct} color={turnPct >= 100 ? "#d0493f" : turnPct > 85 ? "#e3a008" : "#2fb38e"} />
                  <button className="btn btn--primary" onClick={() => turned(p.id)}>
                    <RotateCw />
                    {t("Turned now", "İndi çevrildi")}
                  </button>
                </div>
              </Panel>
            </Rise>
          ) : null}

          <Rise delay={0.05}>
            <Panel title={t("Watched for", "İzlənir")} icon={ScanEye}>
              <ul className="vg-watch">
                {DETECTIONS.map((d) => {
                  const on = watch.includes(d.key);
                  return (
                    <li key={d.key}>
                      <button className={"vg-watch__row" + (on ? " is-on" : "")} onClick={() => toggle(d.key)} aria-pressed={on} disabled={d.key === "fall"}>
                        <span className={"vg-switch" + (on ? " is-on" : "")} aria-hidden="true">
                          <i />
                        </span>
                        <d.icon aria-hidden="true" />
                        <span className="vg-watch__say">
                          <b>{tx(d.title)}</b>
                          <em>{tx(SEVERITY[d.severity].label)}</em>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </Panel>
          </Rise>

          <Rise delay={0.07}>
            <Panel title={t("Risk and care", "Risk və qulluq")} icon={HeartPulse}>
              <dl className="facts">
                <div>
                  <dt>{t("Diagnosis", "Diaqnoz")}</dt>
                  <dd>{tx(p.reason)}</dd>
                </div>
                <div>
                  <dt>{t("Fall risk", "Yıxılma riski")}</dt>
                  <dd className="facts__pill">
                    <RiskPill risk={p.risk} /> Morse {p.morse}
                  </dd>
                </div>
                <div>
                  <dt>{t("Pressure risk", "Yataq yarası riski")}</dt>
                  <dd className="facts__pill">
                    <Pill tone={p.braden <= 12 ? "red" : p.braden <= 14 ? "amber" : "green"}>
                      {p.braden <= 12 ? t("High", "Yüksək") : p.braden <= 14 ? t("Medium", "Orta") : t("Low", "Aşağı")}
                    </Pill>{" "}
                    Braden {p.braden}
                  </dd>
                </div>
                <div>
                  <dt>{t("Mobility", "Hərəkət")}</dt>
                  <dd>{tx(p.mobility)}</dd>
                </div>
                <div>
                  <dt>{t("Lines", "Kateterlər")}</dt>
                  <dd>{p.lines.length ? p.lines.map((x) => tx(x)).join(", ") : "—"}</dd>
                </div>
                <div>
                  <dt>{t("Nurse", "Tibb bacısı")}</dt>
                  <dd>{p.nurse}</dd>
                </div>
                <div>
                  <dt>{t("Last visit", "Son baxış")}</dt>
                  <dd>{since(l?.lastVisitAt ?? now, now)}</dd>
                </div>
                <div>
                  <dt>{t("Admitted", "Qəbul")}</dt>
                  <dd>{t(`${p.admittedDaysAgo} days ago`, `${p.admittedDaysAgo} gün əvvəl`)}</dd>
                </div>
              </dl>
            </Panel>
          </Rise>

          {p.notes.length ? (
            <Rise delay={0.09}>
              <Panel title={t("Care notes", "Qulluq qeydləri")} icon={ClipboardList}>
                <ul className="vg-notes">
                  {p.notes.map((n) => (
                    <li key={n.en}>{tx(n)}</li>
                  ))}
                </ul>
              </Panel>
            </Rise>
          ) : null}
        </div>
      </div>
    </Page>
  );
}
