import React from "react";
import { BellRing, Compass, Eye, EyeOff, Server, ShieldCheck, Stethoscope, Target, Users } from "lucide-react";
import { LpHero, LpPage } from "@/components/lp/LpChrome";
import { Btn, Eyebrow, Rv } from "@/components/lp/primitives";
import { BRAND } from "@/lib/brand";
import { useLang } from "@/i18n";

type Pair = [string, string];

const PILLARS: [React.ElementType, Pair, Pair, string][] = [
  [
    Users,
    ["Who it is for", "Kimin üçündür"],
    [
      "Nurses on wards with more beds than eyes, the patients in those beds, and the hospitals that already pay for cameras nobody watches.",
      "Çarpayısı gözündən çox olan şöbələrdəki tibb bacıları, o çarpayılardakı xəstələr və heç kimin baxmadığı kameralara artıq pul ödəyən xəstəxanalar.",
    ],
    "a",
  ],
  [
    Target,
    ["Mission", "Məqsəd"],
    [
      "Nobody lies on a hospital floor waiting for the next round. Falls, bed exits and missed turns are seen the second they happen.",
      "Heç kim xəstəxana döşəməsində növbəti obxodu gözləməsin. Yıxılma, qalxma və buraxılmış çevirmə baş verdiyi an görülür.",
    ],
    "c",
  ],
  [
    Eye,
    ["Principle", "Prinsip"],
    [
      "See what a nurse needs to know, and nothing about anyone they do not: no faces identified, no video leaving the building.",
      "Tibb bacısının bilməli olduğunu görmək, artıq heç nəyi yox: üzlər tanınmır, video binadan çıxmır.",
    ],
    "b",
  ],
];

const PROCESS: [Pair, Pair][] = [
  [["Connect", "Qoşulma"], ["The ward's existing cameras are read from the hospital's own recorder.", "Şöbənin mövcud kameraları xəstəxananın öz qeydiyyatçısından oxunur."]],
  [["Watch", "İzləmə"], ["A server in the hospital follows each bed for what that patient's care plan asks.", "Xəstəxanadakı server hər çarpayını xəstənin qulluq planına uyğun izləyir."]],
  [["Alert", "Xəbərdarlıq"], ["The patient's nurse is told in seconds, then the charge nurse if nobody answers.", "Xəstənin tibb bacısına saniyələr içində, cavab olmasa baş tibb bacısına xəbər gedir."]],
  [["Record", "Qeyd"], ["Each event is closed with what happened and becomes the shift report.", "Hər hadisə nə baş verdiyi ilə bağlanır və növbə hesabatına düşür."]],
];

const PROMISES: [React.ElementType, Pair, Pair][] = [
  [Server, ["Video stays inside", "Video içəridə qalır"], ["Analysed on a server in the hospital. Never sent to the cloud, never sent to us.", "Xəstəxanadakı serverdə təhlil olunur. Nə buluda, nə də bizə göndərilir."]],
  [EyeOff, ["Privacy on demand", "İstəyə görə məxfilik"], ["Any ward can switch on a privacy blur. Faces are never identified, and every view is logged.", "Hər şöbə məxfilik bulanıqlığını aça bilər. Üzlər tanınmır, hər baxış qeyd olunur."]],
  [Stethoscope, ["People decide", "Qərarı insan verir"], [`${BRAND} never makes a clinical decision. It asks a person to look.`, `${BRAND} heç vaxt klinik qərar vermir. Yalnız insandan baxmağı xahiş edir.`]],
  [BellRing, ["No silent failures", "Səssiz nasazlıq yoxdur"], ["A camera that stops is reported within a minute, with the rooms it leaves unwatched.", "Dayanan kamera bir dəqiqə ərzində, izlənməyən palatalarla birlikdə bildirilir."]],
];

export default function About() {
  const { t, lang } = useLang();
  const L = (p: Pair) => (lang === "az" ? p[1] : p[0]);
  return (
    <LpPage>
      <LpHero
        eyebrow={<Eyebrow icon={ShieldCheck}>{t(`About ${BRAND}`, `${BRAND} haqqında`)}</Eyebrow>}
        title={t("A second pair of eyes on every bed.", "Hər çarpayıya ikinci bir göz.")}
        lead={t(
          `${BRAND} uses the cameras a hospital already has to watch over patients between rounds, and tells the right nurse the moment one needs help.`,
          `${BRAND} xəstəxanadakı mövcud kameralarla obxodlar arasında xəstələri izləyir və kiminsə köməyə ehtiyacı olduğu an doğru tibb bacısına xəbər verir.`,
        )}
      />

      <section className="lp-sec lp-sec--tight">
        <div className="lp-shell">
          <div className="lp-bento__grid lp-bento__grid--even">
            {PILLARS.map(([I, badge, body, tone], i) => (
              <Rv key={badge[0]} y={28} delay={i * 90} className={"lp-bcard lp-bcard--" + tone + " lp-bcard--text"}>
                <Eyebrow icon={I}>{L(badge)}</Eyebrow>
                <p>{L(body)}</p>
              </Rv>
            ))}
          </div>
        </div>
      </section>

      <section className="lp-sec lp-sec--tight">
        <div className="lp-shell">
          <div className="lp-bento__head">
            <Rv>
              <Eyebrow icon={Compass} tone="flat">
                {t("How it works", "Necə işləyir")}
              </Eyebrow>
            </Rv>
            <Rv as="h2" delay={60} className="lp-d3">
              {t("Four steps from a camera to a nurse", "Kameradan tibb bacısına dörd addım")}
            </Rv>
          </div>
          <Rv delay={80} className="lp-steps4">
            {PROCESS.map(([title, body], i) => (
              <div className="lp-step4" key={title[0]}>
                <b>0{i + 1}</b>
                <h3>{L(title)}</h3>
                <p>{L(body)}</p>
              </div>
            ))}
          </Rv>
        </div>
      </section>

      <section className="lp-sec lp-rail">
        <div className="lp-rail__slab lp-dark">
          <div className="lp-rail__head">
            <div>
              <Rv>
                <Eyebrow icon={ShieldCheck} tone="dark">
                  {t("Promises", "Öhdəliklər")}
                </Eyebrow>
              </Rv>
              <Rv as="h2" delay={60} className="lp-d3">
                {t(`What ${BRAND} will not do`, `${BRAND} nə etmir`)}
              </Rv>
            </div>
          </div>
          <div className="lp-shell">
            <div className="lp-show__list lp-show__list--milestones">
              {PROMISES.map(([I, title, body], i) => (
                <Rv key={title[0]} delay={i * 70} className="lp-show__cell">
                  <b>
                    <i>
                      <I size={16} />
                    </i>
                    {L(title)}
                  </b>
                  <span>{L(body)}</span>
                </Rv>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="ph-sec ph-sec--tight">
        <div className="lp-shell">
          <Rv className="ph-band">
            <div>
              <h2>{t("Walk the demo ward", "Demo şöbəyə baxın")}</h2>
              <p>{t("Ten patients, ten cameras and a night shift, simulated end to end.", "On xəstə, on kamera və bir gecə növbəsi, başdan sona simulyasiya.")}</p>
            </div>
            <div className="ph-band__acts">
              <Btn to="/dashboard" label={t("Try the demo", "Demonu sınayın")} variant="lime" size="lg" />
            </div>
          </Rv>
        </div>
      </section>
    </LpPage>
  );
}
