import React from "react";
import { Count, useInOnce } from "./primitives";
import { useLang } from "@/i18n";

/* ============================================================
   Small product pictures for the public pages, drawn in CSS rather
   than screenshotted, so they never go stale when the console changes.
   ============================================================ */

/** A white panel floating over a photograph or a tinted band. */
export function Float({
  className = "",
  style,
  children,
}: {
  className?: string;
  style?: React.CSSProperties;
  children: React.ReactNode;
}) {
  return (
    <div
      className={"lp-panel " + className}
      style={{ boxShadow: "0 2px 4px rgba(15, 31, 61,.05), 0 16px 40px rgba(15, 31, 61,.12)", ...style }}
    >
      {children}
    </div>
  );
}

/** Camera health: checked every minute, so a dead camera is never a silent one. */
export function HealthMock() {
  const [ref, on] = useInOnce<HTMLDivElement>();
  const { t } = useLang();
  const rows: [string, string, number, string][] = [
    [t("Online", "İşləyir"), t("Sending 15 fps", "15 kadr/san göndərir"), 11, "ok"],
    [t("Slow", "Yavaş"), t("Room 7, 4 fps", "Palata 7, 4 kadr/san"), 1, "warn"],
    [t("Down", "Sönüb"), t("2A corridor, IT told", "2A dəhlizi, İT-yə xəbər verilib"), 1, "stop"],
  ];
  return (
    <div ref={ref} style={{ width: "100%", paddingBottom: 24 }}>
      <Float>
        <div className="lp-panel__top">
          <div className="lp-panel__k">{t("Camera health", "Kameraların vəziyyəti")}</div>
          <span className="lp-tag lp-tag--warn" style={{ marginLeft: "auto" }}>
            {t("1 down", "1 sönüb")}
          </span>
        </div>
        <div className="lp-brk" style={{ paddingTop: 12 }}>
          {rows.map(([k, s, n, tone]) => (
            <div className="lp-brk__row" key={k}>
              <span>
                {k}
                <span style={{ display: "block", fontSize: 11, color: "var(--ink-50)" }}>{s}</span>
              </span>
              <b style={{ marginLeft: "auto" }} className={"vg-health vg-health--" + tone}>
                <Count to={n} on={on} />
              </b>
            </div>
          ))}
        </div>
      </Float>
    </div>
  );
}
