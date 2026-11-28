import React, { useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  BedSingle,
  BellRing,
  Cctv,
  CircleCheck,
  ClipboardCheck,
  HeartPulse,
  Layers,
  PhoneCall,
  Plus,
  ScanEye,
  Server,
  ShieldCheck,
  Stethoscope,
  Timer,
} from "lucide-react";
import { Btn, Rv } from "@/components/lp/primitives";
import { LpPage, type NavLink } from "@/components/lp/LpChrome";
import PhotoArc from "@/components/lp/PhotoArc";
import WardSection from "@/components/lp/WardSection";
import { useFirstVisitTour } from "@/components/tour/Tour";
import { LANDING_TOUR } from "@/components/tour/tours";
import { detectionOf, type DetectionKey } from "@/data/detections";
import { SAMPLE_EVENTS, medianResponse } from "@/data/ward";
import { seconds } from "@/hooks/useNow";
import { BRAND } from "@/lib/brand";
import { useLang } from "@/i18n";

/* ============================================================
   The landing page, as a hospital's site rather than a software
   product's: a bright two-column hero with a nurse and a patient
   inside an orbit of what Palata watches, the rotating photo strip,
   four care cards, why hospitals choose it, four steps, the live ward
   plan, a call to action and the questions people ask.
   ============================================================ */

const NAV: NavLink[] = [
  ["#how", "How it works", "Necə işləyir"],
  ["/detections", "What it watches", "Nəyi izləyir"],
  ["#ward", "Ward plan", "Şöbə planı"],
  ["/hospitals", "For hospitals", "Xəstəxanalar üçün"],
  ["#faq", "FAQ", "Suallar"],
];

/** Icons travelling round the hero photo, at these angles. */
const ORBIT: [React.ElementType, number][] = [
  [BellRing, -60],
  [Cctv, 10],
  [BedSingle, 75],
  [HeartPulse, 160],
  [ShieldCheck, 215],
];

type Pair = [string, string];

const CARDS: [DetectionKey, Pair][] = [
  ["fall", ["A patient on the floor is found in seconds, not on the next round. Every nurse on the ward is told at once.", "Yerə yıxılan xəstə növbəti obxodda yox, saniyələr içində tapılır. Şöbədəki bütün tibb bacılarına dərhal xəbər gedir."]],
  ["bed-exit", ["Patients at risk of falling are caught as they sit up or stand, so a nurse can be there first.", "Yıxılma riski olan xəstə oturanda və ya ayağa qalxanda görülür, tibb bacısı vaxtında çatır."]],
  ["stillness", ["Bed-bound patients are turned on time, with a reminder before a turn is late.", "Yatağa bağlı xəstələr vaxtında çevrilir, gecikmədən əvvəl xatırlatma gəlir."]],
  ["wandering", ["A confused patient leaving the room is noticed while they are still in the corridor.", "Palatadan çıxan çaşqın xəstə hələ dəhlizdə ikən görülür."]],
];

const WHY: [React.ElementType, Pair, Pair][] = [
  [Cctv, ["Works with the cameras you have", "Mövcud kameralarla işləyir"], ["No new hardware on the walls: Palata reads the CCTV your hospital already records.", "Divarlara yeni avadanlıq lazım deyil: Palata xəstəxananın artıq yazdığı kameraları oxuyur."]],
  [BellRing, ["The right nurse, in seconds", "Saniyələr içində doğru tibb bacısına"], ["The patient's own nurse first, the charge nurse if nobody answers in two minutes.", "Əvvəlcə xəstənin öz tibb bacısına, iki dəqiqə cavab olmasa, baş tibb bacısına."]],
  [Server, ["Video stays in the hospital", "Video xəstəxanadan çıxmır"], ["Everything runs on a server in your own building. Nothing is sent to the cloud.", "Hər şey xəstəxananın öz serverində işləyir. Bulud xidmətinə heç nə göndərilmir."]],
  [Stethoscope, ["Nurses stay in charge", "Qərarı tibb bacısı verir"], ["Palata only asks someone to look. People decide and close every alert.", "Palata yalnız baxmağı xahiş edir. Qərarı insanlar verir və hər xəbərdarlığı onlar bağlayır."]],
];

const STEPS: [React.ElementType, Pair, Pair][] = [
  [Cctv, ["Connect the cameras", "Kameralar qoşulur"], ["Palata reads the streams your recorder already has, over the hospital network.", "Palata qeydiyyatçıdakı mövcud yayımları xəstəxana şəbəkəsi ilə oxuyur."]],
  [ScanEye, ["Watch every bed", "Hər çarpayı izlənir"], ["Each patient is watched for what their care plan asks: falls, bed exits, turns.", "Hər xəstə qulluq planına uyğun izlənir: yıxılma, qalxma, çevirmə."]],
  [BellRing, ["Alert the nurse", "Tibb bacısına xəbər gedir"], ["The alert reaches a phone with the room, the bed and what was seen.", "Xəbərdarlıq palata, çarpayı və görülənlə birlikdə telefona çatır."]],
  [ClipboardCheck, ["Close and record", "Bağlanır və qeyd olunur"], ["The nurse closes it with a note; the shift report writes itself.", "Tibb bacısı qeydlə bağlayır, növbə hesabatı özü yaranır."]],
];

const FAQ: [Pair, Pair][] = [
  [
    ["Do we need new cameras?", "Yeni kameralar lazımdır?"],
    [
      `Usually not. ${BRAND} reads RTSP or ONVIF streams from the cameras and recorder a hospital already has. Rooms without a camera can get one later.`,
      `Adətən yox. ${BRAND} xəstəxanada artıq olan kameraların və qeydiyyatçının RTSP və ya ONVIF yayımlarını oxuyur. Kamerası olmayan palatalara sonra qoyula bilər.`,
    ],
  ],
  [
    ["Does this replace rounds?", "Bu obxodu əvəz edir?"],
    [
      `No. Rounds stay. ${BRAND} watches the hours between them and tells a nurse when a patient needs them before the next round would have found out.`,
      `Xeyr. Obxodlar qalır. ${BRAND} onların arasındakı saatları izləyir və xəstənin köməyə ehtiyacı olanda tibb bacısına növbəti obxoddan əvvəl xəbər verir.`,
    ],
  ],
  [
    ["Where does the video go?", "Video hara gedir?"],
    [
      "Nowhere outside the hospital. A server in the hospital's own server room analyses it; nurses get alerts on the ward's phones and screens.",
      "Xəstəxanadan kənara heç yerə. Onu xəstəxananın öz server otağındakı server təhlil edir; tibb bacıları xəbərdarlıqları şöbənin telefonlarında və ekranlarında alır.",
    ],
  ],
  [
    [`Does ${BRAND} recognise faces?`, `${BRAND} üzləri tanıyır?`],
    [
      "No. It finds people and their posture, never who they are. It knows which patient is in which bed because a nurse assigned them to it.",
      "Xeyr. O, insanı və onun vəziyyətini görür, kim olduğunu yox. Hansı xəstənin hansı çarpayıda olduğunu tibb bacısı təyin edir.",
    ],
  ],
  [
    ["How many alarms will nurses get?", "Tibb bacıları neçə siqnal alacaq?"],
    [
      "Only for what each patient's care plan asks for. Every alarm marked as false retunes that room, so there are fewer over time, not more.",
      "Yalnız hər xəstənin qulluq planında olanlar üçün. Yanlış qeyd olunan hər siqnal həmin palatanı yenidən tənzimləyir, zamanla siqnallar azalır.",
    ],
  ],
  [
    ["How long does a pilot take?", "Pilot layihə nə qədər çəkir?"],
    [
      "About five weeks for one ward: a week to connect and map it, then four running alongside normal care while response times and falls are measured.",
      "Bir şöbə üçün təxminən beş həftə: bir həftə qoşulma və planlaşdırma, sonra dörd həftə adi iş rejimi ilə yanaşı, reaksiya vaxtı və yıxılmalar ölçülür.",
    ],
  ],
];

export default function Landing() {
  const [open, setOpen] = useState(0);
  const { t, lang } = useLang();
  const L = (p: Pair) => (lang === "az" ? p[1] : p[0]);
  useFirstVisitTour(LANDING_TOUR, 1100);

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
              <span data-tour="lp-cta" style={{ display: "inline-flex" }}>
                <Btn to="/login" label={t("Try the demo", "Demonu sınayın")} size="lg" />
              </span>
              <Link to="/hospitals#pilot" className="ph-call">
                <span className="ph-call__ico">
                  <PhoneCall />
                </span>
                <span>
                  <em>{t("For hospitals", "Xəstəxanalar üçün")}</em>
                  <b>{t("Book a pilot", "Pilot üçün müraciət")}</b>
                </span>
              </Link>
            </Rv>
            <Rv y={44} delay={240} className="ph-hero__trust">
              {[
                t("No new cameras", "Yeni kamera lazım deyil"),
                t("Video stays in the hospital", "Video xəstəxanada qalır"),
                t("Nurses decide", "Qərarı tibb bacısı verir"),
              ].map((x) => (
                <span key={x}>
                  <CircleCheck aria-hidden="true" />
                  {x}
                </span>
              ))}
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
              <img src="/img/nurse-elderly.jpg" alt={t("A nurse smiling with an elderly patient", "Yaşlı xəstə ilə gülümsəyən tibb bacısı")} />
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

      {/* ---------- the rotating photo strip ---------- */}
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

      {/* ---------- care cards ---------- */}
      <section className="ph-sec ph-sec--tight" aria-labelledby="care-title">
        <div className="lp-shell">
          <div className="ph-head">
            <Rv as="h2" className="ph-h2" id="care-title">
              {t("Safer nights on every ward", "Hər şöbədə daha təhlükəsiz gecələr")}
            </Rv>
          </div>
          <div className="ph-cards" data-tour="lp-cards">
            {CARDS.map(([k, text], i) => {
              const d = detectionOf(k)!;
              return (
                <Rv key={k} y={28} delay={i * 80}>
                  <Link to={`/detections/${k}`} className="ph-card">
                    <span className="ph-card__ico">
                      <d.icon />
                    </span>
                    <h3>{lang === "az" ? d.title.az : d.title.en}</h3>
                    <p>{L(text)}</p>
                    <span className="ph-card__more">
                      {t("Learn more", "Ətraflı")} <ArrowRight />
                    </span>
                  </Link>
                </Rv>
              );
            })}
          </div>
        </div>
      </section>

      {/* ---------- why palata ---------- */}
      <section className="ph-sec" aria-labelledby="why-title">
        <div className="lp-shell ph-why">
          <Rv y={30} className="ph-why__photo">
            <img src="/img/doctor-bedside.jpg" alt={t("A doctor talking with a patient in a hospital bed", "Çarpayıdakı xəstə ilə danışan həkim")} loading="lazy" />
            <div className="ph-float" aria-hidden="true">
              <span className="ph-float__ico ph-float__ico--blue">
                <ShieldCheck />
              </span>
              <span>
                <b>{t("Every room watched", "Hər palata izlənir")}</b>
                <em>{t("10 beds · 10 cameras · Ward 3B", "10 çarpayı · 10 kamera · 3B şöbəsi")}</em>
              </span>
            </div>
          </Rv>
          <div className="ph-why__say">
            <Rv>
              <span className="ph-kicker">{t(`Why ${BRAND}`, `Niyə ${BRAND}`)}</span>
            </Rv>
            <Rv as="h2" delay={60} className="ph-h2" id="why-title">
              {lang === "az" ? (
                <>
                  Xəstəxanalar şöbələri üçün niyə <span className="ph-under">{BRAND}</span> seçir
                </>
              ) : (
                <>
                  Why hospitals choose <span className="ph-under">{BRAND}</span> for their wards
                </>
              )}
            </Rv>
            <Rv delay={100}>
              <ul className="ph-list">
                {WHY.map(([I, title, body]) => (
                  <li key={title[0]}>
                    <span className="ph-list__ico">
                      <I />
                    </span>
                    <span>
                      <b>{L(title)}</b>
                      <span>{L(body)}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </Rv>
            <Rv delay={140}>
              <Btn to="/how-it-works" label={t("See how it works", "Necə işlədiyinə baxın")} />
            </Rv>
          </div>
        </div>
      </section>

      {/* ---------- four steps ---------- */}
      <section className="ph-sec ph-sec--tight" id="how" aria-labelledby="how-title">
        <div className="lp-shell">
          <div className="ph-head">
            <Rv>
              <span className="ph-kicker">{t("How it works", "Necə işləyir")}</span>
            </Rv>
            <Rv as="h2" delay={60} className="ph-h2" id="how-title">
              {t("From a camera on the ceiling to a nurse at the bedside", "Tavandakı kameradan çarpayı başındakı tibb bacısına")}
            </Rv>
          </div>
          <div className="ph-steps" data-tour="lp-how">
            {STEPS.map(([I, title, body], i) => (
              <Rv key={title[0]} y={26} delay={i * 80} className="ph-step">
                <span className="ph-step__n">0{i + 1}</span>
                <span className="ph-step__ico">
                  <I />
                </span>
                <h3>{L(title)}</h3>
                <p>{L(body)}</p>
              </Rv>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- the live ward plan ---------- */}
      <WardSection />

      {/* ---------- call to action ---------- */}
      <section className="ph-sec ph-sec--tight">
        <div className="lp-shell">
          <Rv className="ph-band">
            <div>
              <h2>{t(`Bring ${BRAND} to your ward`, `Şöbəniz üçün ${BRAND}`)}</h2>
              <p>
                {t(
                  "Start with one ward and the cameras it already has. A pilot takes about five weeks.",
                  "Bir şöbə və onun mövcud kameraları ilə başlayın. Pilot layihə təxminən beş həftə çəkir.",
                )}
              </p>
            </div>
            <div className="ph-band__acts">
              <Btn to="/hospitals#pilot" label={t("Ask for a pilot", "Pilot üçün müraciət")} variant="lime" size="lg" />
              <Btn to="/login" label={t("Try the demo", "Demonu sınayın")} variant="ghost" size="lg" />
            </div>
          </Rv>
        </div>
      </section>

      {/* ---------- faq ---------- */}
      <section className="ph-sec" id="faq" aria-labelledby="faq-title">
        <div className="lp-shell ph-faq">
          <div className="ph-head ph-head--left">
            <Rv>
              <span className="ph-kicker">{t("FAQ", "Suallar")}</span>
            </Rv>
            <Rv as="h2" delay={60} className="ph-h2" id="faq-title">
              {t("Questions, answered", "Tez-tez verilən suallar")}
            </Rv>
          </div>
          <div className="lp-faq__list" data-tour="lp-faq">
            {FAQ.map(([q, a], i) => (
              <Rv key={q[0]} delay={i * 50} className={"lp-q" + (open === i ? " on" : "")}>
                <button className="lp-q__btn" onClick={() => setOpen(open === i ? -1 : i)} aria-expanded={open === i}>
                  {L(q)}
                  <i>
                    <Plus />
                  </i>
                </button>
                <div className="lp-q__body">
                  <div>
                    <p>{L(a)}</p>
                  </div>
                </div>
              </Rv>
            ))}
          </div>
        </div>
      </section>
    </LpPage>
  );
}
