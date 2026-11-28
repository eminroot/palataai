import { ClipboardList, FlaskConical, Languages, UserCog } from "lucide-react";
import { useStation, type StationView } from "@/contexts/StationContext";
import { useWard } from "@/contexts/WardContext";
import { Page, PageHead, Panel, Rise, Seg } from "@/components/console/kit";
import { WARDS } from "@/data/ward";
import { dayAndTime } from "@/hooks/useNow";
import { useLang, type Lang } from "@/i18n";

export default function Settings() {
  const { staff, setStaff, displayName, view, setView } = useStation();
  const { simulation, setSimulation, wardId, setWardId, audit } = useWard();
  const { t, tx, lang, setLang } = useLang();
  const mine = audit.filter((a) => a.who === displayName).slice(0, 6);

  return (
    <Page>
      <PageHead title={t("Settings", "Parametrlər")} />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Rise delay={0.06}>
          <Panel title={t("Workstation", "İş stansiyası")} icon={UserCog}>
            <div className="v-form">
              <label className="v-field"><span>{t("Staff on duty", "Növbətçi əməkdaş")}</span><select value={staff} onChange={(e) => setStaff(e.target.value)}><option value="">{t("Nursing station", "Tibb bacısı postu")}</option>{WARDS.flatMap((w) => w.nurses).map((n) => <option key={n}>{n}</option>)}</select></label>
              <Seg<StationView>
                id="station-view"
                value={view}
                onChange={setView}
                options={[
                  { value: "nurse", label: t("Nurse", "Tibb bacısı") },
                  { value: "admin", label: t("Administrator", "Administrator") },
                ]}
              />
              <label className="v-field">
                <span>{t("Ward", "Şöbə")}</span>
                <select value={wardId} onChange={(e) => setWardId(e.target.value)}>
                  {WARDS.map((w) => (
                    <option key={w.id} value={w.id}>
                      {tx(w.name)} · {tx(w.specialty)}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </Panel>
        </Rise>

        <Rise delay={0.08}>
          <Panel title={t("Language and demo", "Dil və demo")} icon={Languages}>
            <div className="v-form">
              <Seg<Lang>
                id="lang"
                value={lang}
                onChange={setLang}
                options={[
                  { value: "az", label: "Azərbaycanca" },
                  { value: "en", label: "English" },
                ]}
              />
              <div className="v-form__acts">
                <FlaskConical size={16} />
                <Seg<"on" | "off">
                  id="simulation"
                  value={simulation ? "on" : "off"}
                  onChange={(v) => setSimulation(v === "on")}
                  options={[
                    { value: "on", label: t("Simulated alerts on", "Simulyasiya açıq") },
                    { value: "off", label: t("Off", "Bağlı") },
                  ]}
                />
              </div>
            </div>
          </Panel>
        </Rise>
      </div>

      <Rise delay={0.1}>
        <Panel title={t("Your activity", "Fəaliyyətiniz")} icon={ClipboardList}>
          {mine.length ? (
            <ul className="vg-audit">
              {mine.map((a, i) => (
                <li key={a.at + a.what.en + i}>
                  <time>{dayAndTime(a.at)}</time>
                  <span>{tx(a.what)}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="v-prose v-prose--quiet">{t("Nothing yet.", "Hələ heç nə yoxdur.")}</p>
          )}
        </Panel>
      </Rise>


    </Page>
  );
}
