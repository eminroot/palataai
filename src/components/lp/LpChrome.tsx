import React, { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Menu, Play, X } from "lucide-react";
import { Btn, Rv, useNavTone } from "./primitives";
import { useTour } from "@/components/tour/Tour";
import { LANDING_TOUR } from "@/components/tour/tours";
import { useAuth } from "@/contexts/AuthContext";
import { BRAND } from "@/lib/brand";
import { LangSwitch, useLang } from "@/i18n";
import Logo from "@/components/palata/Logo";

/* ============================================================
   The public pages' frame: the floating nav pill (white once the page
   moves, dark over the blue bands, read live by `useNavTone`), the
   language switch, the mobile drawer and the footer. Every public page
   renders inside `LpPage`.
   ============================================================ */

/** A link and its label in English and Azerbaijani. */
export type NavLink = [href: string, en: string, az: string];

const SITE_LINKS: NavLink[] = [
  ["/detections", "What it watches", "Nəyi izləyir"],
  ["/how-it-works", "How it works", "Necə işləyir"],
  ["/hospitals", "For hospitals", "Xəstəxanalar üçün"],
  ["/about", "About", "Haqqımızda"],
];

const FOOT: { h: [string, string]; items: NavLink[] }[] = [
  {
    h: ["Product", "Məhsul"],
    items: [
      ["/detections", "What it watches for", "Nəyi izləyir"],
      ["/how-it-works", "How it works", "Necə işləyir"],
      ["/login", "Try the demo", "Demonu sınayın"],
    ],
  },
  {
    h: ["Hospitals", "Xəstəxanalar"],
    items: [
      ["/hospitals", "For hospitals", "Xəstəxanalar üçün"],
      ["/hospitals#pilot", "Ask for a pilot", "Pilot üçün müraciət"],
    ],
  },
  {
    h: [BRAND, BRAND],
    items: [["/about", "About", "Haqqımızda"]],
  },
  {
    h: ["Legal", "Hüquqi"],
    items: [
      ["/terms", "Terms", "Şərtlər"],
      ["/privacy", "Privacy", "Məxfilik"],
    ],
  },
];

function NavAnchor({ href, label, onClick }: { href: string; label: string; onClick?: () => void }) {
  // In-page anchors stay anchors (smooth scroll); routes go through the router.
  if (href.startsWith("#") || href.startsWith("mailto:")) {
    return (
      <a href={href} onClick={onClick}>
        {label}
      </a>
    );
  }
  return (
    <Link to={href} onClick={onClick}>
      {label}
    </Link>
  );
}

export function useReplayLandingTour() {
  const { start } = useTour();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  return () => {
    if (pathname !== "/") navigate("/");
    window.scrollTo({ top: 0, behavior: "smooth" });
    window.setTimeout(() => start(LANDING_TOUR), pathname === "/" ? 350 : 700);
  };
}

export function LpPage({ children, links = SITE_LINKS }: { children: React.ReactNode; links?: NavLink[] }) {
  const page = useRef<HTMLDivElement>(null);
  const [stuck, setStuck] = useState(false);
  const [navDark, setNavDark] = useState(false);
  const [menu, setMenu] = useState(false);
  const replay = useReplayLandingTour();
  const { user } = useAuth();
  const { t, lang } = useLang();
  const label = (l: NavLink) => (lang === "az" ? l[2] : l[1]);

  useNavTone(page, setNavDark);

  useEffect(() => {
    const onScroll = () => setStuck(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // The drawer owns the scroll lock while it is open.
  useEffect(() => {
    if (!menu) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [menu]);

  const account = user ? (["/dashboard", t("Console", "Panel")] as const) : (["/login", t("Log in", "Daxil ol")] as const);
  const cta = user ? t("Open the console", "Panelə keç") : t("Try the demo", "Demonu sınayın");

  return (
    <div className="lp" ref={page}>
      <div className={"lp-navwrap" + (stuck ? " is-stuck" : "") + (navDark ? " is-dark" : "")}>
        <Rv as="nav" y={-56} now className="lp-nav" data-tour="lp-nav">
          <Link className="lp-nav__brand" to="/" aria-label={BRAND}>
            <Logo />
          </Link>
          <div className="lp-nav__links">
            {links.map((l) => (
              <NavAnchor key={l[0]} href={l[0]} label={label(l)} />
            ))}
          </div>
          <div className="lp-nav__right">
            <LangSwitch className="ph-lang--nav" />
            <button className="lp-burger" onClick={() => setMenu(true)} aria-label={t("Open menu", "Menyunu aç")}>
              <Menu style={{ width: 18, height: 18 }} />
            </button>
            <Link className="lp-nav__login" to={account[0]}>
              {account[1]}
            </Link>
            <span data-tour="lp-nav-start" style={{ display: "inline-flex" }}>
              <Btn to={user ? "/dashboard" : "/login"} label={cta} size="sm" />
            </span>
          </div>
        </Rv>
      </div>

      <div className={"lp-drawer" + (menu ? " is-open" : "")} aria-hidden={!menu}>
        <div className="lp-drawer__top">
          <Link className="lp-nav__brand" to="/" onClick={() => setMenu(false)} aria-label={BRAND}>
            <Logo />
          </Link>
          <button className="lp-burger" onClick={() => setMenu(false)} aria-label={t("Close menu", "Menyunu bağla")}>
            <X style={{ width: 18, height: 18 }} />
          </button>
        </div>
        <div className="lp-drawer__body">
          {links.map((l) => (
            <NavAnchor key={l[0]} href={l[0]} label={label(l)} onClick={() => setMenu(false)} />
          ))}
          <Link to={account[0]} onClick={() => setMenu(false)}>
            {account[1]}
          </Link>
          <LangSwitch />
          <div className="lp-drawer__foot">
            <Btn to={user ? "/dashboard" : "/login"} label={cta} onClick={() => setMenu(false)} />
          </div>
        </div>
      </div>

      {children}

      <footer className="lp-foot ph-foot">
        <div className="lp-shell">
          <div className="lp-foot__grid">
            <div className="lp-foot__brand">
              <Link className="lp-nav__brand" to="/" aria-label={BRAND}>
                <Logo />
              </Link>
              <p>{t("Patient safety from the cameras a hospital already has.", "Xəstəxananın mövcud kameraları ilə xəstə təhlükəsizliyi.")}</p>
              <button className="lp-tourlink" onClick={replay} style={{ alignSelf: "flex-start" }}>
                <i>
                  <Play />
                </i>
                {t("Replay the tour", "Turu yenidən izlə")}
              </button>
            </div>
            {FOOT.map((c) => (
              <div className="lp-foot__col" key={c.h[0]}>
                <h4>{lang === "az" ? c.h[1] : c.h[0]}</h4>
                {c.items.map((l) => (
                  <Link key={l[0]} to={l[0]}>
                    {label(l)}
                  </Link>
                ))}
              </div>
            ))}
          </div>
        </div>
      </footer>
    </div>
  );
}

/** The tinted band at the top of a public subpage: eyebrow, title, lead. */
export function LpHero({
  eyebrow,
  title,
  lead,
  children,
  wide = false,
}: {
  eyebrow?: React.ReactNode;
  title: React.ReactNode;
  lead?: React.ReactNode;
  children?: React.ReactNode;
  /** Let the title run wider than 16 characters. */
  wide?: boolean;
}) {
  return (
    <header className="lp-hero" style={{ paddingBottom: 96 }}>
      <div className="lp-shell">
        <div className="lp-hero__head">
          {eyebrow ? <Rv y={30}>{eyebrow}</Rv> : null}
          <Rv as="h1" y={48} delay={60} className="lp-d1 lp-hero__title" style={{ maxWidth: wide ? "22ch" : "18ch" }}>
            {title}
          </Rv>
          {lead ? (
            <Rv as="p" y={60} delay={120} className="lp-lead lp-hero__lead">
              {lead}
            </Rv>
          ) : null}
          {children ? (
            <Rv y={70} delay={180} className="lp-hero__cta">
              {children}
            </Rv>
          ) : null}
        </div>
      </div>
    </header>
  );
}
