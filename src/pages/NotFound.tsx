import React from "react";
import { useLocation } from "react-router-dom";
import { Compass } from "lucide-react";
import { LpHero, LpPage } from "@/components/lp/LpChrome";
import { Btn, Eyebrow } from "@/components/lp/primitives";
import { useAuth } from "@/contexts/AuthContext";
import { useLang } from "@/i18n";

export default function NotFound() {
  const location = useLocation();
  const { user } = useAuth();
  const { t } = useLang();

  return (
    <LpPage>
      <LpHero eyebrow={<Eyebrow icon={Compass}>404 · {location.pathname}</Eyebrow>} title={t("No room by that number.", "Belə nömrəli palata yoxdur.")}>
        <Btn to={user ? "/dashboard" : "/detections"} label={user ? t("Back to the ward", "Şöbəyə qayıt") : t("What it watches for", "Nəyi izləyir")} size="lg" />
        <Btn to="/" label={t("Home", "Ana səhifə")} variant="quiet" size="lg" />
      </LpHero>
    </LpPage>
  );
}
