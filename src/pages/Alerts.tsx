import React, { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, BedSingle, BellRing, Cctv, ChevronRight, Download, FileSpreadsheet, FileText, Footprints, MapPin, UserRound, Zap } from "lucide-react";
import { activeEvents, escalated, useWard } from "@/contexts/WardContext";
import { Page, PageHead } from "@/components/console/kit";
import CameraFeed from "@/components/cctv/CameraFeed";
import CareFacts from "@/components/ward/CareFacts";
import WardMap from "@/components/ward/WardMap";
import CloseForm from "@/components/palata/CloseForm";
import { RiskBadge, StateBadge, StatusBadge } from "@/components/palata/bits";
import { Avatar, NurseTag } from "@/components/ward/people";
import { DETECTIONS, SEVERITY, detectionOf } from "@/data/detections";
import { cameraOf, medianResponse, wardOf, type WardEvent } from "@/data/ward";
import { clock, dayAndTime, seconds, since, stopwatch, useNow } from "@/hooks/useNow";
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
  const { patients } = useWard();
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
                download(alertsWorkbook(events, title, patients), `alerts-${stamp}.xlsx`);
                setOpen(false);
              }}
            >
              <FileSpreadsheet size={15} />
              <span className="popover__title">Excel</span>
            </button>
            <button
              className="popover__row"
              onClick={() => {
                download(alertsCsv(events, patients), `alerts-${stamp}.csv`);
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

/**
 * One alert, opened from the bell, a toast or the list: where it is (the room on the plan and
 * its camera, live), who it is about (their face and care plan), and what has been done.
 */
function AlertDetail({ e, back }: { e: WardEvent; back: () => void }) {
  const { t, tx } = useLang();
  const { acknowledge, patientOf, roomOf, bedOf, events, live } = useWard();
  const now = useNow(1000);
  const d = detectionOf(e.kind)!;
  const p = patientOf(e.patientId);
  const room = roomOf(e.roomId);
  const ward = wardOf(room?.wardId);
  const cam = cameraOf(e.cameraId);
  const active = e.status === "open" || e.status === "acknowledged";
  const esc = escalated(e, now);
  const steps: [string, string, string?][] = [[t("Raised by the camera", "Kamera siqnal verdi"), clock(e.at), `${Math.round(e.confidence * 100)}%`]];
  if (esc) steps.push([t(`Escalated to ${ward?.charge}`, `${ward?.charge} xəbərdar edildi`), clock(e.at + 120_000)]);
  if (e.ackAt) steps.push([t(`${e.ackBy} on the way`, `${e.ackBy} yola düşdü`), clock(e.ackAt), seconds((e.ackAt - e.at) / 1000)]);
  if (e.resolvedAt) steps.push([e.status === "false" ? t("Marked as false alarm", "Yanlış siqnal kimi qeyd olundu") : t("Closed", "Bağlandı"), clock(e.resolvedAt), e.outcome ? tx(e.outcome) : undefined]);

  return (
    <Page className="wd-page wd-alert">
      <button className="wd-back" onClick={back}>
        <ArrowLeft aria-hidden="true" />
        {t("All alerts", "Bütün xəbərdarlıqlar")}
      </button>

      <header className={"wd-alert__head sev-" + (esc ? "urgent" : d.severity)}>
        <span className="wd-alert__ico">
          <d.icon aria-hidden="true" />
        </span>
        <div className="wd-alert__say">
          <div className="wd-alert__line">
            <h1>{tx(d.title)}</h1>
            <StatusBadge status={e.status} escalated={esc} />
          </div>
          <p>
            <MapPin aria-hidden="true" />
            <b>{tx(room?.name)}</b>
            {p ? <> · {tx(bedOf(p.bedId)?.label)}</> : null}
            <span className="wd-dotsep" />
            {dayAndTime(e.at)}
            {active ? (
              <>
                <span className="wd-dotsep" />
                <time className="wd-alert__clock">{stopwatch(e.at, now)}</time>
              </>
            ) : null}
          </p>
        </div>
        <div className="wd-alert__acts">
          {cam && (
            <Link className="btn btn--ghost" to={"/live/" + cam.id}>
              <Cctv />
              {t("Full camera", "Kameranı aç")}
            </Link>
          )}
          {e.status === "open" && (
            <button className="btn btn--primary" onClick={() => acknowledge(e.id)}>
              <Footprints />
              {t("On my way", "Yoldayam")}
            </button>
          )}
        </div>
      </header>

      <div className="wd-alert__grid">
        <section className="wd-alert__main">
          {cam ? <CameraFeed camera={cam} event={active ? e : null} size="large" /> : <p className="wd-note">{t("No camera is assigned to this room.", "Bu palataya kamera təyin edilməyib.")}</p>}

          <div className="wd-alert__below">
            <div className="wd-block">
              <h2>{t("What happened", "Nə baş verdi")}</h2>
              <p className="wd-muted">{tx(d.blurb)}</p>
              <ol className="wd-steps">
                {steps.map(([what, when, extra]) => (
                  <li key={what + when}>
                    <time>{when}</time>
                    <span>
                      {what}
                      {extra ? <em>{extra}</em> : null}
                    </span>
                  </li>
                ))}
              </ol>
              {active && (
                <div className="wd-alert__close">
                  <CloseForm key={e.id} event={e} />
                </div>
              )}
            </div>
            {room && room.plan.w > 0 && (
              <div className="wd-block">
                <h2>{t("Where", "Harada")}</h2>
                <p className="wd-muted">{t(`${tx(ward?.name)}, floor ${ward?.floor}`, `${tx(ward?.name)}, ${ward?.floor}-cü mərtəbə`)}</p>
                <div className="wd-alert__map">
                  <WardMap wardId={room.wardId} events={events} live={live} now={now} selected={room.id} compact />
                </div>
              </div>
            )}
          </div>
        </section>

        <aside className="wd-alert__side">
          {p ? (
            <>
              <div className="wd-patient">
                <Avatar name={p.name} photo={p.photo} size={72} />
                <div>
                  <h2>
                    <Link to={"/patients/" + p.id}>{p.name}</Link>
                  </h2>
                  <p>
                    {t(`${p.age} years`, `${p.age} yaş`)} · {tx(room?.name)} · {tx(bedOf(p.bedId)?.label)}
                  </p>
                  <div className="wd-patient__tags">
                    <StateBadge state={live[p.id]?.state ?? p.state} />
                    <RiskBadge risk={p.risk} />
                  </div>
                </div>
              </div>
              <NurseTag name={p.nurse} label={t("Assigned nurse", "Məsul tibb bacısı")} />
              <h3 className="wd-subhead">{t("Care plan", "Qulluq planı")}</h3>
              <CareFacts patient={p} compact />
              {p.notes.length > 0 && (
                <>
                  <h3 className="wd-subhead">{t("Notes from the team", "Komandanın qeydləri")}</h3>
                  <ul className="wd-notes">
                    {p.notes.map((n) => (
                      <li key={n.en}>{tx(n)}</li>
                    ))}
                  </ul>
                </>
              )}
              <Link to={"/patients/" + p.id} className="wd-link wd-link--block">
                <UserRound aria-hidden="true" />
                {t("Open the patient's chart", "Xəstə kartını aç")}
                <ChevronRight aria-hidden="true" />
              </Link>
            </>
          ) : (
            <p className="wd-note">{t("This alert is not linked to a patient (a corridor camera).", "Bu siqnal xəstəyə bağlı deyil (dəhliz kamerası).")}</p>
          )}
        </aside>
      </div>
    </Page>
  );
}

export default function Alerts() {
  const { events, wardId, simulate, roomOf, patientOf, bedOf, acknowledge } = useWard();
  const { t, tx } = useLang();
  const [params, setParams] = useSearchParams();
  const now = useNow(1000);
  const focus = params.get("e");
  const selected = events.find((e) => e.id === focus);
  const filter = (params.get("status") || "all") as Filter;
  const kind = params.get("kind") || "all";
  function change(key: string, value: string | null) {
    const next = new URLSearchParams(params);
    if (value && value !== "all") next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: key !== "e" || value == null });
  }
  const ward = wardOf(wardId)!;
  const mine = events.filter((e) => roomOf(e.roomId)?.wardId === wardId);
  const shown = mine.filter((e) => matches(e, filter) && (kind === "all" || kind === e.kind));
  const waiting = activeEvents(shown);
  const closed = shown.filter((e) => e.status === "resolved" || e.status === "false").sort((a, b) => b.at - a.at);
  if (selected) return <AlertDetail e={selected} back={() => change("e", null)} />;
  const filters: [Filter, string][] = [
    ["all", t("All", "Hamısı")],
    ["waiting", t("Active", "Aktiv")],
    ["resolved", t("Resolved", "Həll olunub")],
    ["false", t("False alarms", "Yanlış siqnallar")],
  ];
  const activeCount = activeEvents(mine).length;

  return (
    <Page className="wd-page">
      <PageHead
        eyebrow={`${tx(ward.name)} · ${tx(ward.specialty)}`}
        title={t("Alerts", "Xəbərdarlıqlar")}
        sub={
          activeCount
            ? t(`${activeCount} waiting for a nurse · median answer ${seconds(medianResponse(mine))}`, `${activeCount} tibb bacısı gözləyir · median cavab ${seconds(medianResponse(mine))}`)
            : t(`Nothing waiting · median answer ${seconds(medianResponse(mine))}`, `Gözləyən yoxdur · median cavab ${seconds(medianResponse(mine))}`)
        }
        actions={
          <>
            <ExportMenu events={shown} title={tx(ward.name) + " · " + t("Alerts", "Xəbərdarlıqlar")} />
            <button className="btn btn--primary" onClick={() => simulate()}>
              <Zap />
              {t("Simulate alert", "Siqnal yarat")}
            </button>
          </>
        }
      />
      {focus && <p role="status" className="wd-note">{t("That alert is no longer on this station.", "Bu siqnal artıq bu stansiyada yoxdur.")}</p>}

      <div className="wd-tools">
        <div className="wd-seg" role="group" aria-label={t("Show", "Göstər")}>
          {filters.map(([id, label]) => (
            <button key={id} aria-pressed={filter === id} onClick={() => change("status", id)}>
              {label}
              <small>{mine.filter((e) => matches(e, id)).length}</small>
            </button>
          ))}
        </div>
        <select className="wd-select" value={kind} onChange={(e) => change("kind", e.target.value)} aria-label={t("Event type", "Hadisə növü")}>
          <option value="all">{t("Every kind of event", "Bütün hadisələr")}</option>
          {DETECTIONS.map((d) => (
            <option key={d.key} value={d.key}>
              {tx(d.title)}
            </option>
          ))}
        </select>
      </div>

      {waiting.length > 0 && (
        <section className="wd-section" aria-labelledby="waiting-h">
          <h2 id="waiting-h" className="wd-section__h">
            <span className="wd-live" aria-hidden="true" />
            {t("Needs someone now", "İndi kömək lazımdır")}
          </h2>
          <div className="wd-tickets">
            {waiting.map((e) => {
              const d = detectionOf(e.kind)!;
              const p = patientOf(e.patientId);
              const cam = cameraOf(e.cameraId);
              const esc = escalated(e, now);
              return (
                <article key={e.id} className={"wd-ticket sev-" + (esc ? "urgent" : d.severity) + (e.status === "open" ? " is-open" : " is-ack")}>
                  <button className="wd-ticket__cam" onClick={() => change("e", e.id)} aria-label={t("Open alert", "Siqnalı aç")}>
                    {cam ? <img src={cam.feed} alt="" loading="lazy" /> : <span />}
                    <span className="wd-ticket__live">
                      <i />
                      {t("LIVE", "CANLI")}
                    </span>
                  </button>
                  <button className="wd-ticket__body" onClick={() => change("e", e.id)}>
                    <span className="wd-ticket__title">
                      <span className="wd-ticket__ico">
                        <d.icon aria-hidden="true" />
                      </span>
                      <b>{tx(d.title)}</b>
                      <StatusBadge status={e.status} escalated={esc} />
                    </span>
                    <span className="wd-ticket__who">
                      {p ? <Avatar name={p.name} photo={p.photo} size={30} /> : null}
                      <span>
                        <b>{p?.name ?? t("Corridor", "Dəhliz")}</b>
                        <em>
                          {tx(roomOf(e.roomId)?.name)}
                          {p ? " · " + tx(bedOf(p.bedId)?.label) : ""}
                          {e.status === "acknowledged" && e.ackBy ? " · " + t(`${e.ackBy} is on the way`, `${e.ackBy} yoldadır`) : p ? " · " + p.nurse : ""}
                        </em>
                      </span>
                    </span>
                  </button>
                  <div className="wd-ticket__time">
                    <time>{stopwatch(e.at, now)}</time>
                    <em>{e.status === "open" ? t("waiting", "gözləyir") : t("since alert", "siqnaldan bəri")}</em>
                  </div>
                  <div className="wd-ticket__act">
                    {e.status === "open" ? (
                      <button className="btn btn--primary" onClick={() => acknowledge(e.id)}>
                        <Footprints />
                        {t("On my way", "Yoldayam")}
                      </button>
                    ) : (
                      <button className="btn btn--ghost" onClick={() => change("e", e.id)}>
                        {t("Close it", "Bağla")}
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {closed.length > 0 && (
        <section className="wd-section" aria-labelledby="history-h">
          <h2 id="history-h" className="wd-section__h">
            {t("Earlier this shift", "Növbənin əvvəlində")}
          </h2>
          <ol className="wd-timeline">
            {closed.map((e) => {
              const d = detectionOf(e.kind)!;
              const p = patientOf(e.patientId);
              return (
                <li key={e.id} className={"sev-" + d.severity + (e.status === "false" ? " is-false" : "")}>
                  <button onClick={() => change("e", e.id)}>
                    <time>{clock(e.at)}</time>
                    <span className="wd-timeline__dot" aria-hidden="true">
                      <d.icon />
                    </span>
                    <span className="wd-timeline__what">
                      <b>{tx(d.title)}</b>
                      <em>{e.outcome ? tx(e.outcome) : tx(SEVERITY[d.severity].label)}</em>
                    </span>
                    <span className="wd-timeline__who">
                      {p ? <Avatar name={p.name} photo={p.photo} size={26} /> : <BedSingle aria-hidden="true" />}
                      <span>
                        <b>{p?.name ?? "—"}</b>
                        <em>{tx(roomOf(e.roomId)?.name)}</em>
                      </span>
                    </span>
                    <span className="wd-timeline__resp">
                      {e.ackAt ? seconds((e.ackAt - e.at) / 1000) : "—"}
                      <em>{e.ackBy ?? ""}</em>
                    </span>
                    <StatusBadge status={e.status} />
                  </button>
                </li>
              );
            })}
          </ol>
        </section>
      )}

      {!shown.length && (
        <p className="wd-empty">
          <BellRing aria-hidden="true" />
          {t(`No alerts match this view. The last one was ${mine[0] ? since(Math.max(...mine.map((x) => x.at)), now) : "—"} ago.`, `Bu seçimə uyğun siqnal yoxdur. Sonuncu ${mine[0] ? since(Math.max(...mine.map((x) => x.at)), now) : "—"} əvvəl olub.`)}
        </p>
      )}
    </Page>
  );
}
