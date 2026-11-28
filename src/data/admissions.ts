import { BEDS, ROOMS, WARDS } from "./inventory";
import type { Bed, Patient, Risk, Room } from "./ward";
import type { DetectionKey } from "./detections";
import type { Tx } from "../i18n";

const label = (en: string, az: string): Tx => ({ en, az });

/** Free text a nurse typed, or a sample value written in both languages. */
export type Text = string | Tx;

export const SEX = {
  F: label("Female", "Qadın"),
  M: label("Male", "Kişi"),
};
export const SURGERY = {
  unknown: label("Not recorded", "Qeyd edilməyib"),
  yes: label("Postoperative", "Əməliyyatdan sonra"),
  no: label("No recent operation", "Son əməliyyat yoxdur"),
};
export const ABILITY = {
  unknown: label("Not assessed", "Qiymətləndirilməyib"),
  independent: label("Walks independently", "Sərbəst yeriyir"),
  assisted: label("Walks with assistance", "Köməklə yeriyir"),
  unable: label("Unable to walk", "Yeriyə bilmir"),
};
export const WALKING = {
  unknown: label("Order not recorded", "Göstəriş qeyd edilməyib"),
  independent: label("Independent walking allowed", "Sərbəst yeriməyə icazə var"),
  assisted: label("Staff assistance required", "Personalın köməyi tələb olunur"),
  restricted: label("Walking restricted", "Yeriməyə icazə yoxdur"),
};
export const HEAD = {
  unknown: label("Order not recorded", "Göstəriş qeyd edilməyib"),
  allowed: label("Unrestricted", "Məhdudiyyət yoxdur"),
  limited: label("Limited movement", "Hərəkət məhduddur"),
  restricted: label("Movement restricted", "Hərəkətə icazə yoxdur"),
};
export const MEDICATION = {
  unknown: label("Not reviewed", "Yoxlanılmayıb"),
  none: label("None reported", "Dərman bildirilməyib"),
  taking: label("Taking medication", "Dərman qəbul edir"),
};
export const COGNITION = {
  unknown: label("Not assessed", "Qiymətləndirilməyib"),
  alert: label("Alert and oriented", "Oriyentasiyası tamdır"),
  confused: label("Confused at times", "Bəzən çaşqın olur"),
  dementia: label("Dementia", "Demensiya"),
};
export const TURNING = {
  none: label("Not needed", "Lazım deyil"),
  "2": label("Every 2 hours", "Hər 2 saatdan bir"),
  "3": label("Every 3 hours", "Hər 3 saatdan bir"),
  "4": label("Every 4 hours", "Hər 4 saatdan bir"),
};
export const LINES = {
  iv: label("IV line", "Venadaxili kateter"),
  catheter: label("Urinary catheter", "Sidik kateteri"),
  drain: label("Wound drain", "Yara drenajı"),
  oxygen: label("Oxygen", "Oksigen"),
  feeding: label("Feeding tube", "Qidalandırıcı zond"),
};

export interface CarePlan {
  surgery: keyof typeof SURGERY;
  procedure: Text;
  ability: keyof typeof ABILITY;
  walking: keyof typeof WALKING;
  head: keyof typeof HEAD;
  headNotes: Text;
  medication: keyof typeof MEDICATION;
  drugs: Text;
  /** Added later; records saved before then do not have them. */
  allergies?: Text;
  cognition?: keyof typeof COGNITION;
}
export interface Admission {
  name: string;
  age: number;
  sex: keyof typeof SEX;
  wardId: string;
  room: string;
  bedId: string;
  diagnosis: string;
  nurse: string;
  risk: Risk;
  notes: string;
  surgery: keyof typeof SURGERY;
  procedure: string;
  ability: keyof typeof ABILITY;
  walking: keyof typeof WALKING;
  head: keyof typeof HEAD;
  headNotes: string;
  medication: keyof typeof MEDICATION;
  drugs: string;
  allergies: string;
  cognition: keyof typeof COGNITION;
  turning: keyof typeof TURNING;
  lines: (keyof typeof LINES)[];
  /** A small JPEG taken at admission, as a data URL, or "". */
  photo: string;
}
export interface AdmissionRecord extends Admission {
  id: string;
  admittedAt: number;
}

/** About 120 KB of base64: a 320 px portrait, with room to spare. */
export const PHOTO_MAX = 160_000;

export function validateAdmission(a: Admission) {
  if (!a || typeof a !== "object") return false;
  const text = (s: unknown, max: number, required = false) =>
    typeof s === "string" && s.length <= max && (!required || s.trim().length > 0);
  const option = (options: object, key: unknown) =>
    typeof key === "string" && Object.prototype.hasOwnProperty.call(options, key);
  const ward = WARDS.find((w) => w.id === a.wardId);
  return Boolean(ward?.nurses.includes(a.nurse) && text(a.name, 100, true) &&
    Number.isInteger(a.age) && a.age >= 0 && a.age <= 125 && option(SEX, a.sex) &&
    typeof a.room === "string" && /^[A-Z0-9][A-Z0-9-]{0,11}$/.test(a.room) &&
    text(a.bedId, 32, true) && text(a.diagnosis, 300, true) && text(a.notes, 1000) &&
    ["high", "medium", "low", "unassessed"].includes(a.risk) &&
    option(SURGERY, a.surgery) && text(a.procedure, 200, a.surgery === "yes") &&
    option(ABILITY, a.ability) && option(WALKING, a.walking) && option(HEAD, a.head) &&
    text(a.headNotes, 300, a.head === "limited") && option(MEDICATION, a.medication) &&
    text(a.drugs, 400, a.medication === "taking") && text(a.allergies, 200) &&
    option(COGNITION, a.cognition) && option(TURNING, a.turning) &&
    Array.isArray(a.lines) && a.lines.length <= 5 && a.lines.every((l) => option(LINES, l)) &&
    new Set(a.lines).size === a.lines.length &&
    typeof a.photo === "string" && a.photo.length <= PHOTO_MAX &&
    (a.photo === "" || /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+=*$/.test(a.photo)));
}

export function placement(wardId: string, number: string) {
  const known = ROOMS.find((r) => r.wardId === wardId && r.short.toUpperCase() === number);
  const room: Room = known ?? {
    id: wardId + "-room-" + number, wardId, short: number, kind: "single",
    name: label("Room " + number, "Palata " + number), cameraId: "",
    plan: { x: 0, y: 0, w: 0, h: 0 },
  };
  const beds: Bed[] = known ? BEDS.filter((b) => b.roomId === room.id) : [{
    id: room.id + "-a", roomId: room.id, patientId: null, label: label("Bed 1", "Çarpayı 1"),
    zone: [0, 0, 0, 0],
  }];
  return { room, beds };
}

/** What the camera should watch this patient for, from the care plan. */
export function watchFor(a: Pick<Admission, "walking" | "cognition" | "turning" | "lines" | "ability">): DetectionKey[] {
  const watch: DetectionKey[] = ["fall"];
  if (["assisted", "restricted"].includes(a.walking) || a.ability === "unable") watch.push("bed-exit");
  if (a.cognition === "confused" || a.cognition === "dementia") watch.push("wandering", "restless");
  if (a.turning && a.turning !== "none") watch.push("stillness");
  if (a.lines?.length) watch.push("lines");
  watch.push("help", "rounding");
  return watch;
}

export function admissionPatient(a: AdmissionRecord): Patient {
  const { room } = placement(a.wardId, a.room);
  const typed = (value: string) => label(value, value);
  const turning = a.turning ?? "none";
  return {
    id: a.id, name: a.name, age: a.age, sex: a.sex, photo: a.photo || undefined,
    wardId: a.wardId, roomId: room.id,
    bedId: a.bedId, reason: typed(a.diagnosis), risk: a.risk, nurse: a.nurse,
    care: a, admittedAt: a.admittedAt, admittedDaysAgo: Math.floor((Date.now() - a.admittedAt) / 86400000),
    mobility: ABILITY[a.ability], state: "unobserved", lastVisitMin: 0,
    lines: (a.lines ?? []).map((l) => LINES[l]),
    turnEvery: turning === "none" ? undefined : Number(turning) * 60,
    lastTurnMin: turning === "none" ? undefined : 0,
    watch: room.cameraId ? watchFor({ ...a, cognition: a.cognition ?? "unknown", turning, lines: a.lines ?? [] }) : [],
    notes: a.notes ? [typed(a.notes)] : [],
  };
}
