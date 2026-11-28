/**
 * The ward assistant. There is no language model behind it yet: it reads the question for
 * what it is about (what is waiting, turns, a patient by name, a room, the night's
 * summary, cameras, privacy) and answers from the live ward data, in the same short plain
 * sentences a nurse would use at handover. A model can replace `answer` later without the
 * chat changing.
 */
import { DETECTIONS, SEVERITY, detectionOf } from "@/data/detections";
import {
  CAMERAS,
  PATIENTS,
  ROOMS,
  STATE_LABEL,
  medianResponse,
  patientOf,
  roomOf,
  wardOf,
  type PatientState,
  type WardEvent,
} from "@/data/ward";
import type { DetectionKey } from "@/data/detections";
import { BRAND } from "@/lib/brand";
import { pick } from "@/i18n";
import { seconds, since } from "@/hooks/useNow";

export type ChatTurn = { role: "user" | "assistant"; text: string };
export type AssistantAnswer = { reply: string };

export const MAX_QUESTION = 1000;

export type WardSnapshot = {
  events: WardEvent[];
  live: Record<string, { state: PatientState; lastTurnAt: number | null; lastVisitAt: number }>;
  wardId: string;
  watchOf: (patientId: string) => DetectionKey[];
};

const norm = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/ə/g, "e")
    .replace(/ı/g, "i");

const has = (q: string, ...words: string[]) => words.some((w) => q.includes(w));

function turnMinutes(p: (typeof PATIENTS)[number], s: WardSnapshot, now: number) {
  const t = s.live[p.id]?.lastTurnAt;
  if (!p.turnEvery || t == null) return null;
  return Math.round(p.turnEvery - (now - t) / 60_000);
}

function waiting(s: WardSnapshot, now: number) {
  const active = s.events.filter((e) => (e.status === "open" || e.status === "acknowledged") && roomOf(e.roomId)?.wardId === s.wardId);
  if (!active.length) return "Nothing is waiting on the ward right now. Every alert has been answered.";
  const lines = active.map((e) => {
    const d = detectionOf(e.kind);
    const p = patientOf(e.patientId);
    const who = e.status === "acknowledged" ? `${e.ackBy} is on the way` : "**nobody has answered yet**";
    return `- **${pick(d?.title)}** in ${pick(roomOf(e.roomId)?.name)}${p ? `, ${p.name} (${p.age})` : ""}: ${since(e.at, now)} ago, ${who}`;
  });
  return `${active.length} waiting on ${pick(wardOf(s.wardId)?.name)}:\n${lines.join("\n")}`;
}

function turns(s: WardSnapshot, now: number) {
  const list = PATIENTS.filter((p) => p.wardId === s.wardId)
    .map((p) => ({ p, m: turnMinutes(p, s, now) }))
    .filter((x) => x.m != null)
    .sort((a, b) => (a.m as number) - (b.m as number));
  if (!list.length) return "Nobody on this ward is on a turning schedule.";
  return `Turning schedule on ${pick(wardOf(s.wardId)?.name)}:\n${list
    .map(({ p, m }) => `- **${p.name}**, ${pick(roomOf(p.roomId)?.name)}: ${(m as number) <= 0 ? `**${m === 0 ? "due now" : `${-(m as number)} min late`}**` : `due in ${m} min`} (every ${p.turnEvery! / 60} h)`)
    .join("\n")}`;
}

function risk(s: WardSnapshot) {
  const high = PATIENTS.filter((p) => p.wardId === s.wardId && p.risk === "high");
  return `${high.length} patients on ${pick(wardOf(s.wardId)?.name)} are at high fall risk:\n${high
    .map((p) => `- **${p.name}**, ${p.age}, ${pick(roomOf(p.roomId)?.name)}: Morse ${p.morse}, ${pick(p.mobility).toLowerCase()}. Now ${pick(STATE_LABEL[s.live[p.id]?.state ?? p.state]).toLowerCase()}.`)
    .join("\n")}`;
}

function summary(s: WardSnapshot, now: number) {
  const rooms = new Set(ROOMS.filter((r) => r.wardId === s.wardId).map((r) => r.id));
  const night = s.events.filter((e) => rooms.has(e.roomId) && e.at > now - 12 * 3600_000);
  const byKind = DETECTIONS.map((d) => [d, night.filter((e) => e.kind === d.key).length] as const).filter(([, n]) => n);
  const falls = night.filter((e) => e.kind === "fall");
  const falseN = night.filter((e) => e.status === "false").length;
  const open = night.filter((e) => e.status === "open" || e.status === "acknowledged").length;
  const fallLine = falls.length
    ? falls.map((e) => `${patientOf(e.patientId)?.name} in ${pick(roomOf(e.roomId)?.name)}, answered in ${seconds(((e.ackAt ?? e.at) - e.at) / 1000)}: ${pick(e.outcome) || "not closed yet"}`).join("; ")
    : "none";
  return `**${pick(wardOf(s.wardId)?.name)}, the last 12 hours**\n- ${night.length} alerts, median answer ${seconds(medianResponse(night))}\n- ${byKind
    .map(([d, n]) => `${pick(d.label)} ${n}`)
    .join(", ")}\n- Falls: ${fallLine}\n- ${falseN} false alarm${falseN === 1 ? "" : "s"}, ${open} still open\n\n${turns(s, now)}`;
}

function cameras() {
  const down = CAMERAS.filter((c) => c.status !== "online");
  const online = CAMERAS.length - down.length;
  if (!down.length) return `All ${CAMERAS.length} cameras are online.`;
  return `${online} of ${CAMERAS.length} cameras are online.\n${down
    .map((c) => `- **${pick(c.name)}** is ${c.status === "offline" ? `down, last frame ${Math.round((c.lastFrameSec ?? 0) / 60)} min ago. ${pick(roomOf(c.roomId)?.name)} is not being watched; rounds cover it` : `slow, ${c.fps} frames a second`}`)
    .join("\n")}`;
}

function patient(p: (typeof PATIENTS)[number], s: WardSnapshot, now: number) {
  const l = s.live[p.id];
  const evs = s.events.filter((e) => e.patientId === p.id).slice(0, 3);
  const m = turnMinutes(p, s, now);
  const watch = s.watchOf(p.id).map((k) => pick(detectionOf(k)?.label)).join(", ");
  return `**${p.name}**, ${p.age}, ${pick(roomOf(p.roomId)?.name)}: ${pick(p.reason).toLowerCase()}.\n- Now: ${pick(STATE_LABEL[l?.state ?? p.state]).toLowerCase()}, last seen by staff ${since(l?.lastVisitAt ?? now, now)} ago\n- Fall risk ${p.risk} (Morse ${p.morse}), Braden ${p.braden}, ${pick(p.mobility).toLowerCase()}\n- Watched for: ${watch}${m != null ? `\n- Next turn: ${m <= 0 ? `**${-m} min late**` : `in ${m} min`}` : ""}${
    evs.length
      ? `\n- Latest: ${evs.map((e) => `${pick(detectionOf(e.kind)?.label).toLowerCase()} ${since(e.at, now)} ago${e.outcome ? ` (${pick(e.outcome).replace(/\.$/, "")})` : ""}`).join("; ")}`
      : ""
  }${p.notes.length ? `\n- Note: ${p.notes[0]}` : ""}`;
}

function room(r: (typeof ROOMS)[number], s: WardSnapshot, now: number) {
  const ps = PATIENTS.filter((p) => p.roomId === r.id);
  if (!ps.length) return `${pick(r.name)} has nobody in it right now.`;
  return ps.map((p) => patient(p, s, now)).join("\n\n");
}

const PRIVACY = `Video never leaves the hospital: it is analysed on an edge server in the hospital's own server room. Nurses see each room's camera with outlines of people and beds drawn over it, and any ward can switch on a **privacy blur**; every change is logged. ${BRAND} does not recognise faces, and bathrooms are masked out. Only a short clip around each event is kept, for 72 hours.`;

const HOW = `${BRAND} reads the cameras a hospital already has. On each frame it finds people, their posture and where they are against each bed's zone. It watches each patient only for what their care plan asks:\n${DETECTIONS.map(
  (d) => `- **${pick(d.label)}** (${pick(SEVERITY[d.severity].label).toLowerCase()}): ${pick(d.watches).charAt(0).toLowerCase()}${pick(d.watches).slice(1)}`,
).join("\n")}\nThe computer vision is not connected in this demo; alerts are simulated.`;

const HELP = `I can tell you what needs someone now, whose turn is due, who is at high fall risk, how the night went, whether a camera is down, or about any patient or room: try "How is Kamal?" or "Room 4".`;

export function answer(question: string, s: WardSnapshot, now = Date.now()): string {
  const q = norm(question);
  const p = PATIENTS.find((x) => q.includes(norm(x.name.split(" ")[0])));
  if (p) return patient(p, s, now);
  const roomMatch = q.match(/\b(room|bay)\s*(\d+)\b/);
  if (roomMatch) {
    const r = ROOMS.find((x) => x.wardId === s.wardId && norm(x.name.en) === `${roomMatch[1]} ${roomMatch[2]}`) ?? ROOMS.find((x) => norm(x.name.en) === `${roomMatch[1]} ${roomMatch[2]}`);
    if (r) return room(r, s, now);
  }
  if (has(q, "handover", "summar", "night", "shift", "report", "how did", "how was")) return summary(s, now);
  if (has(q, "turn", "reposition", "pressure", "bedsore", "ulcer")) return turns(s, now);
  if (has(q, "camera", "offline", "down", "signal", "health")) return cameras();
  if (has(q, "privacy", "private", "blur", "face", "record", "stored", "video", "film", "gdpr", "consent")) return PRIVACY;
  if (has(q, "risk", "fall risk", "morse", "who should")) return risk(s);
  if (has(q, "waiting", "now", "open", "need", "alert", "urgent", "anyone")) return waiting(s, now);
  if (has(q, "how", "work", "detect", "what does", "what do", "watch for", "fall")) return HOW;
  return HELP;
}

/** Shaped like a request to a server, so a real one can take its place. */
export async function askAssistant(message: string, _history: ChatTurn[], s: WardSnapshot): Promise<AssistantAnswer> {
  await new Promise((r) => window.setTimeout(r, 450 + Math.random() * 350));
  return { reply: answer(message, s) };
}

export const SUGGESTIONS_CONSOLE = ["What needs someone now?", "Whose turn is due?", "Summarise the night for handover", "Is any camera down?"];
export const SUGGESTIONS_PUBLIC = ["How does it spot a fall?", "Where does the video go?", "Who is at high fall risk?", "How is Kamal?"];
