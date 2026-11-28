import React, { useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { Plus, RefreshCw, Video, Wifi } from "lucide-react";
import { Notice, Page, PageHead, Panel, Rise, Seg } from "@/components/console/kit";
import CameraFeed from "@/components/cctv/CameraFeed";
import { Pill } from "@/components/palata/bits";
import { CAMERAS, WARDS, bedsIn, roomOf, wardOf, type CameraStatus } from "@/data/ward";
import { useLang } from "@/i18n";

type Filter = "all" | CameraStatus;

/** Every camera in the hospital and whether it is working, for administrators. */
export default function Cameras() {
  const { t, tx } = useLang();
  const [filter, setFilter] = useState<Filter>("all");
  const [checking, setChecking] = useState(false);
  const shown = CAMERAS.filter((c) => filter === "all" || c.status === filter);
  const online = CAMERAS.filter((c) => c.status === "online").length;
  const slow = CAMERAS.filter((c) => c.status === "lagging").length;
  const down = CAMERAS.filter((c) => c.status === "offline");
  const STATUS: Record<CameraStatus, [string, "green" | "amber" | "red"]> = {
    online: [t("Online", "İşləyir"), "green"],
    lagging: [t("Slow", "Yavaş"), "amber"],
    offline: [t("Down", "Sönüb"), "red"],
  };

  return (
    <Page>
      <PageHead
        title={t("Cameras", "Kameralar")}
        actions={
          <>
            <button
              className="btn btn--ghost"
              disabled={checking}
              onClick={() => {
                setChecking(true);
                window.setTimeout(() => {
                  setChecking(false);
                  toast(t(`Checked ${CAMERAS.length} cameras`, `${CAMERAS.length} kamera yoxlanıldı`), {
                    description: t(`${online} online, ${slow} slow, ${down.length} down`, `${online} işləyir, ${slow} yavaş, ${down.length} sönüb`),
                  });
                }, 1200);
              }}
            >
              <RefreshCw className={checking ? "spin" : undefined} />
              {checking ? t("Checking…", "Yoxlanılır…") : t("Check now", "İndi yoxla")}
            </button>
            <Link to="/setup#cameras" className="btn btn--primary">
              <Plus />
              {t("Add cameras", "Kamera əlavə et")}
            </Link>
          </>
        }
      />

      {down.length ? (
        <Notice tone="stop" icon={Wifi}>
          {t(
            `${down.map((c) => tx(c.name)).join(", ")}: no frames for ${Math.round((down[0].lastFrameSec ?? 0) / 60)} min. Rounds cover ${down.map((c) => tx(roomOf(c.roomId)?.name)).join(", ")}.`,
            `${down.map((c) => tx(c.name)).join(", ")}: ${Math.round((down[0].lastFrameSec ?? 0) / 60)} dəqiqədir kadr yoxdur. ${down.map((c) => tx(roomOf(c.roomId)?.name)).join(", ")} obxodla yoxlanılır.`,
          )}
        </Notice>
      ) : null}

      <Rise>
        <div className="figs figs--static">
          <div className="figs__item">
            <b className="tnum">
              {online}/{CAMERAS.length}
            </b>
            <span>{t("Online", "İşləyir")}</span>
          </div>
          <div className="figs__item">
            <b className="tnum">{slow}</b>
            <span>{t("Slow", "Yavaş")}</span>
          </div>
          <div className="figs__item">
            <b className="tnum">{down.length}</b>
            <span>{t("Down", "Sönüb")}</span>
          </div>
          <div className="figs__item">
            <b className="tnum">38%</b>
            <span>{t("Server load", "Server yükü")}</span>
          </div>
        </div>
      </Rise>

      <Rise delay={0.04}>
        <Panel
          title={t(`${shown.length} cameras`, `${shown.length} kamera`)}
          icon={Video}
          action={
            <Seg<Filter>
              id="cam-filter"
              value={filter}
              onChange={setFilter}
              options={[
                { value: "all", label: t("All", "Hamısı") },
                { value: "online", label: t("Online", "İşləyir") },
                { value: "lagging", label: t("Slow", "Yavaş") },
                { value: "offline", label: t("Down", "Sönüb") },
              ]}
            />
          }
        >
          <div className="vg-camtable" role="table" aria-label={t("Cameras", "Kameralar")}>
            <div className="vg-camtable__head" role="row">
              <span role="columnheader">{t("Camera", "Kamera")}</span>
              <span role="columnheader">{t("Ward", "Şöbə")}</span>
              <span role="columnheader">{t("Stream", "Yayım")}</span>
              <span role="columnheader">{t("Address", "Ünvan")}</span>
              <span role="columnheader">{t("Status", "Vəziyyət")}</span>
            </div>
            {shown.map((c) => {
              const [label, tone] = STATUS[c.status];
              const beds = bedsIn(c.roomId).length;
              return (
                <div className="vg-camtable__row" role="row" key={c.id}>
                  <span role="cell" className="vg-camtable__cam">
                    <span className="vg-camtable__thumb">
                      <CameraFeed camera={c} size="mini" still zones={false} event={null} />
                    </span>
                    <span>
                      <Link to={`/live/${c.id}`}>{tx(c.name)}</Link>
                      <em>
                        {tx(c.mount)} · {beds ? t(`${beds} bed${beds === 1 ? "" : "s"}`, `${beds} çarpayı`) : t("corridor", "dəhliz")} · {c.installed}
                      </em>
                    </span>
                  </span>
                  <span role="cell">{tx(wardOf(c.wardId)?.name)}</span>
                  <span role="cell" className="tnum">
                    {c.resolution} · {c.fps}
                  </span>
                  <span role="cell">
                    <code>rtsp://{c.ip}/stream1</code>
                  </span>
                  <span role="cell">
                    <Pill tone={tone}>{label}</Pill>
                  </span>
                </div>
              );
            })}
          </div>
        </Panel>
      </Rise>

      <Rise delay={0.06}>
        <Panel title={t("Wards", "Şöbələr")} icon={Video}>
          <ul className="vg-wardlist">
            {WARDS.map((w) => {
              const cams = CAMERAS.filter((c) => c.wardId === w.id);
              return (
                <li key={w.id}>
                  <b>
                    {tx(w.name)} · {tx(w.specialty)}
                  </b>
                  <span>
                    {t(`${cams.length} cameras · ${cams.filter((c) => c.status === "online").length} online · charge nurse ${w.charge}`, `${cams.length} kamera · ${cams.filter((c) => c.status === "online").length} işləyir · baş tibb bacısı ${w.charge}`)}
                  </span>
                  <Pill tone="green">{t("Live", "Aktiv")}</Pill>
                </li>
              );
            })}
          </ul>
        </Panel>
      </Rise>
    </Page>
  );
}
