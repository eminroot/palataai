import React from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  BedSingle,
  BellRing,
  BookOpen,
  Cctv,
  HeartPulse,
  Layers,
  Server,
  ShieldCheck,
  Stethoscope,
  Timer,
} from "lucide-react";
import { Btn, Rv } from "@/components/lp/primitives";
import { LpPage, type NavLink } from "@/components/lp/LpChrome";
import PhotoArc from "@/components/lp/PhotoArc";
import { SAMPLE_EVENTS, medianResponse } from "@/data/ward";
import { seconds } from "@/hooks/useNow";
import { BRAND } from "@/lib/brand";
import { useLang } from "@/i18n";

/* ============================================================
   The landing page: the bright two-column hero with a nurse and a
   patient inside an orbit of what Palata watches, the rolling photo
   strip of the moments it looks for, and one quiet closing photo.
   Everything else lives on its own page.
   ============================================================ */

const NAV: NavLink[] = [
  ["/how-it-works", "How it works", "Necə işləyir"],
  ["/detections", "What it watches", "Nəyi izləyir"],
  ["/hospitals", "For hospitals", "Xəstəxanalar üçün"],
  ["/about", "About", "Haqqında"],
];

/** Icons travelling round the hero photo, at these angles. */
const ORBIT: [React.ElementType, number][] = [
  [BellRing, -60],
  [Cctv, 10],
  [BedSingle, 75],
  [HeartPulse, 160],
  [ShieldCheck, 215],
];

export default function Landing() {
  const { t, lang } = useLang();

  const promises: [React.ElementType, string][] = [
    [Cctv, t("No new cameras", "Yeni kamera lazım deyil")],
    [Server, t("Video stays in the hospital", "Video xəstəxanada qalır")],
    [Stethoscope, t("Nurses decide", "Qərarı tibb bacısı verir")],
  ];

  return (
    <LpPage links={NAV}>
      {/* ---------- hero ---------- */}
      <header className="ph-hero">
        <div className="lp-shell ph-hero__grid">
          <div className="ph-hero__say">
            <Rv y={24}>
              <span className="ph-chip">
                <span className="ph-chip__ico">
                  <HeartPulse />
                </span>
                {t("Patient safety for hospital wards", "Xəstəxana şöbələri üçün xəstə təhlükəsizliyi")}
              </span>
            </Rv>
            <Rv as="h1" y={36} delay={60} className="ph-hero__title">
              {lang === "az" ? (
                <>
                  Xəstənin <span className="ph-under">sizə ehtiyacı</span> olduğu anı bilin.
                </>
              ) : (
                <>
                  Know the moment a patient <span className="ph-under">needs you</span>.
                </>
              )}
            </Rv>
            <Rv as="p" y={40} delay={120} className="ph-hero__lead">
              {t(
                `${BRAND} connects to the cameras your hospital already has, notices falls, bed exits and patients in trouble, and alerts the right nurse in seconds.`,
                `${BRAND} xəstəxananızdakı mövcud kameralara qoşulur, yıxılmanı, çarpayıdan qalxmanı və köməyə ehtiyacı olan xəstəni görür, saniyələr içində doğru tibb bacısına xəbər verir.`,
              )}
            </Rv>
            <Rv y={44} delay={180} className="ph-hero__cta">
              <Btn to="/dashboard" label={t("Open the ward", "Şöbəni açın")} size="lg" />
              <Link to="/how-it-works" className="ph-call">
                <span className="ph-call__ico">
                  <BookOpen />
                </span>
                <span>
                  <em>{t("Two minutes", "İki dəqiqə")}</em>
                  <b>{t("See how it works", "Necə işlədiyinə baxın")}</b>
                </span>
              </Link>
            </Rv>
            <Rv y={44} delay={240}>
              <ul className="ph-promise" aria-label={t("What stays the same", "Nə dəyişmir")}>
                {promises.map(([I, x]) => (
                  <li key={x}>
                    <I aria-hidden="true" strokeWidth={1.6} />
                    {x}
                  </li>
                ))}
              </ul>
            </Rv>
          </div>

          <Rv y={40} delay={160} className="ph-hero__art">
            <span className="ph-hero__blob" aria-hidden="true" />
            <div className="ph-orbit" aria-hidden="true">
              {ORBIT.map(([I, a]) => (
                <span key={a} className="ph-orbit__badge" style={{ "--a": `${a}deg` } as React.CSSProperties}>
                  <I />
                </span>
              ))}
            </div>
            <div className="ph-hero__photo">
              <img src="/img/nurse-elderly.jpg" alt={t("A nurse smiling with an elderly patient", "Yaşlı xəstə ilə gülümsəyən tibb bacısı")} fetchPriority="high" />
            </div>
            <div className="ph-float ph-float--alert" aria-hidden="true">
              <span className="ph-float__ico">
                <BedSingle />
              </span>
              <span>
                <b>{t("Bed exit · Room 2", "Qalxma · Palata 2")}</b>
                <em>{t("Nurse Nərmin is on the way", "Tibb bacısı Nərmin yoldadır")}</em>
              </span>
              <span className="ph-float__time">0:38</span>
            </div>
            <div className="ph-float ph-float--stat" aria-hidden="true">
              <span className="ph-float__ico ph-float__ico--blue">
                <Timer />
              </span>
              <span>
                <span className="ph-float__big">{seconds(medianResponse(SAMPLE_EVENTS))}</span>
                <em>{t("to a nurse, median", "tibb bacısına qədər, median")}</em>
              </span>
            </div>
          </Rv>
        </div>
      </header>

      {/* ---------- the rolling photo strip ---------- */}
      <section className="lp-sec v-arcsec" aria-labelledby="arc-title">
        <div className="lp-shell">
          <div className="ph-head">
            <Rv>
              <span className="ph-kicker">
                <Layers size={15} />
                {t(`What ${BRAND} watches for`, `${BRAND} nəyi izləyir`)}
              </span>
            </Rv>
            <Rv as="h2" delay={60} className="ph-h2" id="arc-title">
              {t("Eight moments a nurse wants to know about", "Tibb bacısının bilməli olduğu səkkiz an")}
            </Rv>
          </div>
        </div>
        <Rv y={40} delay={80}>
          <PhotoArc />
        </Rv>
      </section>

      {/* ---------- one quiet closing photo ---------- */}
      <section className="ph-sec ph-rest" aria-labelledby="rest-title">
        <div className="lp-shell ph-rest__grid">
          <Rv y={30} className="ph-rest__photo">
            <img src="/img/doctor-bedside.jpg" alt={t("A doctor talking with a patient in a hospital bed", "Çarpayıdakı xəstə ilə danışan həkim")} loading="lazy" />
          </Rv>
          <div className="ph-rest__say">
            <Rv as="h2" className="ph-h2" id="rest-title">
              {lang === "az" ? (
                <>
                  Obxodlar qalır. <span className="ph-under">{BRAND}</span> aradakı saatlara baxır.
                </>
              ) : (
                <>
                  Rounds stay. <span className="ph-under">{BRAND}</span> watches the hours between them.
                </>
              )}
            </Rv>
            <Rv as="p" delay={60} className="ph-rest__lead">
              {t(
                "When someone needs a hand, the nurse on duty sees the room, the bed and the care plan at once.",
                "Kiminsə köməyə ehtiyacı olanda növbətçi tibb bacısı palatanı, çarpayını və qulluq planını dərhal görür.",
              )}
            </Rv>
            <Rv delay={100} className="ph-rest__acts">
              <Btn to="/dashboard" label={t("Open the ward", "Şöbəni açın")} />
              <Link to="/detections" className="ph-textlink">
                {t("What it watches for", "Nəyi izləyir")}
                <ArrowRight />
              </Link>
            </Rv>
          </div>
        </div>
      </section>
    </LpPage>
  );
}
