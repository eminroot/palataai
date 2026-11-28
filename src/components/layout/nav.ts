import { BellRing, Building2, Cctv, HeartHandshake, LayoutGrid, Map as MapIcon, Settings, UsersRound, Video } from "lucide-react";
import type { ElementType } from "react";
import type { StationView } from "@/contexts/StationContext";
import type { Tx } from "@/i18n";

/** Every destination in the console, in rail order. One list feeds the rail, the mobile
 *  bar, its "More" sheet and the top bar's search, so a page added here appears in all
 *  four. */
export type Destination = {
  to: string;
  label: Tx;
  short?: Tx;
  icon: ElementType;
  tour?: string;
  /** Exact match only, rather than a path prefix. */
  end?: boolean;
  keywords?: string;
  /** Only for administrators, who connect cameras and set up wards. */
  adminOnly?: boolean;
  /** Shows the number of events waiting. */
  badge?: "open";
};

export const DESTINATIONS: Destination[] = [
  { to: "/dashboard", label: { en: "Ward", az: "Şöbə" }, icon: LayoutGrid, tour: "nav-dashboard", end: true, keywords: "home overview shift ana səhifə növbə" },
  { to: "/live", label: { en: "Live cameras", az: "Canlı kameralar" }, short: { en: "Live", az: "Canlı" }, icon: Cctv, tour: "nav-live", keywords: "video cctv feeds kamera" },
  { to: "/alerts", label: { en: "Alerts", az: "Xəbərdarlıqlar" }, short: { en: "Alerts", az: "Siqnallar" }, icon: BellRing, tour: "nav-alerts", badge: "open", keywords: "events falls bed exit hadisə yıxılma" },
  { to: "/patients", label: { en: "Patients", az: "Xəstələr" }, icon: UsersRound, tour: "nav-patients", keywords: "beds risk turning çarpayı çevirmə" },
  { to: "/family", label: { en: "Family view", az: "Ailə üçün" }, short: { en: "Family", az: "Ailə" }, icon: HeartHandshake, keywords: "family relatives watch ailə qohum" },
  { to: "/ward-map", label: { en: "Ward plan", az: "Şöbə planı" }, short: { en: "Plan", az: "Plan" }, icon: MapIcon, tour: "nav-map", keywords: "floor plan rooms map plan palata" },
  { to: "/cameras", label: { en: "Cameras", az: "Kameralar" }, icon: Video, tour: "nav-cameras", adminOnly: true, keywords: "health rtsp nvr offline kamera" },
  { to: "/setup", label: { en: "Hospital setup", az: "Xəstəxana ayarları" }, short: { en: "Setup", az: "Ayarlar" }, icon: Building2, tour: "nav-setup", end: true, adminOnly: true, keywords: "connect wards access ayarlar şöbə" },
];

export const SETTINGS: Destination = {
  to: "/settings",
  label: { en: "Settings", az: "Parametrlər" },
  icon: Settings,
  keywords: "station ward privacy simulation şöbə",
};

export function destinationsFor(view: StationView | null): Destination[] {
  return DESTINATIONS.filter((d) => !d.adminOnly || view === "admin");
}

export const isLive = (pathname: string, d: Destination) =>
  d.end ? pathname === d.to : pathname === d.to || pathname.startsWith(d.to + "/");
