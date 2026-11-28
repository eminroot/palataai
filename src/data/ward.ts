import { WARDS, ROOMS, BEDS } from "./inventory";
export { WARDS, ROOMS, BEDS };
import type { CarePlan } from "./admissions";
import { DETECTIONS, detectionOf, type DetectionKey, type Severity } from "./detections";
import type { Tx } from "@/i18n";

/**
 * The sample hospital the console shows: two wards of a demo hospital, their rooms and
 * beds, the cameras already on their ceilings, the patients in the beds and a day of
 * events, in English and Azerbaijani. All of it is made up. No real patient, nurse or
 * hospital is shown.
 *
 * Event times are counted back from the moment the page loads, so the sample day always
 * ends now.
 */

/** x, y, width, height as percentages of the camera frame. */
export type Box = [number, number, number, number];

export type Risk = "unassessed" | "high" | "medium" | "low";

/** What the camera last saw the patient doing. */
export type PatientState = "unobserved" | "asleep" | "in-bed" | "sitting" | "out-of-bed" | "away" | "with-staff";

export interface Ward {
  id: string;
  name: Tx;
  specialty: Tx;
  floor: number;
  charge: string;
  nurses: string[];
}

export interface Room {
  id: string;
  wardId: string;
  name: Tx;
  short: string;
  kind: "single" | "double" | "bay" | "corridor";
  cameraId: string;
  /** On the ward plan, in the plan's own units. */
  plan: { x: number; y: number; w: number; h: number };
}

export interface Bed {
  id: string;
  roomId: string;
  label: Tx;
  /** The bed zone on its room camera's frame. */
  zone: Box;
  patientId: string | null;
}

export type CameraStatus = "online" | "lagging" | "offline";

export interface Camera {
  id: string;
  name: Tx;
  wardId: string;
  roomId: string;
  /** A still from the room, for thumbnails and while the clip loads. */
  feed: string;
  /** A short looping clip that stands in for the live stream. */
  video?: string;
  /** The clip already carries the model's own overlay, so the console draws no boxes on it. */
  annotated?: boolean;
  status: CameraStatus;
  fps: number;
  resolution: string;
  mount: Tx;
  ip: string;
  installed: number;
  /** Seconds since the last frame, for a camera that is not online. */
  lastFrameSec?: number;
  /** People the frame always shows (staff in a corridor, a patient out of bed). */
  people?: { box: Box; label: Tx; staff?: boolean }[];
  /** Door and exit zones; bed zones come from the beds. */
  zones?: { box: Box; label: Tx }[];
}

export interface Patient {
  id: string;
  name: string;
  age: number;
  sex?: "F" | "M";
  /** A portrait, when the ward has one on file. */
  photo?: string;
  care?: CarePlan;
  admittedAt?: number;
  wardId: string;
  roomId: string;
  bedId: string;
  admittedDaysAgo: number;
  reason: Tx;
  risk: Risk;
  /** Morse fall scale, 0-125. 45 and over is high risk. */
  morse?: number;
  /** Braden scale, 6-23. 12 and under is high risk of pressure injury. */
  braden?: number;
  mobility: Tx;
  watch: DetectionKey[];
  /** Minutes between turns, for patients who are turned. */
  turnEvery?: number;
  lines: Tx[];
  nurse: string;
  state: PatientState;
  /** Minutes since the patient was last repositioned. */
  lastTurnMin?: number;
  /** Minutes since the last staff visit the camera saw. */
  lastVisitMin: number;
  notes: Tx[];
}

export type EventStatus = "open" | "acknowledged" | "resolved" | "false";

export interface WardEvent {
  id: string;
  kind: DetectionKey;
  patientId: string | null;
  roomId: string;
  cameraId: string;
  /** Epoch milliseconds. */
  at: number;
  status: EventStatus;
  /** How sure the model was, 0-1. */
  confidence: number;
  ackAt?: number;
  ackBy?: string;
  resolvedAt?: number;
  /** A note from the usual outcomes (both languages) or typed by the nurse. */
  outcome?: Tx | string;
  /** Raised by the simulation or the "Simulate" button, not part of the sample day. */
  simulated?: boolean;
}

const tx = (en: string, az: string): Tx => ({ en, az });

export const HOSPITAL = {
  name: tx("Demo City Hospital", "Demo Şəhər Xəstəxanası"),
  city: tx("Baku", "Bakı"),
  beds: 240,
  wardsLive: 2,
  wardsPlanned: 9,
  server: tx("Palata Edge · 2 × GPU, in the hospital's server room", "Palata Edge · 2 × GPU, xəstəxananın server otağında"),
  nvr: tx("Existing NVR · 64 channels, RTSP", "Mövcud NVR · 64 kanal, RTSP"),
};

const DOME = tx("Ceiling dome", "Tavan kamerası");
const WALL = tx("Wall dome", "Divar kamerası");
const CORRIDOR = tx("Corridor dome", "Dəhliz kamerası");
const WIDE = tx("Ceiling dome, wide", "Tavan kamerası, geniş bucaq");
const DOOR = tx("Door", "Qapı");

const cam = (c: Omit<Camera, "fps" | "resolution" | "installed"> & Partial<Pick<Camera, "fps" | "resolution" | "installed">>): Camera => ({
  fps: 15,
  resolution: "1920 × 1080",
  installed: 2019,
  ...c,
});

export const CAMERAS: Camera[] = [
  cam({
    id: "cam-3b-01",
    name: tx("3B · Room 1", "3B · Palata 1"),
    wardId: "3b",
    roomId: "3b-01",
    feed: "/img/feeds/3b-01.jpg",
    video: "/video/3b-01.mp4",
    annotated: true,
    status: "online",
    mount: DOME,
    ip: "10.31.3.11",
  }),
  cam({
    id: "cam-3b-02",
    name: tx("3B · Room 2", "3B · Palata 2"),
    wardId: "3b",
    roomId: "3b-02",
    feed: "/img/feeds/3b-02.jpg",
    video: "/video/3b-02.mp4",
    annotated: true,
    status: "online",
    mount: DOME,
    ip: "10.31.3.12",
  }),
  cam({
    id: "cam-3b-03",
    name: tx("3B · Room 3", "3B · Palata 3"),
    wardId: "3b",
    roomId: "3b-03",
    feed: "/img/feeds/3b-03.jpg",
    video: "/video/3b-03.mp4",
    annotated: true,
    status: "online",
    mount: WALL,
    ip: "10.31.3.13",
  }),
  cam({
    id: "cam-3b-04",
    name: tx("3B · Room 4", "3B · Palata 4"),
    wardId: "3b",
    roomId: "3b-04",
    feed: "/img/feeds/3b-04.jpg",
    video: "/video/3b-04.mp4",
    annotated: true,
    status: "online",
    mount: tx("Ceiling dome, infrared", "Tavan kamerası, infraqırmızı"),
    ip: "10.31.3.14",
  }),
  cam({
    id: "cam-3b-05",
    name: tx("3B · Bay 5", "3B · Palata 5"),
    wardId: "3b",
    roomId: "3b-05",
    feed: "/img/feeds/3b-05.jpg",
    video: "/video/3b-05.mp4",
    annotated: true,
    status: "online",
    mount: WIDE,
    ip: "10.31.3.15",
    resolution: "2560 × 1440",
  }),
  cam({
    id: "cam-3b-06",
    name: tx("3B · Room 6", "3B · Palata 6"),
    wardId: "3b",
    roomId: "3b-06",
    feed: "/img/feeds/3b-06.jpg",
    video: "/video/3b-06.mp4",
    annotated: true,
    status: "online",
    mount: DOME,
    ip: "10.31.3.16",
  }),
  cam({
    id: "cam-3b-07",
    name: tx("3B · Room 7", "3B · Palata 7"),
    wardId: "3b",
    roomId: "3b-07",
    feed: "/img/feeds/3b-07.jpg",
    video: "/video/3b-07.mp4",
    status: "lagging",
    fps: 4,
    mount: DOME,
    ip: "10.31.3.17",
    installed: 2014,
    lastFrameSec: 3,
    people: [{ box: [60, 2, 30, 96], label: tx("Staff", "İşçi"), staff: true }],
  }),
  cam({
    id: "cam-3b-08",
    name: tx("3B · Room 8", "3B · Palata 8"),
    wardId: "3b",
    roomId: "3b-08",
    feed: "/img/feeds/3b-08.jpg",
    video: "/video/3b-08.mp4",
    status: "online",
    mount: tx("Ceiling dome, overhead", "Tavan kamerası, yuxarıdan"),
    ip: "10.31.3.18",
    people: [{ box: [30, 2, 50, 96], label: tx("Patient · sitting on the bed", "Xəstə · çarpayıda oturub") }],
  }),
  cam({
    id: "cam-3b-ce",
    name: tx("3B · Corridor east", "3B · Şərq dəhlizi"),
    wardId: "3b",
    roomId: "3b-ce",
    feed: "/img/feeds/3b-ce.jpg",
    video: "/video/3b-ce.mp4",
    status: "online",
    mount: CORRIDOR,
    ip: "10.31.3.21",
    people: [{ box: [58, 6, 26, 92], label: tx("Staff", "İşçi"), staff: true }],
  }),
  cam({
    id: "cam-3b-cw",
    name: tx("3B · Corridor west", "3B · Qərb dəhlizi"),
    wardId: "3b",
    roomId: "3b-cw",
    feed: "/img/feeds/3b-cw.jpg",
    video: "/video/3b-cw.mp4",
    status: "online",
    mount: CORRIDOR,
    ip: "10.31.3.22",
    people: [{ box: [40, 22, 22, 76], label: tx("Staff with a patient", "İşçi xəstə ilə"), staff: true }],
    zones: [{ box: [74, 8, 16, 62], label: tx("Ward exit", "Şöbə çıxışı") }],
  }),
  cam({
    id: "cam-2a-01",
    name: tx("2A · Bay A", "2A · Palata A"),
    wardId: "2a",
    roomId: "2a-01",
    feed: "/img/feeds/2a-01.jpg",
    video: "/video/2a-01.mp4",
    status: "online",
    mount: WIDE,
    ip: "10.21.2.11",
    resolution: "2560 × 1440",
    installed: 2021,
    people: [{ box: [58, 14, 18, 84], label: tx("Staff", "İşçi"), staff: true }],
  }),
  cam({
    id: "cam-2a-02",
    name: tx("2A · Room 2", "2A · Palata 2"),
    wardId: "2a",
    roomId: "2a-02",
    feed: "/img/feeds/2a-02.jpg",
    video: "/video/2a-02.mp4",
    status: "online",
    mount: DOME,
    ip: "10.21.2.12",
    installed: 2021,
    people: [{ box: [74, 0, 26, 100], label: tx("Staff", "İşçi"), staff: true }],
  }),
  cam({
    id: "cam-2a-c",
    name: tx("2A · Corridor", "2A · Dəhliz"),
    wardId: "2a",
    roomId: "2a-c",
    feed: "/img/feeds/2a-c.jpg",
    video: "/video/2a-c.mp4",
    status: "offline",
    fps: 0,
    mount: CORRIDOR,
    ip: "10.21.2.21",
    installed: 2016,
    lastFrameSec: 18 * 60,
  }),
];

const IV = (en: string, az: string) => tx(`IV, ${en}`, `Sistem, ${az}`);
const CATHETER = tx("Urinary catheter", "Sidik kateteri");
const DRAIN = tx("Wound drain", "Yara drenajı");
const BED_BOUND = tx("Bed-bound", "Yatağa bağlıdır");
const FRAME = tx("Walks with a frame", "Yerimə çərçivəsi ilə gəzir");
const TWO = tx("Needs two to stand", "Ayağa qalxmaq üçün iki nəfər lazımdır");

export const PATIENTS: Patient[] = [
  {
    id: "p01",
    name: "Rəna M.",
    age: 84,
    sex: "F",
    photo: "/img/patients/p01.jpg",
    wardId: "3b",
    roomId: "3b-01",
    bedId: "3b-01-a",
    admittedDaysAgo: 4,
    reason: tx("Hip fracture, day 3 after surgery", "Bud sümüyü sınığı, əməliyyatdan sonra 3-cü gün"),
    risk: "high",
    morse: 65,
    braden: 15,
    mobility: TWO,
    watch: ["fall", "bed-exit", "lines", "rounding"],
    lines: [IV("left forearm", "sol qol"), CATHETER],
    nurse: "Nərmin Q.",
    state: "asleep",
    lastVisitMin: 34,
    notes: [
      tx("Tries to get up alone at night to find the bathroom.", "Gecələr tualeti tapmaq üçün tək qalxmağa çalışır."),
      tx("Daughter visits 17:00 to 19:00.", "Qızı 17:00-19:00 arası gəlir."),
    ],
  },
  {
    id: "p02",
    name: "Sevda K.",
    age: 91,
    sex: "F",
    photo: "/img/patients/p08.jpg",
    wardId: "3b",
    roomId: "3b-02",
    bedId: "3b-02-a",
    admittedDaysAgo: 2,
    reason: tx("Pneumonia, new confusion at night", "Pnevmoniya, gecələr yeni yaranan çaşqınlıq"),
    risk: "high",
    morse: 55,
    braden: 17,
    mobility: FRAME,
    watch: ["fall", "bed-exit", "restless", "lines", "rounding"],
    lines: [IV("right hand", "sağ əl")],
    nurse: "Nərmin Q.",
    state: "in-bed",
    lastVisitMin: 41,
    notes: [
      tx("Delirium screen positive last night.", "Dünən gecə delirium skrininqi müsbət çıxıb."),
      tx("Hearing aid in the bedside drawer.", "Eşitmə aparatı tumbanın çekməcəsindədir."),
    ],
  },
  {
    id: "p03",
    name: "Səadət Q.",
    age: 88,
    sex: "F",
    photo: "/img/patients/p03.jpg",
    wardId: "3b",
    roomId: "3b-03",
    bedId: "3b-03-a",
    admittedDaysAgo: 6,
    reason: tx("Urinary infection, dementia", "Sidik yolu infeksiyası, demensiya"),
    risk: "high",
    morse: 70,
    braden: 16,
    mobility: tx("Walks, unsteady", "Gəzir, ayaqda möhkəm deyil"),
    watch: ["fall", "bed-exit", "wandering", "rounding"],
    lines: [],
    nurse: "Samir Ə.",
    state: "sitting",
    lastVisitMin: 13,
    notes: [tx("Looks for her husband in the evenings; calmer with the radio on.", "Axşamlar həyat yoldaşını axtarır; radio açıq olanda sakitləşir.")],
  },
  {
    id: "p04",
    name: "Nazim Ə.",
    age: 72,
    sex: "M",
    photo: "/img/patients/p04.jpg",
    wardId: "3b",
    roomId: "3b-03",
    bedId: "3b-03-b",
    admittedDaysAgo: 9,
    reason: tx("Stroke, right side weak", "İnsult, sağ tərəf zəifdir"),
    risk: "medium",
    morse: 45,
    braden: 13,
    mobility: BED_BOUND,
    watch: ["fall", "stillness", "help", "rounding"],
    turnEvery: 120,
    lastTurnMin: 64,
    lines: [tx("Feeding tube", "Qidalandırıcı zond")],
    nurse: "Samir Ə.",
    state: "in-bed",
    lastVisitMin: 25,
    notes: [
      tx("Cannot reach the call button with his right hand.", "Sağ əli ilə çağırış düyməsinə çata bilmir."),
      tx("Speech therapy at 11:00.", "Saat 11:00-da loqoped."),
    ],
  },
  {
    id: "p05",
    name: "Tofiq R.",
    age: 81,
    sex: "M",
    photo: "/img/patients/p05.jpg",
    wardId: "3b",
    roomId: "3b-04",
    bedId: "3b-04-a",
    admittedDaysAgo: 12,
    reason: tx("Stroke, cannot turn himself", "İnsult, özü dönə bilmir"),
    risk: "medium",
    morse: 40,
    braden: 11,
    mobility: BED_BOUND,
    watch: ["stillness", "help", "rounding"],
    turnEvery: 120,
    lastTurnMin: 128,
    lines: [],
    nurse: "Aynur H.",
    state: "in-bed",
    lastVisitMin: 52,
    notes: [tx("Grade 1 redness on the left heel, check at every turn.", "Sol dabanda 1-ci dərəcə qızartı var, hər çevirmədə yoxlayın.")],
  },
  {
    id: "p06",
    name: "Zərifə A.",
    age: 77,
    sex: "F",
    photo: "/img/patients/p06.jpg",
    wardId: "3b",
    roomId: "3b-05",
    bedId: "3b-05-a",
    admittedDaysAgo: 3,
    reason: tx("Heart failure", "Ürək çatışmazlığı"),
    risk: "medium",
    morse: 35,
    braden: 18,
    mobility: tx("Walks with one to help", "Bir nəfərin köməyi ilə gəzir"),
    watch: ["fall", "bed-exit", "rounding"],
    lines: [IV("left hand", "sol əl")],
    nurse: "Aynur H.",
    state: "asleep",
    lastVisitMin: 47,
    notes: [],
  },
  {
    id: "p07",
    name: "Ramiz B.",
    age: 69,
    sex: "M",
    photo: "/img/patients/p07.jpg",
    wardId: "3b",
    roomId: "3b-05",
    bedId: "3b-05-b",
    admittedDaysAgo: 1,
    reason: tx("COPD flare", "XOAX kəskinləşməsi"),
    risk: "low",
    morse: 20,
    braden: 20,
    mobility: tx("Independent", "Müstəqil"),
    watch: ["fall", "help", "rounding"],
    lines: [],
    nurse: "Aynur H.",
    state: "sitting",
    lastVisitMin: 47,
    notes: [tx("Oxygen 2 l/min by nasal cannula.", "Burun kanyulası ilə 2 l/dəq oksigen.")],
  },
  {
    id: "p08",
    name: "Kamal H.",
    age: 79,
    sex: "M",
    photo: "/img/patients/p02.jpg",
    wardId: "3b",
    roomId: "3b-06",
    bedId: "3b-06-a",
    admittedDaysAgo: 5,
    reason: tx("Fall at home, bruised hip", "Evdə yıxılıb, bud nahiyəsində əzik"),
    risk: "high",
    morse: 75,
    braden: 14,
    mobility: FRAME,
    watch: ["fall", "bed-exit", "rounding"],
    lines: [],
    nurse: "Aynur H.",
    state: "asleep",
    lastVisitMin: 47,
    notes: [tx("Toilets every two to three hours at night; offer it on each round.", "Gecə hər iki-üç saatdan bir tualetə gedir; hər obxodda təklif edin.")],
  },
  {
    id: "p09",
    name: "Gülnarə S.",
    age: 76,
    sex: "F",
    photo: "/img/patients/p09.jpg",
    wardId: "3b",
    roomId: "3b-07",
    bedId: "3b-07-a",
    admittedDaysAgo: 2,
    reason: tx("Heart failure, on diuretics", "Ürək çatışmazlığı, sidikqovucu qəbul edir"),
    risk: "medium",
    morse: 50,
    braden: 18,
    mobility: tx("Walks with a stick", "Əsa ilə gəzir"),
    watch: ["fall", "bed-exit", "rounding"],
    lines: [IV("right forearm", "sağ qol")],
    nurse: "Samir Ə.",
    state: "in-bed",
    lastVisitMin: 66,
    notes: [tx("Up often to the toilet because of the diuretic.", "Sidikqovucuya görə tez-tez tualetə qalxır.")],
  },
  {
    id: "p10",
    name: "Əli N.",
    age: 90,
    sex: "M",
    photo: "/img/patients/p10.jpg",
    wardId: "3b",
    roomId: "3b-08",
    bedId: "3b-08-a",
    admittedDaysAgo: 7,
    reason: tx("Parkinson's disease, recent falls", "Parkinson xəstəliyi, son vaxtlar yıxılmalar"),
    risk: "high",
    morse: 80,
    braden: 15,
    mobility: tx("Wheelchair", "Əlil arabası"),
    watch: ["fall", "bed-exit", "wandering", "rounding"],
    lines: [],
    nurse: "Nərmin Q.",
    state: "out-of-bed",
    lastVisitMin: 19,
    notes: [
      tx("Likes to sit at the window after breakfast.", "Səhər yeməyindən sonra pəncərənin qarşısında oturmağı sevir."),
      tx("Fell at 03:12 last night, no injury, see events.", "Dünən gecə 03:12-də yıxılıb, xəsarət yoxdur, hadisələrə baxın."),
    ],
  },
  {
    id: "p11",
    name: "Firuzə T.",
    age: 66,
    sex: "F",
    photo: "/img/patients/p11.jpg",
    wardId: "2a",
    roomId: "2a-01",
    bedId: "2a-01-a",
    admittedDaysAgo: 1,
    reason: tx("Knee replacement, day 1", "Diz protezi, 1-ci gün"),
    risk: "medium",
    morse: 45,
    braden: 17,
    mobility: tx("Needs one to stand", "Ayağa qalxmaq üçün bir nəfər lazımdır"),
    watch: ["fall", "bed-exit", "lines"],
    lines: [IV("left hand", "sol əl"), DRAIN],
    nurse: "Günel R.",
    state: "in-bed",
    lastVisitMin: 22,
    notes: [],
  },
  {
    id: "p12",
    name: "Elşən V.",
    age: 58,
    sex: "M",
    photo: "/img/patients/p12.jpg",
    wardId: "2a",
    roomId: "2a-01",
    bedId: "2a-01-b",
    admittedDaysAgo: 2,
    reason: tx("Broken ankle, waiting for surgery", "Topuq sınığı, əməliyyat gözləyir"),
    risk: "low",
    morse: 25,
    braden: 21,
    mobility: tx("Crutches, non-weight-bearing", "Qoltuqağaçla, ayağa yük vermir"),
    watch: ["fall", "help"],
    lines: [],
    nurse: "Günel R.",
    state: "sitting",
    lastVisitMin: 22,
    notes: [tx("Nil by mouth from midnight.", "Gecə yarısından ağızdan heç nə verilməsin.")],
  },
  {
    id: "p13",
    name: "Mehriban C.",
    age: 82,
    sex: "F",
    photo: "/img/patients/p13.jpg",
    wardId: "2a",
    roomId: "2a-01",
    bedId: "2a-01-c",
    admittedDaysAgo: 3,
    reason: tx("Hip replacement, day 2", "Bud oynağı protezi, 2-ci gün"),
    risk: "high",
    morse: 60,
    braden: 13,
    mobility: TWO,
    watch: ["fall", "bed-exit", "lines", "stillness"],
    turnEvery: 180,
    lastTurnMin: 70,
    lines: [IV("right hand", "sağ əl"), CATHETER],
    nurse: "Elvin M.",
    state: "asleep",
    lastVisitMin: 22,
    notes: [],
  },
  {
    id: "p14",
    name: "Vaqif D.",
    age: 74,
    sex: "M",
    photo: "/img/patients/p14.jpg",
    wardId: "2a",
    roomId: "2a-02",
    bedId: "2a-02-a",
    admittedDaysAgo: 1,
    reason: tx("Spinal surgery, day 1", "Onurğa əməliyyatı, 1-ci gün"),
    risk: "medium",
    morse: 45,
    braden: 12,
    mobility: tx("Log-roll only", "Yalnız bütöv bədənlə çevrilir"),
    watch: ["stillness", "help", "lines"],
    turnEvery: 120,
    lastTurnMin: 35,
    lines: [IV("left forearm", "sol qol"), DRAIN, CATHETER],
    nurse: "Elvin M.",
    state: "in-bed",
    lastVisitMin: 35,
    notes: [tx("Flat for 24 hours after surgery.", "Əməliyyatdan sonra 24 saat düz uzanmalıdır.")],
  },
];
/* ---------- each sample patient's care plan, as a nurse would have entered it at admission ---------- */

const NKA = tx("No known allergies", "Məlum allergiya yoxdur");
const care = (c: Partial<CarePlan> & Pick<CarePlan, "ability" | "walking">): CarePlan => ({
  surgery: "no",
  procedure: "",
  head: "allowed",
  headNotes: "",
  medication: "taking",
  drugs: "",
  allergies: NKA,
  cognition: "alert",
  ...c,
});

const SAMPLE_CARE: Record<string, CarePlan> = {
  p01: care({ surgery: "yes", procedure: tx("Left hip hemiarthroplasty", "Sol bud oynağının hemiartroplastikası"), ability: "assisted", walking: "assisted", drugs: tx("Enoxaparin 40 mg, paracetamol, morphine if needed", "Enoksaparin 40 mq, parasetamol, lazım olduqda morfin"), allergies: tx("Penicillin", "Penisillin"), cognition: "confused" }),
  p02: care({ ability: "assisted", walking: "assisted", drugs: tx("Ceftriaxone IV, haloperidol 0.5 mg at night", "Seftriakson v/d, gecə haloperidol 0.5 mq"), cognition: "confused" }),
  p03: care({ ability: "assisted", walking: "assisted", drugs: tx("Nitrofurantoin, donepezil", "Nitrofurantoin, donepezil"), cognition: "dementia" }),
  p04: care({ ability: "unable", walking: "restricted", head: "limited", headNotes: tx("Keep the head of the bed at 30°", "Çarpayının baş hissəsi 30°-də saxlanılsın"), drugs: tx("Aspirin, atorvastatin through the tube", "Zond vasitəsilə aspirin, atorvastatin") }),
  p05: care({ ability: "unable", walking: "restricted", drugs: tx("Clopidogrel, ramipril", "Klopidoqrel, ramipril"), allergies: tx("Ibuprofen", "İbuprofen") }),
  p06: care({ ability: "assisted", walking: "assisted", drugs: tx("Furosemide IV, bisoprolol", "Furosemid v/d, bisoprolol") }),
  p07: care({ ability: "independent", walking: "independent", drugs: tx("Salbutamol nebuliser, prednisolone", "Salbutamol nebulayzer, prednizolon") }),
  p08: care({ ability: "assisted", walking: "assisted", drugs: tx("Paracetamol, vitamin D", "Parasetamol, D vitamini"), allergies: tx("Sulfa drugs", "Sulfanilamidlər"), cognition: "confused" }),
  p09: care({ ability: "independent", walking: "independent", drugs: tx("Furosemide, spironolactone", "Furosemid, spironolakton") }),
  p10: care({ ability: "assisted", walking: "restricted", drugs: tx("Levodopa/carbidopa at 06, 10, 14 and 18", "Levodopa/karbidopa saat 06, 10, 14 və 18-də"), cognition: "confused" }),
  p11: care({ surgery: "yes", procedure: tx("Right total knee replacement", "Sağ diz oynağının tam protezlənməsi"), ability: "assisted", walking: "assisted", drugs: tx("Enoxaparin, oxycodone if needed", "Enoksaparin, lazım olduqda oksikodon"), allergies: tx("Latex", "Lateks") }),
  p12: care({ ability: "unable", walking: "restricted", drugs: tx("Paracetamol; nothing by mouth from midnight", "Parasetamol; gecə yarısından ağızdan heç nə") }),
  p13: care({ surgery: "yes", procedure: tx("Left total hip replacement", "Sol bud oynağının tam protezlənməsi"), ability: "assisted", walking: "assisted", drugs: tx("Enoxaparin, paracetamol", "Enoksaparin, parasetamol") }),
  p14: care({ surgery: "yes", procedure: tx("Lumbar spinal fusion, L4–L5", "Bel fəqərələrinin birləşdirilməsi, L4–L5"), ability: "unable", walking: "restricted", head: "limited", headNotes: tx("Log-roll only; keep the spine straight", "Yalnız bütöv çevirmə; onurğa düz saxlanılsın"), drugs: tx("Morphine pump, enoxaparin", "Morfin pompası, enoksaparin"), allergies: tx("Codeine", "Kodein") }),
};
for (const p of PATIENTS) p.care ??= SAMPLE_CARE[p.id];


/* ---------- lookups ---------- */

export const wardOf = (id?: string | null) => WARDS.find((w) => w.id === id);
export const roomOf = (id?: string | null) => ROOMS.find((r) => r.id === id);
export const bedOf = (id?: string | null) => BEDS.find((b) => b.id === id);
export const cameraOf = (id?: string | null) => CAMERAS.find((c) => c.id === id);
export const patientOf = (id?: string | null) => PATIENTS.find((p) => p.id === id);
export const bedsIn = (roomId: string) => BEDS.filter((b) => b.roomId === roomId);
export const patientsIn = (roomId: string) => PATIENTS.filter((p) => p.roomId === roomId);
export const cameraForRoom = (roomId: string) => CAMERAS.find((c) => c.roomId === roomId);
export const roomsOf = (wardId: string) => ROOMS.filter((r) => r.wardId === wardId);
export const camerasOf = (wardId: string) => CAMERAS.filter((c) => c.wardId === wardId);
export const patientsOf = (wardId: string) => PATIENTS.filter((p) => p.wardId === wardId);

export const STATE_LABEL: Record<PatientState, Tx> = {
  unobserved: tx("Awaiting observation", "Müşahidə gözlənilir"),
  asleep: tx("Asleep", "Yatır"),
  "in-bed": tx("In bed", "Çarpayıda"),
  sitting: tx("Sitting up", "Oturub"),
  "out-of-bed": tx("Out of bed", "Qalxıb"),
  away: tx("Not in the room", "Palatada deyil"),
  "with-staff": tx("With staff", "Personalla"),
};

export const RISK_LABEL: Record<Risk, Tx> = {
  unassessed: tx("Unassessed", "Qiymətləndirilməyib"),
  high: tx("High", "Yüksək"),
  medium: tx("Medium", "Orta"),
  low: tx("Low", "Aşağı"),
};

/** Minutes until a turn is due; negative when it is late. */
export function turnDueIn(p: Patient): number | null {
  if (!p.turnEvery || p.lastTurnMin == null) return null;
  return p.turnEvery - p.lastTurnMin;
}

/* ---------- the sample day of events ---------- */

/** Deterministic, so the sample day is the same on every load. */
function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const MIN = 60_000;

/** What nurses wrote when they closed an event, by kind. */
export const OUTCOMES: Record<DetectionKey, Tx[]> = {
  fall: [
    tx("Found on the floor beside the bed, no injury. Doctor informed.", "Çarpayının yanında yerdə tapıldı, xəsarət yoxdur. Həkimə məlumat verildi."),
    tx("Slid from the chair to the floor, helped up by two, no injury.", "Kreslodan yerə sürüşdü, iki nəfər qaldırdı, xəsarət yoxdur."),
    tx("Injured in the fall. Doctor called, injury recorded.", "Yıxılma zamanı xəsarət alıb. Həkim çağırıldı, xəsarət qeydə alındı."),
  ],
  "bed-exit": [
    tx("Helped to the toilet and back to bed.", "Tualetə aparıldı və çarpayıya qaytarıldı."),
    tx("Sitting on the edge, settled back to bed.", "Kənarda oturmuşdu, yenidən uzandırıldı."),
    tx("Wanted water; bed lowered, call button within reach.", "Su istəyirdi; çarpayı endirildi, çağırış düyməsi əl altındadır."),
  ],
  stillness: [
    tx("Turned to the left side, skin checked.", "Sol böyrü üstə çevrildi, dəri yoxlanıldı."),
    tx("Turned to the right side, heels offloaded.", "Sağ böyrü üstə çevrildi, dabanlar yükdən azad edildi."),
    tx("Repositioned, pillows adjusted.", "Vəziyyəti dəyişdirildi, yastıqlar düzəldildi."),
  ],
  restless: [
    tx("Pain relief given, settled.", "Ağrıkəsici verildi, sakitləşdi."),
    tx("Disoriented, reassured and lights dimmed.", "Çaşqın idi, sakitləşdirildi, işıq azaldıldı."),
    tx("Bladder scan, catheter flushed, settled.", "Sidik kisəsi yoxlanıldı, kateter yuyuldu, sakitləşdi."),
  ],
  wandering: [
    tx("Walked back to the room, calm.", "Palataya qaytarıldı, sakitdir."),
    tx("Met in the corridor looking for the bathroom, walked there.", "Dəhlizdə tualeti axtarırdı, ora aparıldı."),
  ],
  help: [tx("Needed water.", "Su istəyirdi."), tx("Asked for a blanket.", "Yorğan istədi."), tx("Wanted the bed raised.", "Çarpayını qaldırmaq istədi.")],
  lines: [
    tx("Catheter checked and secured.", "Kateter yoxlanıldı və bərkidildi."),
    tx("IV site re-taped, line intact.", "Sistemin yeri yenidən yapışdırıldı, xətt salamatdır."),
    tx("Hand moved away from the drain.", "Əl drenajdan uzaqlaşdırıldı."),
  ],
  rounding: [tx("Visit made, all well.", "Baxış edildi, hər şey qaydasındadır."), tx("Round done, offered the toilet.", "Obxod edildi, tualet təklif olundu.")],
};

const FALSE_REASONS: Tx[] = [
  tx("False alarm: turned over near the edge.", "Yanlış siqnal: kənara yaxın çevrilib."),
  tx("False alarm: blanket fell off the bed.", "Yanlış siqnal: yorğan çarpayıdan düşüb."),
  tx("False alarm: visitor sitting on the bed.", "Yanlış siqnal: ziyarətçi çarpayıda oturub."),
  tx("False alarm: reaching for the table.", "Yanlış siqnal: masaya uzanıb."),
];

function sampleEvents(now: number): WardEvent[] {
  const rnd = mulberry32(20261128);
  const pick = <T,>(xs: T[]) => xs[Math.floor(rnd() * xs.length)];
  const events: WardEvent[] = [];
  let n = 0;
  const id = () => `ev-${String(++n).padStart(3, "0")}`;

  const add = (e: Omit<WardEvent, "id" | "roomId" | "cameraId"> & { roomId?: string }) => {
    const p = patientOf(e.patientId);
    const roomId = e.roomId ?? p?.roomId ?? "3b-cw";
    events.push({ id: id(), roomId, cameraId: cameraForRoom(roomId)?.id ?? "", ...e });
  };

  const closed = (kind: DetectionKey, patientId: string, minutesAgo: number, ackSec: number, outcome: Tx, status: EventStatus = "resolved", by?: string) => {
    const at = now - minutesAgo * MIN;
    const p = patientOf(patientId)!;
    add({
      kind,
      patientId,
      at,
      status,
      confidence: status === "false" ? 0.55 + rnd() * 0.2 : 0.82 + rnd() * 0.16,
      ackAt: at + ackSec * 1000,
      ackBy: by ?? p.nurse,
      resolvedAt: at + ackSec * 1000 + (2 + rnd() * 8) * MIN,
      outcome,
    });
  };

  // The ones the story of the sample day is told with.
  add({ kind: "bed-exit", patientId: "p02", at: now - 1.4 * MIN, status: "open", confidence: 0.91 });
  add({ kind: "stillness", patientId: "p05", at: now - 8 * MIN, status: "open", confidence: 0.97 });
  add({ kind: "wandering", patientId: "p03", at: now - 14 * MIN, status: "acknowledged", confidence: 0.88, ackAt: now - 13.3 * MIN, ackBy: "Samir Ə." });
  closed("help", "p04", 26, 48, OUTCOMES.help[0]);
  closed("lines", "p01", 52, 61, OUTCOMES.lines[0]);
  closed("restless", "p02", 101, 74, OUTCOMES.restless[0]);
  closed("rounding", "p09", 128, 300, OUTCOMES.rounding[0]);
  closed("bed-exit", "p08", 186, 52, OUTCOMES["bed-exit"][0]);
  closed(
    "fall",
    "p10",
    0,
    38,
    tx(
      "Found sitting on the floor beside the bed, no injury. Doctor informed, bed lowered.",
      "Çarpayının yanında yerdə oturmuş tapıldı, xəsarət yoxdur. Həkimə məlumat verildi, çarpayı endirildi.",
    ),
    "resolved",
    "Leyla İ.",
  );
  // The fall happened at 03:12 last night, whatever the time is now.
  const fall = events[events.length - 1];
  const threeTwelve = new Date(now);
  threeTwelve.setHours(3, 12, 0, 0);
  if (threeTwelve.getTime() > now - 30 * MIN) threeTwelve.setDate(threeTwelve.getDate() - 1);
  fall.at = threeTwelve.getTime();
  fall.ackAt = fall.at + 38_000;
  fall.resolvedAt = fall.at + 9 * MIN;
  closed("bed-exit", "p01", 372, 0, FALSE_REASONS[0], "false");

  // The rest of the day: the patients' own watch lists, mostly answered within a minute.
  const watchers = PATIENTS.filter((p) => p.watch.some((k) => k !== "fall"));
  for (let i = 0; i < 34; i++) {
    const p = pick(watchers);
    const kinds = p.watch.filter((k) => k !== "fall");
    const kind = pick(kinds);
    const minutesAgo = 200 + rnd() * (24 * 60 - 220);
    const isFalse = rnd() < 0.14 && kind !== "stillness" && kind !== "rounding";
    const ack = detectionOf(kind)!.severity === "routine" ? 45 + rnd() * 240 : 14 + rnd() * 52;
    closed(kind, p.id, minutesAgo, Math.round(ack), isFalse ? pick(FALSE_REASONS) : pick(OUTCOMES[kind]), isFalse ? "false" : "resolved");
  }

  return events.sort((a, b) => b.at - a.at);
}

export const LOADED_AT = Date.now();
export const SAMPLE_EVENTS: WardEvent[] = sampleEvents(LOADED_AT);

/* ---------- figures ---------- */

export const severityOf = (e: Pick<WardEvent, "kind">): Severity => detectionOf(e.kind)?.severity ?? "routine";

/** Median seconds from an event to a nurse acknowledging it. */
export function medianResponse(events: WardEvent[]): number {
  const xs = events.filter((e) => e.ackAt && e.status !== "false").map((e) => (e.ackAt! - e.at) / 1000).sort((a, b) => a - b);
  if (!xs.length) return 0;
  const m = Math.floor(xs.length / 2);
  return xs.length % 2 ? xs[m] : (xs[m - 1] + xs[m]) / 2;
}

export function wardFigures(events: WardEvent[], wardId?: string, roster = PATIENTS, locations = ROOMS) {
  const rooms = new Set(locations.filter((r) => !wardId || r.wardId === wardId).map((r) => r.id));
  const mine = events.filter((e) => rooms.has(e.roomId));
  const day = mine.filter((e) => e.at > Date.now() - 24 * 60 * MIN);
  const cams = CAMERAS.filter((c) => !wardId || c.wardId === wardId);
  const patients = roster.filter((p) => !wardId || p.wardId === wardId);
  return {
    open: mine.filter((e) => e.status === "open").length,
    acknowledged: mine.filter((e) => e.status === "acknowledged").length,
    today: day.length,
    falseAlarms: day.filter((e) => e.status === "false").length,
    falls: day.filter((e) => e.kind === "fall").length,
    median: medianResponse(day),
    camerasOnline: cams.filter((c) => c.status === "online").length,
    cameras: cams.length,
    patients: patients.length,
    highRisk: patients.filter((p) => p.risk === "high").length,
    turnsDue: patients.filter((p) => (turnDueIn(p) ?? 99) <= 15).length,
  };
}

/** Which kinds a new simulated event can be for a patient. */
export const simulatableKinds = (p: Patient) => p.watch.filter((k) => k !== "rounding");

export const ALL_KINDS = DETECTIONS.map((d) => d.key);
