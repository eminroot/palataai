import React from "react";
import { AlertTriangle, Brain, Droplet, Footprints, MoveVertical, Pill, Scissors, Stethoscope, Timer } from "lucide-react";
import { COGNITION, HEAD, MEDICATION, SURGERY, WALKING } from "@/data/admissions";
import type { Patient } from "@/data/ward";
import { useLang } from "@/i18n";

/**
 * The care plan as a nurse reads it at the door: what is wrong, what was done, what the
 * patient takes, and what they may do. One line each, an icon in front, the orders that
 * limit the patient tinted so they are seen first.
 */
export default function CareFacts({ patient: p, compact = false }: { patient: Patient; compact?: boolean }) {
  const { t, tx } = useLang();
  const c = p.care;
  const rows: [React.ElementType, string, string, ("warn" | "stop")?][] = [
    [Stethoscope, t("Diagnosis", "Diaqnoz"), tx(p.reason)],
    [
      Scissors,
      t("Operation", "Əməliyyat"),
      c?.surgery === "yes" ? [tx(SURGERY.yes), tx(c.procedure)].filter(Boolean).join(" · ") : tx(SURGERY[c?.surgery ?? "unknown"]),
    ],
    [Pill, t("Medication", "Dərmanlar"), c?.medication === "taking" && tx(c.drugs) ? tx(c.drugs) : tx(MEDICATION[c?.medication ?? "unknown"])],
    [Footprints, t("Walking", "Yerimə"), `${tx(p.mobility)} · ${tx(WALKING[c?.walking ?? "unknown"])}`, c?.walking === "restricted" ? "stop" : c?.walking === "assisted" ? "warn" : undefined],
    [
      MoveVertical,
      t("Head movement", "Baş hərəkəti"),
      [tx(HEAD[c?.head ?? "unknown"]), tx(c?.headNotes)].filter(Boolean).join(" · "),
      c?.head === "restricted" ? "stop" : c?.head === "limited" ? "warn" : undefined,
    ],
  ];
  if (!compact || (c?.cognition && c.cognition !== "alert")) {
    rows.push([Brain, t("Awareness", "Şüur"), tx(COGNITION[c?.cognition ?? "unknown"]), c?.cognition === "dementia" || c?.cognition === "confused" ? "warn" : undefined]);
  }
  if (p.lines.length) rows.push([Droplet, t("Lines", "Kateterlər"), p.lines.map((l) => tx(l)).join(", ")]);
  if (p.turnEvery) rows.push([Timer, t("Turning", "Çevirmə"), t(`Every ${p.turnEvery / 60} hours`, `Hər ${p.turnEvery / 60} saatdan bir`)]);
  const allergy = tx(c?.allergies);
  if (allergy) rows.push([AlertTriangle, t("Allergies", "Allergiya"), allergy, /no known|yoxdur/i.test(allergy) ? undefined : "stop"]);

  return (
    <ul className={"wd-facts" + (compact ? " wd-facts--compact" : "")}>
      {rows.map(([I, key, value, tone]) => (
        <li key={key} className={tone ? "is-" + tone : undefined}>
          <span className="wd-facts__ico">
            <I aria-hidden="true" />
          </span>
          <span className="wd-facts__k">{key}</span>
          <span className="wd-facts__v">{value || "—"}</span>
        </li>
      ))}
    </ul>
  );
}
