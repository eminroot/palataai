import { workbook, type Cell } from "@/lib/export/xlsx";
import { detectionOf, SEVERITY } from "@/data/detections";
import { PATIENTS, roomOf, wardOf, type WardEvent } from "@/data/ward";
import { BRAND } from "@/lib/brand";
import { pick } from "@/i18n";

/**
 * The alert log as a file: an Excel workbook (written in the browser by lib/export/xlsx,
 * no library) or a CSV. Nothing is sent anywhere; the file is handed straight to the
 * browser's download.
 */

const pad = (n: number) => String(n).padStart(2, "0");
const day = (t: number) => {
  const d = new Date(t);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};
const time = (t: number) => {
  const d = new Date(t);
  return `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
};
const STATUS: Record<WardEvent["status"], string> = { open: "Waiting", acknowledged: "On the way", resolved: "Resolved", false: "False alarm" };

function row(e: WardEvent, patients: typeof PATIENTS) {
  const d = detectionOf(e.kind);
  const room = roomOf(e.roomId);
  const p = patients.find((patient) => patient.id === e.patientId);
  return {
    date: day(e.at),
    time: time(e.at),
    ward: pick(wardOf(room?.wardId)?.name),
    room: pick(room?.name),
    patient: p ? `${p.name} (${p.age})` : "",
    kind: d ? pick(d.title) : e.kind,
    priority: d ? pick(SEVERITY[d.severity].label) : "",
    status: STATUS[e.status],
    response: e.ackAt ? Math.round((e.ackAt - e.at) / 1000) : null,
    by: e.ackBy ?? "",
    outcome: pick(e.outcome),
    confidence: Math.round(e.confidence * 100),
  };
}

export function alertsWorkbook(events: WardEvent[], title: string, patients = PATIENTS): Blob {
  const rows = events.map((e) => row(e, patients));
  const answered = rows.filter((r) => r.response != null);
  const median = (() => {
    const xs = answered.map((r) => r.response as number).sort((a, b) => a - b);
    if (!xs.length) return 0;
    const m = Math.floor(xs.length / 2);
    return xs.length % 2 ? xs[m] : Math.round((xs[m - 1] + xs[m]) / 2);
  })();
  const summary: Cell[][] = [
    ["Alerts", { v: rows.length, t: "int" }],
    ["Answered", { v: answered.length, t: "int" }],
    ["Median seconds to answer", { v: median, t: "int" }],
    ["False alarms", { v: rows.filter((r) => r.status === "False alarm").length, t: "int" }],
    ["Falls", { v: events.filter((e) => e.kind === "fall").length, t: "int" }],
  ];
  return workbook(
    [
      {
        name: "Summary",
        table: false,
        columns: [
          { header: "", width: 30 },
          { header: "", width: 14 },
        ],
        intro: [[{ v: title, t: "title" }], [{ v: `Exported from ${BRAND} on ${new Date().toLocaleString("en-GB")}. Sample data.`, t: "muted" }], []],
        rows: summary,
      },
      {
        name: "Alerts",
        columns: [
          { header: "Date", width: 12, type: "date" },
          { header: "Time", width: 10 },
          { header: "Ward", width: 10 },
          { header: "Room", width: 22 },
          { header: "Patient", width: 18 },
          { header: "What", width: 26 },
          { header: "Priority", width: 10 },
          { header: "Status", width: 12 },
          { header: "Seconds to answer", width: 12, type: "int" },
          { header: "Answered by", width: 14 },
          { header: "Outcome", width: 48 },
          { header: "Model %", width: 9, type: "int" },
        ],
        rows: rows.map((r) => [r.date, r.time, r.ward, r.room, r.patient, r.kind, r.priority, r.status, r.response, r.by, r.outcome, r.confidence]),
      },
    ],
    { title, author: BRAND },
  );
}

export function alertsCsv(events: WardEvent[], patients = PATIENTS): Blob {
  const head = ["date", "time", "ward", "room", "patient", "what", "priority", "status", "seconds_to_answer", "answered_by", "outcome", "model_pct"];
  const esc = (v: unknown) => {
    const s = v == null ? "" : String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const lines = events.map((e) => row(e, patients)).map((r) => [r.date, r.time, r.ward, r.room, r.patient, r.kind, r.priority, r.status, r.response, r.by, r.outcome, r.confidence].map(esc).join(","));
  return new Blob(["﻿" + [head.join(","), ...lines].join("\n")], { type: "text/csv;charset=utf-8" });
}

export function download(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 2000);
}
