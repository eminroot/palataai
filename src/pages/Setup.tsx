import React, { useState } from "react";
import { toast } from "sonner";
import { motion } from "framer-motion";
import { BellRing, Check, ClipboardList, Cpu, KeyRound, Loader2, Radar, ScanEye, Server, SlidersHorizontal, Video } from "lucide-react";
import { useWard } from "@/contexts/WardContext";
import { Page, PageHead, Panel, Rise } from "@/components/console/kit";
import CameraFeed from "@/components/cctv/CameraFeed";
import { Pill } from "@/components/palata/bits";
import { CAMERAS, HOSPITAL, WARDS, cameraOf } from "@/data/ward";
import { dayAndTime } from "@/hooks/useNow";
import { useLang } from "@/i18n";

/**
 * For administrators: the server, connecting the next ward in four steps, who has access,
 * and the audit log. The ward wizard runs on sample data: "scanning" finds a set of made-up
 * cameras and "Go live" only says it would.
 */

const FOUND = [
  { ip: "10.41.4.11", room: "1", res: "1920 × 1080" },
  { ip: "10.41.4.12", room: "2", res: "1920 × 1080" },
  { ip: "10.41.4.13", room: "3", res: "2560 × 1440" },
  { ip: "10.41.4.14", room: "4", res: "1920 × 1080" },
  { ip: "10.41.4.15", room: "5", res: "2560 × 1440" },
  { ip: "10.41.4.21", room: "C", res: "1920 × 1080" },
];

export default function Setup() {
  const { audit } = useWard();
  const { t, tx } = useLang();
  const [step, setStep] = useState(0);
  const [scan, setScan] = useState<"idle" | "busy" | "done">("idle");
  const [picked, setPicked] = useState<string[]>(FOUND.map((f) => f.ip));
  const roomName = (r: string) => (r === "C" ? t("Corridor", "Dəhliz") : t(`Room ${r}`, `Palata ${r}`));
  const [names, setNames] = useState<Record<string, string>>(() => Object.fromEntries(FOUND.map((f) => [f.ip, roomName(f.room)])));
  const [zones, setZones] = useState<"none" | "busy" | "done">("none");
  const [route, setRoute] = useState({ first: "own", after: "2", urgent: "ward", quiet: "22:00-07:00" });
  const [live, setLive] = useState(false);
  const sampleCam = cameraOf("cam-3b-01")!;

  const STEPS = [
    { icon: Radar, title: t("Find the cameras", "Kameraları tapın") },
    { icon: ClipboardList, title: t("Name the rooms", "Palataları adlandırın") },
    { icon: ScanEye, title: t("Draw the zones", "Zonaları çəkin") },
    { icon: BellRing, title: t("Route the alerts", "Xəbərdarlıqları yönləndirin") },
  ];

  const doScan = () => {
    setScan("busy");
    window.setTimeout(() => setScan("done"), 1400);
  };
  const doZones = () => {
    setZones("busy");
    window.setTimeout(() => setZones("done"), 1300);
  };
  const canNext = [scan === "done" && picked.length > 0, picked.every((ip) => names[ip]?.trim()), zones === "done", true][step];

  return (
    <Page>
      <PageHead title={t("Hospital setup", "Xəstəxana ayarları")} />

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Rise className="xl:col-span-1">
          <Panel title={t("Server", "Server")} icon={Server} action={<Pill tone="green">{t("Online", "İşləyir")}</Pill>}>
            <dl className="facts">
              <div>
                <dt>{t("Where", "Harada")}</dt>
                <dd>{tx(HOSPITAL.server)}</dd>
              </div>
              <div>
                <dt>{t("Reads from", "Mənbə")}</dt>
                <dd>{tx(HOSPITAL.nvr)}</dd>
              </div>
              <div>
                <dt>{t("Streams", "Yayımlar")}</dt>
                <dd>
                  {CAMERAS.filter((c) => c.status !== "offline").length} / {CAMERAS.length}
                </dd>
              </div>
              <div>
                <dt>{t("Models", "Modellər")}</dt>
                <dd>{t("Pose 2.3 · bed zone 1.4 · fall 1.1", "Poza 2.3 · çarpayı zonası 1.4 · yıxılma 1.1")}</dd>
              </div>
              <div>
                <dt>{t("Event clips", "Hadisə klipləri")}</dt>
                <dd>{t("Kept 72 hours", "72 saat saxlanılır")}</dd>
              </div>
            </dl>
          </Panel>
        </Rise>

        <Rise delay={0.04} className="xl:col-span-2">
          <Panel title={t("Connect a ward: 4C · Cardiology", "Şöbə qoşun: 4C · Kardiologiya")} icon={Cpu} id="cameras">
            <ol className="vg-wiz">
              {STEPS.map((s, i) => (
                <li key={s.title} className={"vg-wiz__step" + (i === step ? " is-now" : i < step || live ? " is-done" : "")}>
                  <button onClick={() => i <= step && setStep(i)} disabled={i > step}>
                    <span className="vg-wiz__n">{i < step || live ? <Check /> : i + 1}</span>
                    <span>
                      <b>{s.title}</b>
                    </span>
                  </button>
                </li>
              ))}
            </ol>

            <div className="vg-wiz__body">
              {step === 0 ? (
                scan !== "done" ? (
                  <div className="vg-wiz__cta">
                    <button className="btn btn--primary" onClick={doScan} disabled={scan === "busy"}>
                      {scan === "busy" ? <Loader2 className="spin" /> : <Radar />}
                      {scan === "busy" ? t("Asking the recorder…", "Qeydiyyatçı soruşulur…") : t("Scan the recorder", "Qeydiyyatçını skan et")}
                    </button>
                  </div>
                ) : (
                  <ul className="vg-found">
                    {FOUND.map((f, i) => (
                      <motion.li key={f.ip} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }}>
                        <label>
                          <input type="checkbox" checked={picked.includes(f.ip)} onChange={(e) => setPicked((p) => (e.target.checked ? [...p, f.ip] : p.filter((x) => x !== f.ip)))} />
                          <Video size={15} />
                          <span>
                            <b>4C · {roomName(f.room)}</b>
                            <em>
                              rtsp://{f.ip}/stream1 · {f.res}
                            </em>
                          </span>
                        </label>
                      </motion.li>
                    ))}
                  </ul>
                )
              ) : null}

              {step === 1 ? (
                <div className="vg-namegrid">
                  {FOUND.filter((f) => picked.includes(f.ip)).map((f) => (
                    <label key={f.ip} className="v-field">
                      <span>{f.ip}</span>
                      <input value={names[f.ip] ?? ""} onChange={(e) => setNames({ ...names, [f.ip]: e.target.value })} />
                    </label>
                  ))}
                </div>
              ) : null}

              {step === 2 ? (
                <div className="vg-zonestep">
                  <div className="vg-zonestep__feed">
                    <CameraFeed camera={sampleCam} size="tile" event={null} zones={zones === "done"} privacy="clear" still />
                  </div>
                  <div className="vg-wiz__cta">
                    <button className="btn btn--primary" onClick={doZones} disabled={zones !== "none"}>
                      {zones === "busy" ? <Loader2 className="spin" /> : zones === "done" ? <Check /> : <ScanEye />}
                      {zones === "busy"
                        ? t("Finding beds and doors…", "Çarpayı və qapılar axtarılır…")
                        : zones === "done"
                          ? t(`Zones drawn in ${picked.length} rooms`, `${picked.length} palatada zonalar çəkildi`)
                          : t("Find beds and doors", "Çarpayı və qapıları tap")}
                    </button>
                  </div>
                </div>
              ) : null}

              {step === 3 ? (
                <div className="vg-namegrid">
                  <label className="v-field">
                    <span>{t("Tell first", "Əvvəl kimə")}</span>
                    <select value={route.first} onChange={(e) => setRoute({ ...route, first: e.target.value })}>
                      <option value="own">{t("Patient's nurse", "Xəstənin tibb bacısına")}</option>
                      <option value="all">{t("Every nurse on the ward", "Şöbədəki bütün tibb bacılarına")}</option>
                      <option value="station">{t("Nurses' station only", "Yalnız posta")}</option>
                    </select>
                  </label>
                  <label className="v-field">
                    <span>{t("Escalate after", "Ötürmə vaxtı")}</span>
                    <select value={route.after} onChange={(e) => setRoute({ ...route, after: e.target.value })}>
                      {["1", "2", "3", "5"].map((m) => (
                        <option key={m} value={m}>
                          {t(`${m} min`, `${m} dəq`)}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="v-field">
                    <span>{t("Falls go to", "Yıxılmada kimə")}</span>
                    <select value={route.urgent} onChange={(e) => setRoute({ ...route, urgent: e.target.value })}>
                      <option value="ward">{t("Every nurse on the ward", "Şöbədəki bütün tibb bacılarına")}</option>
                      <option value="doctor">{t("Every nurse and the doctor on call", "Bütün tibb bacılarına və növbətçi həkimə")}</option>
                    </select>
                  </label>
                  <label className="v-field">
                    <span>{t("Quiet hours", "Gecə saatları")}</span>
                    <input value={route.quiet} onChange={(e) => setRoute({ ...route, quiet: e.target.value })} />
                  </label>
                </div>
              ) : null}

              <div className="v-form__acts vg-wiz__acts">
                {step > 0 ? (
                  <button className="btn btn--ghost" onClick={() => setStep(step - 1)}>
                    {t("Back", "Geri")}
                  </button>
                ) : null}
                {step < 3 ? (
                  <button className="btn btn--primary" disabled={!canNext} onClick={() => setStep(step + 1)}>
                    {t("Next", "Növbəti")}
                  </button>
                ) : (
                  <button
                    className="btn btn--primary"
                    disabled={live}
                    onClick={() => {
                      setLive(true);
                      toast.success(t("Ward 4C would now be live", "4C şöbəsi indi aktiv olardı"), {
                        description: t(`${picked.length} cameras. Nothing was changed: this is a sample.`, `${picked.length} kamera. Heç nə dəyişmədi: bu nümunədir.`),
                      });
                    }}
                  >
                    <SlidersHorizontal />
                    {live ? t("Live", "Aktivdir") : t("Go live", "İşə sal")}
                  </button>
                )}
              </div>
            </div>
          </Panel>
        </Rise>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Rise delay={0.06}>
          <Panel title={t("Access", "Giriş")} icon={KeyRound}>
            <ul className="vg-wardlist">
              <li>
                <b>{t("Nurses", "Tibb bacıları")}</b>
                <span>{t("Their own ward's cameras, alerts and patients", "Öz şöbələrinin kameraları, xəbərdarlıqları və xəstələri")}</span>
                <Pill>{WARDS.reduce((n, w) => n + w.nurses.length, 0)}</Pill>
              </li>
              <li>
                <b>{t("Charge nurses", "Baş tibb bacıları")}</b>
                <span>{t("Also escalations and the shift report", "Həmçinin ötürmələr və növbə hesabatı")}</span>
                <Pill>{WARDS.length}</Pill>
              </li>
              <li>
                <b>{t("Administrators", "Administratorlar")}</b>
                <span>{t("Cameras, wards, routing and access", "Kameralar, şöbələr, yönləndirmə və giriş")}</span>
                <Pill>2</Pill>
              </li>
            </ul>
          </Panel>
        </Rise>
        <Rise delay={0.08}>
          <Panel title={t("Audit log", "Audit jurnalı")} icon={ClipboardList}>
            <ul className="vg-audit">
              {audit.slice(0, 8).map((a, i) => (
                <li key={a.at + a.what.en + i}>
                  <time>{dayAndTime(a.at)}</time>
                  <span>
                    <b>{a.who}</b> {tx(a.what)}
                  </span>
                </li>
              ))}
            </ul>
          </Panel>
        </Rise>
      </div>
    </Page>
  );
}
