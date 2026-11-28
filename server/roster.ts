import type { IncomingMessage, ServerResponse } from "node:http";
import { BEDS, CAMERAS, OUTCOMES, PATIENTS, ROOMS, WARDS, type Patient } from "../src/data/ward";
import { DETECTIONS } from "../src/data/detections";
import { COGNITION, HEAD, WALKING, admissionPatient, placement } from "../src/data/admissions";
import { admissionRecords } from "./admissions";
import { cors, path, send } from "./http";

/**
 * The ward as the server knows it: the sample patients plus every admission saved here,
 * placed in their beds the same way the console's roster does. The alerts use it to name
 * the patient in a room, and the nurse app reads it whole from GET /api/ward.
 */
export function roster() {
  const admissions = admissionRecords();
  const patients: Patient[] = [...PATIENTS, ...admissions.map(admissionPatient)];
  const rooms = [...ROOMS];
  const beds = BEDS.map((b) => ({ ...b }));
  for (const a of admissions) {
    const location = placement(a.wardId, a.room);
    if (!rooms.some((r) => r.id === location.room.id)) {
      rooms.push(location.room);
      beds.push(...location.beds);
    }
    const bed = beds.find((b) => b.id === a.bedId);
    if (bed) bed.patientId = a.id;
  }
  return { patients, rooms, beds };
}

/** A patient as the phone shows them: the care plan's codes already turned into words. */
function patientCard(p: Patient) {
  const c = p.care;
  const limited = c && (c.head === "limited" || c.head === "restricted");
  return {
    id: p.id,
    name: p.name,
    age: p.age,
    sex: p.sex ?? null,
    photo: p.photo ?? null,
    wardId: p.wardId,
    roomId: p.roomId,
    bedId: p.bedId,
    nurse: p.nurse,
    risk: p.risk,
    morse: p.morse ?? null,
    reason: p.reason,
    mobility: p.mobility,
    walking: c ? WALKING[c.walking] : null,
    cognition: c?.cognition ? COGNITION[c.cognition] : null,
    procedure: c?.surgery === "yes" ? c.procedure : null,
    head: limited ? { label: HEAD[c.head], notes: c.headNotes } : null,
    drugs: c?.medication === "taking" ? c.drugs : null,
    allergies: c?.allergies || null,
    lines: p.lines,
    notes: p.notes,
    admittedDaysAgo: p.admittedDaysAgo,
  };
}

export function wardView() {
  const { patients, rooms, beds } = roster();
  return {
    now: Date.now(),
    wards: WARDS,
    rooms: rooms.map(({ id, wardId, name, short, kind, cameraId }) => ({ id, wardId, name, short, kind, cameraId })),
    beds: beds.map(({ id, roomId, label, patientId }) => ({ id, roomId, label, patientId })),
    cameras: CAMERAS.map(({ id, name, wardId, roomId, feed, video, status, fps, lastFrameSec }) => ({
      id, name, wardId, roomId, feed, video: video ?? null, status, fps, lastFrameSec: lastFrameSec ?? null,
    })),
    patients: patients.map(patientCard),
    detections: DETECTIONS.map(({ key, label, title, severity }) => ({ key, label, title, severity })),
    outcomes: OUTCOMES,
  };
}

/** GET /api/ward: everything the nurse app shows besides the alerts. */
export function wardRoute(req: IncomingMessage, res: ServerResponse, next: () => void) {
  if (path(req) !== "/api/ward") return next();
  if (cors(req, res)) return;
  if (req.method !== "GET") return send(res, 405, { error: "method" });
  try {
    return send(res, 200, wardView());
  } catch {
    return send(res, 503, { error: "unavailable" });
  }
}
