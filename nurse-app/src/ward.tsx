import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { AppState, Vibration } from "react-native";
import { router } from "expo-router";
import { acknowledge, closeAlert, useAlerts, useWardData, type Alert, type Link, type WardData } from "./api";
import { useLang, type Text } from "./i18n";
import { onNotificationTap, ring, setupNotifications } from "./notify";
import type { Settings } from "./settings";

/**
 * Everything the screens share once the phone is set up: the ward's data and alerts from
 * the server, who this nurse is, the two things she does with an alert ("On my way" and
 * closing it), and the full-screen takeover for a new fall.
 */
type WardCtx = {
  server: string;
  wardId: string;
  me: string;
  data: WardData | null;
  alerts: Alert[];
  link: Link;
  /** Milliseconds to add to this phone's clock to get the server's. */
  offset: number;
  busy: boolean;
  takeover: Alert | undefined;
  dismissTakeover: () => void;
  openAlert: (id: string) => void;
  go: (a: Alert) => Promise<void>;
  close: (a: Alert, outcome: Text, falseAlarm: boolean) => Promise<void>;
  toast: string;
  signOut: () => void;
};

const Ctx = createContext<WardCtx | null>(null);

export function WardProvider({ s, onSignOut, children }: { s: Settings; onSignOut: () => void; children: ReactNode }) {
  const { t, lang } = useLang();
  const { server, wardId, nurse: me } = s;
  const data = useWardData(server);
  const [takeoverId, setTakeoverId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState("");
  const langRef = useRef(lang);
  langRef.current = lang;

  const onNew = useCallback((a: Alert) => {
    // The notification rings (with sound) whether the app is open or not.
    ring(a, langRef.current);
    if (AppState.currentState === "active") {
      setTakeoverId(a.id);
      Vibration.vibrate([0, 700, 300, 700, 300], true);
    }
  }, []);
  const { alerts, link, merge, offset } = useAlerts(server, onNew);

  useEffect(() => {
    void setupNotifications();
  }, []);

  const dismissTakeover = useCallback(() => {
    Vibration.cancel();
    setTakeoverId(null);
  }, []);

  const openAlert = useCallback(
    (id: string) => {
      dismissTakeover();
      router.push({ pathname: "/alert/[id]", params: { id } });
    },
    [dismissTakeover],
  );

  useEffect(() => onNotificationTap(openAlert), [openAlert]);

  const flash = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(""), 4000);
  }, []);
  const unreachable = () => flash(t("Could not reach the ward server. Try again.", "Şöbə serverinə qoşulmaq olmadı. Yenidən cəhd edin."));

  const go = async (a: Alert) => {
    Vibration.cancel();
    setBusy(true);
    try {
      const next = await acknowledge(server, a.id, me);
      merge(next);
      if (next.ackBy !== me) flash(t(`${next.ackBy} answered first and is on the way.`, `${next.ackBy} daha tez cavab verdi və yoldadır.`));
      openAlert(a.id);
    } catch {
      unreachable();
    } finally {
      setBusy(false);
    }
  };

  const close = async (a: Alert, outcome: Text, falseAlarm: boolean) => {
    setBusy(true);
    try {
      merge(await closeAlert(server, a.id, me, outcome, falseAlarm));
      flash(t("Alert closed. Thank you.", "Siqnal bağlandı. Təşəkkürlər."));
    } catch {
      unreachable();
    } finally {
      setBusy(false);
    }
  };

  const takeover = takeoverId ? alerts.find((a) => a.id === takeoverId) : undefined;
  // Someone else answered: stop buzzing, but leave the screen up so she sees who went.
  useEffect(() => {
    if (takeover && takeover.status !== "open") Vibration.cancel();
  }, [takeover]);

  return (
    <Ctx.Provider
      value={{ server, wardId, me, data, alerts, link, offset, busy, takeover, dismissTakeover, openAlert, go, close, toast, signOut: onSignOut }}
    >
      {children}
    </Ctx.Provider>
  );
}

export function useWard() {
  const c = useContext(Ctx);
  if (!c) throw new Error("WardProvider is required");
  return c;
}
