import React, { useState } from "react";
import { Link } from "react-router-dom";
import { ChevronDown, Footprints } from "lucide-react";
import { detectionOf } from "@/data/detections";
import { cameraOf, type WardEvent } from "@/data/ward";
import { escalated, useWard } from "@/contexts/WardContext";
import { clock, seconds, stopwatch, useNow } from "@/hooks/useNow";
import CameraFeed from "@/components/cctv/CameraFeed";
import { useLang } from "@/i18n";
import { StatusPill } from "./bits";
import CloseForm from "./CloseForm";

/**
 * One event as a row in a list: a severity mark, what happened and where, the patient,
 * a running clock while it waits, and the status. "On my way" sits on the row while the
 * event waits; the row opens to the room's camera and the ways to close it.
 */
export default function EventRow({ event: e, defaultOpen = false }: { event: WardEvent; defaultOpen?: boolean }) {
  const { acknowledge, patientOf, roomOf } = useWard();
  const { t, tx } = useLang();
  const now = useNow(1000);
  const [open, setOpen] = useState(defaultOpen);
  const d = detectionOf(e.kind);
  const p = patientOf(e.patientId);
  const room = roomOf(e.roomId);
  const cam = cameraOf(e.cameraId);
  const late = escalated(e, now);
  const active = e.status === "open" || e.status === "acknowledged";

  return (
    <article className={"er" + (active ? " is-active" : "") + (e.status === "open" ? " is-open" : "") + (open ? " is-expanded" : "")} id={`ev-${e.id}`}>
      <div className="er__row">
        <button className="er__main" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
          <span className={"er__ico er__ico--" + (d?.severity ?? "routine")} aria-hidden="true">
            {d ? <d.icon /> : null}
          </span>
          <span className="er__say">
            <b>{d ? tx(d.title) : ""}</b>
            <em>
              {tx(room?.name)}
              {p ? ` · ${p.name}` : ""}
              {e.status === "acknowledged" && e.ackBy ? ` · ${e.ackBy}` : ""}
            </em>
          </span>
          <span className={"er__time" + (active ? " is-live" : "")}>{active ? stopwatch(e.at, now) : clock(e.at)}</span>
          <StatusPill status={e.status} escalated={late} />
          <ChevronDown className="er__chev" aria-hidden="true" />
        </button>
        {e.status === "open" ? (
          <button className="btn btn--primary er__go" onClick={() => acknowledge(e.id)}>
            <Footprints />
            {t("On my way", "Yoldayam")}
          </button>
        ) : null}
      </div>

      {open ? (
        <div className="er__body">
          {cam ? (
            <div className="er__cam">
              <CameraFeed camera={cam} event={active ? e : null} size="tile" />
              <Link to={`/live/${cam.id}`} className="link-btn">
                {tx(cam.name)}
              </Link>
            </div>
          ) : null}
          <div className="er__detail"><Link className="text-action" to={`/alerts?e=${e.id}`}>{t("Open alert details", "Siqnalın təfərrüatları")}</Link>
            <dl className="facts">
              <div>
                <dt>{t("Seen", "Görülüb")}</dt>
                <dd>{clock(e.at)}</dd>
              </div>
              {p ? (
                <div>
                  <dt>{t("Patient", "Xəstə")}</dt>
                  <dd>
                    <Link to={`/patients/${p.id}`}>{p.name}</Link>, {p.age}
                  </dd>
                </div>
              ) : null}
              <div>
                <dt>{t("Model", "Model")}</dt>
                <dd>{Math.round(e.confidence * 100)}%</dd>
              </div>
              {e.ackAt ? (
                <div>
                  <dt>{t("Answered", "Cavab")}</dt>
                  <dd>
                    {e.ackBy} · {seconds((e.ackAt - e.at) / 1000)}
                  </dd>
                </div>
              ) : null}
              {e.outcome ? (
                <div>
                  <dt>{t("Note", "Qeyd")}</dt>
                  <dd>{tx(e.outcome)}</dd>
                </div>
              ) : null}
            </dl>
            {active ? <CloseForm event={e} /> : null}
          </div>
        </div>
      ) : null}
    </article>
  );
}
