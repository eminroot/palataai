import * as Notifications from "expo-notifications";
import { Platform } from "react-native";
import type { Alert } from "./api";
import type { Lang } from "./i18n";

/**
 * The phone's alarm for a fall: a high-priority local notification with sound and a long
 * vibration, on its own Android channel. Local notifications work in Expo Go; the app
 * raises one itself when it hears of a new fall from the ward server.
 */
const CHANNEL = "falls";
const web = Platform.OS === "web";

if (!web) {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldPlaySound: true,
      shouldSetBadge: false,
      shouldShowBanner: true,
      shouldShowList: true,
    }),
  });
}

export async function setupNotifications() {
  if (web) return true;
  try {
    // Android 13+ shows the permission prompt only once a channel exists.
    await Notifications.setNotificationChannelAsync(CHANNEL, {
      name: "Falls",
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 700, 300, 700, 300, 700],
      lightColor: "#E5484D",
      lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
      sound: "default",
    });
    const current = await Notifications.getPermissionsAsync();
    if (current.status === "granted") return true;
    return (await Notifications.requestPermissionsAsync()).status === "granted";
  } catch {
    return false;
  }
}

export function ring(a: Alert, lang: Lang) {
  if (web) return;
  const L = (v: { en: string; az: string }) => v[lang] || v.en;
  const where = [L(a.summary.room), a.summary.bed ? L(a.summary.bed) : null].filter(Boolean).join(" · ");
  void Notifications.scheduleNotificationAsync({
    content: {
      title: `${L(a.summary.title)} · ${where}`,
      body: [a.summary.patient, L(a.summary.ward)].filter(Boolean).join(" · "),
      data: { id: a.id },
      sound: "default",
      priority: Notifications.AndroidNotificationPriority.MAX,
    },
    trigger: { channelId: CHANNEL },
  }).catch(() => undefined);
}

/** Calls `open` with the alert a tapped notification is about. */
export function onNotificationTap(open: (id: string) => void) {
  if (web) return () => undefined;
  const sub = Notifications.addNotificationResponseReceivedListener((r) => {
    const id = r.notification.request.content.data?.id;
    if (typeof id === "string") open(id);
  });
  return () => sub.remove();
}
