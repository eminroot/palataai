import React from "react";
import { BellRing, Building2, Cctv, CircleCheck, Server, SlidersHorizontal } from "lucide-react";
import { Btn, Eyebrow, Rv } from "./primitives";
import { BRAND } from "@/lib/brand";
import { useLang } from "@/i18n";

/* For hospitals: what a hospital needs and the four steps from the cameras it already has
   to a ward that is watched. Used on /hospitals. */

type Pair = [string, string];

const STEPS: [React.ElementType, Pair, Pair][] = [
  [
    Cctv,
    ["Connect the cameras", "Kameraları qoşun"],
    [
      "We read the streams your recorder already has, over the hospital network. No new cameras, no cabling to the bedside.",
      "Qeydiyyatçıdakı mövcud yayımları xəstəxana şəbəkəsi ilə oxuyuruq. Yeni kamera və çarpayıya kabel lazım deyil.",
    ],
  ],
  [
    Server,
    ["Install the edge server", "Serveri quraşdırın"],
    [
      "One server in your own server room runs the models. Video is analysed there and never leaves the building.",
      "Modellər xəstəxananın server otağındakı bir serverdə işləyir. Video orada təhlil olunur və binadan çıxmır.",
    ],
  ],
  [
    SlidersHorizontal,
    ["Map the ward", "Şöbəni planlaşdırın"],
    [
      "Draw each room's bed and door zones once, assign patients to beds, and choose what to watch for each of them.",
      "Hər palatanın çarpayı və qapı zonalarını bir dəfə çəkin, xəstələri çarpayılara təyin edin və hər biri üçün nəyin izlənəcəyini seçin.",
    ],
  ],
  [
    BellRing,
    ["Go live", "İşə salın"],
    [
      "Alerts go to the ward's phones and the nurses' station. Start with one ward, and add the next when the nurses ask for it.",
      "Xəbərdarlıqlar şöbənin telefonlarına və tibb bacıları postuna gedir. Bir şöbə ilə başlayın, növbətini tibb bacıları istəyəndə əlavə edin.",
    ],
  ],
];

const NEEDS: Pair[] = [
  ["IP cameras that stream over RTSP or ONVIF, as most IP cameras do", "RTSP və ya ONVIF ilə yayım edən IP kameralar (əksər IP kameralar belədir)"],
  ["A recorder or video management system those streams already go to", "Bu yayımların getdiyi qeydiyyatçı və ya video idarəetmə sistemi"],
  ["Room in the server rack for one edge server, which we supply", "Server şkafında bizim verdiyimiz bir server üçün yer"],
  ["Approval from the hospital's ethics committee and data protection officer", "Xəstəxananın etika komitəsinin və məlumatların qorunması üzrə məsulun razılığı"],
];

export default function HospitalSection({ heading = true }: { heading?: boolean }) {
  const { t, lang } = useLang();
  const L = (p: Pair) => (lang === "az" ? p[1] : p[0]);
  return (
    <section className="lp-sec lp-sec--pad v-orgs" id="hospitals">
      <div className="lp-shell">
        {heading && (
          <div className="lp-price__head">
            <Rv>
              <Eyebrow icon={Building2} tone="flat">
                {t("For hospitals", "Xəstəxanalar üçün")}
              </Eyebrow>
            </Rv>
            <Rv as="h2" delay={60} className="lp-d3">
              {t("The cameras are already there.", "Kameralar artıq var.")}
            </Rv>
          </div>
        )}

        <div className="v-orgsteps" data-tour="lp-orgs">
          {STEPS.map(([I, title, body], i) => (
            <Rv key={title[0]} y={30} delay={i * 80} className="v-orgstep">
              <span className="v-orgstep__n">0{i + 1}</span>
              <span className="v-orgstep__ico">
                <I aria-hidden="true" />
              </span>
              <h3 className="lp-d5">{L(title)}</h3>
              <p>{L(body)}</p>
            </Rv>
          ))}
        </div>

        <Rv delay={120} className="v-orgneeds">
          <div>
            <h3 className="lp-d5">{t("What a hospital needs", "Xəstəxanaya nə lazımdır")}</h3>
            <ul>
              {NEEDS.map((n) => (
                <li key={n[0]}>
                  <CircleCheck aria-hidden="true" />
                  {L(n)}
                </li>
              ))}
            </ul>
          </div>
          <div className="v-orgneeds__cta">
            <Btn href="#pilot" label={t("Ask for a pilot", "Pilot üçün müraciət")} />
            <Btn to="/how-it-works" label={t(`How ${BRAND} works`, `${BRAND} necə işləyir`)} variant="quiet" />
          </div>
        </Rv>
      </div>
    </section>
  );
}
