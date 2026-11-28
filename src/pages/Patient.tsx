import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, BellRing, Cctv, ClipboardList, RotateCw, ScanEye, Timer, UserRound, Zap } from "lucide-react";
import { useWard } from "@/contexts/WardContext";
import { Empty, Meter, Page, Panel, Rise } from "@/components/console/kit";
import CameraFeed from "@/components/cctv/CameraFeed";
import CareFacts from "@/components/ward/CareFacts";
import EventRow from "@/components/palata/EventRow";
import { Badge, RiskBadge, StateBadge } from "@/components/palata/bits";
import { Avatar, NurseTag } from "@/components/ward/people";
import { DETECTIONS, SEVERITY, type DetectionKey } from "@/data/detections";
import { SEX } from "@/data/admissions";
import { cameraForRoom, wardOf } from "@/data/ward";
import { since, stopwatch, useNow } from "@/hooks/useNow";
import { useLang } from "@/i18n";
import { TurnChip, turnIn } from "./Dashboard";

/**
 * One patient: who they are and what their care plan says, their room's camera, what they
 * are watched for (switchable here), the turning clock for those who are turned, and their events.
 */
export default function PatientPage() {
  const { patientId } = useParams();
  const { events, live, turned, simulate, watchOf, setWatch, patientOf, roomOf, bedOf, loadState } = useWard();
  const p = patientOf(patientId);
  const { t, tx } = useLang();
  const now = useNow(1000);
  const [kind, setKind] = useState<string>("");

  if (!p) {
    return (
      <Page className="wd-page">
        <Empty
          icon={UserRound}
          title={loadState === "loading" ? t("Loading patient…", "Xəstə yüklənir…") : loadState === "unavailable" ? t("Ward record unavailable", "Şöbə qeydi əlçatan deyil") : t("No such patient", "Belə xəstə yoxdur")}
          action={
            <Link to="/patients" className="btn btn--ghost">
              {t("All patients", "Bütün xəstələr")}
            </Link>
          }
        />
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
  const open = mine.find((e) => e.status === "open" || e.status === "acknowledged");

  const toggle = (k: DetectionKey) => {
    if (k === "fall") return; // always on
    setWatch(p.id, watch.includes(k) ? watch.filter((x) => x !== k) : [...watch, k]);
  };

  const scores = [
    p.morse != null ? `Morse ${p.morse}` : null,
    p.braden != null ? `Braden ${p.braden}` : null,
    l?.lastVisitAt ? t(`staff visit ${since(l.lastVisitAt, now)} ago`, `son baxış ${since(l.lastVisitAt, now)} əvvəl`) : null,
    p.admittedAt ? t(`admitted ${new Date(p.admittedAt).toLocaleDateString()}`, `qəbul ${new Date(p.admittedAt).toLocaleDateString()}`) : t(`admitted ${p.admittedDaysAgo} days ago`, `${p.admittedDaysAgo} gün əvvəl qəbul edilib`),
  ].filter(Boolean);

  return (
    <Page className="wd-page wd-chart">
      <Link to="/patients" className="wd-back">
        <ArrowLeft aria-hidden="true" />
        {t("Patients", "Xəstələr")}
      </Link>

      <header className="wd-chart__head">
        <Avatar name={p.name} photo={p.photo} size={104} />
        <div className="wd-chart__who">
          <p className="wd-kicker">
            {tx(wardOf(p.wardId)?.name)} · {tx(room?.name)} · {tx(bed?.label)}
          </p>
          <h1>{p.name}</h1>
          <p className="wd-chart__line">
            {t(`${p.age} years`, `${p.age} yaş`)}
            {p.sex ? ` · ${tx(SEX[p.sex])}` : ""} · {tx(p.reason)}
          </p>
          <div className="wd-chart__tags">
            {open ? (
              <Link to={"/alerts?e=" + open.id} className={"wd-alertlink" + (open.status === "open" ? "" : " is-ack")}>
                <BellRing aria-hidden="true" />
                <span>{tx(DETECTIONS.find((d) => d.key === open.kind)?.title)}</span>
                <time>{stopwatch(open.at, now)}</time>
              </Link>
            ) : (
              <StateBadge state={l?.state ?? p.state} />
            )}
            <RiskBadge risk={p.risk} />
            {m != null ? <TurnChip minutes={m} /> : null}
            {scores.map((s) => (
              <Badge key={s as string} tone="gray">
                {s}
              </Badge>
            ))}
          </div>
        </div>
        <div className="wd-chart__side">
          <NurseTag name={p.nurse} label={t("Assigned nurse", "Məsul tibb bacısı")} />
          {cam ? (
            <Link to={`/live/${cam.id}`} className="btn btn--primary">
              <Cctv />
              {t("Room camera", "Palata kamerası")}
            </Link>
          ) : null}
        </div>
      </header>

      <div className="vg-camview">
        <div className="vg-camview__main">
          {cam ? (
            <Rise>
              <CameraFeed camera={cam} size="large" />
              <div className="vg-camview__bar">
                <span className="vg-camview__state">
                  <StateBadge state={l?.state ?? p.state} />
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
          ) : (
            <p className="wd-note">{t("No camera is assigned to this room.", "Bu palataya kamera təyin edilməyib.")}</p>
          )}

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
          <Rise delay={0.02}>
            <Panel title={t("Care plan", "Qulluq planı")} icon={ClipboardList}>
              <CareFacts patient={p} />
            </Panel>
          </Rise>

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

          {p.notes.length ? (
            <Rise delay={0.05}>
              <Panel title={t("Notes from the team", "Komandanın qeydləri")} icon={ClipboardList}>
                <ul className="vg-notes">
                  {p.notes.map((n) => (
                    <li key={n.en}>{tx(n)}</li>
                  ))}
                </ul>
              </Panel>
            </Rise>
          ) : null}

          {cam && (
            <Rise delay={0.07}>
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
          )}
        </div>
      </div>
    </Page>
  );
}
