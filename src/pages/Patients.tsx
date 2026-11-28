import { useState } from "react";
import { Link } from "react-router-dom";
import { BellRing, Cctv, ChevronRight, Plus, Search, UserPlus } from "lucide-react";
import { useWard, activeEvents, escalated } from "@/contexts/WardContext";
import { Page, PageHead } from "@/components/console/kit";
import { Badge, RiskBadge, StateBadge, stateTone } from "@/components/palata/bits";
import { Avatar, CareChips } from "@/components/ward/people";
import { detectionOf } from "@/data/detections";
import { cameraOf, wardOf, type Patient } from "@/data/ward";
import { useLang } from "@/i18n";
import { since, stopwatch, useNow } from "@/hooks/useNow";
import { TurnChip, turnIn } from "./Dashboard";

type Filter = "all" | "high" | "up" | "turns" | "postop";

/**
 * The census: every patient on the ward, room by room in the order the rooms run down the
 * corridor. Each row is the person (their face, name and why they are here), what the
 * camera last saw them doing, what their care plan allows, and who is looking after them.
 */
export default function Patients() {
  const { patients, beds, rooms, wardId, live, roomOf, bedOf, events, loadState, refreshRoster } = useWard();
  const { t, tx } = useLang();
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  const now = useNow(1000);
  const ward = wardOf(wardId)!;
  const all = patients.filter((p) => p.wardId === wardId);
  const open = activeEvents(events);
  const stateOf = (p: Patient) => live[p.id]?.state ?? p.state;
  const match = (p: Patient, f: Filter) => {
    if (f === "high") return p.risk === "high";
    if (f === "up") return ["sitting", "out-of-bed", "away"].includes(stateOf(p));
    if (f === "turns") return (turnIn(p, live[p.id]?.lastTurnAt, now) ?? Infinity) <= 15;
    if (f === "postop") return p.care?.surgery === "yes";
    return true;
  };
  const filters: [Filter, string][] = [
    ["all", t("Everyone", "Hamısı")],
    ["high", t("High fall risk", "Yüksək risk")],
    ["up", t("Up or away", "Qalxıb / palatada deyil")],
    ["postop", t("After surgery", "Əməliyyatdan sonra")],
    ["turns", t("Turn due", "Çevirmə vaxtı")],
  ];
  const q = query.trim().toLowerCase();
  const shown = all.filter(
    (p) => match(p, filter) && (!q || [p.name, tx(p.reason), tx(roomOf(p.roomId)?.name), tx(bedOf(p.bedId)?.label), p.nurse].join(" ").toLowerCase().includes(q)),
  );
  const wardRooms = rooms
    .filter((r) => r.wardId === wardId && r.kind !== "corridor")
    .sort((a, b) => a.short.localeCompare(b.short, undefined, { numeric: true }));
  const vacant = beds.filter((b) => roomOf(b.roomId)?.wardId === wardId && roomOf(b.roomId)?.kind !== "corridor" && !b.patientId);
  const showVacant = filter === "all" && !q;

  return (
    <Page className="wd-page">
      <PageHead
        eyebrow={`${tx(ward.name)} · ${tx(ward.specialty)}`}
        title={t("Patients", "Xəstələr")}
        sub={t(`${all.length} admitted · ${vacant.length} free ${vacant.length === 1 ? "bed" : "beds"}`, `${all.length} xəstə · ${vacant.length} boş çarpayı`)}
        actions={
          <Link to="/patients/new" className="btn btn--primary">
            <Plus />
            {t("Add patient", "Xəstə əlavə et")}
          </Link>
        }
      />
      {loadState === "unavailable" && (
        <p role="status" className="wd-note wd-note--warn">
          {t("New admissions could not be refreshed from the ward server.", "Yeni qəbullar şöbə serverindən yenilənmədi.")}{" "}
          <button className="wd-link" onClick={refreshRoster}>
            {t("Try again", "Yenidən cəhd et")}
          </button>
        </p>
      )}

      <div className="wd-tools">
        <div className="wd-seg" role="group" aria-label={t("Show", "Göstər")}>
          {filters.map(([id, label]) => (
            <button key={id} aria-pressed={filter === id} onClick={() => setFilter(id)}>
              {label}
              <small>{all.filter((p) => match(p, id)).length}</small>
            </button>
          ))}
        </div>
        <label className="wd-search">
          <Search aria-hidden="true" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} aria-label={t("Search patients", "Xəstə axtar")} placeholder={t("Name, room, diagnosis or nurse", "Ad, palata, diaqnoz və ya tibb bacısı")} />
        </label>
      </div>

      <div className="wd-census">
        {wardRooms.map((room) => {
          const here = shown.filter((p) => p.roomId === room.id).sort((a, b) => a.bedId.localeCompare(b.bedId));
          const free = showVacant ? vacant.filter((b) => b.roomId === room.id) : [];
          if (!here.length && !free.length) return null;
          const cam = cameraOf(room.cameraId);
          const bedCount = beds.filter((b) => b.roomId === room.id).length;
          return (
            <section key={room.id} className="wd-room" aria-label={tx(room.name)}>
              <header className="wd-room__head">
                <span className="wd-room__no">{room.short}</span>
                <span className="wd-room__name">
                  <b>{tx(room.name)}</b>
                  <em>
                    {bedCount === 1 ? t("Single room", "Tək nəfərlik") : t(`${bedCount} beds`, `${bedCount} çarpayı`)}
                    {!cam ? " · " + t("no camera", "kamerasız") : cam.status === "offline" ? " · " + t("camera offline", "kamera sönüb") : ""}
                  </em>
                </span>
                {cam && (
                  <Link to={"/live/" + cam.id} className="wd-camlink">
                    <span className={"wd-live" + (cam.status === "offline" ? " is-off" : "")} aria-hidden="true" />
                    <Cctv aria-hidden="true" />
                    {t("Camera", "Kamera")}
                  </Link>
                )}
              </header>

              {here.map((p) => {
                const ev = open.find((e) => e.patientId === p.id);
                const kind = ev && detectionOf(ev.kind);
                const turn = turnIn(p, live[p.id]?.lastTurnAt, now);
                const lastVisit = live[p.id]?.lastVisitAt;
                return (
                  <article key={p.id} className={"wd-person" + (ev ? (ev.status === "open" ? " is-alert" : " is-ack") : "")}>
                    <Link to={"/patients/" + p.id} className="wd-person__who">
                      <Avatar name={p.name} photo={p.photo} size={52} dot={stateTone(stateOf(p))} />
                      <span>
                        <b>{p.name}</b>
                        <em>
                          {tx(bedOf(p.bedId)?.label)} · {t(`${p.age} y`, `${p.age} yaş`)}
                        </em>
                        <span className="wd-person__why">{tx(p.reason)}</span>
                      </span>
                    </Link>
                    <div className="wd-person__now">
                      {ev && kind ? (
                        <Link to={"/alerts?e=" + ev.id} className={"wd-alertlink" + (ev.status === "open" ? "" : " is-ack")}>
                          <BellRing aria-hidden="true" />
                          <span>{tx(kind.title)}</span>
                          <time>{stopwatch(ev.at, now)}</time>
                        </Link>
                      ) : (
                        <StateBadge state={stateOf(p)} />
                      )}
                      {turn != null ? <TurnChip minutes={turn} /> : lastVisit ? <small>{t(`Staff visit ${since(lastVisit, now)} ago`, `Son baxış ${since(lastVisit, now)} əvvəl`)}</small> : null}
                      {ev && escalated(ev, now) ? <Badge tone="red">{t(`Escalated to ${ward.charge}`, `${ward.charge} xəbərdar edilib`)}</Badge> : null}
                    </div>
                    <div className="wd-person__care">
                      <CareChips patient={p} max={3} />
                    </div>
                    <div className="wd-person__risk">
                      <RiskBadge risk={p.risk} short />
                      <small>{t("fall risk", "yıxılma riski")}</small>
                    </div>
                    <div className="wd-person__nurse">
                      <Avatar name={p.nurse} size={28} />
                      <span>
                        <b>{p.nurse}</b>
                        <em>{t("Nurse", "Tibb bacısı")}</em>
                      </span>
                    </div>
                    <Link to={"/patients/" + p.id} className="wd-person__go" aria-label={t(`Open ${p.name}`, `${p.name} kartını aç`)}>
                      <ChevronRight aria-hidden="true" />
                    </Link>
                  </article>
                );
              })}

              {free.map((b) => (
                <div key={b.id} className="wd-free">
                  <span className="wd-free__slot" aria-hidden="true">
                    <Plus />
                  </span>
                  <span>
                    <b>{tx(b.label)}</b>
                    <em>{t("Free, ready for a patient", "Boşdur, xəstə qəbul edilə bilər")}</em>
                  </span>
                  <Link to={`/patients/new?room=${encodeURIComponent(room.short)}&bed=${encodeURIComponent(b.id)}`} className="wd-link">
                    <UserPlus aria-hidden="true" />
                    {t("Admit here", "Bura qəbul et")}
                  </Link>
                </div>
              ))}
            </section>
          );
        })}
        {!shown.length && (
          <p className="wd-empty">
            {t("No patients match this view.", "Bu seçimə uyğun xəstə yoxdur.")}{" "}
            <button className="wd-link" onClick={() => { setFilter("all"); setQuery(""); }}>
              {t("Show everyone", "Hamısını göstər")}
            </button>
          </p>
        )}
      </div>
    </Page>
  );
}
