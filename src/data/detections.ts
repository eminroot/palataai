import React from "react";
import { Activity, BedSingle, ClipboardCheck, DoorOpen, Hand, PersonStanding, Syringe, Timer } from "lucide-react";
import type { Tx } from "@/i18n";

/**
 * What the cameras watch for. Each kind of event has a severity, what the camera looks
 * for, what the nurse receives and what can be tuned per patient, in both languages.
 *
 * Nothing here is computer vision yet: the console shows simulated events of these kinds
 * until the models are connected.
 */
export type DetectionKey = "fall" | "bed-exit" | "stillness" | "restless" | "wandering" | "help" | "lines" | "rounding";

/** urgent: go now. high: go soon. routine: on the next round. */
export type Severity = "urgent" | "high" | "routine";

export interface Detection {
  key: DetectionKey;
  /** One or two words, for tags and filters. */
  label: Tx;
  /** What happened, as a nurse would say it. */
  title: Tx;
  icon: React.ElementType;
  severity: Severity;
  blurb: Tx;
  /** What the camera looks for. */
  watches: Tx;
  /** What reaches the nurse. */
  alert: Tx;
  /** What can be set for each patient. */
  tune: Tx;
  /** Who it is usually switched on for. */
  for: Tx;
  photo: string;
}

/** A person lying on the floor: the standing figure turned on its side. */
export function FallIcon(props: React.SVGProps<SVGSVGElement> & { size?: number; strokeWidth?: number }) {
  return React.createElement(PersonStanding, { ...props, style: { transform: "rotate(90deg)", ...(props.style || {}) } });
}

export const DETECTIONS: Detection[] = [
  {
    key: "fall",
    label: { en: "Fall", az: "Yıxılma" },
    title: { en: "Someone is on the floor", az: "Xəstə yerə yıxılıb" },
    icon: FallIcon,
    severity: "urgent",
    blurb: {
      en: "A patient on the floor of the room, the bathroom doorway or the corridor, found in seconds instead of on the next round.",
      az: "Palatada, hamamın qapısında və ya dəhlizdə yerə yıxılan xəstə növbəti obxodda yox, saniyələr içində tapılır.",
    },
    watches: {
      en: "A person whose body moves from upright or seated to the floor and stays there, anywhere in view.",
      az: "Ayaq üstə və ya oturduğu yerdən yerə düşüb orada qalan insan, kadrın istənilən yerində.",
    },
    alert: {
      en: "An urgent alert to every nurse on the ward, with the room, the bed and a snapshot.",
      az: "Şöbədəki bütün tibb bacılarına palata, çarpayı və kadr ilə təcili xəbərdarlıq.",
    },
    tune: {
      en: "Always on. The only setting is who else is called if nobody answers in two minutes.",
      az: "Həmişə açıqdır. Yalnız iki dəqiqə ərzində cavab verilməsə, kimin çağırılacağı seçilir.",
    },
    for: { en: "Every patient on a monitored ward", az: "İzlənən şöbədəki hər xəstə" },
    photo: "/img/walker-assist.jpg",
  },
  {
    key: "bed-exit",
    label: { en: "Bed exit", az: "Qalxma" },
    title: { en: "Getting out of bed", az: "Çarpayıdan qalxır" },
    icon: BedSingle,
    severity: "high",
    blurb: {
      en: "A patient at high risk of falling who sits up, swings their legs over or stands, caught before the fall rather than after it.",
      az: "Yıxılma riski yüksək olan xəstə oturanda, ayaqlarını aşağı salanda və ya ayağa qalxanda, yıxılmadan əvvəl görülür.",
    },
    watches: {
      en: "Legs over the edge of the bed zone, sitting on the edge, or the body leaving the zone.",
      az: "Ayaqların çarpayı zonasının kənarından sallanması, kənarda oturma və ya bədənin zonadan çıxması.",
    },
    alert: {
      en: "A high-priority alert to the patient's nurse; it clears itself if the patient lies back down.",
      az: "Xəstənin tibb bacısına yüksək prioritetli xəbərdarlıq; xəstə yenidən uzansa, özü bağlanır.",
    },
    tune: {
      en: "Early (sitting up) or late (leaving the bed), and only at night or around the clock.",
      az: "Erkən (oturanda) və ya gec (çarpayını tərk edəndə); yalnız gecə və ya gün boyu.",
    },
    for: { en: "High fall risk, after surgery, sedated or confused patients", az: "Yıxılma riski yüksək, əməliyyatdan sonrakı, sedasiyadakı və ya çaşqın xəstələr" },
    photo: "/img/nurse-clipboard.jpg",
  },
  {
    key: "stillness",
    label: { en: "Turning due", az: "Çevirmə" },
    title: { en: "Lying still too long", az: "Uzun müddət hərəkətsiz" },
    icon: Timer,
    severity: "routine",
    blurb: {
      en: "A patient who cannot move on their own and has not been turned in time. Pressure injuries start in hours, not days.",
      az: "Özü hərəkət edə bilməyən və vaxtında çevrilməyən xəstə. Yataq yaraları günlər yox, saatlar içində başlayır.",
    },
    watches: {
      en: "How long the body has stayed in the same position, and when a nurse last repositioned the patient.",
      az: "Bədənin eyni vəziyyətdə nə qədər qaldığı və xəstənin sonuncu dəfə nə vaxt çevrildiyi.",
    },
    alert: {
      en: "A routine reminder when a turn is due, and a high alert if it is an hour late.",
      az: "Çevirmə vaxtı çatanda adi xatırlatma, bir saat gecikəndə yüksək xəbərdarlıq.",
    },
    tune: { en: "Every 2, 3 or 4 hours, as the care plan says.", az: "Qulluq planına uyğun olaraq hər 2, 3 və ya 4 saatdan bir." },
    for: { en: "Bed-bound patients, stroke and spinal patients, the very frail", az: "Yatağa bağlı, insult və onurğa xəstələri, çox zəif xəstələr" },
    photo: "/img/icu-team.jpg",
  },
  {
    key: "restless",
    label: { en: "Restless", az: "Narahatlıq" },
    title: { en: "Agitated or restless", az: "Həyəcanlı və ya narahat" },
    icon: Activity,
    severity: "high",
    blurb: {
      en: "Pulling at sheets, thrashing, trying to climb the rails: often the first visible sign of delirium, pain or a bad night.",
      az: "Döşəyi dartmaq, çırpınmaq, barmaqlıqdan aşmağa çalışmaq: çox vaxt deliriumun, ağrının və ya pis gecənin ilk əlaməti.",
    },
    watches: {
      en: "Sustained, unusual movement compared with the patient's own last hours.",
      az: "Xəstənin son saatları ilə müqayisədə uzun sürən, qeyri-adi hərəkət.",
    },
    alert: {
      en: "A high-priority alert to the patient's nurse, with how long it has gone on.",
      az: "Xəstənin tibb bacısına, nə qədər davam etdiyi ilə birlikdə yüksək prioritetli xəbərdarlıq.",
    },
    tune: {
      en: "How long the movement has to last before anyone is told: 30 seconds to 5 minutes.",
      az: "Xəbər verilməzdən əvvəl hərəkətin nə qədər davam etməli olduğu: 30 saniyədən 5 dəqiqəyə qədər.",
    },
    for: { en: "Delirium risk, dementia, after anaesthesia, withdrawal", az: "Delirium riski, demensiya, narkozdan sonra, abstinensiya" },
    photo: "/img/doctor-rounds.jpg",
  },
  {
    key: "wandering",
    label: { en: "Leaving", az: "Çıxma" },
    title: { en: "Leaving the room", az: "Palatadan çıxır" },
    icon: DoorOpen,
    severity: "high",
    blurb: {
      en: "A confused patient walking out of their room or towards the ward exit, noticed while they are still in the corridor.",
      az: "Palatadan və ya şöbənin çıxışına doğru gedən çaşqın xəstə hələ dəhlizdə ikən görülür.",
    },
    watches: {
      en: "A patient crossing the room's door zone, or the ward exit zone on the corridor cameras.",
      az: "Xəstənin palata qapısı zonasını və ya dəhliz kameralarında şöbə çıxışı zonasını keçməsi.",
    },
    alert: {
      en: "A high-priority alert with the last camera that saw them and which way they went.",
      az: "Xəstəni sonuncu görən kamera və getdiyi istiqamətlə yüksək prioritetli xəbərdarlıq.",
    },
    tune: { en: "Room door, ward exit or both; quiet hours only or all day.", az: "Palata qapısı, şöbə çıxışı və ya hər ikisi; yalnız gecə və ya bütün gün." },
    for: { en: "Dementia, delirium, patients who must not leave the ward", az: "Demensiya, delirium, şöbədən çıxmamalı olan xəstələr" },
    photo: "/img/wheelchair-window.jpg",
  },
  {
    key: "help",
    label: { en: "Waving", az: "Əl qaldırma" },
    title: { en: "Waving for help", az: "Kömək üçün əl qaldırır" },
    icon: Hand,
    severity: "high",
    blurb: {
      en: "A raised, waving hand, for the patient who cannot reach the call button or cannot press it.",
      az: "Çağırış düyməsinə əli çatmayan və ya onu basa bilməyən xəstə üçün qaldırılmış, yellənən əl.",
    },
    watches: {
      en: "A hand held up and moving for a few seconds, from a patient in bed or in a chair.",
      az: "Çarpayıda və ya kresloda olan xəstənin bir neçə saniyə qaldırıb yellədiyi əl.",
    },
    alert: {
      en: "A high-priority alert, the same as a call button, to the patient's nurse.",
      az: "Çağırış düyməsi kimi, xəstənin tibb bacısına yüksək prioritetli xəbərdarlıq.",
    },
    tune: { en: "On or off, and how long the hand has to be up: 2 to 6 seconds.", az: "Açıq və ya bağlı, əlin nə qədər qalxıq qalmalı olduğu: 2-6 saniyə." },
    for: { en: "Weak grip, after a stroke, patients who forget the call button", az: "Zəif əl, insultdan sonra, çağırış düyməsini unudan xəstələr" },
    photo: "/img/nurse-senior.jpg",
  },
  {
    key: "lines",
    label: { en: "Lines", az: "Kateter" },
    title: { en: "Reaching for lines", az: "Kateterə əl atır" },
    icon: Syringe,
    severity: "high",
    blurb: {
      en: "Hands at the IV, the catheter, the feeding tube or the dressing, before a line is pulled out.",
      az: "Əllər sistemə, kateterə, qidalandırıcı zonda və ya sarğıya, onlar çıxarılmazdan əvvəl.",
    },
    watches: {
      en: "A hand held at a marked line site on the body for more than a few seconds.",
      az: "Əlin bədəndəki işarələnmiş kateter yerində bir neçə saniyədən çox qalması.",
    },
    alert: {
      en: "A high-priority alert naming the line, so the nurse brings what they need.",
      az: "Hansı kateter olduğunu deyən yüksək prioritetli xəbərdarlıq, tibb bacısı lazım olanı götürsün deyə.",
    },
    tune: { en: "Which lines to watch, as listed in the patient's care plan.", az: "Qulluq planında qeyd olunan hansı kateterlərin izlənəcəyi." },
    for: { en: "Confused patients with IVs, catheters, drains or tubes", az: "Sistem, kateter, drenaj və ya zondu olan çaşqın xəstələr" },
    photo: "/img/iv-stand.jpg",
  },
  {
    key: "rounding",
    label: { en: "Rounds", az: "Obxod" },
    title: { en: "No visit in time", az: "Vaxtında baxılmayıb" },
    icon: ClipboardCheck,
    severity: "routine",
    blurb: {
      en: "Every time someone in uniform enters the room is logged, so rounds can be proven, and missed ones noticed.",
      az: "Forma geyinmiş işçinin palataya hər girişi qeyd olunur; obxodlar sübut olunur, buraxılanlar görünür.",
    },
    watches: {
      en: "A member of staff in the room, how long they stayed and when the last visit was.",
      az: "Palatadakı işçi, onun nə qədər qaldığı və sonuncu baxışın vaxtı.",
    },
    alert: {
      en: "A routine reminder when a patient has had no visit for longer than the round interval.",
      az: "Xəstəyə obxod intervalından uzun müddət baxılmayanda adi xatırlatma.",
    },
    tune: { en: "Hourly or two-hourly rounds, day and night separately.", az: "Saatlıq və ya iki saatlıq obxod, gündüz və gecə ayrıca." },
    for: { en: "Every patient, as a record; reminders for those who need them", az: "Hər xəstə üçün qeyd; ehtiyacı olanlar üçün xatırlatma" },
    photo: "/img/doctor-bedside.jpg",
  },
];

export const detectionOf = (key: string | undefined | null) => DETECTIONS.find((d) => d.key === key);

export const SEVERITY: Record<Severity, { label: Tx; tone: "stop" | "warn" | "info" }> = {
  urgent: { label: { en: "Urgent", az: "Təcili" }, tone: "stop" },
  high: { label: { en: "High", az: "Yüksək" }, tone: "warn" },
  routine: { label: { en: "Routine", az: "Adi" }, tone: "info" },
};
