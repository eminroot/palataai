import React, { useMemo } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, BellRing, ScanEye, SlidersHorizontal, UsersRound } from "lucide-react";
import { LpPage } from "@/components/lp/LpChrome";
import { Btn, Eyebrow, Rv } from "@/components/lp/primitives";
import CameraFeed from "@/components/cctv/CameraFeed";
import { DETECTIONS, SEVERITY, detectionOf } from "@/data/detections";
import { BEDS, PATIENTS, cameraForRoom, type WardEvent } from "@/data/ward";
import { useLang, type Tx } from "@/i18n";
import NotFound from "./NotFound";

/** One kind of event: what it looks for, what the nurse gets, what can be tuned, and a
 *  sample camera showing it. */
export default function DetectionPage() {
  const { kind } = useParams();
  const d = detectionOf(kind);
  const { t, tx } = useLang();

  // A sample patient who is watched for this, on their own room's camera.
  const sample = useMemo(() => {
    if (!d) return null;
    const p = PATIENTS.find((x) => x.watch.includes(d.key) && BEDS.some((b) => b.patientId === x.id) && cameraForRoom(x.roomId)?.status === "online");
    if (!p) return null;
    const cam = cameraForRoom(p.roomId)!;
    const ev: WardEvent = { id: `demo-${d.key}`, kind: d.key, patientId: p.id, roomId: p.roomId, cameraId: cam.id, at: Date.now() - 23_000, status: "open", confidence: 0.9 };
    return { p, cam, ev };
  }, [d]);

  if (!d) return <NotFound />;
  const s = SEVERITY[d.severity];
  const watched = PATIENTS.filter((p) => p.watch.includes(d.key)).length;
  const others = DETECTIONS.filter((x) => x.key !== d.key);
  const facts: [React.ElementType, string, Tx][] = [
    [ScanEye, t("What the camera looks for", "Kamera nəyə baxır"), d.watches],
    [BellRing, t("What the nurse receives", "Tibb bacısı nə alır"), d.alert],
    [SlidersHorizontal, t("What can be set per patient", "Xəstəyə görə nə tənzimlənir"), d.tune],
    [UsersRound, t("Usually switched on for", "Adətən kimlər üçün açılır"), d.for],
  ];

  return (
    <LpPage>
      <header className="lp-hero v-causehero">
        <div className="lp-shell v-causehero__grid">
          <div className="v-causehero__say">
            <Rv y={20}>
              <Link to="/detections" className="v-back">
                <ArrowLeft aria-hidden="true" />
                {t("Everything it watches for", "İzlədiyi bütün hallar")}
              </Link>
            </Rv>
            <Rv y={30} delay={40}>
              <Eyebrow icon={d.icon}>{tx(d.label)}</Eyebrow>
            </Rv>
            <Rv as="h1" y={48} delay={80} className="lp-d2">
              {tx(d.title)}
            </Rv>
            <Rv as="p" y={56} delay={120} className="lp-lead">
              {tx(d.blurb)}
            </Rv>
            <Rv y={60} delay={160}>
              <dl className="v-stats v-stats--row">
                <div>
                  <dt>{t("Priority", "Prioritet")}</dt>
                  <dd>{tx(s.label)}</dd>
                </div>
                <div>
                  <dt>{t("Who is told", "Kimə xəbər gedir")}</dt>
                  <dd>
                    {d.severity === "urgent"
                      ? t("Every nurse", "Bütün tibb bacıları")
                      : d.severity === "high"
                        ? t("Their nurse", "Öz tibb bacısı")
                        : t("On the round", "Obxodda")}
                  </dd>
                </div>
                <div>
                  <dt>{t("Demo ward", "Demo şöbə")}</dt>
                  <dd>{t(`${watched} patients`, `${watched} xəstə`)}</dd>
                </div>
                <div>
                  <dt>{t("Escalates", "Ötürülür")}</dt>
                  <dd>{d.severity === "routine" ? t("When late", "Gecikəndə") : t("After 2 min", "2 dəq sonra")}</dd>
                </div>
              </dl>
            </Rv>
          </div>
          <Rv y={40} delay={120} className="v-causehero__photo">
            <img src={d.photo} alt="" />
          </Rv>
        </div>
      </header>

      <section className="lp-sec lp-sec--pad">
        <div className="lp-shell vg-detail">
          <div className="vg-detail__facts">
            {facts.map(([Icon, k, v], i) => (
              <Rv key={k} y={24} delay={i * 70} className="vg-fact">
                <span className="vg-fact__ico">
                  <Icon aria-hidden="true" />
                </span>
                <h3 className="lp-d5">{k}</h3>
                <p>{tx(v)}</p>
              </Rv>
            ))}
          </div>

          {sample ? (
            <Rv y={30} delay={120} className="vg-detail__cam">
              <div className="vg-detail__camhead">
                <b>{tx(sample.cam.name)}</b>
              </div>
              <CameraFeed camera={sample.cam} event={sample.ev} size="tile" privacy="clear" />
            </Rv>
          ) : null}
        </div>
      </section>

      <section className="lp-sec lp-sec--pad">
        <div className="lp-shell">
          <div className="v-othercauses">
            <h2 className="lp-d5">{t("The other seven", "Digər yeddisi")}</h2>
            <div className="v-othercauses__row">
              {others.map((c) => (
                <Link key={c.key} to={`/detections/${c.key}`} className="v-chip">
                  <c.icon aria-hidden="true" />
                  {tx(c.label)}
                </Link>
              ))}
              <Btn to="/dashboard" label={t("Try the demo", "Demonu sınayın")} size="sm" />
            </div>
          </div>
        </div>
      </section>
    </LpPage>
  );
}
