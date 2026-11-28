import AsyncStorage from "@react-native-async-storage/async-storage";

/**
 * What this phone remembers: which ward server, which ward and which nurse it belongs to,
 * and the language. Nothing about patients is stored on the phone.
 */
export type Settings = {
  server: string;
  wardId: string;
  nurse: string;
  lang: "az" | "en";
};

const KEY = "palata.nurse.v1";

/** The hospital's ward server, at its fixed public address. Setup still lets a nurse change it. */
export const WARD_SERVER = "http://173.212.195.158";

export function guessServer() {
  return WARD_SERVER;
}

export async function loadSettings(): Promise<Settings> {
  const empty: Settings = { server: "", wardId: "", nurse: "", lang: "az" };
  try {
    return { ...empty, ...JSON.parse((await AsyncStorage.getItem(KEY)) || "{}") };
  } catch {
    return empty;
  }
}

export async function saveSettings(next: Settings) {
  try {
    await AsyncStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* The phone will ask again next time. */
  }
}

/** "192.168.1.20:8080" → "http://192.168.1.20:8080". */
export function normalizeServer(input: string) {
  const s = input.trim().replace(/\/+$/, "");
  if (!s) return "";
  return /^https?:\/\//i.test(s) ? s : `http://${s}`;
}
