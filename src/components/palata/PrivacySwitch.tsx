import React from "react";
import { Eye, EyeOff } from "lucide-react";
import { useWard } from "@/contexts/WardContext";
import { useLang } from "@/i18n";

/** Clear or blurred. Frames are shown clear by default; every change goes into the audit log. */
export default function PrivacySwitch() {
  const { privacy, setPrivacy } = useWard();
  const { t } = useLang();
  return (
    <div className="vg-privacy" data-tour="privacy">
      <div className="seg" role="group" aria-label={t("Video privacy", "Video məxfiliyi")}>
        <button className={privacy === "clear" ? "is-active" : ""} aria-pressed={privacy === "clear"} onClick={() => privacy !== "clear" && setPrivacy("clear")}>
          {privacy === "clear" ? <span className="seg__fill" /> : null}
          <Eye size={14} />
          <span>{t("Clear", "Aydın")}</span>
        </button>
        <button className={privacy === "blur" ? "is-active" : ""} aria-pressed={privacy === "blur"} onClick={() => privacy !== "blur" && setPrivacy("blur")}>
          {privacy === "blur" ? <span className="seg__fill" /> : null}
          <EyeOff size={14} />
          <span>{t("Blur", "Bulanıq")}</span>
        </button>
      </div>
    </div>
  );
}
