import { useCallback, useEffect, useState } from "react";
import { Platform, View } from "react-native";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import {
  useFonts,
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
  PlusJakartaSans_800ExtraBold,
} from "@expo-google-fonts/plus-jakarta-sans";
import { LangProvider, type Lang } from "../i18n";
import { loadSettings, saveSettings, type Settings } from "../settings";
import { C } from "../theme";
import { WardProvider } from "../ward";
import Setup from "../components/Setup";
import { Takeover, Toast } from "../components/Overlays";

// In a browser preview, expo-video leaves the <video> at its natural size inside its view.
if (Platform.OS === "web" && typeof document !== "undefined") {
  const css = document.createElement("style");
  css.textContent = "video { width: 100% !important; height: 100% !important; }";
  document.head.appendChild(css);
}

export default function RootLayout() {
  const [fonts] = useFonts({
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
    PlusJakartaSans_800ExtraBold,
  });
  const [s, setS] = useState<Settings | null>(null);
  useEffect(() => {
    void loadSettings().then(setS);
  }, []);
  const update = useCallback((patch: Partial<Settings>) => {
    setS((cur) => {
      const next = { ...(cur as Settings), ...patch };
      void saveSettings(next);
      return next;
    });
  }, []);
  const setLang = useCallback((lang: Lang) => update({ lang }), [update]);

  if (!fonts || !s) return <View style={{ flex: 1, backgroundColor: C.pg }} />;
  const ready = Boolean(s.server && s.wardId && s.nurse);

  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <LangProvider lang={s.lang} setLang={setLang}>
        {ready ? (
          <WardProvider key={`${s.server}|${s.wardId}|${s.nurse}`} s={s} onSignOut={() => update({ wardId: "", nurse: "" })}>
            <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: C.pg }, animation: "slide_from_right" }} />
            <Takeover />
            <Toast />
          </WardProvider>
        ) : (
          <Setup initialServer={s.server} onDone={update} />
        )}
      </LangProvider>
    </SafeAreaProvider>
  );
}
