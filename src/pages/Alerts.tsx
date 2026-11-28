import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { BellRing, Download, FileSpreadsheet, FileText, Footprints, Zap } from "lucide-react";
import { activeEvents, escalated, useWard } from "@/contexts/WardContext";
import { Page, PageHead, Seg } from "@/components/console/kit";
import CameraFeed from "@/components/cctv/CameraFeed";
import CloseForm from "@/components/palata/CloseForm";
import { StatusPill } from "@/components/palata/bits";
import { DETECTIONS, detectionOf } from "@/data/detections";
import { bedOf, cameraOf, medianResponse, patientOf, roomOf, wardOf, type WardEvent } from "@/data/ward";
import { clock, dayAndTime, dayLabel, seconds, since, stopwatch, useNow } from "@/hooks/useNow";
import { alertsCsv, alertsWorkbook, download } from "@/lib/exportAlerts";
import { useLang } from "@/i18n";

type Filter = "all" | "waiting" | "resolved" | "false";

const matches = (e: WardEvent, f: Filter) =>
  f === "all" ||
  (f === "waiting" && (e.status === "open" || e.status === "acknowledged")) ||
  (f === "resolved" && e.status === "resolved") ||
  (f === "false" && e.status === "false");

function ExportMenu({ events, title }: { events: WardEvent[]; title: string }) {
  const { t } = useLang();
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => !root.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);
  const stamp = new Date().toISOString().slice(0, 10);
  return (
    <div className="topbar__pop-anchor" ref={root}>
      <button className="btn btn--ghost" onClick={() => setOpen((o) => !o)} aria-expanded={open} disabled={!events.length}>
        <Download />
        {t("Export", "İxrac")}
      </button>
      <AnimatePresence>
        {open ? (
          <motion.div className="popover popover--right" initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.16 }}>
            <button
              className="popover__row"
              onClick={() => {
                download(alertsWorkbook(events, title), `alerts-${stamp}.xlsx`);
                setOpen(false);
              }}
            >
              <FileSpreadsheet size={15} />
              <span className="popover__title">Excel</span>
            </button>
            <button
              className="popover__row"
              onClick={() => {
                download(alertsCsv(events), `alerts-${stamp}.csv`);
                setOpen(false);
              }}
            >
              <FileText size={15} />
              <span className="popover__title">CSV</span>
            </button>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}

/** One line of the alert timeline. */
function Line({ e, on, onPick, now }: { e: WardEvent; on: boolean; onPick: () => void; now: number }) {
  const { tx } = useLang();
  const d = detectionOf(e.kind);
  const p = patientOf(e.patientId);
  const active = e.status === "open" || e.status === "acknowledged";
  return (
    <button className={"al-line" + (on ? " is-on" : "") + (e.status === "open" ? " is-open" : "") + (active ? " is-active" : "")} onClick={onPick} id={`ev-${e.id}`}>
      <span className={"al-line__time" + (active ? " is-live" : "")}>{active ? stopwatch(e.at, now) : clock(e.at)}</span>
      <span className={"al-line__dot al-line__dot--" + (d?.severity ?? "routine")} aria-hidden="true">
        {d ? <d.icon /> : null}
      </span>
      <span className="al-line__say">
        <b>{d ? tx(d.title) : ""}</b>
        <em>
          {tx(roomOf(e.roomId)?.name)}
          {p ? ` · ${p.name}` : ""}
        </em>
      </span>
      <span className="al-line__resp">{e.ackAt && !active ? seconds((e.ackAt - e.at) / 1000) : e.status === "acknowledged" ? e.ackBy : ""}</span>
      <StatusPill status={e.status} escalated={escalated(e, now)} />
    </button>
  );
}

/** The chosen alert: the room's camera at that moment, the facts, and the ways to close it. */
function Detail({ e, now }: { e: WardEvent; now: number }) {
  const { t, tx } = useLang();
  const { acknowledge } = useWard();
  const d = detectionOf(e.kind);
  const p = patientOf(e.patientId);
  const room = roomOf(e.roomId);
  const cam = cameraOf(e.cameraId);
  const active = e.status === "open" || e.status === "acknowledged";
  return (
    <div className="al-detail">
      <div className="al-detail__head">
        <span className={"al-line__dot al-line__dot--" + (d?.severity ?? "routine") + " al-detail__ico"} aria-hidden="true">
          {d ? <d.icon /> : null}
        </span>
        <div>
          <h2>{d ? tx(d.title) : ""}</h2>
          <p>
            {dayAndTime(e.at)} · {since(e.at, now)}
          </p>
        </div>
        <StatusPill status={e.status} escalated={escalated(e, now)} />
      </div>

      {cam ? <CameraFeed camera={cam} event={active ? e : null} size="tile" /> : null}

      <dl className="facts">
        <div>
          <dt>{t("Room", "Palata")}</dt>
          <dd>
            {tx(room?.name)}
            {p ? ` · ${tx(bedOf(p.bedId)?.label)}` : ""}
          </dd>
        </div>
        {p ? (
          <div>
            <dt>{t("Patient", "Xəstə")}</dt>
            <dd>
              <Link to={`/patients/${p.id}`}>{p.name}</Link>, {p.age} · {tx(p.reason)}
            </dd>
          </div>
        ) : null}
        <div>
          <dt>{t("Nurse", "Tibb bacısı")}</dt>
          <dd>{e.ackBy ?? p?.nurse ?? "—"}</dd>
        </div>
        {e.ackAt ? (
          <div>
            <dt>{t("Answered in", "Cavab vaxtı")}</dt>
            <dd>{seconds((e.ackAt - e.at) / 1000)}</dd>
          </div>
        ) : null}
        <div>
          <dt>{t("Model", "Model")}</dt>
          <dd>{Math.round(e.confidence * 100)}%</dd>
        </div>
        {e.outcome ? (
          <div>
            <dt>{t("Note", "Qeyd")}</dt>
            <dd>{tx(e.outcome)}</dd>
          </div>
        ) : null}
      </dl>

      {e.status === "open" ? (
        <button className="btn btn--primary btn--block al-detail__go" onClick={() => acknowledge(e.id)}>
          <Footprints />
          {t("On my way", "Yoldayam")}
        </button>
      ) : null}
      {active ? <CloseForm key={e.id} event={e} /> : null}
    </div>
  );
}

/**
 * The alert inbox: a timeline on the left (what is waiting at the top, then today and the
 * night before, each line with its time, what, where and status), and the chosen alert on
 * the right with its camera and the ways to close it.
 */
export default function Alerts() {
  const { events, wardId, simulate } = useWard();
  const { t, tx } = useLang();
  const now = useNow(1000);
  const [params, setParams] = useSearchParams();
  const [filter, setFilter] = useState<Filter>("all");
  const kind = params.get("kind") ?? "all";
  const focus = params.get("e");

  // An alert opened from a notification may be on the other ward: show that ward then.
  const focused = focus ? events.find((e) => e.id === focus) : undefined;
  const scopeWard = focused ? roomOf(focused.roomId)?.wardId ?? wardId : wardId;
  const ward = wardOf(scopeWard)!;

  const mine = useMemo(() => events.filter((e) => roomOf(e.roomId)?.wardId === scopeWard), [events, scopeWard]);
  const shown = mine.filter((e) => matches(e, filter) && (kind === "all" || e.kind === kind));
  const waiting = activeEvents(shown);
  const rest = shown.filter((e) => e.status !== "open" && e.status !== "acknowledged");
  const days = rest.reduce<{ label: string; items: WardEvent[] }[]>((acc, e) => {
    const label = dayLabel(e.at);
    const last = acc[acc.length - 1];
    if (last && last.label === label) last.items.push(e);
    else acc.push({ label, items: [e] });
    return acc;
  }, []);

  const [picked, setPicked] = useState<string | null>(focus);
  const selected = shown.find((e) => e.id === picked) ?? waiting[0] ?? rest[0];

  useEffect(() => {
    if (focus) setPicked(focus);
  }, [focus]);

  const waitingCount = mine.filter((e) => e.status === "open" || e.status === "acknowledged").length;

  return (
    <Page>
      <PageHead
        title={t("Alerts", "Xəbərdarlıqlar")}
        actions={
          <>
            <ExportMenu events={shown} title={`${tx(ward.name)} · ${t("alerts", "xəbərdarlıqlar")}`} />
            <button className="btn btn--primary" onClick={() => simulate()}>
              <Zap />
              {t("Simulate", "Simulyasiya")}
            </button>
          </>
        }
      />

      <div className="figs figs--static">
        <div className="figs__item">
          <b className="tnum">{waitingCount}</b>
          <span>{t("Waiting", "Gözləyir")}</span>
        </div>
        <div className="figs__item">
          <b className="tnum">{mine.length}</b>
          <span>{t("In 24 hours", "24 saatda")}</span>
        </div>
        <div className="figs__item">
          <b className="tnum">{seconds(medianResponse(mine))}</b>
          <span>{t("Median answer", "Median cavab")}</span>
        </div>
        <div className="figs__item">
          <b className="tnum">{mine.filter((e) => e.status === "false").length}</b>
          <span>{t("False alarms", "Yanlış siqnal")}</span>
        </div>
      </div>

      <div className="al">
        <section className="al__list" aria-label={t("Alert timeline", "Xəbərdarlıqlar")}>
          <div className="al__bar">
            <Seg<Filter>
              id="alerts"
              value={filter}
              onChange={setFilter}
              options={[
                { value: "all", label: t("All", "Hamısı") },
                { value: "waiting", label: t("Waiting", "Gözləyir") },
                { value: "resolved", label: t("Resolved", "Həll olunub") },
                { value: "false", label: t("False", "Yanlış") },
              ]}
            />
            <label className="v-select al__kind">
              <select
                value={kind}
                onChange={(e) => {
                  const next = new URLSearchParams(params);
                  if (e.target.value === "all") next.delete("kind");
                  else next.set("kind", e.target.value);
                  next.delete("e");
                  setParams(next, { replace: true });
                }}
                aria-label={t("Kind", "Növ")}
              >
                <option value="all">{t("Every kind", "Bütün növlər")}</option>
                {DETECTIONS.map((d) => (
                  <option key={d.key} value={d.key}>
                    {tx(d.title)}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {waiting.length ? (
            <div className="al__group">
              <h3>
                <i className="al__pulse" aria-hidden="true" />
                {t("Now", "İndi")}
              </h3>
              {waiting.map((e) => (
                <Line key={e.id} e={e} on={selected?.id === e.id} onPick={() => setPicked(e.id)} now={now} />
              ))}
            </div>
          ) : null}

          {days.map((g) => (
            <div className="al__group" key={g.label}>
              <h3>{g.label}</h3>
              {g.items.map((e) => (
                <Line key={e.id} e={e} on={selected?.id === e.id} onPick={() => setPicked(e.id)} now={now} />
              ))}
            </div>
          ))}

          {!shown.length ? (
            <div className="al__empty">
              <BellRing aria-hidden="true" />
              {t("Nothing here.", "Burada heç nə yoxdur.")}
            </div>
          ) : null}
        </section>

        <aside className="al__side">{selected ? <Detail e={selected} now={now} /> : null}</aside>
      </div>
    </Page>
  );
}
