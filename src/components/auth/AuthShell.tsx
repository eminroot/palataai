import React from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Check } from "lucide-react";
import { Btn } from "@/components/lp/primitives";
import { BRAND } from "@/lib/brand";
import { LangSwitch, useLang } from "@/i18n";
import Logo from "@/components/palata/Logo";

/**
 * The frame of the sign-in pages: the landing page's nav pill with the language switch, and
 * a card with the blue panel on the left and the form on the right. Below 940px the blue
 * panel drops.
 */
export default function AuthShell({
  title,
  subtitle,
  alt,
  solo = false,
  pitch,
  children,
}: {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  alt?: { to: string; quiet: string; cta: string };
  solo?: boolean;
  /** Replaces the blue panel's heading. */
  pitch?: React.ReactNode;
  children: React.ReactNode;
}) {
  const { t } = useLang();
  const highlights: [string, string][] = [
    [t("The cameras you already have", "Mövcud kameralar"), t("Every room and corridor on one screen", "Bütün palata və dəhlizlər bir ekranda")],
    [t("Alerts in seconds", "Saniyələr içində xəbərdarlıq"), t("Falls, bed exits and turns, to the right nurse", "Yıxılma, qalxma və çevirmə, doğru tibb bacısına")],
    [t("Private by design", "Məxfilik əsasdır"), t("Video stays inside the hospital", "Video xəstəxanada qalır")],
    [t("The whole ward at a glance", "Bütün şöbə bir baxışda"), t("Rooms, beds and patients on the plan", "Palata, çarpayı və xəstələr planda")],
  ];

  return (
    <div className="lp lp-auth">
      <div className="lp-auth__nav">
        <nav className="lp-nav">
          <Link className="lp-nav__brand" to="/" aria-label={BRAND}>
            <Logo />
          </Link>
          <span className="lp-auth__gap" />
          <div className="lp-nav__right">
            <LangSwitch />
            {alt && (
              <>
                <Link className="lp-nav__login" to={alt.to}>
                  {alt.quiet}
                </Link>
                <Btn to={alt.to} label={alt.cta} size="sm" />
              </>
            )}
          </div>
        </nav>
      </div>

      <div className="lp-auth__body">
        <motion.div
          className={"lp-auth__card" + (solo ? " lp-auth__card--solo" : "")}
          initial={{ opacity: 0, y: 18, scale: 0.985 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
        >
          {!solo && (
            <aside className="lp-auth__pitch">
              <h2 className="lp-d5">{pitch ?? t("Every bed on the ward, watched between rounds.", "Şöbədəki hər çarpayı obxodlar arasında izlənir.")}</h2>
              <ul className="lp-auth__list">
                {highlights.map(([title, sub], i) => (
                  <motion.li
                    key={title}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1], delay: 0.2 + i * 0.08 }}
                  >
                    <span className="lp-auth__mark">
                      <Check strokeWidth={2.2} />
                    </span>
                    <span>
                      <b>{title}</b>
                      <span>{sub}</span>
                    </span>
                  </motion.li>
                ))}
              </ul>
              <p className="lp-auth__foot">{BRAND}</p>
            </aside>
          )}

          <div className="lp-auth__form">
            <h1 className="lp-d4 lp-auth__title">{title}</h1>
            {subtitle ? <p className="lp-lead lp-auth__sub">{subtitle}</p> : null}
            {children}
          </div>
        </motion.div>
      </div>
    </div>
  );
}
