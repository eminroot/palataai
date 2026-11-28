import React, { useState } from "react";
import { Building2, CircleCheck, EyeOff, FileCheck2, Gauge, Scale, Server, Stethoscope } from "lucide-react";
import { LpHero, LpPage } from "@/components/lp/LpChrome";
import HospitalSection from "@/components/lp/HospitalSection";
import { Btn, Eyebrow, Rv } from "@/components/lp/primitives";
import { BRAND } from "@/lib/brand";
import { useLang } from "@/i18n";

/** For hospitals: what a pilot involves, what it measures, and a form to ask for one. */
type Pair = [string, string];

const FACTS: [React.ElementType, Pair, Pair][] = [
  [
    Server,
    ["Nothing leaves the building", "Heç nə binadan çıxmır"],
    [
      "The server sits in your server room and reads the cameras over your network. Alerts and camera frames go only to your own phones and screens.",
      "Server sizin server otağınızda dayanır və kameraları şəbəkəniz üzərindən oxuyur. Xəbərdarlıqlar və kadrlar yalnız öz telefon və ekranlarınıza gedir.",
    ],
  ],
  [
    EyeOff,
    ["Privacy is configured", "Məxfilik tənzimlənir"],
    [
      "Bathrooms and other private areas are masked out of every frame. A privacy blur can be switched on per ward, and every view is logged.",
      "Hamamlar və digər şəxsi yerlər hər kadrdan gizlədilir. Hər şöbə üçün məxfilik bulanıqlığı açıla bilər, hər baxış qeyd olunur.",
    ],
  ],
  [
    Stethoscope,
    ["Nurses stay in charge", "Qərarı tibb bacısı verir"],
    [
      `${BRAND} raises a hand; a person decides. Watch lists follow the care plan and the ward's own policies.`,
      `${BRAND} yalnız xəbər verir, qərarı insan verir. İzləmə siyahıları qulluq planına və şöbənin qaydalarına uyğundur.`,
    ],
  ],
  [
    Gauge,
    ["A pilot measures itself", "Pilot özü ölçülür"],
    [
      "Response times, falls, turns on time and false alarms are counted from the first night.",
      "Reaksiya vaxtı, yıxılmalar, vaxtında çevirmələr və yanlış siqnallar ilk gecədən sayılır.",
    ],
  ],
  [
    Scale,
    ["Approvals first", "Əvvəlcə razılıqlar"],
    [
      "We prepare the data protection assessment and patient information with your data protection officer and ethics committee before a camera is connected.",
      "Kamera qoşulmazdan əvvəl məlumatların qorunması üzrə qiymətləndirməni və xəstə məlumatlandırmasını məsul şəxs və etika komitəsi ilə birlikdə hazırlayırıq.",
    ],
  ],
];

const PILOT: [Pair, Pair][] = [
  [["Week 1", "1-ci həftə"], ["Connect the ward's cameras, install the server, draw every room's zones", "Şöbənin kameralarını qoşmaq, serveri qurmaq, hər palatanın zonalarını çəkmək"]],
  [["Weeks 2-4", "2-4-cü həftələr"], ["Run alongside normal care. Nurses get alerts; rounds do not change", "Adi iş rejimi ilə yanaşı işləyir. Tibb bacıları xəbərdarlıq alır, obxodlar dəyişmir"]],
  [["Week 5", "5-ci həftə"], ["A report on response times, falls, turns and false alarms", "Reaksiya vaxtı, yıxılmalar, çevirmələr və yanlış siqnallar üzrə hesabat"]],
];

export default function ForHospitals() {
  const { t, lang } = useLang();
  const L = (p: Pair) => (lang === "az" ? p[1] : p[0]);
  const [sent, setSent] = useState(false);
  const [form, setForm] = useState({ name: "", hospital: "", email: "", wards: "1" });
  const valid = form.name.trim() && form.hospital.trim() && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim());

  return (
    <LpPage>
      <LpHero
        wide
        eyebrow={<Eyebrow icon={Building2}>{t("For hospitals", "Xəstəxanalar üçün")}</Eyebrow>}
        title={t("Put the cameras you already own to work.", "Mövcud kameralarınızı işə salın.")}
        lead={t(
          `${BRAND} connects to the CCTV a hospital already has and turns it into alerts nurses can act on. Start with one ward.`,
          `${BRAND} xəstəxanadakı mövcud kameralara qoşulur və onları tibb bacılarının dərhal reaksiya verə biləcəyi xəbərdarlıqlara çevirir. Bir şöbə ilə başlayın.`,
        )}
      >
        <Btn href="#pilot" label={t("Ask for a pilot", "Pilot üçün müraciət")} size="lg" />
        <Btn to="/dashboard" label={t("Try the demo", "Demonu sınayın")} variant="quiet" size="lg" />
      </LpHero>

      <HospitalSection heading={false} />

      <section className="lp-sec lp-sec--pad">
        <div className="lp-shell">
          <div className="lp-bento__head">
            <Rv as="h2" className="lp-d3">
              {t("Good to know", "Bilməli olduqlarınız")}
            </Rv>
          </div>
          <div className="v-facts">
            {FACTS.map(([I, title, body], i) => (
              <Rv key={title[0]} y={26} delay={i * 70} className="v-fact">
                <span className="v-fact__ico">
                  <I aria-hidden="true" />
                </span>
                <h3 className="lp-d5">{L(title)}</h3>
                <p>{L(body)}</p>
              </Rv>
            ))}
          </div>
        </div>
      </section>

      <section className="lp-sec lp-sec--pad" id="pilot">
        <div className="lp-shell vg-pilot">
          <div className="vg-pilot__say">
            <Rv>
              <Eyebrow icon={FileCheck2} tone="flat">
                {t("A pilot", "Pilot layihə")}
              </Eyebrow>
            </Rv>
            <Rv as="h2" delay={60} className="lp-d3">
              {t("Five weeks, one ward", "Beş həftə, bir şöbə")}
            </Rv>
            <Rv delay={100}>
              <ol className="vg-pilot__steps">
                {PILOT.map(([k, v]) => (
                  <li key={k[0]}>
                    <b>{L(k)}</b>
                    <span>{L(v)}</span>
                  </li>
                ))}
              </ol>
            </Rv>
          </div>

          <Rv delay={140} className="vg-pilot__form">
            {sent ? (
              <div className="vg-pilot__done" role="status">
                <CircleCheck aria-hidden="true" />
                <h3 className="lp-d5">{t(`Thank you, ${form.name.split(" ")[0]}`, `Təşəkkür edirik, ${form.name.split(" ")[0]}`)}</h3>
                <p>
                  {t(
                    "This build has no server, so nothing was sent. In the live site your request goes to the team, who reply within two working days.",
                    "Bu versiyanın serveri yoxdur, ona görə heç nə göndərilmədi. Canlı saytda müraciətiniz komandaya gedir və iki iş günü ərzində cavab verilir.",
                  )}
                </p>
                <Btn type="button" variant="quiet" label={t("Send another", "Yenisini göndər")} onClick={() => setSent(false)} />
              </div>
            ) : (
              <form
                className="auth-form"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (valid) setSent(true);
                }}
              >
                <label className="field">
                  <span className="field__label">{t("Your name", "Adınız")}</span>
                  <span className="field__wrap">
                    <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder={t("Dr. Aysel Məmmədova", "Dr. Aysel Məmmədova")} autoComplete="name" />
                  </span>
                </label>
                <label className="field">
                  <span className="field__label">{t("Hospital", "Xəstəxana")}</span>
                  <span className="field__wrap">
                    <input value={form.hospital} onChange={(e) => setForm({ ...form, hospital: e.target.value })} placeholder={t("Hospital name and city", "Xəstəxananın adı və şəhər")} autoComplete="organization" />
                  </span>
                </label>
                <div className="field-row">
                  <label className="field">
                    <span className="field__label">{t("Work email", "İş e-poçtu")}</span>
                    <span className="field__wrap">
                      <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="you@hospital.az" autoComplete="email" />
                    </span>
                  </label>
                  <label className="field">
                    <span className="field__label">{t("Wards to start with", "Başlanğıc üçün şöbələr")}</span>
                    <span className="field__wrap">
                      <select value={form.wards} onChange={(e) => setForm({ ...form, wards: e.target.value })}>
                        <option value="1">{t("One ward", "Bir şöbə")}</option>
                        <option value="2-3">{t("Two or three", "İki və ya üç")}</option>
                        <option value="more">{t("More than three", "Üçdən çox")}</option>
                      </select>
                    </span>
                  </label>
                </div>
                <Btn type="submit" size="wide" label={t("Ask for a pilot", "Pilot üçün müraciət")} disabled={!valid} />
              </form>
            )}
          </Rv>
        </div>
      </section>
    </LpPage>
  );
}
