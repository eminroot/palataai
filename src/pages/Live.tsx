import React, { useState } from "react";
import { Link } from "react-router-dom";
import { Cctv, Grid2x2, LayoutGrid, Rows3, Zap } from "lucide-react";
import { activeEvents, useWard } from "@/contexts/WardContext";
import { Empty, Page, PageHead, Rise, Seg } from "@/components/console/kit";
import CameraFeed from "@/components/cctv/CameraFeed";
import PrivacySwitch from "@/components/palata/PrivacySwitch";
import { LiveMark } from "@/components/palata/bits";
import { CAMERAS, STATE_LABEL, roomOf } from "@/data/ward";
import { useLang } from "@/i18n";

type Filter = "all" | "hot" | "rooms" | "corridors";
type Size = "l" | "m" | "s";

/** The camera wall: every camera on the ward with what the model sees drawn on it. */
export default function Live() {
  const { events, wardId, live, simulate, bedsIn, patientOf } = useWard();
  const { t, tx } = useLang();
  const [filter, setFilter] = useState<Filter>("all");
  const [size, setSize] = useState<Size>("m");
  const active = activeEvents(events);
  const hotHere = active.filter((e) => roomOf(e.roomId)?.wardId === wardId).length;

  const cams = CAMERAS.filter((c) => c.wardId === wardId)
    .filter((c) => {
      const kind = roomOf(c.roomId)?.kind;
      if (filter === "hot") return active.some((e) => e.cameraId === c.id) || c.status !== "online";
      if (filter === "rooms") return kind !== "corridor";
      if (filter === "corridors") return kind === "corridor";
      return true;
    })
    .sort((a, b) => (filter === "hot" ? Number(active.some((e) => e.cameraId === b.id)) - Number(active.some((e) => e.cameraId === a.id)) : 0));

  return (
    <Page>
      <PageHead
        title={t("Live cameras", "Canlı kameralar")}
        actions={
          <>
            <button className="btn btn--ghost" onClick={() => simulate()}>
              <Zap />
              {t("Simulate", "Simulyasiya")}
            </button>
            <PrivacySwitch />
          </>
        }
      />

      <Rise>
        <div className="vg-toolbar">
          <LiveMark label={t(`${cams.length} cameras`, `${cams.length} kamera`)} />
          <Seg<Filter>
            id="live-filter"
            value={filter}
            onChange={setFilter}
            options={[
              { value: "all", label: t("All", "Hamısı") },
              { value: "hot", label: `${t("Needs someone", "Kömək lazımdır")}${hotHere ? ` · ${hotHere}` : ""}` },
              { value: "rooms", label: t("Rooms", "Palatalar") },
              { value: "corridors", label: t("Corridors", "Dəhlizlər") },
            ]}
          />
          <span className="vg-toolbar__gap" />
          <Seg<Size>
            id="live-size"
            value={size}
            onChange={setSize}
            options={[
              { value: "l", label: <Rows3 size={15} aria-label={t("Large", "Böyük")} /> },
              { value: "m", label: <Grid2x2 size={15} aria-label={t("Medium", "Orta")} /> },
              { value: "s", label: <LayoutGrid size={15} aria-label={t("Small", "Kiçik")} /> },
            ]}
          />
        </div>
      </Rise>

      <Rise delay={0.04}>
        {cams.length ? (
          <div className={"vg-wall vg-wall--" + size} data-tour="wall">
            {cams.map((c) => {
              const beds = bedsIn(c.roomId);
              return (
                <div key={c.id} className="vg-wall__cell">
                  <CameraFeed camera={c} to={`/live/${c.id}`} size={size === "s" ? "mini" : "tile"} />
                  <div className="vg-wall__cap">
                    <Link to={`/live/${c.id}`}>{tx(roomOf(c.roomId)?.name)}</Link>
                    <span>
                      {beds.length
                        ? beds
                            .map((b) => {
                              const p = patientOf(b.patientId);
                              return p ? `${p.name} · ${tx(STATE_LABEL[live[p.id]?.state ?? p.state]).toLowerCase()}` : `${tx(b.label)} · ${t("empty", "boş")}`;
                            })
                            .join(", ")
                        : c.status === "offline"
                          ? t("Not watched until the camera is back", "Kamera qayıdana qədər izlənmir")
                          : t("Corridor", "Dəhliz")}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <Empty icon={Cctv} title={t("Nothing here", "Burada heç nə yoxdur")} />
        )}
      </Rise>
    </Page>
  );
}
