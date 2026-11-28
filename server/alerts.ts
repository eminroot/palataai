import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import { networkInterfaces } from "node:os";
import { resolve } from "node:path";
import { randomUUID } from "node:crypto";
import type { IncomingMessage, ServerResponse } from "node:http";
import { CAMERAS, WARDS, type EventStatus } from "../src/data/ward";
import { DETECTIONS, type DetectionKey } from "../src/data/detections";
import type { Tx } from "../src/i18n";
import { roster } from "./roster";
import { allowedOrigin, cors, path, query, readJson, send } from "./http";

/**
 * Alerts, shared by every screen and phone on the ward.
 *
 * The camera model (or the console's "Simulate", or `npm run demo:fall`) raises an alert
 * with POST /api/alerts, naming the camera or room. The server works out the ward, the bed
 * and the patient, stores the alert, and pushes it at once to everyone listening on
 * GET /api/alerts/stream: the nurse phones and the ward computers. A nurse answers from
 * her phone ("I'm going", then what she found) and every other screen sees who went.
 *
 *   POST /api/alerts                 { kind, cameraId | roomId, patientId?, bedId?, confidence?, simulated?, id? }
 *   POST /api/alerts/:id/ack         { by }
 *   POST /api/alerts/:id/resolve     { by, outcome, falseAlarm? }
 *   GET  /api/alerts?ward=3b         the active alerts and the last day's closed ones
 *   GET  /api/alerts/stream?ward=3b&nurse=Name&app=android
 *   GET  /api/phones                 the phones listening now, and the address to give them
 */
export interface Alert {
  id: string;
  kind: DetectionKey;
  wardId: string;
  roomId: string;
  cameraId: string;
  bedId: string | null;
  patientId: string | null;
  /** Epoch milliseconds, by the server's clock. */
  at: number;
  status: EventStatus;
  confidence: number;
  ackAt?: number;
  ackBy?: string;
  resolvedAt?: number;
  outcome?: Tx | string;
  simulated?: boolean;
  /** What the camera recorded, for the phone to replay. */
  clip?: string;
  source: "camera" | "station" | "demo";
}

const MIN = 60_000;
const KINDS = new Set<string>(DETECTIONS.map((d) => d.key));
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/* ---------- storage ---------- */

let db: DatabaseSync;
function database() {
  if (!db) {
    const dir = resolve(process.env.PALATA_DATA_DIR || ".ward-data");
    mkdirSync(dir, { recursive: true, mode: 0o700 });
    db = new DatabaseSync(resolve(dir, "alerts.sqlite"));
    db.exec(`CREATE TABLE IF NOT EXISTS alerts (
      id TEXT PRIMARY KEY, ward TEXT NOT NULL, at INTEGER NOT NULL, status TEXT NOT NULL, record TEXT NOT NULL)`);
    db.exec("CREATE INDEX IF NOT EXISTS alerts_at ON alerts (at)");
    // A month is kept; older alerts belong in the hospital's own records.
    db.prepare("DELETE FROM alerts WHERE at < ?").run(Date.now() - 30 * 24 * 60 * MIN);
  }
  return db;
}

const parse = (rows: { record: string }[]) => rows.map((r) => JSON.parse(String(r.record)) as Alert);

function find(id: string): Alert | undefined {
  return parse(database().prepare("SELECT record FROM alerts WHERE id = ?").all(id) as { record: string }[])[0];
}

function save(a: Alert, insert = false) {
  const sql = insert
    ? "INSERT INTO alerts (id, ward, at, status, record) VALUES (?, ?, ?, ?, ?)"
    : "UPDATE alerts SET ward = ?, at = ?, status = ?, record = ? WHERE id = ?";
  const record = JSON.stringify(a);
  if (insert) database().prepare(sql).run(a.id, a.wardId, a.at, a.status, record);
  else database().prepare(sql).run(a.wardId, a.at, a.status, record, a.id);
}

/** Open and acknowledged alerts, then the ones closed in the last day, newest first. */
export function recentAlerts(ward?: string | null): Alert[] {
  const rows = database()
    .prepare("SELECT record FROM alerts WHERE (status IN ('open', 'acknowledged') OR at > ?) ORDER BY at DESC LIMIT 300")
    .all(Date.now() - 24 * 60 * MIN) as { record: string }[];
  return parse(rows).filter((a) => !ward || a.wardId === ward);
}

/* ---------- the words a notification needs ---------- */

/** Ready-made text, so the phone's background service can word a notification without the ward's data. */
function summary(a: Alert, { patients, rooms, beds } = roster()) {
  const d = DETECTIONS.find((x) => x.key === a.kind);
  const room = rooms.find((r) => r.id === a.roomId);
  const bed = beds.find((b) => b.id === a.bedId);
  const ward = WARDS.find((w) => w.id === a.wardId);
  return {
    title: d?.title ?? { en: a.kind, az: a.kind },
    label: d?.label ?? { en: a.kind, az: a.kind },
    severity: d?.severity ?? "routine",
    room: room?.name ?? { en: a.roomId, az: a.roomId },
    bed: bed?.label ?? null,
    ward: ward?.name ?? { en: a.wardId, az: a.wardId },
    patient: patients.find((p) => p.id === a.patientId)?.name ?? null,
  };
}

const withSummary = (a: Alert, r = roster()) => ({ ...a, summary: summary(a, r) });
const listWithSummary = (xs: Alert[]) => {
  const r = roster();
  return xs.map((a) => withSummary(a, r));
};

/* ---------- the live stream ---------- */

type Listener = { res: ServerResponse; ward: string | null; nurse: string; app: string; since: number };
const listeners = new Set<Listener>();
let heartbeat: ReturnType<typeof setInterval> | undefined;

function broadcast(a: Alert) {
  const frame = `event: alert\ndata: ${JSON.stringify(withSummary(a))}\n\n`;
  for (const l of listeners) if (!l.ward || l.ward === a.wardId) l.res.write(frame);
}

function listen(req: IncomingMessage, res: ServerResponse) {
  const q = query(req);
  const ward = WARDS.some((w) => w.id === q.get("ward")) ? q.get("ward") : null;
  const listener: Listener = {
    res,
    ward,
    nurse: (q.get("nurse") ?? "").slice(0, 80),
    app: (q.get("app") ?? "web").slice(0, 20),
    since: Date.now(),
  };
  res.writeHead(200, {
    "Content-Type": "text/event-stream; charset=utf-8",
    "Cache-Control": "no-store",
    Connection: "keep-alive",
    // nginx would otherwise hold the frames back until its buffer fills.
    "X-Accel-Buffering": "no",
  });
  res.write(`retry: 3000\nevent: hello\ndata: ${JSON.stringify({ now: Date.now() })}\n\n`);
  // What is still waiting, so a phone that was out of reach catches up when it reconnects.
  for (const a of listWithSummary(recentAlerts(ward).filter((x) => x.status === "open" || x.status === "acknowledged").reverse())) {
    res.write(`event: alert\ndata: ${JSON.stringify(a)}\n\n`);
  }
  listeners.add(listener);
  heartbeat ??= setInterval(() => {
    for (const l of listeners) l.res.write(`: ping ${Date.now()}\n\n`);
  }, 20_000);
  heartbeat.unref?.();
  req.on("close", () => {
    listeners.delete(listener);
    if (!listeners.size && heartbeat) {
      clearInterval(heartbeat);
      heartbeat = undefined;
    }
  });
}

/* ---------- raising and answering ---------- */

type Input = {
  id?: unknown;
  kind?: unknown;
  cameraId?: unknown;
  roomId?: unknown;
  patientId?: unknown;
  bedId?: unknown;
  confidence?: unknown;
  simulated?: unknown;
  source?: unknown;
};

function raise(input: Input): { code: number; alert?: Alert; error?: string } {
  if (typeof input.kind !== "string" || !KINDS.has(input.kind)) return { code: 400, error: "kind" };
  const kind = input.kind as DetectionKey;
  const { patients, rooms, beds } = roster();
  const camera = typeof input.cameraId === "string" ? CAMERAS.find((c) => c.id === input.cameraId) : undefined;
  if (input.cameraId != null && !camera) return { code: 400, error: "camera" };
  const room = rooms.find((r) => r.id === (camera?.roomId ?? input.roomId));
  if (!room) return { code: 400, error: "room" };

  const inRoom = beds.filter((b) => b.roomId === room.id);
  let patientId: string | null = null;
  let bedId: string | null = null;
  if (input.patientId != null) {
    const p = patients.find((x) => x.id === input.patientId);
    if (!p || p.roomId !== room.id) return { code: 400, error: "patient" };
    patientId = p.id;
    bedId = inRoom.find((b) => b.patientId === p.id)?.id ?? p.bedId;
  } else if (input.bedId != null) {
    const bed = inRoom.find((b) => b.id === input.bedId);
    if (!bed) return { code: 400, error: "bed" };
    bedId = bed.id;
    patientId = bed.patientId;
  } else {
    // One patient in the room: the camera can only mean them.
    const taken = inRoom.filter((b) => b.patientId);
    if (taken.length === 1) {
      bedId = taken[0].id;
      patientId = taken[0].patientId;
    }
  }

  const now = Date.now();
  // A camera keeps seeing the same fall for a while. One alert per patient per two minutes.
  const same = recentAlerts(room.wardId).find(
    (a) => (a.status === "open" || a.status === "acknowledged") && a.kind === kind && a.roomId === room.id && a.patientId === patientId && now - a.at < 2 * MIN,
  );
  if (same) return { code: 200, alert: same };

  let id: string = randomUUID();
  if (input.id != null) {
    if (typeof input.id !== "string" || !UUID.test(input.id)) return { code: 400, error: "id" };
    if (find(input.id)) return { code: 409, error: "exists" };
    id = input.id;
  }
  const cam = camera ?? CAMERAS.find((c) => c.roomId === room.id);
  const confidence = typeof input.confidence === "number" && input.confidence >= 0 && input.confidence <= 1 ? input.confidence : 0.9;
  const alert: Alert = {
    id,
    kind,
    wardId: room.wardId,
    roomId: room.id,
    cameraId: cam?.id ?? "",
    bedId,
    patientId,
    at: now,
    status: "open",
    confidence,
    simulated: input.simulated === true || undefined,
    clip: cam && cam.status !== "offline" ? cam.video : undefined,
    source: input.source === "station" || input.source === "demo" ? input.source : "camera",
  };
  save(alert, true);
  broadcast(alert);
  return { code: 201, alert };
}

const who = (v: unknown) => (typeof v === "string" && v.trim() && v.length <= 80 ? v.trim() : null);
const words = (v: unknown): Tx | string | null => {
  if (typeof v === "string") return v.trim() && v.length <= 300 ? v.trim() : null;
  if (v && typeof v === "object") {
    const { en, az } = v as Tx;
    if (typeof en === "string" && typeof az === "string" && en.length <= 300 && az.length <= 300 && en.trim()) return { en, az };
  }
  return null;
};

function acknowledge(a: Alert, body: { by?: unknown }) {
  const by = who(body.by);
  if (!by) return { code: 400, error: "by" };
  // The first nurse to answer is the one going; a second tap changes nothing.
  if (a.status !== "open") return { code: 200, alert: a };
  const next: Alert = { ...a, status: "acknowledged", ackAt: Date.now(), ackBy: by };
  save(next);
  broadcast(next);
  return { code: 200, alert: next };
}

function close(a: Alert, body: { by?: unknown; outcome?: unknown; falseAlarm?: unknown }) {
  const by = who(body.by);
  const outcome = words(body.outcome);
  if (!by || !outcome) return { code: 400, error: !by ? "by" : "outcome" };
  if (a.status === "resolved" || a.status === "false") return { code: 200, alert: a };
  const now = Date.now();
  const next: Alert = {
    ...a,
    status: body.falseAlarm === true ? "false" : "resolved",
    ackAt: a.ackAt ?? now,
    ackBy: a.ackBy ?? by,
    resolvedAt: now,
    outcome,
  };
  save(next);
  broadcast(next);
  return { code: 200, alert: next };
}

/* ---------- where phones connect ---------- */

/** The addresses a phone on the hospital network can reach this server on. */
function addresses(req: IncomingMessage) {
  const host = req.headers.host ?? "";
  const port = host.includes(":") ? host.split(":").pop() : "";
  const local = /^(localhost|127\.|\[::1\])/.test(host);
  const lan = Object.values(networkInterfaces())
    .flat()
    .filter((n) => n && n.family === "IPv4" && !n.internal && !n.address.startsWith("169.254."))
    .map((n) => `http://${n!.address}${port && port !== "80" ? ":" + port : ""}`);
  return local ? lan : [`http://${host}`, ...lan.filter((a) => a !== `http://${host}`)];
}

function phones(req: IncomingMessage) {
  return {
    addresses: addresses(req),
    phones: [...listeners]
      .filter((l) => l.app !== "web" && l.nurse)
      .map((l) => ({ nurse: l.nurse, ward: l.ward, app: l.app, since: l.since })),
  };
}

/* ---------- the routes ---------- */

export async function alerts(req: IncomingMessage, res: ServerResponse, next: () => void) {
  const p = path(req);
  if (p !== "/api/phones" && p !== "/api/alerts" && !p.startsWith("/api/alerts/")) return next();
  if (cors(req, res)) return;
  try {
    if (req.method === "GET") {
      if (p === "/api/alerts/stream") return listen(req, res);
      if (p === "/api/phones") return send(res, 200, phones(req));
      if (p === "/api/alerts") return send(res, 200, { now: Date.now(), alerts: listWithSummary(recentAlerts(query(req).get("ward"))) });
      return send(res, 404, { error: "not found" });
    }
    if (req.method !== "POST") return send(res, 405, { error: "method" });
    if (!allowedOrigin(req)) return send(res, 403, { error: "origin" });
    const read = await readJson(req);
    if ("code" in read) return send(res, read.code, { error: "body" });
    const body = (read.body && typeof read.body === "object" ? read.body : {}) as Record<string, unknown>;

    if (p === "/api/alerts") {
      const r = raise(body);
      return send(res, r.code, r.alert ? withSummary(r.alert) : { error: r.error });
    }
    const m = /^\/api\/alerts\/([0-9a-f-]{36})\/(ack|resolve)$/i.exec(p);
    const a = m ? find(m[1]) : undefined;
    if (!m || !a) return send(res, 404, { error: "not found" });
    const r = m[2] === "ack" ? acknowledge(a, body) : close(a, body);
    return send(res, r.code, r.alert ? withSummary(r.alert) : { error: r.error });
  } catch {
    if (!res.headersSent) send(res, 503, { error: "unavailable" });
  }
}
