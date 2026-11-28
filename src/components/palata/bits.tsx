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
  unobserved: "gray",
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

const RISK_TONE: Record<Risk, PillTone> = { unassessed: "gray", high: "red", medium: "amber", low: "green" };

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

/**
 * The status badge of the ward pages: as wide as its words, with a dot or an icon in front.
 * `Pill` keeps one width for the dense dashboard columns; these sit in sentences and lists.
 */
export function Badge({
  tone = "gray",
  icon: Icon,
  pulse = false,
  children,
  title,
}: {
  tone?: PillTone;
  icon?: React.ElementType;
  pulse?: boolean;
  children: React.ReactNode;
  title?: string;
}) {
  return (
    <span className={`badge badge--${tone}${pulse ? " badge--pulse" : ""}`} title={title}>
      {Icon ? <Icon aria-hidden="true" /> : <i className="badge__dot" aria-hidden="true" />}
      {children}
    </span>
  );
}

export const stateTone = (state: PatientState) => STATE_TONE[state];

export function StateBadge({ state }: { state: PatientState }) {
  const { tx } = useLang();
  return <Badge tone={STATE_TONE[state]}>{tx(STATE_LABEL[state])}</Badge>;
}

export function RiskBadge({ risk, short = false }: { risk: Risk; short?: boolean }) {
  const { t, tx } = useLang();
  return (
    <Badge tone={RISK_TONE[risk]}>
      {short ? tx(RISK_LABEL[risk]) : t(`Fall risk: ${tx(RISK_LABEL[risk]).toLowerCase()}`, `Yıxılma riski: ${tx(RISK_LABEL[risk]).toLowerCase()}`)}
    </Badge>
  );
}

export function StatusBadge({ status, escalated = false }: { status: EventStatus; escalated?: boolean }) {
  const { t } = useLang();
  if (escalated) return <Badge tone="red" pulse>{t("Escalated", "Ötürülüb")}</Badge>;
  if (status === "open") return <Badge tone="red" pulse>{t("Waiting", "Gözləyir")}</Badge>;
  if (status === "acknowledged") return <Badge tone="amber">{t("Nurse on the way", "Tibb bacısı yolda")}</Badge>;
  if (status === "resolved") return <Badge tone="green">{t("Resolved", "Həll olundu")}</Badge>;
  return <Badge tone="gray">{t("False alarm", "Yanlış siqnal")}</Badge>;
}
