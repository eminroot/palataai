import React, { useRef, useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { BedDouble, Camera, Check, ClipboardList, Footprints, ImagePlus, Stethoscope, Trash2, UserRound } from "lucide-react";
import { useWard } from "@/contexts/WardContext";
import {
  ABILITY,
  COGNITION,
  HEAD,
  LINES,
  MEDICATION,
  SEX,
  SURGERY,
  TURNING,
  WALKING,
  placement,
  watchFor,
  type Admission,
} from "@/data/admissions";
import { detectionOf } from "@/data/detections";
import { RISK_LABEL, wardOf, type Patient } from "@/data/ward";
import { useLang, type Tx } from "@/i18n";
import { Page, PageHead } from "@/components/console/kit";
import { Avatar, CareChips } from "@/components/ward/people";
import { RiskBadge } from "@/components/palata/bits";

function Choice({ caption, name, options, value, onChange, required }: {
  caption: string;
  name: string;
  options: Record<string, Tx>;
  value?: string;
  onChange?: (key: string) => void;
  required?: boolean;
}) {
  const { tx } = useLang();
  return (
    <label className="wd-field">
      <span>{caption}</span>
      <select name={name} value={value} onChange={(e) => onChange?.(e.target.value)} required={required}>
        {Object.entries(options).map(([v, label]) => (
          <option key={v} value={v}>
            {tx(label)}
          </option>
        ))}
      </select>
    </label>
  );
}

/** A square JPEG of about 320 px from whatever the camera or file gave, as a data URL. */
async function portrait(file: File): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const i = new Image();
      i.onload = () => resolve(i);
      i.onerror = reject;
      i.src = url;
    });
    const side = Math.min(img.naturalWidth, img.naturalHeight);
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 320;
    const ctx = canvas.getContext("2d")!;
    // Centre crop, a little above the middle where a face usually is.
    const sx = (img.naturalWidth - side) / 2;
    const sy = Math.max(0, (img.naturalHeight - side) * 0.35);
    ctx.drawImage(img, sx, sy, side, side, 0, 0, 320, 320);
    return canvas.toDataURL("image/jpeg", 0.78);
  } finally {
    URL.revokeObjectURL(url);
  }
}

function Intake({ wardId }: { wardId: string }) {
  const { admit, beds, rooms, loadState, refreshRoster } = useWard();
  const { t, tx } = useLang();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const ward = wardOf(wardId)!;
  const [name, setName] = useState("");
  const [age, setAge] = useState("");
  const [sex, setSex] = useState<keyof typeof SEX>("F");
  const [number, setNumber] = useState((params.get("room") ?? "").toUpperCase());
  const [bed, setBed] = useState(params.get("bed") ?? "");
  const [risk, setRisk] = useState<Admission["risk"]>("unassessed");
  const [surgery, setSurgery] = useState<Admission["surgery"]>("unknown");
  const [medication, setMedication] = useState<Admission["medication"]>("unknown");
  const [ability, setAbility] = useState<Admission["ability"]>("unknown");
  const [walking, setWalking] = useState<Admission["walking"]>("unknown");
  const [head, setHead] = useState<Admission["head"]>("unknown");
  const [cognition, setCognition] = useState<Admission["cognition"]>("unknown");
  const [turning, setTurning] = useState<Admission["turning"]>("none");
  const [lines, setLines] = useState<Admission["lines"]>([]);
  const [diagnosis, setDiagnosis] = useState("");
  const [nurse, setNurse] = useState("");
  const [photo, setPhoto] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  const normalized = number.trim().toUpperCase().replace(/^0+(?=\d)/, "");
  const location = placement(wardId, normalized);
  const available = normalized ? location.beds.filter((b) => !beds.find((x) => x.id === b.id)?.patientId) : [];
  const chosenBed = available.find((b) => b.id === bed) ?? available[0];
  const openRooms = rooms.filter((r) => r.wardId === wardId && r.kind !== "corridor" && beds.some((b) => b.roomId === r.id && !b.patientId));

  async function pickPhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      setPhoto(await portrait(file));
    } catch {
      setError(t("That picture could not be read. Try another one.", "Bu şəkil oxunmadı. Başqasını seçin."));
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const data = new FormData(event.currentTarget);
    const field = (key: string) => String(data.get(key) || "").trim();
    const input: Admission = {
      name: name.trim(), age: Number(age), sex, wardId, room: normalized, bedId: chosenBed?.id ?? "",
      diagnosis: diagnosis.trim(), nurse, notes: field("notes"), risk,
      surgery, procedure: surgery === "yes" ? field("procedure") : "",
      ability, walking, head, headNotes: ["limited", "restricted"].includes(head) ? field("headNotes") : "",
      medication, drugs: medication === "taking" ? field("drugs") : "",
      allergies: field("allergies"), cognition, turning, lines, photo,
    };
    if (!input.name || !input.diagnosis) {
      setError(t("Enter the patient's name and diagnosis.", "Xəstənin adını və diaqnozunu daxil edin."));
      return;
    }
    setBusy(true);
    setError("");
    try {
      const id = await admit(input);
      navigate("/patients/" + id, { replace: true });
    } catch (err) {
      setError(
        err instanceof Error && err.message === "occupied"
          ? t("Someone has just been admitted to that bed. Choose another bed or room.", "Bu çarpayıya indicə xəstə qəbul edilib. Başqa çarpayı və ya palata seçin.")
          : t("The admission could not be saved. Check the ward connection and try again.", "Qəbul saxlanılmadı. Şöbə bağlantısını yoxlayıb yenidən cəhd edin."),
      );
      setBusy(false);
    }
  }

  // What the new patient's row will look like, and what the room camera will watch for.
  const preview: Patient = {
    id: "new", name: name.trim() || t("New patient", "Yeni xəstə"), age: Number(age) || 0, sex, photo: photo || undefined,
    wardId, roomId: location.room.id, bedId: chosenBed?.id ?? "", admittedDaysAgo: 0,
    reason: { en: diagnosis || "—", az: diagnosis || "—" }, risk, mobility: ABILITY[ability], watch: [], lines: lines.map((l) => LINES[l]),
    turnEvery: turning === "none" ? undefined : Number(turning) * 60, nurse: nurse || "—", state: "unobserved", lastVisitMin: 0, notes: [],
    care: { surgery, procedure: "", ability, walking, head, headNotes: "", medication, drugs: "", cognition },
  };
  const watch = watchFor({ walking, cognition, turning, lines, ability }).filter((k) => k !== "rounding");
  const toggleLine = (k: keyof typeof LINES) => setLines((l) => (l.includes(k) ? l.filter((x) => x !== k) : [...l, k]));

  return (
    <Page className="wd-page">
      <PageHead
        eyebrow={`${tx(ward.name)} · ${t("Patients", "Xəstələr")}`}
        title={t("Add a patient", "Xəstə əlavə et")}
        sub={t("Everything here goes to the ward server only. The camera starts watching as soon as you save.", "Buradakı hər şey yalnız şöbə serverinə gedir. Saxlayan kimi kamera izləməyə başlayır.")}
      />
      <div className="wd-intake">
        <form className="wd-form" onSubmit={submit}>
          <fieldset>
            <legend>
              <UserRound aria-hidden="true" />
              {t("Patient", "Xəstə")}
            </legend>
            <div className="wd-form__photo">
              <Avatar name={name || "?"} photo={photo || undefined} size={88} />
              <div>
                <b>{t("Photo", "Şəkil")}</b>
                <em>{t("Optional. Helps nurses on the next shift.", "İstəyə bağlı. Növbəti növbənin tibb bacılarına kömək edir.")}</em>
                <span className="wd-form__photoacts">
                  <button type="button" className="btn btn--ghost" onClick={() => fileRef.current?.click()}>
                    {photo ? <ImagePlus /> : <Camera />}
                    {photo ? t("Change", "Dəyiş") : t("Take or choose", "Çək və ya seç")}
                  </button>
                  {photo && (
                    <button type="button" className="wd-link" onClick={() => setPhoto("")}>
                      <Trash2 aria-hidden="true" />
                      {t("Remove", "Sil")}
                    </button>
                  )}
                </span>
                <input ref={fileRef} type="file" accept="image/*" capture="user" hidden onChange={pickPhoto} />
              </div>
            </div>
            <div className="wd-grid">
              <label className="wd-field wd-field--wide">
                <span>{t("Full name", "Adı və soyadı")}</span>
                <input name="name" autoComplete="off" maxLength={100} required value={name} onChange={(e) => setName(e.target.value)} />
              </label>
              <label className="wd-field">
                <span>{t("Age", "Yaş")}</span>
                <input name="age" type="number" min="0" max="125" required value={age} onChange={(e) => setAge(e.target.value)} />
              </label>
              <div className="wd-field">
                <span id="sex-l">{t("Sex", "Cins")}</span>
                <div className="wd-seg wd-seg--fill" role="radiogroup" aria-labelledby="sex-l">
                  {(Object.keys(SEX) as (keyof typeof SEX)[]).map((k) => (
                    <button key={k} type="button" role="radio" aria-checked={sex === k} aria-pressed={sex === k} onClick={() => setSex(k)}>
                      {tx(SEX[k])}
                    </button>
                  ))}
                </div>
              </div>
              <label className="wd-field wd-field--wide">
                <span>{t("Allergies", "Allergiyalar")}</span>
                <input name="allergies" maxLength={200} placeholder={t("e.g. penicillin, latex — or leave empty", "məs. penisillin, lateks — və ya boş saxlayın")} />
              </label>
            </div>
          </fieldset>

          <fieldset>
            <legend>
              <BedDouble aria-hidden="true" />
              {t("Room and bed", "Palata və çarpayı")}
            </legend>
            <div className="wd-grid">
              <label className="wd-field">
                <span>{t("Room number", "Palata nömrəsi")}</span>
                <input
                  list="available-rooms"
                  value={number}
                  onChange={(e) => {
                    setNumber(e.target.value.toUpperCase());
                    setBed("");
                  }}
                  pattern="[A-Z0-9][A-Z0-9\-]{0,11}"
                  maxLength={12}
                  required
                  placeholder={openRooms.length ? t(`e.g. ${openRooms[0].short}`, `məs. ${openRooms[0].short}`) : t("Room", "Palata")}
                />
                <datalist id="available-rooms">
                  {openRooms.map((r) => (
                    <option key={r.id} value={r.short}>
                      {tx(r.name)}
                    </option>
                  ))}
                </datalist>
              </label>
              <label className="wd-field">
                <span>{t("Bed", "Çarpayı")}</span>
                <select name="bed" value={chosenBed?.id ?? ""} onChange={(e) => setBed(e.target.value)} required disabled={!available.length}>
                  {!available.length && <option value="">{number ? t("No free bed in this room", "Bu palatada boş çarpayı yoxdur") : t("Choose a room first", "Əvvəlcə palatanı seçin")}</option>}
                  {available.map((b) => (
                    <option key={b.id} value={b.id}>
                      {tx(b.label)}
                    </option>
                  ))}
                </select>
              </label>
              {openRooms.length > 0 && (
                <div className="wd-field wd-field--wide">
                  <span>{t("Free right now", "Hazırda boş")}</span>
                  <span className="wd-quick">
                    {openRooms.map((r) => (
                      <button key={r.id} type="button" aria-pressed={normalized === r.short.toUpperCase()} onClick={() => { setNumber(r.short.toUpperCase()); setBed(""); }}>
                        {tx(r.name)}
                      </button>
                    ))}
                  </span>
                </div>
              )}
              {normalized && !location.room.cameraId && <p className="wd-hint wd-field--wide">{t("This room has no camera yet; the patient will be listed but not watched.", "Bu palatada hələ kamera yoxdur; xəstə siyahıda olacaq, amma izlənməyəcək.")}</p>}
              <label className="wd-field">
                <span>{t("Assigned nurse", "Məsul tibb bacısı")}</span>
                <select name="nurse" value={nurse} onChange={(e) => setNurse(e.target.value)} required>
                  <option value="" disabled>
                    {t("Choose", "Seçin")}
                  </option>
                  {ward.nurses.map((n) => (
                    <option key={n}>{n}</option>
                  ))}
                </select>
              </label>
              <Choice caption={t("Fall risk (assessed)", "Yıxılma riski (qiymətləndirilmiş)")} name="risk" options={RISK_LABEL} value={risk} onChange={(v) => setRisk(v as Admission["risk"])} />
            </div>
          </fieldset>

          <fieldset>
            <legend>
              <Stethoscope aria-hidden="true" />
              {t("Illness and treatment", "Xəstəlik və müalicə")}
            </legend>
            <div className="wd-grid">
              <label className="wd-field wd-field--wide">
                <span>{t("Diagnosis or reason for admission", "Diaqnoz və ya qəbul səbəbi")}</span>
                <input name="diagnosis" required maxLength={300} value={diagnosis} onChange={(e) => setDiagnosis(e.target.value)} />
              </label>
              <Choice caption={t("Came out of an operation?", "Əməliyyatdan çıxıb?")} name="surgery" options={SURGERY} value={surgery} onChange={(v) => setSurgery(v as Admission["surgery"])} />
              {surgery === "yes" ? (
                <label className="wd-field">
                  <span>{t("Operation performed", "Aparılan əməliyyat")}</span>
                  <input name="procedure" maxLength={200} required />
                </label>
              ) : (
                <span />
              )}
              <Choice caption={t("On any medication?", "Dərman qəbul edir?")} name="medication" options={MEDICATION} value={medication} onChange={(v) => setMedication(v as Admission["medication"])} />
              {medication === "taking" ? (
                <label className="wd-field">
                  <span>{t("Which medicines", "Hansı dərmanlar")}</span>
                  <input name="drugs" maxLength={400} required placeholder={t("Sedatives and blood thinners first", "Əvvəlcə sakitləşdirici və qan durulaşdırıcılar")} />
                </label>
              ) : (
                <span />
              )}
              <div className="wd-field wd-field--wide">
                <span>{t("Lines and tubes", "Kateter və borular")}</span>
                <span className="wd-quick">
                  {(Object.keys(LINES) as (keyof typeof LINES)[]).map((k) => (
                    <button key={k} type="button" aria-pressed={lines.includes(k)} onClick={() => toggleLine(k)}>
                      {lines.includes(k) ? <Check aria-hidden="true" /> : null}
                      {tx(LINES[k])}
                    </button>
                  ))}
                </span>
              </div>
            </div>
          </fieldset>

          <fieldset>
            <legend>
              <Footprints aria-hidden="true" />
              {t("Moving and orders", "Hərəkət və göstərişlər")}
            </legend>
            <div className="wd-grid">
              <Choice caption={t("Can the patient walk?", "Xəstə yeriyə bilir?")} name="ability" options={ABILITY} value={ability} onChange={(v) => setAbility(v as Admission["ability"])} />
              <Choice caption={t("Is walking allowed?", "Yeriməyə icazə var?")} name="walking" options={WALKING} value={walking} onChange={(v) => setWalking(v as Admission["walking"])} />
              <Choice caption={t("May the head be moved?", "Başını tərpədə bilər?")} name="head" options={HEAD} value={head} onChange={(v) => setHead(v as Admission["head"])} />
              {["limited", "restricted"].includes(head) ? (
                <label className="wd-field">
                  <span>{t("Head movement instructions", "Baş hərəkəti üçün göstəriş")}</span>
                  <input name="headNotes" required={head === "limited"} maxLength={300} placeholder={t("e.g. keep the bed at 30°", "məs. çarpayı 30°-də saxlanılsın")} />
                </label>
              ) : (
                <span />
              )}
              <Choice caption={t("Awareness", "Şüur vəziyyəti")} name="cognition" options={COGNITION} value={cognition} onChange={(v) => setCognition(v as Admission["cognition"])} />
              <Choice caption={t("Turning in bed", "Çarpayıda çevirmə")} name="turning" options={TURNING} value={turning} onChange={(v) => setTurning(v as Admission["turning"])} />
              <label className="wd-field wd-field--wide">
                <span>
                  {t("Handover notes", "Növbə qeydləri")} <small>{t("Optional", "İstəyə bağlı")}</small>
                </span>
                <textarea name="notes" rows={3} maxLength={1000} placeholder={t("Anything the next nurse should know", "Növbəti tibb bacısının bilməli olduğu hər şey")} />
              </label>
            </div>
          </fieldset>

          {loadState === "unavailable" && (
            <p role="alert" className="wd-note wd-note--warn">
              {t("The ward server cannot be reached.", "Şöbə serverinə qoşulmaq olmur.")}{" "}
              <button type="button" className="wd-link" onClick={refreshRoster}>
                {t("Try again", "Yenidən cəhd et")}
              </button>
            </p>
          )}
          {error && (
            <p role="alert" className="wd-note wd-note--stop">
              {error}
            </p>
          )}
          <div className="wd-form__acts">
            <Link to="/patients" className="wd-link">
              {t("Cancel", "Ləğv et")}
            </Link>
            <button className="btn btn--primary" disabled={busy || !available.length || loadState !== "ready"}>
              <Check />
              {busy ? t("Saving…", "Saxlanılır…") : t("Admit patient", "Xəstəni qəbul et")}
            </button>
          </div>
        </form>

        <aside className="wd-intake__preview" aria-live="polite">
          <p className="wd-kicker">
            <ClipboardList aria-hidden="true" />
            {t("On the ward list", "Şöbə siyahısında")}
          </p>
          <div className="wd-preview">
            <Avatar name={preview.name} photo={preview.photo} size={56} />
            <div>
              <b>{preview.name}</b>
              <em>
                {normalized ? tx(location.room.name) : t("Room —", "Palata —")}
                {chosenBed ? " · " + tx(chosenBed.label) : ""}
                {age ? " · " + t(`${age} y`, `${age} yaş`) : ""}
              </em>
              {diagnosis && <span className="wd-preview__why">{diagnosis}</span>}
            </div>
          </div>
          <div className="wd-preview__tags">
            <RiskBadge risk={risk} />
            <CareChips patient={preview} max={6} />
          </div>
          <p className="wd-kicker">{t("The camera will watch for", "Kamera izləyəcək")}</p>
          {location.room.cameraId || !normalized ? (
            <ul className="wd-watchlist">
              {watch.map((k) => {
                const d = detectionOf(k)!;
                return (
                  <li key={k}>
                    <d.icon aria-hidden="true" />
                    {tx(d.title)}
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="wd-muted">{t("Nothing yet: this room has no camera.", "Hələ heç nə: bu palatada kamera yoxdur.")}</p>
          )}
          <p className="wd-hint">{t("It follows the care plan. Change the answers on the left and this list changes with them.", "Qulluq planına əsaslanır. Soldakı cavabları dəyişdikdə bu siyahı da dəyişir.")}</p>
        </aside>
      </div>
    </Page>
  );
}

export default function AdmissionPage() {
  const { wardId } = useWard();
  return <Intake key={wardId} wardId={wardId} />;
}
