import React from "react";
import { Brain, Droplet, Footprints, MoveVertical, Scissors, Timer } from "lucide-react";
import type { Patient } from "@/data/ward";
import { useLang } from "@/i18n";

/**
 * The people on the ward screens: a patient's portrait (or their initials when the ward has
 * no photo on file), a nurse's name with a small initial disc, and the short care chips
 * that say at a glance what a patient may and may not do.
 */

export const initials = (name: string) =>
  name
    .replace(/\./g, "")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");

/** A stable soft tint per name, so the same nurse always has the same disc. */
const TINTS = ["#dbe8ff", "#e3f4ec", "#fdebd8", "#efe6fb", "#fde4e4", "#dff3f6"];
const INKS = ["#1450c8", "#1c7a4b", "#a15c07", "#6941c6", "#b42318", "#0e7490"];
const tintOf = (name: string) => {
  let h = 0;
  for (const c of name) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return h % TINTS.length;
};

export function Avatar({
  name,
  photo,
  size = 44,
  className = "",
  dot,
}: {
  name: string;
  photo?: string;
  size?: number;
  className?: string;
  /** A small status dot on the edge: red, amber, green, blue or gray. */
  dot?: "red" | "amber" | "green" | "blue" | "gray";
}) {
  const i = tintOf(name);
  return (
    <span className={"wd-avatar " + className} style={{ width: size, height: size, fontSize: Math.round(size * 0.36) } as React.CSSProperties} aria-hidden="true">
      {photo ? (
        <img src={photo} alt="" loading="lazy" draggable={false} />
      ) : (
        <span className="wd-avatar__ini" style={{ background: TINTS[i], color: INKS[i] }}>
          {initials(name)}
        </span>
      )}
      {dot ? <i className={"wd-avatar__dot wd-avatar__dot--" + dot} /> : null}
    </span>
  );
}

export function NurseTag({ name, label }: { name: string; label?: string }) {
  return (
    <span className="wd-nurse">
      <Avatar name={name} size={26} />
      <span>
        <b>{name}</b>
        {label ? <em>{label}</em> : null}
      </span>
    </span>
  );
}

type Chip = { icon: React.ElementType; text: string; tone?: "warn" | "stop" };

/** What the care plan says about moving, in a few words each. */
export function careChips(p: Patient, t: (en: string, az: string) => string, tx: (v: Patient["reason"]) => string): Chip[] {
  const c = p.care;
  const chips: Chip[] = [];
  if (c?.surgery === "yes") chips.push({ icon: Scissors, text: t("Post-op", "Əməliyyatdan sonra") });
  if (c?.walking === "restricted") chips.push({ icon: Footprints, text: t("No walking", "Yeriməyə icazə yoxdur"), tone: "stop" });
  else if (c?.walking === "assisted") chips.push({ icon: Footprints, text: t("Walks with help", "Köməklə yeriyir"), tone: "warn" });
  else if (c?.walking === "independent") chips.push({ icon: Footprints, text: t("Walks alone", "Sərbəst yeriyir") });
  if (c?.head === "limited" || c?.head === "restricted") chips.push({ icon: MoveVertical, text: t("Head movement limited", "Baş hərəkəti məhduddur"), tone: "warn" });
  if (c?.cognition === "dementia") chips.push({ icon: Brain, text: t("Dementia", "Demensiya"), tone: "warn" });
  else if (c?.cognition === "confused") chips.push({ icon: Brain, text: t("Confused at times", "Bəzən çaşqın"), tone: "warn" });
  if (p.turnEvery) chips.push({ icon: Timer, text: t(`Turn every ${p.turnEvery / 60} h`, `Hər ${p.turnEvery / 60} saatdan bir çevirmə`) });
  if (p.lines.length) chips.push({ icon: Droplet, text: p.lines.map((l) => tx(l).replace(/^(IV|Sistem),.*$/, "IV")).join(", ") });
  return chips;
}

export function CareChips({ patient, max = 4 }: { patient: Patient; max?: number }) {
  const { t, tx } = useLang();
  const chips = careChips(patient, t, tx);
  if (!chips.length) return null;
  const shown = chips.slice(0, max);
  return (
    <span className="wd-chips">
      {shown.map(({ icon: I, text, tone }) => (
        <span key={text} className={"wd-chip" + (tone ? " wd-chip--" + tone : "")}>
          <I aria-hidden="true" />
          {text}
        </span>
      ))}
      {chips.length > max ? <span className="wd-chip wd-chip--more">+{chips.length - max}</span> : null}
    </span>
  );
}
