import React from "react";
import { Link } from "react-router-dom";
import { BellRing, EyeOff, ScanEye, SlidersHorizontal } from "lucide-react";
import { LpPage, LpHero } from "@/components/lp/LpChrome";
import { Btn, Eyebrow, Rv } from "@/components/lp/primitives";
import { DETECTIONS, SEVERITY } from "@/data/detections";
import { BRAND } from "@/lib/brand";
import { useLang } from "@/i18n";

/** What the cameras watch for: the eight kinds of event, each as a card. */
export default function Detections() {
  const { t, tx } = useLang();
  return (
    <LpPage>
      <LpHero
        eyebrow={<Eyebrow icon={ScanEye}>{t("What it watches for", "Nəyi izləyir")}</Eyebrow>}
        title={t("Eight things worth a nurse's walk", "Tibb bacısının yanına getməli olduğu səkkiz hal")}
        lead={t(
          `${BRAND} looks for the moments that end in harm when nobody sees them in time. Each one is switched on per patient.`,
          `${BRAND} vaxtında görülməyəndə zərərlə bitən anları izləyir. Hər biri xəstəyə görə ayrıca açılır.`,
        )}
      >
        <ul className="v-promise">
          <li>
            <SlidersHorizontal aria-hidden="true" />
            {t("Chosen per patient", "Hər xəstə üçün seçilir")}
          </li>
          <li>
            <BellRing aria-hidden="true" />
            {t("Urgent, high or routine", "Təcili, yüksək və ya adi")}
          </li>
          <li>
            <EyeOff aria-hidden="true" />
            {t("Faces never identified", "Üzlər tanınmır")}
          </li>
        </ul>
      </LpHero>

      <section className="ph-sec ph-sec--tight" aria-label={t("Every detection", "Bütün hallar")}>
        <div className="lp-shell">
          <div className="vg-dgrid">
            {DETECTIONS.map((d, i) => (
              <Rv key={d.key} y={28} delay={(i % 2) * 80}>
                <Link to={`/detections/${d.key}`} className="vg-dcard">
                  <span className="vg-dcard__media">
                    <img src={d.photo} alt="" loading="lazy" />
                    <span className={"vg-dcard__sev vg-dcard__sev--" + d.severity}>
                      <d.icon aria-hidden="true" />
                      {tx(SEVERITY[d.severity].label)}
                    </span>
                  </span>
                  <span className="vg-dcard__body">
                    <span className="vg-dcard__k">{tx(d.label)}</span>
                    <span className="vg-dcard__title">{tx(d.title)}</span>
                    <span className="vg-dcard__text">{tx(d.blurb)}</span>
                    <span className="vg-dcard__row">
                      <b>{t("For", "Kimin üçün")}</b>
                      {tx(d.for)}
                    </span>
                  </span>
                </Link>
              </Rv>
            ))}
          </div>
        </div>
      </section>

      <section className="ph-sec ph-sec--tight">
        <div className="lp-shell">
          <Rv className="ph-band">
            <div>
              <h2>{t("See them on a ward", "Şöbədə baxın")}</h2>
              <p>{t("Sign in to the demo ward as a nurse, raise an alert and answer it.", "Demo şöbəyə tibb bacısı kimi daxil olun, xəbərdarlıq yaradın və cavablandırın.")}</p>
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
