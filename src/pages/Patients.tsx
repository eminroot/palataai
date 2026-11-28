import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ChevronRight, Search } from "lucide-react";
import { activeEvents, useWard } from "@/contexts/WardContext";
import { Page, PageHead, Rise } from "@/components/console/kit";
import { RiskPill, StatePill } from "@/components/palata/bits";
import { DETECTIONS, detectionOf } from "@/data/detections";
import { BEDS, CAMERAS, PATIENTS, ROOMS, patientOf, wardOf, type Patient } from "@/data/ward";
import { stopwatch, useNow } from "@/hooks/useNow";
import { useLang } from "@/i18n";
import { turnIn } from "./Dashboard";

type Filter = "all" | "high" | "up" | "turns";

/**
 * The ward as a census board: one row per bed, grouped by room, the way the board at the
 * nurses' station reads. Each column is one thing (status, fall risk, turning, what is
 * watched, the nurse), and every status is the same badge, so the eye runs down a column.
 * The figures above filter it.
 */
export default function Patients() {
  const { live, wardId, watchOf, events } = useWard();
  const { t, tx, lang } = useLang();
  const navigate = useNavigate();
  const now = useNow(1000);
  const [filter, setFilter] = useState<Filter>("all");
  const [q, setQ] = useState("");
  const ward = wardOf(wardId)!;
  const active = activeEvents(events);

  const all = PATIENTS.filter((p) => p.wardId === wardId);
  const isUp = (p: Patient) => ["out-of-bed", "sitting", "away"].includes(live[p.id]?.state ?? p.state);
  const turnLate = (p: Patient) => {
    const m = turnIn(p, live[p.id]?.lastTurnAt, now);
    return m != null && m <= 15;
  };
  const keep = (p: Patient) =>
    (filter === "all" || (filter === "high" && p.risk === "high") || (filter === "up" && isUp(p)) || (filter === "turns" && turnLate(p))) &&
    (!q.trim() || `${p.name} ${tx(p.reason)}`.toLowerCase().includes(q.trim().toLowerCase()));

  const figures: [Filter, number, string][] = [
    ["all", all.length, t("Patients", "Xəstə")],
    ["high", all.filter((p) => p.risk === "high").length, t("High fall risk", "Yüksək yıxılma riski")],
    ["up", all.filter(isUp).length, t("Out of bed", "Çarpayıdan qalxıb")],
    ["turns", all.filter(turnLate).length, t("Turn due", "Çevirmə vaxtı")],
  ];

  const rooms = ROOMS.filter((r) => r.wardId === wardId && r.kind !== "corridor");
  const filtering = filter !== "all" || q.trim() !== "";

  return (
    <Page>
      <PageHead
        title={t("Patients", "Xəstələr")}
        actions={
          <label className="vg-search">
            <Search size={15} strokeWidth={1.6} />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("Name or diagnosis", "Ad və ya diaqnoz")} aria-label={t("Search patients", "Xəstə axtar")} />
          </label>
        }
      />

      <Rise>
        <div className="figs" role="group" aria-label={t("Filter", "Süzgəc")}>
          {figures.map(([key, n, label]) => (
            <button key={key} className={"figs__item" + (filter === key ? " is-on" : "") + (key !== "all" && n > 0 ? ` figs__item--${key}` : "")} onClick={() => setFilter(key)} aria-pressed={filter === key}>
              <b className="tnum">{n}</b>
              <span>{label}</span>
            </button>
          ))}
        </div>
      </Rise>

      <Rise delay={0.04}>
        <div className="cb" role="table" aria-label={t(`Beds on ${ward.name.en}`, `${ward.name.az} çarpayıları`)}>
          <div className="cb__head" role="row">
            <span role="columnheader">{t("Bed", "Çarpayı")}</span>
            <span role="columnheader">{t("Patient", "Xəstə")}</span>
            <span role="columnheader">{t("Status", "Vəziyyət")}</span>
            <span role="columnheader">{t("Fall risk", "Yıxılma riski")}</span>
            <span role="columnheader">{t("Turning", "Çevirmə")}</span>
            <span role="columnheader">{t("Watching", "İzlənir")}</span>
            <span role="columnheader">{t("Nurse", "Tibb bacısı")}</span>
          </div>

          {rooms.map((room) => {
            const beds = BEDS.filter((b) => b.roomId === room.id).filter((b) => {
              const p = patientOf(b.patientId);
              return p ? keep(p) : !filtering;
            });
            if (!beds.length) return null;
            const cam = CAMERAS.find((c) => c.id === room.cameraId);
            return (
              <div className="cb__room" key={room.id} role="rowgroup">
                <div className="cb__roomhead" role="row">
                  <b>{tx(room.name)}</b>
                  {cam ? (
                    <Link to={`/live/${cam.id}`} className={"cb__cam cb__cam--" + cam.status}>
                      <i aria-hidden="true" />
                      {cam.status === "online" ? t("Camera", "Kamera") : cam.status === "lagging" ? t("Camera slow", "Kamera yavaşdır") : t("Camera down", "Kamera sönüb")}
                    </Link>
                  ) : null}
                </div>

                {beds.map((b) => {
                  const p = patientOf(b.patientId);
                  const bedNo = (lang === "az" ? b.label.az : b.label.en).split(" ").pop();
                  if (!p) {
                    return (
                      <div className="cb__row cb__row--empty" role="row" key={b.id}>
                        <span className="cb__bed" role="cell">
                          {bedNo}
                        </span>
                        <span role="cell" className="cb__emptytext">
                          {t("Empty, ready for an admission", "Boşdur, qəbula hazırdır")}
                        </span>
                      </div>
                    );
                  }
                  const l = live[p.id];
                  const ev = active.find((e) => e.patientId === p.id);
                  const d = ev ? detectionOf(ev.kind) : undefined;
                  const m = turnIn(p, l?.lastTurnAt, now);
                  const watch = watchOf(p.id);
                  const pct = p.turnEvery && l?.lastTurnAt ? Math.min(100, ((now - l.lastTurnAt) / (p.turnEvery * 60_000)) * 100) : 0;
                  return (
                    <div
                      className={"cb__row" + (ev ? " has-event" : "")}
                      role="row"
                      key={b.id}
                      tabIndex={0}
                      onClick={() => navigate(`/patients/${p.id}`)}
                      onKeyDown={(e) => e.key === "Enter" && navigate(`/patients/${p.id}`)}
                    >
                      <span className="cb__bed" role="cell">
                        {bedNo}
                      </span>
                      <span className="cb__who" role="cell">
                        <b>{p.name}</b>
                        <em>
                          {p.age} · {p.sex === "F" ? t("F", "Q") : t("M", "K")} · {tx(p.reason)}
                        </em>
                        {ev && d ? (
                          <span className={"cb__event cb__event--" + d.severity}>
                            <d.icon aria-hidden="true" />
                            {tx(d.title)} · {stopwatch(ev.at, now)}
                          </span>
                        ) : null}
                      </span>
                      <span role="cell" data-label={t("Status", "Vəziyyət")}>
                        <StatePill state={l?.state ?? p.state} />
                      </span>
                      <span role="cell" className="cb__risk" data-label={t("Fall risk", "Yıxılma riski")}>
                        <RiskPill risk={p.risk} />
                        <small>Morse {p.morse}</small>
                      </span>
                      <span role="cell" className="cb__turn" data-label={t("Turning", "Çevirmə")}>
                        {m != null ? (
                          <>
                            <i className={"cb__bar" + (m <= 0 ? " is-late" : m <= 15 ? " is-soon" : "")}>
                              <b style={{ width: `${pct}%` }} />
                            </i>
                            <small className={m <= 0 ? "is-late" : ""}>
                              {m <= 0 ? t(`${-m} min late`, `${-m} dəq gecikir`) : m < 60 ? t(`in ${m} min`, `${m} dəq sonra`) : t(`in ${Math.floor(m / 60)} h ${m % 60} min`, `${Math.floor(m / 60)} saat ${m % 60} dəq sonra`)}
                            </small>
                          </>
                        ) : (
                          <small className="cb__none">—</small>
                        )}
                      </span>
                      <span role="cell" className="cb__watch" data-label={t("Watching", "İzlənir")}>
                        {DETECTIONS.filter((x) => watch.includes(x.key) && x.key !== "rounding").map((x) => (
                          <i key={x.key} className={"cb__wi cb__wi--" + x.severity} title={tx(x.title)}>
                            <x.icon aria-hidden="true" />
                          </i>
                        ))}
                      </span>
                      <span role="cell" className="cb__nurse" data-label={t("Nurse", "Tibb bacısı")}>
                        {p.nurse}
                        <ChevronRight aria-hidden="true" />
                      </span>
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
      </Rise>
    </Page>
  );
}
