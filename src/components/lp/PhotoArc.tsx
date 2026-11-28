import React, { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { DETECTIONS, SEVERITY } from "@/data/detections";
import { useLang } from "@/i18n";

/**
 * The curved photo strip: the moments the cameras watch for, on cards that bend away from
 * the middle as if laid around the inside of a cylinder. The strip drifts slowly sideways,
 * wrapping round, and stops while a card is hovered or focused; under reduced motion it
 * stays still. Each card opens what that detection does.
 *
 * Positions are written straight onto each card's style from one animation frame loop:
 * no React render per frame.
 */
const SPEED = 0.045; // cards per second
const SPREAD = 1.02; // card widths between card centres: a sliver of space between cards

export default function PhotoArc() {
  const items = DETECTIONS;
  const n = items.length;
  const strip = useRef<HTMLDivElement>(null);
  const cards = useRef<(HTMLAnchorElement | null)[]>([]);
  const [paused, setPaused] = useState(false);
  const pausedRef = useRef(paused);
  const { t, tx } = useLang();
  pausedRef.current = paused;

  useEffect(() => {
    const el = strip.current;
    if (!el) return;
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    let phase = 0;
    let last = performance.now();
    let raf = 0;

    const place = () => {
      const w = el.clientWidth;
      // Card width follows the strip: larger cards on wide screens, about 70% of a phone.
      const card = Math.min(420, Math.max(220, w * (w < 640 ? 0.66 : 0.3)));
      cards.current.forEach((c, i) => {
        if (!c) return;
        // Offset from the middle, wrapped into -n/2..n/2 so the strip loops.
        let o = (((i - phase) % n) + n) % n;
        if (o > n / 2) o -= n;
        const x = o * card * SPREAD;
        // Laid round the outside of a drum: a card's outer edge turns away from the
        // viewer, so the cards left of the middle turn one way and those right the other.
        const rot = Math.max(-50, Math.min(50, o * 17));
        const z = -Math.abs(o) * Math.abs(o) * 30;
        const fade = Math.max(0, 1 - Math.max(0, Math.abs(o) - 1.6) * 0.9);
        c.style.width = `${card}px`;
        c.style.transform = `translate3d(calc(-50% + ${x}px), -50%, ${z}px) rotateY(${rot}deg)`;
        c.style.opacity = String(fade);
        c.style.zIndex = String(100 - Math.round(Math.abs(o) * 10));
        c.style.pointerEvents = fade < 0.35 ? "none" : "auto";
        c.tabIndex = fade < 0.35 ? -1 : 0;
      });
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!pausedRef.current) phase = (phase + dt * SPEED * 2) % n;
      place();
      raf = requestAnimationFrame(tick);
    };

    place();
    if (!reduce) raf = requestAnimationFrame(tick);
    const onResize = () => place();
    window.addEventListener("resize", onResize);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
    };
  }, [n]);

  return (
    <div
      className="v-arc"
      ref={strip}
      onPointerEnter={() => setPaused(true)}
      onPointerLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      data-tour="lp-arc"
      aria-label={t("What the cameras watch for", "Kameraların izlədikləri")}
      role="region"
    >
      {items.map((d, i) => {
        const s = SEVERITY[d.severity];
        return (
          <Link
            key={d.key}
            to={`/detections/${d.key}`}
            className="v-arc__card"
            ref={(el) => (cards.current[i] = el)}
            aria-label={`${tx(d.title)}: ${tx(d.blurb)}`}
          >
            <img src={d.photo} alt="" loading={i < 3 ? "eager" : "lazy"} draggable={false} />
            <span className="v-arc__shade" aria-hidden="true" />
            <span className="v-arc__info" aria-hidden="true">
              <span className="v-arc__cause">
                <d.icon />
                {tx(d.label)}
              </span>
              <span className="v-arc__title">{tx(d.title)}</span>
              <span className="v-arc__meta">
                {tx(s.label)} · {tx(d.for)}
              </span>
              <span className={"v-arc__bar vg-arc__sev vg-arc__sev--" + d.severity}>
                <i />
              </span>
            </span>
          </Link>
        );
      })}
    </div>
  );
}
