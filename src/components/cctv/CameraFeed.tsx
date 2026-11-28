import React from "react";
import { Link } from "react-router-dom";
import { EyeOff, VideoOff, Zap } from "lucide-react";
import { detectionOf } from "@/data/detections";
import { bedsIn, patientOf, type Box, type Camera, type WardEvent } from "@/data/ward";
import { activeEvents, escalated, useWard, type Privacy } from "@/contexts/WardContext";
import { clock, stopwatch, useNow } from "@/hooks/useNow";
import { STATE_LABEL } from "@/data/ward";
import { pick, useLang } from "@/i18n";

/**
 * One camera, as the console shows it: the frame (clear, or behind the privacy blur when a
 * ward switches it on), the bed and door zones drawn over it, the people the model sees, and
 * the camera's own heads-up text: its name, a running clock and its frame rate.
 *
 * Until the cameras are connected, each room plays a short looping clip (a still in
 * thumbnails), with grain and a ticking clock over it. The boxes are drawn from the ward
 * data and from whatever event is active on the camera.
 */

const clamp = (n: number, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, n));

/** Where the person the event is about is drawn, from their bed zone. */
function eventBox(kind: WardEvent["kind"], zone: Box): { box: Box; label: string } {
  const [x, y, w, h] = zone;
  const L = (en: string, az: string) => pick({ en, az });
  switch (kind) {
    case "bed-exit":
      return { box: [x + w * 0.62, y - 12, Math.max(12, w * 0.3), h * 0.78 + 12], label: L("Person · sitting on the edge", "İnsan · kənarda oturub") };
    case "fall":
      return { box: [x + w * 0.45, Math.min(y + h - 4, 84), Math.max(18, w * 0.5), 12], label: L("Person · on the floor", "İnsan · yerdə") };
    case "restless":
      return { box: [x + w * 0.08, y + h * 0.05, w * 0.84, h * 0.8], label: L("Movement · sustained", "Hərəkət · davamlı") };
    case "help":
      return { box: [x + w * 0.3, y - 14, 10, 16], label: L("Hand raised", "Əl qalxıb") };
    case "lines":
      return { box: [x + w * 0.12, y + h * 0.12, w * 0.3, h * 0.42], label: L("Hand at the line", "Əl kateterdə") };
    case "wandering":
      return { box: [x + w * 0.7, y - 18, 12, h * 0.9 + 18], label: L("Leaving the bed zone", "Zonadan çıxır") };
    case "stillness":
      return { box: [x + w * 0.06, y + h * 0.06, w * 0.88, h * 0.82], label: L("No movement", "Hərəkət yoxdur") };
    default:
      return { box: zone, label: L("Person", "İnsan") };
  }
}

const pos = ([x, y, w, h]: Box): React.CSSProperties => {
  const left = clamp(x);
  const top = clamp(y);
  return { left: `${left}%`, top: `${top}%`, width: `${clamp(w, 0, 100 - left)}%`, height: `${clamp(h, 0, 100 - top)}%` };
};

export default function CameraFeed({
  camera,
  size = "tile",
  event,
  privacy,
  zones = true,
  to,
  onOpen,
  className = "",
  caption,
  still = false,
}: {
  camera: Camera;
  size?: "mini" | "tile" | "large";
  /** The event to draw. Left out, the camera's newest active event is used; null draws none. */
  event?: WardEvent | null;
  privacy?: Privacy;
  zones?: boolean;
  to?: string;
  onOpen?: () => void;
  className?: string;
  /** Replaces the bottom-left status line. */
  caption?: React.ReactNode;
  /** No drift and no grain flicker: for small, many-at-once or decorative uses. */
  still?: boolean;
}) {
  const ward = useWard();
  const { t, tx } = useLang();
  const now = useNow(1000);
  const shown = privacy ?? ward.privacy;
  const ev = event === undefined ? activeEvents(ward.events).find((e) => e.cameraId === camera.id) ?? null : event;
  const d = ev ? detectionOf(ev.kind) : undefined;
  const beds = bedsIn(camera.roomId);
  const evBed = ev?.patientId ? beds.find((b) => b.patientId === ev.patientId) : undefined;
  const person = camera.people?.find((p) => !p.staff);
  const drawn = ev && evBed ? (person ? { box: person.box, label: d ? tx(d.label) : t("Person", "İnsan") } : eventBox(ev.kind, evBed.zone)) : null;
  const tone = ev ? (escalated(ev, now) || d?.severity === "urgent" ? "stop" : d?.severity === "high" ? "warn" : "info") : null;
  const off = camera.status === "offline";

  const status =
    caption ??
    (ev && d ? (
      <span className={`cf__chip cf__chip--${tone}`}>
        <d.icon aria-hidden="true" />
        {tx(d.label)} · {stopwatch(ev.at, now)}
      </span>
    ) : off ? (
      <span className="cf__chip cf__chip--stop">{t("No signal", "Siqnal yoxdur")}</span>
    ) : camera.status === "lagging" ? (
      <span className="cf__chip cf__chip--warn">
        <Zap aria-hidden="true" />
        {t(`Slow, ${camera.fps} fps`, `Yavaş, ${camera.fps} kadr/san`)}
      </span>
    ) : (
      <span className="cf__chip">{t("All quiet", "Sakitdir")}</span>
    ));

  const body = (
    <>
      <div className="cf__frame">
        {off ? (
          <div className="cf__nosignal">
            <VideoOff aria-hidden="true" />
            <b>{t("No signal", "Siqnal yoxdur")}</b>
            <span>{t(`Last frame ${Math.round((camera.lastFrameSec ?? 0) / 60)} min ago`, `Son kadr ${Math.round((camera.lastFrameSec ?? 0) / 60)} dəq əvvəl`)}</span>
          </div>
        ) : (
          <>
            {camera.video && !still && size !== "mini" ? (
              <video className="cf__img" src={camera.video} poster={camera.feed} autoPlay muted loop playsInline preload="auto" aria-hidden="true" />
            ) : (
              <img className="cf__img" src={camera.feed} alt="" draggable={false} loading={size === "mini" ? "lazy" : "eager"} />
            )}
            <span className="cf__grain" aria-hidden="true" />
            {zones && size !== "mini" && !camera.annotated ? (
              <div className="cf__layer" aria-hidden="true">
                {beds.filter((b) => b.zone[2] > 0).map((b) => {
                  const p = patientOf(b.patientId);
                  const hot = evBed?.id === b.id;
                  const state = p ? ward.live[p.id]?.state : undefined;
                  return (
                    <span key={b.id} className={"cf__zone" + (hot ? ` cf__zone--${tone}` : "") + (!p ? " cf__zone--empty" : "")} style={pos(b.zone)}>
                      <em>
                        {tx(b.label)}
                        {size === "large" && p ? ` · ${p.name}` : ""}
                        {p && state && size === "large" ? ` · ${tx(STATE_LABEL[state])}` : !p ? ` · ${t("empty", "boş")}` : ""}
                      </em>
                    </span>
                  );
                })}
                {camera.zones?.map((z) => (
                  <span key={z.label.en} className="cf__zone cf__zone--door" style={pos(z.box)}>
                    <em>{tx(z.label)}</em>
                  </span>
                ))}
                {camera.people
                  ?.filter((p) => p.staff || !drawn)
                  .map((p) => (
                    <span key={p.label.en} className={"cf__person" + (p.staff ? " cf__person--staff" : "")} style={pos(p.box)}>
                      <em>{tx(p.label)}</em>
                    </span>
                  ))}
                {drawn ? (
                  <span className={`cf__person cf__person--${tone}`} style={pos(drawn.box)}>
                    <em>
                      {drawn.label} · {Math.round((ev?.confidence ?? 0.9) * 100)}%
                    </em>
                  </span>
                ) : null}
              </div>
            ) : null}
          </>
        )}
      </div>
      <div className="cf__hud" aria-hidden="true">
        <span className="cf__top">
          <span className={"cf__rec" + (off ? " is-off" : "")}>
            <i />
            {off ? t("OFF", "SÖNÜB") : t("LIVE", "CANLI")}
          </span>
          <b>{tx(camera.name)}</b>
          <span className="cf__time">{clock(now, true)}</span>
        </span>
        <span className="cf__bottom">
          {status}
          <span className="cf__meta">
            {shown === "blur" && !off ? (
              <span className="cf__blur">
                <EyeOff />
                {t("Blurred", "Bulanıq")}
              </span>
            ) : null}
            {size !== "mini" ? <span>{off ? "0" : camera.fps} {t("fps", "kadr/san")}</span> : null}
          </span>
        </span>
      </div>
      {tone ? <span className={`cf__ring cf__ring--${tone}`} aria-hidden="true" /> : null}
    </>
  );

  const cls = [
    "cf",
    `cf--${size}`,
    shown === "blur" ? "cf--blur" : "cf--clear",
    camera.status !== "online" ? `cf--${camera.status}` : "",
    still || (camera.video && size !== "mini") ? "cf--still" : "",
    className,
  ]
    .filter(Boolean)
    .join(" ");
  const label = `${tx(camera.name)}${ev && d ? `, ${tx(d.title)}` : off ? `, ${t("no signal", "siqnal yoxdur")}` : ""}`;

  if (to) {
    return (
      <Link to={to} className={cls} aria-label={label}>
        {body}
      </Link>
    );
  }
  if (onOpen) {
    return (
      <button type="button" className={cls} onClick={onOpen} aria-label={label}>
        {body}
      </button>
    );
  }
  return (
    <figure className={cls} aria-label={label}>
      {body}
    </figure>
  );
}
