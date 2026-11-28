import React, { useMemo } from "react";
import { Link } from "react-router-dom";
import { BarChart3, BellRing, Cctv, Map as MapIcon, Timer, UsersRound, Video, Zap } from "lucide-react";
import { activeEvents, useWard } from "@/contexts/WardContext";
import { Empty, MoreLink, Page, PageHead, Panel, Rise, Stat } from "@/components/console/kit";
import CameraFeed from "@/components/cctv/CameraFeed";
import WardMap from "@/components/ward/WardMap";
import EventRow from "@/components/palata/EventRow";
import { Avatar } from "@/components/ward/people";
import { Pill, RiskPill, StatePill } from "@/components/palata/bits";
import { DETECTIONS } from "@/data/detections";
import { CAMERAS, wardFigures, wardOf, type Patient } from "@/data/ward";
import { seconds, useNow } from "@/hooks/useNow";
import { getLang, useLang } from "@/i18n";

/** Minutes until the patient's next turn, from the live record; null if they are not turned. */
export function turnIn(p: Patient, lastTurnAt: number | null | undefined, now: number) {
  if (!p.turnEvery || lastTurnAt == null) return null;
  return Math.round(p.turnEvery - (now - lastTurnAt) / 60_000);
}

/** The next turn as a status badge. */
export function TurnChip({ minutes }: { minutes: number }) {
  const az = getLang() === "az";
  if (minutes <= 0) return <Pill tone="red">{az ? `${-minutes} dəq gecikir` : `${-minutes} min late`}</Pill>;
  if (minutes <= 15) return <Pill tone="amber">{az ? `${minutes} dəq qalıb` : `Turn in ${minutes} min`}</Pill>;
  return <Pill tone="gray">{az ? `${minutes} dəq qalıb` : `Turn in ${minutes} min`}</Pill>;
}

export default function Dashboard() {
  const { events, live, wardId, simulate, roomOf, patients, rooms: locations } = useWard();
  const { t, tx } = useLang();
  const now = useNow(15_000);
  const ward = wardOf(wardId)!;
  const f = wardFigures(events, wardId, patients, locations);
  const rooms = useMemo(() => new Set(patients.filter((p) => p.wardId === wardId).map((p) => p.roomId)), [wardId, patients]);
  const active = activeEvents(events).filter((e) => roomOf(e.roomId)?.wardId === wardId);

  // Cameras with something happening first, then the rest of the ward's rooms.
  const cams = CAMERAS.filter((c) => c.wardId === wardId)
    .map((c) => ({ c, hot: active.some((e) => e.cameraId === c.id), corridor: roomOf(c.roomId)?.kind === "corridor" }))
    .sort((a, b) => Number(b.hot) - Number(a.hot) || Number(a.corridor) - Number(b.corridor))
    .slice(0, 4)
    .map((x) => x.c);

  // Who to keep an eye on: out of bed, turns due, then the highest fall risk.
  const watch = patients.filter((p) => p.wardId === wardId)
    .map((p) => {
      const l = live[p.id];
      const m = turnIn(p, l?.lastTurnAt, now);
      const away = l?.state === "out-of-bed" || l?.state === "away" || l?.state === "sitting";
      const score = (away ? 300 : 0) + (m != null && m <= 20 ? 200 - m : 0) + (p.risk === "high" ? 50 : p.risk === "medium" ? 20 : 0);
      return { p, l, m, score };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 6);

  const day = events.filter((e) => rooms.has(e.roomId) && e.at > now - 24 * 3600_000);
  const byKind = DETECTIONS.map((d) => ({ d, n: day.filter((e) => e.kind === d.key).length })).filter((x) => x.n > 0);
  const maxKind = Math.max(1, ...byKind.map((x) => x.n));

  return (
    <Page>
      <PageHead
        title={`${tx(ward.name)} · ${tx(ward.specialty)}`}
        actions={
          <>
            <button className="btn btn--ghost" onClick={() => simulate()} data-tour="simulate">
              <Zap />
              {t("Simulate an alert", "Xəbərdarlıq simulyasiyası")}
            </button>
            <Link to="/live" className="btn btn--primary">
              <Cctv />
              {t("Live cameras", "Canlı kameralar")}
            </Link>
          </>
        }
      />

      <Rise delay={0.04}>
        <div className="v-statrow">
          <Stat label={t("Waiting", "Gözləyir")} value={f.open} icon={BellRing} lime={f.open > 0} foot={t(`${f.acknowledged} on the way`, `${f.acknowledged} yolda`)} />
          <Stat label={t("Median answer", "Median cavab")} value={seconds(f.median)} icon={Timer} foot={t(`${f.today} alerts in 24 h`, `24 saatda ${f.today} xəbərdarlıq`)} />
          <Stat label={t("Patients", "Xəstələr")} value={f.patients} icon={UsersRound} foot={t(`${f.highRisk} high fall risk`, `${f.highRisk} yüksək risk`)} />
          <Stat label={t("Cameras", "Kameralar")} value={`${f.camerasOnline}/${f.cameras}`} icon={Video} foot={f.camerasOnline === f.cameras ? t("All online", "Hamısı işləyir") : t(`${f.cameras - f.camerasOnline} need IT`, `${f.cameras - f.camerasOnline} İT tələb edir`)} />
        </div>
      </Rise>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-5">
        <Rise delay={0.06} className="xl:col-span-3">
          <Panel title={t("Waiting", "Gözləyənlər")} icon={BellRing} action={<MoreLink to="/alerts">{t("All alerts", "Hamısı")}</MoreLink>} data-tour="waiting">
            {active.length ? (
              <div className="vg-evlist">
                {active.map((e) => (
                  <EventRow key={e.id} event={e} />
                ))}
              </div>
            ) : (
              <Empty
                icon={BellRing}
                title={t("Nothing waiting", "Gözləyən yoxdur")}
                action={
                  <button className="btn btn--ghost" onClick={() => simulate()}>
                    <Zap />
                    {t("Simulate one", "Simulyasiya et")}
                  </button>
                }
              />
            )}
          </Panel>
        </Rise>
        <Rise delay={0.08} className="xl:col-span-2">
          <Panel title={t("Ward plan", "Şöbə planı")} icon={MapIcon} action={<MoreLink to="/ward-map">{t("Open", "Aç")}</MoreLink>}>
            <WardMap wardId={wardId} events={events} live={live} now={now} compact />
          </Panel>
        </Rise>
      </div>

      <Rise delay={0.1}>
        <Panel title={t("Cameras", "Kameralar")} icon={Cctv} action={<MoreLink to="/live">{t(`All ${CAMERAS.filter((c) => c.wardId === wardId).length}`, `Hamısı (${CAMERAS.filter((c) => c.wardId === wardId).length})`)}</MoreLink>}>
          <div className="vg-wall vg-wall--four">
            {cams.map((c) => (
              <CameraFeed key={c.id} camera={c} to={`/live/${c.id}`} />
            ))}
          </div>
        </Panel>
      </Rise>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">
        <Rise delay={0.12} className="lg:col-span-3">
          <Panel title={t("Watch list", "Diqqətdə")} icon={UsersRound} action={<MoreLink to="/patients">{t("All patients", "Bütün xəstələr")}</MoreLink>}>
            <ul className="vg-plist">
              {watch.map(({ p, l, m }) => (
                <li key={p.id}>
                  <Link to={`/patients/${p.id}`} className="vg-prow">
                    <Avatar name={p.name} photo={p.photo} size={38} />
                    <span className="vg-prow__say">
                      <b>
                        {p.name}, {p.age}
                      </b>
                      <em>
                        {tx(roomOf(p.roomId)?.name)} · {tx(p.reason)}
                      </em>
                    </span>
                    <span className="vg-prow__tags">
                      <StatePill state={l?.state ?? p.state} />
                      {m != null ? <TurnChip minutes={m} /> : <RiskPill risk={p.risk} />}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </Panel>
        </Rise>
        <Rise delay={0.14} className="lg:col-span-2">
          <Panel title={t("Last 24 hours", "Son 24 saat")} icon={BarChart3}>
            <ul className="vg-bars">
              {byKind.map(({ d, n }) => (
                <li key={d.key}>
                  <span className="vg-bars__k">
                    <d.icon aria-hidden="true" />
                    {tx(d.label)}
                  </span>
                  <span className="vg-bars__bar">
                    <i className={"is-" + d.severity} style={{ width: `${(n / maxKind) * 100}%` }} />
                  </span>
                  <b className="tnum">{n}</b>
                </li>
              ))}
            </ul>
          </Panel>
        </Rise>
      </div>
    </Page>
  );
}
