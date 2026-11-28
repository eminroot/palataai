import { useCallback, useEffect, useMemo, useState } from "react";
import { BEDS, PATIENTS, ROOMS } from "@/data/ward";
import { admissionPatient, placement, type Admission, type AdmissionRecord } from "@/data/admissions";

export function useRoster(enabled: boolean) {
  const [admissions, setAdmissions] = useState<AdmissionRecord[]>([]);
  const [loadState, setLoadState] = useState<"loading" | "ready" | "unavailable">("loading");
  const sync = useCallback(async () => {
    try {
      const res = await fetch("/api/admissions", { cache: "no-store" });
      if (!res.ok) throw new Error();
      const rows: AdmissionRecord[] = await res.json();
      if (!Array.isArray(rows)) throw new Error();
      // Admissions are append-only. A slow read must not undo a later successful write.
      setAdmissions((prev) => {
        const added = rows.filter((a) => !prev.some((p) => p.id === a.id));
        return added.length ? [...prev, ...added] : prev;
      });
      setLoadState("ready");
    } catch {
      setLoadState("unavailable");
    }
  }, []);
  useEffect(() => {
    if (!enabled) return;
    void sync();
    const timer = window.setInterval(sync, 15000);
    window.addEventListener("focus", sync);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", sync);
    };
  }, [enabled, sync]);
  const admit = useCallback(async (input: Admission) => {
    const res = await fetch("/api/admissions", {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(input),
    });
    if (!res.ok) {
      if (res.status === 409) void sync();
      throw new Error(res.status === 409 ? "occupied" : "unavailable");
    }
    const record: AdmissionRecord = await res.json();
    setAdmissions((old) => old.some((a) => a.id === record.id) ? old : [...old, record]);
    return record.id;
  }, [sync]);
  const roster = useMemo(() => {
    const patients = [...PATIENTS, ...admissions.map(admissionPatient)];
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
    return {
      patients, rooms, beds,
      patientOf: (id?: string | null) => patients.find((p) => p.id === id),
      roomOf: (id?: string | null) => rooms.find((r) => r.id === id),
      bedOf: (id?: string | null) => beds.find((b) => b.id === id),
      bedsIn: (id: string) => beds.filter((b) => b.roomId === id),
    };
  }, [admissions]);
  return useMemo(() => ({ ...roster, admit, loadState, refreshRoster: sync }), [roster, admit, loadState, sync]);
}
