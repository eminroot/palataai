import React, { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, ArrowRight, BellRing, Cctv, Info, RotateCw, UsersRound, Zap } from "lucide-react";
import { useWard } from "@/contexts/WardContext";
import { Empty, Page, PageHead, Panel, Rise } from "@/components/console/kit";
import CameraFeed from "@/components/cctv/CameraFeed";
import PrivacySwitch from "@/components/palata/PrivacySwitch";
import EventRow from "@/components/palata/EventRow";
import { Initials, KindTag, Pill, RiskPill, StatePill } from "@/components/palata/bits";
import { detectionOf, type DetectionKey } from "@/data/detections";
import { CAMERAS, bedsIn, cameraOf, patientOf, roomOf, simulatableKinds } from "@/data/ward";
import { useNow } from "@/hooks/useNow";
import { useLang } from "@/i18n";
import { TurnChip, turnIn } from "./Dashboard";

/** One camera, full size: the room's patients beside it, its events below, and the camera's
 *  own details. Arrows step to the ward's next and previous camera. */
export default function CameraView() {
  const { cameraId } = useParams();
  const cam = cameraOf(cameraId);
  const { events, live, simulate, turned } = useWard();
  const { t, tx } = useLang();
  const now = useNow(15_000);
  const [pick, setPick] = useState<string>("");

  if (!cam) {
    return (
      <Page>
        <Empty icon={Cctv} title={t("No such camera", "Belə kamera yoxdur")} action={<Link to="/live" className="btn btn--ghost">{t("All cameras", "Bütün kameralar")}</Link>} />
      </Page>
    );
  }

  const room = roomOf(cam.roomId);
  const beds = bedsIn(cam.roomId);
  const patients = beds.map((b) => ({ b, p: patientOf(b.patientId) }));
  const here = events.filter((e) => e.cameraId === cam.id).slice(0, 8);
  const siblings = CAMERAS.filter((c) => c.wardId === cam.wardId);
  const i = siblings.findIndex((c) => c.id === cam.id);
  const prev = siblings[(i - 1 + siblings.length) % siblings.length];
  const next = siblings[(i + 1) % siblings.length];
  const options = patients.flatMap(({ p }) => (p ? simulatableKinds(p).map((k) => ({ value: `${p.id}:${k}`, label: `${p.name}: ${tx(detectionOf(k)?.title)}` })) : []));

  return (
    <Page>
      <PageHead
        title={tx(room?.name ?? cam.name)}
        actions={
          <>
            <Link to="/live" className="btn btn--ghost">
              <ArrowLeft />
              {t("All cameras", "Bütün kameralar")}
            </Link>
            <PrivacySwitch />
          </>
        }
      />

      <div className="vg-camview">
        <Rise className="vg-camview__main">
          <CameraFeed camera={cam} size="large" />
          <div className="vg-camview__bar">
            <Link to={`/live/${prev.id}`} className="btn btn--ghost" aria-label={tx(prev.name)}>
              <ArrowLeft />
              {roomOf(prev.roomId)?.short}
            </Link>
            {options.length ? (
              <div className="vg-simpick">
                <select value={pick} onChange={(e) => setPick(e.target.value)} aria-label={t("Event to simulate", "Simulyasiya ediləcək hal")}>
                  <option value="">{t("Simulate here…", "Burada simulyasiya…")}</option>
                  {options.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
                <button
                  className="btn btn--primary"
                  disabled={!pick}
                  onClick={() => {
                    const [patientId, kind] = pick.split(":");
                    simulate({ patientId, kind: kind as DetectionKey });
                    setPick("");
                  }}
                >
                  <Zap />
                  {t("Raise", "Yarat")}
                </button>
              </div>
            ) : (
              <span className="vg-camview__note" />
            )}
            <Link to={`/live/${next.id}`} className="btn btn--ghost" aria-label={tx(next.name)}>
              {roomOf(next.roomId)?.short}
              <ArrowRight />
            </Link>
          </div>
        </Rise>

        <div className="vg-camview__side">
          <Rise delay={0.04}>
            <Panel title={t("In this room", "Bu palatada")} icon={UsersRound}>
              {patients.length ? (
                <ul className="vg-roomlist">
                  {patients.map(({ b, p }) => {
                    if (!p) {
                      return (
                        <li key={b.id} className="vg-roomlist__empty">
                          {tx(b.label)} · {t("empty", "boş")}
                        </li>
                      );
                    }
                    const l = live[p.id];
                    const m = turnIn(p, l?.lastTurnAt, now);
                    return (
                      <li key={b.id}>
                        <Link to={`/patients/${p.id}`} className="vg-roomlist__who">
                          <Initials name={p.name} size={40} tone={p.risk} />
                          <span>
                            <b>
                              {p.name}, {p.age}
                            </b>
                            <em>
                              {tx(b.label)} · {tx(p.reason)}
                            </em>
                          </span>
                        </Link>
                        <div className="vg-roomlist__tags">
                          <StatePill state={l?.state ?? p.state} />
                          <RiskPill risk={p.risk} />
                          {m != null ? <TurnChip minutes={m} /> : null}
                        </div>
                        <div className="vg-roomlist__watch">
                          {p.watch
                            .filter((k) => k !== "rounding")
                            .map((k) => (
                              <KindTag key={k} kind={k} />
                            ))}
                        </div>
                        {m != null ? (
                          <button className="btn btn--ghost vg-roomlist__turn" onClick={() => turned(p.id)}>
                            <RotateCw />
                            {t("Turned now", "İndi çevrildi")}
                          </button>
                        ) : null}
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <p className="v-prose v-prose--quiet">{t("Corridor camera.", "Dəhliz kamerası.")}</p>
              )}
            </Panel>
          </Rise>

          <Rise delay={0.06}>
            <Panel title={t("Camera", "Kamera")} icon={Info}>
              <dl className="facts">
                <div>
                  <dt>{t("Status", "Vəziyyət")}</dt>
                  <dd>
                    <Pill tone={cam.status === "online" ? "green" : cam.status === "lagging" ? "amber" : "red"}>
                      {cam.status === "online" ? t("Online", "İşləyir") : cam.status === "lagging" ? t("Slow", "Yavaş") : t("Down", "Sönüb")}
                    </Pill>
                  </dd>
                </div>
                <div>
                  <dt>{t("Stream", "Yayım")}</dt>
                  <dd>
                    {cam.resolution} · {cam.fps} {t("fps", "kadr/san")}
                  </dd>
                </div>
                <div>
                  <dt>{t("Address", "Ünvan")}</dt>
                  <dd>
                    <code>{cam.ip}</code>
                  </dd>
                </div>
                <div>
                  <dt>{t("Mount", "Quraşdırma")}</dt>
                  <dd>
                    {tx(cam.mount)} · {cam.installed}
                  </dd>
                </div>
              </dl>
            </Panel>
          </Rise>
        </div>
      </div>

      <Rise delay={0.08}>
        <Panel title={t("Events in this room", "Bu palatadakı hadisələr")} icon={BellRing}>
          {here.length ? (
            <div className="vg-evlist">
              {here.map((e) => (
                <EventRow key={e.id} event={e} />
              ))}
            </div>
          ) : (
            <Empty icon={BellRing} title={t("Nothing in 24 hours", "24 saatda heç nə olmayıb")} />
          )}
        </Panel>
      </Rise>
    </Page>
  );
}
