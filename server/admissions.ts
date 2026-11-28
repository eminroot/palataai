import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { randomUUID } from "node:crypto";
import type { IncomingMessage, ServerResponse } from "node:http";
import { placement, validateAdmission, type Admission, type AdmissionRecord } from "../src/data/admissions";

let db: DatabaseSync;
function database() {
  if (!db) {
    const dir = resolve(process.env.PALATA_DATA_DIR || ".ward-data");
    mkdirSync(dir, { recursive: true, mode: 0o700 });
    db = new DatabaseSync(resolve(dir, "admissions.sqlite"));
    db.exec("CREATE TABLE IF NOT EXISTS admissions (bed TEXT PRIMARY KEY, record TEXT NOT NULL)");
  }
  return db;
}

/** Every admission saved on this server, oldest first. */
export function admissionRecords(): AdmissionRecord[] {
  const rows = database().prepare("SELECT record FROM admissions ORDER BY rowid").all() as { record: string }[];
  return rows.map((r) => JSON.parse(String(r.record)));
}

export async function admissions(req: IncomingMessage, res: ServerResponse, next: () => void) {
  if (req.url?.split("?")[0] !== "/api/admissions") return next();
  const send = (code: number, value: unknown) => {
    res.writeHead(code, { "Content-Type": "application/json", "Cache-Control": "no-store" });
    res.end(JSON.stringify(value));
  };
  try {
    if (req.method === "GET") return send(200, admissionRecords());
    if (req.method !== "POST") return send(405, { error: "method" });
    if (req.headers.origin && new URL(req.headers.origin).host !== req.headers.host) return send(403, { error: "origin" });
    if (req.headers["content-type"]?.split(";")[0] !== "application/json") return send(415, { error: "type" });
    let size = 0;
    const chunks: Buffer[] = [];
    for await (const chunk of req) {
      size += chunk.length;
      if (size > 200_000) return send(413, { error: "size" });
      chunks.push(chunk);
    }
    let input: Admission;
    try { input = JSON.parse(Buffer.concat(chunks).toString("utf8")); }
    catch { return send(400, { error: "invalid" }); }
    if (!validateAdmission(input)) return send(400, { error: "invalid" });
    const bed = placement(input.wardId, input.room).beds.find((b) => b.id === input.bedId);
    if (!bed || bed.patientId) return send(409, { error: "occupied" });
    const record = { ...input, id: randomUUID(), admittedAt: Date.now() };
    const result = database().prepare("INSERT INTO admissions (bed, record) VALUES (?, ?) ON CONFLICT(bed) DO NOTHING")
      .run(bed.id, JSON.stringify(record));
    return result.changes ? send(201, record) : send(409, { error: "occupied" });
  } catch {
    return send(503, { error: "unavailable" });
  }
}
