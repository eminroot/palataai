import { useEffect, useState, type ReactNode } from "react";
import { ActivityIndicator, Image, Modal, Pressable, ScrollView, StyleSheet, Text, View, type StyleProp, type TextStyle, type ViewStyle } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useVideoPlayer, VideoView } from "expo-video";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { media, type Alert, type Camera, type Risk } from "../api";
import { useLang } from "../i18n";
import { C, F, fill, GRAD, shadow } from "../theme";

export type IconName = keyof typeof MaterialCommunityIcons.glyphMap;
export const Icon = MaterialCommunityIcons;

/** A text style in the console's typeface. */
export const font = (weight: keyof typeof F, size: number, color: string = C.ink, extra: TextStyle = {}): TextStyle => ({
  fontFamily: F[weight],
  fontSize: size,
  color,
  ...extra,
});

/** The console's mark: a hospital cross in a rounded blue square, with a camera light. */
export function Mark({ size = 34 }: { size?: number }) {
  const u = size / 32;
  return (
    <LinearGradient colors={["#3b8cff", "#1257d6"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ width: size, height: size, borderRadius: 9 * u }}>
      <View style={{ position: "absolute", left: 13.2 * u, top: 8.5 * u, width: 5.6 * u, height: 15 * u, backgroundColor: "#fff" }} />
      <View style={{ position: "absolute", left: 8.5 * u, top: 13.2 * u, width: 15 * u, height: 5.6 * u, backgroundColor: "#fff" }} />
      <View style={{ position: "absolute", left: 22.3 * u, top: 5.1 * u, width: 4.6 * u, height: 4.6 * u, borderRadius: 3 * u, backgroundColor: "#9fe3ff", borderWidth: 1.2 * u, borderColor: "#1d6cf0" }} />
    </LinearGradient>
  );
}

export function Logo() {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
      <Mark size={32} />
      <Text style={font("heavy", 23, C.ink, { letterSpacing: -0.8 })}>
        palata<Text style={{ color: C.blue }}>.</Text>
      </Text>
    </View>
  );
}

const KIND_ICONS: Record<string, IconName> = {
  fall: "human-handsdown",
  "bed-exit": "bed",
  stillness: "timer-outline",
  restless: "pulse",
  wandering: "door-open",
  help: "hand-back-right",
  lines: "iv-bag",
  rounding: "clipboard-check-outline",
};

/** The console draws a fall as a standing figure turned on its side; so does the phone. */
export function KindIcon({ kind, size = 22, color = C.ink }: { kind: string; size?: number; color?: string }) {
  return (
    <Icon
      name={KIND_ICONS[kind] ?? "alert"}
      size={size}
      color={color}
      style={kind === "fall" ? { transform: [{ rotate: "90deg" }] } : undefined}
    />
  );
}

export type Tone = "stop" | "warn" | "info" | "done";
export const toneOf = (a: Alert): Tone =>
  a.status === "resolved" || a.status === "false" ? "done" : a.summary.severity === "urgent" ? "stop" : a.summary.severity === "high" ? "warn" : "info";

export function Avatar({ name, photo, server, size = 44 }: { name: string; photo?: string | null; server: string; size?: number }) {
  const [broken, setBroken] = useState(false);
  const initials = name.split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase();
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: C.sky, alignItems: "center", justifyContent: "center", overflow: "hidden", borderWidth: 2, borderColor: "#fff" }}>
      {photo && !broken ? (
        <Image source={{ uri: media(server, photo) }} style={{ width: "100%", height: "100%" }} onError={() => setBroken(true)} />
      ) : (
        <Text style={font("heavy", size * 0.36, C.blueDeep)}>{initials}</Text>
      )}
    </View>
  );
}

const PILL: Record<Risk, [string, string]> = {
  high: [C.redSoft, C.redText],
  medium: [C.amberSoft, C.amberText],
  low: [C.tealSoft, C.tealText],
  unassessed: [C.ink07, C.ink75],
};

export function Pill({ bg, color, children, style }: { bg: string; color: string; children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[{ flexDirection: "row", alignItems: "center", gap: 6, alignSelf: "flex-start", paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, backgroundColor: bg }, style]}>
      {typeof children === "string" ? <Text style={font("bold", 13, color)}>{children}</Text> : children}
    </View>
  );
}

export function RiskPill({ risk, morse, onColor }: { risk: Risk; morse?: number | null; onColor?: boolean }) {
  const { t } = useLang();
  const label: Record<Risk, string> = {
    high: t("High fall risk", "Yüksək yıxılma riski"),
    medium: t("Medium fall risk", "Orta yıxılma riski"),
    low: t("Low fall risk", "Aşağı yıxılma riski"),
    unassessed: t("Fall risk not assessed", "Risk qiymətləndirilməyib"),
  };
  const [bg, color] = PILL[risk];
  return (
    <Pill bg={onColor ? "#fff" : bg} color={color}>
      {label[risk] + (morse != null ? ` · Morse ${morse}` : "")}
    </Pill>
  );
}

export function Dot({ color, size = 8 }: { color: string; size?: number }) {
  return <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: color }} />;
}

/** Where an alert stands, in the words a nurse would use. */
export function StatusChip({ a, me }: { a: Alert; me: string }) {
  const { t, tx } = useLang();
  if (a.status === "open")
    return (
      <Pill bg={C.redSoft} color={C.redText}>
        <Dot color={C.red} />
        <Text style={font("bold", 13, C.redText)}>{t("Waiting for a nurse", "Tibb bacısı gözləyir")}</Text>
      </Pill>
    );
  if (a.status === "acknowledged")
    return (
      <Pill bg={C.sky2} color={C.blueDeep}>
        <Dot color={C.blue} />
        <Text style={font("bold", 13, C.blueDeep)}>
          {a.ackBy === me ? t("You are on your way", "Siz yoldasınız") : t(`${a.ackBy} is on the way`, `${a.ackBy} yoldadır`)}
        </Text>
      </Pill>
    );
  if (a.status === "false") return <Pill bg={C.ink07} color={C.ink75}>{t("False alarm", "Yanlış siqnal")}</Pill>;
  return <Pill bg={C.tealSoft} color={C.tealText}>{t("Closed", "Bağlandı")}</Pill>;
}

type Variant = "primary" | "ghost" | "white" | "clear" | "dark";

export function Button({ label, icon, onPress, variant = "primary", big, disabled, busy, style }: {
  label: string;
  icon?: IconName;
  onPress: () => void;
  variant?: Variant;
  big?: boolean;
  disabled?: boolean;
  busy?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const v = BTN[variant];
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled || busy}
      style={({ pressed }) => [
        s.btn,
        big && s.btnBig,
        { backgroundColor: pressed ? v.pressed : v.bg, borderColor: v.border, opacity: disabled ? 0.55 : 1, transform: [{ scale: pressed ? 0.98 : 1 }] },
        style,
      ]}
    >
      {busy ? <ActivityIndicator color={v.fg} /> : icon ? <Icon name={icon} size={big ? 22 : 20} color={v.fg} /> : null}
      <Text style={font("bold", big ? 17 : 15, v.fg, { textAlign: "center", flexShrink: 1 })}>{label}</Text>
    </Pressable>
  );
}

const BTN: Record<Variant, { bg: string; pressed: string; fg: string; border: string }> = {
  primary: { bg: C.blue, pressed: C.blueDeep, fg: "#fff", border: C.blue },
  ghost: { bg: C.card, pressed: C.sky3, fg: C.ink, border: C.ink12 },
  white: { bg: "#fff", pressed: "#ffeceb", fg: C.redText, border: "#fff" },
  clear: { bg: "rgba(255,255,255,0.12)", pressed: "rgba(255,255,255,0.25)", fg: "#fff", border: "rgba(255,255,255,0.45)" },
  dark: { bg: "rgba(255,255,255,0.1)", pressed: "rgba(255,255,255,0.2)", fg: "#fff", border: "transparent" },
};

export function Card({ children, style, onPress }: { children: ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void }) {
  if (onPress)
    return (
      <Pressable onPress={onPress} style={({ pressed }) => [s.card, pressed && { backgroundColor: C.sky3 }, style]}>
        {children}
      </Pressable>
    );
  return <View style={[s.card, style]}>{children}</View>;
}

function Clock() {
  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);
  return <Text style={font("semi", 12, "rgba(255,255,255,0.85)", { marginLeft: "auto", fontVariant: ["tabular-nums"] })}>{now.toTimeString().slice(0, 8)}</Text>;
}

function Player({ uri }: { uri: string }) {
  const player = useVideoPlayer(uri, (p) => {
    p.loop = true;
    p.muted = true;
    p.play();
  });
  return <VideoView player={player} style={StyleSheet.absoluteFill} contentFit="cover" nativeControls={false} />;
}

/**
 * A room camera with the console's heads-up text. The ward's cameras are stood in for by
 * short looping clips until the hospital's streams are connected; the phone plays whatever
 * the server names. `still` shows the snapshot instead, for the grid.
 */
export function LiveVideo({ camera, server, still, fit, children, style }: {
  camera: Camera;
  server: string;
  still?: boolean;
  fit?: boolean;
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const { t, tx } = useLang();
  const off = camera.status === "offline";
  return (
    <View style={[s.cam, fit && { aspectRatio: undefined, flex: 1 }, style]}>
      {off ? (
        <View style={s.noSignal}>
          <Icon name="video-off-outline" size={28} color="rgba(255,255,255,0.7)" />
          <Text style={font("bold", 15, "#fff")}>{t("No signal", "Siqnal yoxdur")}</Text>
        </View>
      ) : camera.video && !still ? (
        <Player uri={media(server, camera.video)} />
      ) : (
        <Image source={{ uri: media(server, camera.feed) }} style={StyleSheet.absoluteFill} resizeMode="cover" />
      )}
      <LinearGradient colors={["rgba(5,10,20,0.6)", "rgba(5,10,20,0)"]} style={s.hud}>
        <View style={s.rec}>
          <Dot color={off ? "#8a94a6" : "#ff4d4f"} size={7} />
          <Text style={font("heavy", 11, "#fff", { letterSpacing: 0.5 })}>{off ? t("OFF", "SÖNÜB") : t("LIVE", "CANLI")}</Text>
        </View>
        {!still ? <Text numberOfLines={1} style={font("semi", 12.5, "#fff", { flexShrink: 1 })}>{tx(camera.name)}</Text> : null}
        {!still && !off ? <Clock /> : null}
      </LinearGradient>
      {children}
    </View>
  );
}

/** A panel that slides up from the bottom, for choices and details. */
export function Sheet({ title, visible, onClose, children }: { title: string; visible: boolean; onClose: () => void; children: ReactNode }) {
  const { t } = useLang();
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <Pressable style={s.scrim} onPress={onClose} accessibilityLabel={t("Close", "Bağla")} />
      <View style={[s.sheet, { paddingBottom: insets.bottom + 20 }]}>
        <View style={s.handle} />
        <View style={s.sheetHead}>
          <Text style={font("heavy", 20, C.ink, { flex: 1, letterSpacing: -0.5 })}>{title}</Text>
          <Pressable onPress={onClose} style={s.iconBtnSoft} accessibilityLabel={t("Close", "Bağla")}>
            <Icon name="close" size={22} color={C.ink} />
          </Pressable>
        </View>
        <ScrollView contentContainerStyle={{ gap: 10 }}>{children}</ScrollView>
      </View>
    </Modal>
  );
}

export function IconButton({ icon, onPress, label, onColor }: { icon: IconName; onPress: () => void; label: string; onColor?: boolean }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [s.iconBtn, onColor && s.iconBtnOnColor, pressed && { opacity: 0.7 }]}
    >
      <Icon name={icon} size={24} color={onColor ? "#fff" : C.ink} />
    </Pressable>
  );
}

export const GRADS = GRAD;

export const s = StyleSheet.create({
  btn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10, height: 52, paddingHorizontal: 20, borderRadius: 14, borderWidth: 1 },
  btnBig: { height: 60, borderRadius: 16, alignSelf: "stretch" },
  card: { backgroundColor: C.card, borderRadius: 20, borderWidth: 1, borderColor: C.ink07, padding: 16, ...shadow },
  cam: { aspectRatio: 16 / 9, backgroundColor: C.camera, overflow: "hidden" },
  hud: { position: "absolute", top: 0, left: 0, right: 0, flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 10, paddingTop: 8, paddingBottom: 16 },
  rec: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 7, paddingVertical: 3, borderRadius: 6, backgroundColor: "rgba(0,0,0,0.45)" },
  noSignal: { ...fill, alignItems: "center", justifyContent: "center", gap: 4 },
  scrim: { ...fill, backgroundColor: "rgba(15,31,61,0.45)" },
  sheet: { position: "absolute", left: 0, right: 0, bottom: 0, maxHeight: "88%", backgroundColor: C.card, borderTopLeftRadius: 26, borderTopRightRadius: 26, paddingHorizontal: 16, paddingTop: 10 },
  handle: { alignSelf: "center", width: 40, height: 5, borderRadius: 3, backgroundColor: C.ink12, marginBottom: 8 },
  sheetHead: { flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 12 },
  iconBtn: { width: 46, height: 46, borderRadius: 14, backgroundColor: C.card, borderWidth: 1, borderColor: C.ink07, alignItems: "center", justifyContent: "center" },
  iconBtnOnColor: { backgroundColor: "rgba(255,255,255,0.16)", borderColor: "transparent" },
  iconBtnSoft: { width: 42, height: 42, borderRadius: 12, backgroundColor: C.pg, alignItems: "center", justifyContent: "center" },
});
