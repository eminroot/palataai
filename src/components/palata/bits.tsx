import React from "react";
import { detectionOf, type DetectionKey } from "@/data/detections";
import { RISK_LABEL, STATE_LABEL, type EventStatus, type PatientState, type Risk } from "@/data/ward";
import { useLang } from "@/i18n";

/**
 * Small pieces the ward screens share. Every status is the same badge, `Pill`: one width,
 * one height, a tint and a word, so a column of them lines up and reads at a glance.
 */

export type PillTone = "red" | "amber" | "green" | "blue" | "gray";

export function Pill({ tone = "gray", children, title }: { tone?: PillTone; children: React.ReactNode; title?: string }) {
  return (
    <span className={`pill pill--${tone}`} title={title}>
      {children}
    </span>
  );
}

const STATE_TONE: Record<PatientState, PillTone> = {
  asleep: "blue",
  "in-bed": "green",
  sitting: "amber",
  "out-of-bed": "red",
  away: "red",
  "with-staff": "blue",
};

export function StatePill({ state }: { state: PatientState }) {
  const { tx } = useLang();
  return <Pill tone={STATE_TONE[state]}>{tx(STATE_LABEL[state])}</Pill>;
}

const RISK_TONE: Record<Risk, PillTone> = { high: "red", medium: "amber", low: "green" };

export function RiskPill({ risk }: { risk: Risk }) {
  const { tx } = useLang();
  return <Pill tone={RISK_TONE[risk]}>{tx(RISK_LABEL[risk])}</Pill>;
}

export function StatusPill({ status, escalated = false }: { status: EventStatus; escalated?: boolean }) {
  const { t } = useLang();
  if (escalated) return <Pill tone="red">{t("Escalated", "Ötürülüb")}</Pill>;
  if (status === "open") return <Pill tone="red">{t("Waiting", "Gözləyir")}</Pill>;
  if (status === "acknowledged") return <Pill tone="amber">{t("On the way", "Yolda")}</Pill>;
  if (status === "resolved") return <Pill tone="green">{t("Resolved", "Həll olundu")}</Pill>;
  return <Pill tone="gray">{t("False alarm", "Yanlış siqnal")}</Pill>;
}

/** The kind of event: its icon and name, coloured by how urgent it is. No badge. */
export function KindTag({ kind }: { kind: DetectionKey }) {
  const { tx } = useLang();
  const d = detectionOf(kind);
  if (!d) return null;
  return (
    <span className={"vg-kind vg-kind--" + d.severity}>
      <d.icon aria-hidden="true" />
      {tx(d.label)}
    </span>
  );
}

export function LiveMark({ label }: { label: string }) {
  return (
    <span className="vg-live">
      <i aria-hidden="true" />
      {label}
    </span>
  );
}

/** A patient's initials on a tint that is the same for the same name every time. */
export function Initials({ name, size = 36, tone }: { name: string; size?: number; tone?: Risk }) {
  const letters = name
    .replace(/\./g, "")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) % 360;
  const hue = 200 + (h % 40);
  return (
    <span
      className={"v-avatar" + (tone ? ` vg-ring vg-ring--${tone}` : "")}
      aria-hidden="true"
      style={{ width: size, height: size, fontSize: size * 0.36, background: `hsl(${hue} 60% 93%)`, color: `hsl(${hue} 55% 30%)` }}
    >
      {letters}
    </span>
  );
}
