import React from "react";
import { Map as MapIcon } from "lucide-react";
import { Btn, Eyebrow, Rv } from "./primitives";
import WardMap from "@/components/ward/WardMap";
import { useWard } from "@/contexts/WardContext";
import { wardFigures } from "@/data/ward";
import { useNow } from "@/hooks/useNow";
import { useLang } from "@/i18n";

/** The landing page's ward band: the sample ward's plan, live, with every room in the
 *  state the console sees it. A room with an event waiting pulses red. */
export default function WardSection() {
  const { events, live } = useWard();
  const { t } = useLang();
  const now = useNow(10_000);
  const f = wardFigures(events, "3b");

  return (
    <section className="lp-sec lp-sec--pad v-mapband" id="ward">
      <div className="lp-shell">
        <Rv className="v-mapband__panel vg-wardband" data-tour="lp-map">
          <div className="v-mapband__map vg-wardband__map">
            <WardMap wardId="3b" events={events} live={live} now={now} compact />
          </div>
          <div className="v-mapband__say">
            <Eyebrow icon={MapIcon} tone="flat">
              {t("Ward plan", "Şöbə planı")}
            </Eyebrow>
            <div className="ph-figs">
              <div>
                <b>{f.patients}</b>
                <span>{t("patients", "xəstə")}</span>
              </div>
              <div>
                <b>{f.cameras}</b>
                <span>{t("cameras", "kamera")}</span>
              </div>
              <div>
                <b className="is-hot">{f.open}</b>
                <span>{t("waiting", "gözləyir")}</span>
              </div>
            </div>
            <p className="lp-lead">{t("The whole ward on one screen.", "Bütün şöbə bir ekranda.")}</p>
            <Btn to="/dashboard" label={t("Open the demo ward", "Demo şöbəni açın")} />
          </div>
        </Rv>
      </div>
    </section>
  );
}
