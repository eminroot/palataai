import { Clock, HeartHandshake, UserRound } from "lucide-react";
import { Page, PageHead, Panel, Rise } from "@/components/console/kit";
import CameraFeed from "@/components/cctv/CameraFeed";
import { Avatar } from "@/components/ward/people";
import { cameraForRoom, patientOf, roomOf, wardOf } from "@/data/ward";
import { useLang } from "@/i18n";

/** The patient a family is shown in the demonstration: Sevda K. in Room 2. */
const PATIENT_ID = "p02";

/**
 * What a patient's family sees: their relative's room camera, live, and who is looking
 * after them. One patient, no alerts and no other rooms.
 */
export default function Family() {
  const { t, tx } = useLang();
  const p = patientOf(PATIENT_ID)!;
  const room = roomOf(p.roomId);
  const ward = wardOf(p.wardId);
  const camera = cameraForRoom(p.roomId)!;

  return (
    <Page>
      <PageHead
        eyebrow={t("For the family", "Ailə üçün")}
        title={p.name}
        sub={`${tx(ward?.name)} · ${tx(room?.name)}`}
      />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <Rise>
          <CameraFeed camera={camera} size="large" privacy="clear" zones={false} event={null} caption={<span className="cf__chip">{t("Live from the room", "Palatadan canlı")}</span>} />
        </Rise>
        <Rise delay={0.06}>
          <Panel title={t("About your relative", "Yaxınınız haqqında")} icon={HeartHandshake}>
            <div className="flex items-center gap-3">
              <Avatar name={p.name} photo={p.photo} size={56} />
              <div>
                <p className="font-semibold">{p.name}</p>
                <p className="text-sm opacity-70">{tx(p.reason)}</p>
              </div>
            </div>
            <ul className="mt-4 space-y-3 text-sm">
              <li className="flex items-center gap-2">
                <UserRound size={16} />
                {t(`Nurse on duty: ${p.nurse}`, `Ona baxan tibb bacısı: ${p.nurse}`)}
              </li>
              <li className="flex items-center gap-2">
                <Clock size={16} />
                {t("Visiting hours: 17:00 to 19:00", "Ziyarət saatları: 17:00-19:00")}
              </li>
            </ul>
            <p className="mt-4 text-sm opacity-70">
              {t(
                "The nurses are told at once if help is needed. Call the ward desk with any question.",
                "Köməyə ehtiyacı olarsa, tibb bacılarına dərhal xəbər verilir. Sualınız olarsa, şöbəyə zəng edin.",
              )}
            </p>
          </Panel>
        </Rise>
      </div>
    </Page>
  );
}
