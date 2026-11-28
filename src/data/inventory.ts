import type { Ward, Room, Bed } from "./ward";
import type { Tx } from "../i18n";
const tx = (en: string, az: string): Tx => ({ en, az });

export const WARDS: Ward[] = [
  {
    id: "3b",
    name: tx("Ward 3B", "3B şöbəsi"),
    specialty: tx("Geriatrics", "Geriatriya"),
    floor: 3,
    charge: "Leyla İ.",
    nurses: ["Leyla İ.", "Nərmin Q.", "Samir Ə.", "Aynur H."],
  },
  {
    id: "2a",
    name: tx("Ward 2A", "2A şöbəsi"),
    specialty: tx("Orthopaedics", "Ortopediya"),
    floor: 2,
    charge: "Elvin M.",
    nurses: ["Elvin M.", "Günel R."],
  },
];

const room = (n: string) => tx(`Room ${n}`, `Palata ${n}`);
const bed = (n: string) => tx(`Bed ${n}`, `Çarpayı ${n}`);

/* ---------- rooms: Ward 3B's plan is 1000 x 560, Ward 2A's 1000 x 300 ---------- */

export const ROOMS: Room[] = [
  { id: "3b-01", wardId: "3b", name: room("1"), short: "1", kind: "single", cameraId: "cam-3b-01", plan: { x: 160, y: 40, w: 180, h: 190 } },
  { id: "3b-02", wardId: "3b", name: room("2"), short: "2", kind: "single", cameraId: "cam-3b-02", plan: { x: 350, y: 40, w: 180, h: 190 } },
  { id: "3b-03", wardId: "3b", name: room("3"), short: "3", kind: "double", cameraId: "cam-3b-03", plan: { x: 540, y: 40, w: 200, h: 190 } },
  { id: "3b-04", wardId: "3b", name: room("4"), short: "4", kind: "single", cameraId: "cam-3b-04", plan: { x: 750, y: 40, w: 190, h: 190 } },
  { id: "3b-05", wardId: "3b", name: tx("Bay 5", "Palata 5"), short: "5", kind: "bay", cameraId: "cam-3b-05", plan: { x: 160, y: 330, w: 260, h: 190 } },
  { id: "3b-06", wardId: "3b", name: room("6"), short: "6", kind: "single", cameraId: "cam-3b-06", plan: { x: 430, y: 330, w: 160, h: 190 } },
  { id: "3b-07", wardId: "3b", name: room("7"), short: "7", kind: "single", cameraId: "cam-3b-07", plan: { x: 600, y: 330, w: 160, h: 190 } },
  { id: "3b-08", wardId: "3b", name: room("8"), short: "8", kind: "single", cameraId: "cam-3b-08", plan: { x: 770, y: 330, w: 170, h: 190 } },
  { id: "3b-ce", wardId: "3b", name: tx("Corridor east", "Şərq dəhlizi"), short: "CE", kind: "corridor", cameraId: "cam-3b-ce", plan: { x: 560, y: 240, w: 380, h: 80 } },
  { id: "3b-cw", wardId: "3b", name: tx("Corridor west and exit", "Qərb dəhlizi və çıxış"), short: "CW", kind: "corridor", cameraId: "cam-3b-cw", plan: { x: 60, y: 240, w: 490, h: 80 } },

  { id: "2a-01", wardId: "2a", name: tx("Bay A", "Palata A"), short: "A", kind: "bay", cameraId: "cam-2a-01", plan: { x: 160, y: 30, w: 360, h: 170 } },
  { id: "2a-02", wardId: "2a", name: room("2"), short: "2", kind: "single", cameraId: "cam-2a-02", plan: { x: 530, y: 30, w: 200, h: 170 } },
  { id: "2a-c", wardId: "2a", name: tx("Corridor", "Dəhliz"), short: "C", kind: "corridor", cameraId: "cam-2a-c", plan: { x: 60, y: 210, w: 880, h: 70 } },
];

export const BEDS: Bed[] = [
  { id: "3b-01-a", roomId: "3b-01", label: bed("1"), zone: [32, 50, 66, 48], patientId: "p01" },
  { id: "3b-02-a", roomId: "3b-02", label: bed("2"), zone: [14, 44, 84, 54], patientId: "p02" },
  { id: "3b-03-a", roomId: "3b-03", label: bed("3A"), zone: [20, 50, 62, 48], patientId: "p03" },
  { id: "3b-03-b", roomId: "3b-03", label: bed("3B"), zone: [0, 0, 0, 0], patientId: "p04" },
  { id: "3b-04-a", roomId: "3b-04", label: bed("4"), zone: [8, 22, 90, 76], patientId: "p05" },
  { id: "3b-05-a", roomId: "3b-05", label: bed("5A"), zone: [16, 58, 78, 40], patientId: "p06" },
  { id: "3b-05-b", roomId: "3b-05", label: bed("5B"), zone: [0, 0, 0, 0], patientId: "p07" },
  { id: "3b-05-c", roomId: "3b-05", label: bed("5C"), zone: [0, 0, 0, 0], patientId: null },
  { id: "3b-06-a", roomId: "3b-06", label: bed("6"), zone: [14, 62, 62, 37], patientId: "p08" },
  { id: "3b-07-a", roomId: "3b-07", label: bed("7"), zone: [6, 24, 58, 75], patientId: "p09" },
  { id: "3b-08-a", roomId: "3b-08", label: bed("8"), zone: [2, 8, 56, 62], patientId: "p10" },

  { id: "2a-01-a", roomId: "2a-01", label: bed("A1"), zone: [26, 56, 70, 42], patientId: "p11" },
  { id: "2a-01-b", roomId: "2a-01", label: bed("A2"), zone: [0, 0, 0, 0], patientId: "p12" },
  { id: "2a-01-c", roomId: "2a-01", label: bed("A3"), zone: [0, 0, 0, 0], patientId: "p13" },
  { id: "2a-02-a", roomId: "2a-02", label: bed("2"), zone: [0, 28, 62, 72], patientId: "p14" },
];
