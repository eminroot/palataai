import React from "react";
import { useLocation } from "react-router-dom";
import { Compass } from "lucide-react";
import { LpHero, LpPage } from "@/components/lp/LpChrome";
import { Btn, Eyebrow } from "@/components/lp/primitives";
import { useLang } from "@/i18n";

export default function NotFound() {
  const location = useLocation();
  const { t } = useLang();

  return (
    <LpPage>
      <LpHero eyebrow={<Eyebrow icon={Compass}>404 · {location.pathname}</Eyebrow>} title={t("No room by that number.", "Belə nömrəli palata yoxdur.")}>
        <Btn to="/dashboard" label={t("Back to the ward", "Şöbəyə qayıt")} size="lg" />
        <Btn to="/" label={t("Home", "Ana səhifə")} variant="quiet" size="lg" />
      </LpHero>
    </LpPage>
  );
}
