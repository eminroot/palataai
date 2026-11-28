import { useState } from "react";
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { clock, isActive, media, stopwatch, useNow, type Alert } from "../api";
import { useLang } from "../i18n";
import { C, fill, shadow } from "../theme";
import { useWard } from "../ward";
import { linkColor, SettingsSheet } from "../components/Overlays";
import { Avatar, Button, Card, Dot, font, Icon, IconButton, KindIcon, Mark, StatusChip, toneOf } from "../components/ui";

/** Home: two tabs. Alerts (what needs someone now, then the last day) and Cameras (every room on the ward). */
export default function Home() {
  const { t, tx } = useLang();
  const insets = useSafeAreaInsets();
  const { data, wardId, me, link, alerts } = useWard();
  const [tab, setTab] = useState<"alerts" | "cameras">("alerts");
  const [settings, setSettings] = useState(false);
  const ward = data?.wards.find((w) => w.id === wardId);
  const wardName = ward ? tx(ward.name) : wardId.toUpperCase();
  const open = alerts.filter((a) => a.status === "open").length;

  return (
    <View style={{ flex: 1, backgroundColor: C.pg }}>
      <View style={[st.top, { paddingTop: insets.top + 12 }]}>
        <Mark size={36} />
        <View style={{ flex: 1 }}>
          <Text style={font("heavy", 18, C.ink, { letterSpacing: -0.4 })}>{wardName}</Text>
          <Text style={font("medium", 13.5, C.ink60)}>{me}</Text>
        </View>
        <View style={st.link}>
          <Dot color={linkColor(link)} />
          <Text style={font("bold", 13, link === "live" ? C.tealText : link === "connecting" ? C.amberText : C.redText)}>
            {link === "live" ? t("Live", "Canlı") : link === "connecting" ? t("Connecting", "Qoşulur") : t("Offline", "Bağlantı yoxdur")}
          </Text>
        </View>
        <IconButton icon="tune-variant" label={t("Settings", "Parametrlər")} onPress={() => setSettings(true)} />
      </View>

      {link === "down" ? (
        <View style={st.offline}>
          <Icon name="wifi-off" size={18} color={C.redText} />
          <Text style={font("semi", 14.5, C.redText, { flex: 1, lineHeight: 20 })}>
            {t("No connection to the ward server. Alerts cannot reach this phone.", "Şöbə serverinə bağlantı yoxdur. Xəbərdarlıqlar bu telefona çata bilməz.")}
          </Text>
        </View>
      ) : null}

      <ScrollView contentContainerStyle={{ padding: 16, paddingTop: 8, paddingBottom: insets.bottom + 110, gap: 20 }}>
        {tab === "alerts" ? <AlertsTab wardName={wardName} /> : <CamerasTab />}
      </ScrollView>

      <View style={[st.tabbar, { paddingBottom: insets.bottom + 8 }]}>
        <Tab icon="bell-ring" label={t("Alerts", "Xəbərdarlıqlar")} on={tab === "alerts"} badge={open} onPress={() => setTab("alerts")} />
        <Tab icon="cctv" label={t("Cameras", "Kameralar")} on={tab === "cameras"} onPress={() => setTab("cameras")} />
      </View>

      <SettingsSheet visible={settings} onClose={() => setSettings(false)} />
    </View>
  );
}

function Tab({ icon, label, on, badge, onPress }: { icon: "bell-ring" | "cctv"; label: string; on: boolean; badge?: number; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={st.tab} accessibilityRole="tab" accessibilityState={{ selected: on }}>
      <View style={[st.tabIco, on && { backgroundColor: C.sky2 }]}>
        <Icon name={icon} size={24} color={on ? C.blue : C.ink50} />
        {badge ? (
          <View style={st.badge}>
            <Text style={font("heavy", 12, "#fff")}>{badge}</Text>
          </View>
        ) : null}
      </View>
      <Text style={font("bold", 13, on ? C.blue : C.ink50)}>{label}</Text>
    </Pressable>
  );
}

function AlertsTab({ wardName }: { wardName: string }) {
  const { t, tx } = useLang();
  const { alerts, offset } = useWard();
  const now = useNow(1000) + offset;
  const active = alerts.filter(isActive).sort((a, b) => Number(b.status === "open") - Number(a.status === "open") || b.at - a.at);
  const closed = alerts.filter((a) => !isActive(a)).slice(0, 20);
  return (
    <>
      {active.length ? (
        <View style={{ gap: 12 }}>
          <View style={st.h}>
            <Dot color={C.red} />
            <Text style={font("bold", 15, C.redText)}>{t("Needs someone now", "İndi kömək lazımdır")}</Text>
          </View>
          {active.map((a) => (
            <Ticket key={a.id} a={a} now={now} />
          ))}
        </View>
      ) : (
        <View style={st.calm}>
          <View style={st.calmBadge}>
            <Icon name="shield-check" size={44} color={C.teal} />
          </View>
          <Text style={font("heavy", 23, C.ink, { letterSpacing: -0.7, textAlign: "center" })}>
            {t(`All quiet on ${wardName}`, `${wardName}: hər şey sakitdir`)}
          </Text>
          <Text style={font("regular", 15.5, C.ink60, { textAlign: "center" })}>{t("This phone will ring when a patient falls.", "Xəstə yıxılanda bu telefon zəng çalacaq.")}</Text>
        </View>
      )}

      {closed.length ? (
        <View style={{ gap: 12 }}>
          <Text style={font("bold", 15, C.ink75)}>{t("Last 24 hours", "Son 24 saat")}</Text>
          <Card style={{ padding: 0, paddingVertical: 4 }}>
            {closed.map((a, i) => (
              <Pressable
                key={a.id}
                onPress={() => router.push({ pathname: "/alert/[id]", params: { id: a.id } })}
                style={({ pressed }) => [st.hist, i > 0 && { borderTopWidth: 1, borderTopColor: C.ink07 }, pressed && { backgroundColor: C.sky3 }]}
              >
                <View style={[st.histIco, a.status === "false" && { backgroundColor: C.ink07 }]}>
                  <KindIcon kind={a.kind} size={18} color={a.status === "false" ? C.ink50 : C.tealText} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text numberOfLines={1} style={font("bold", 15)}>
                    {tx(a.summary.label)} · {tx(a.summary.room)}
                  </Text>
                  <Text numberOfLines={1} style={font("regular", 13, C.ink50)}>
                    {a.summary.patient ? `${a.summary.patient} · ` : ""}
                    {a.status === "false" ? t("False alarm", "Yanlış siqnal") : a.ackBy ?? ""}
                  </Text>
                </View>
                <Text style={font("semi", 14, C.ink50)}>{clock(a.at)}</Text>
              </Pressable>
            ))}
          </Card>
        </View>
      ) : null}
    </>
  );
}

function Ticket({ a, now }: { a: Alert; now: number }) {
  const { t, tx } = useLang();
  const { data, server, me, busy, go } = useWard();
  const p = data?.patients.find((x) => x.id === a.patientId);
  const tone = toneOf(a);
  const stop = tone === "stop";
  return (
    <View style={[st.ticket, stop && st.ticketStop]}>
      <Pressable onPress={() => router.push({ pathname: "/alert/[id]", params: { id: a.id } })} style={({ pressed }) => [{ padding: 16, gap: 14 }, pressed && { backgroundColor: C.sky3 }]}>
        <View style={{ flexDirection: "row", gap: 12, alignItems: "flex-start" }}>
          <View style={[st.kind, { backgroundColor: stop ? C.redSoft : tone === "warn" ? C.amberSoft : C.sky2 }]}>
            <KindIcon kind={a.kind} size={26} color={stop ? C.red2 : tone === "warn" ? C.amber : C.blue} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={font("heavy", 18, C.ink, { letterSpacing: -0.4, lineHeight: 22 })}>{tx(a.summary.title)}</Text>
            <Text style={font("semi", 15, C.ink60, { marginTop: 2 })}>
              {tx(a.summary.room)}
              {a.summary.bed ? ` · ${tx(a.summary.bed)}` : ""}
            </Text>
          </View>
          <Text style={font("heavy", 22, stop ? C.red2 : C.ink75, { fontVariant: ["tabular-nums"] })}>{stopwatch(a.at, now)}</Text>
        </View>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
          {p ? <Avatar name={p.name} photo={p.photo} server={server} size={42} /> : null}
          <View style={{ flex: 1, gap: 5 }}>
            <Text style={font("bold", 15.5)}>{a.summary.patient ?? t("Patient not identified", "Xəstə müəyyən edilməyib")}</Text>
            <StatusChip a={a} me={me} />
          </View>
          <Icon name="chevron-right" size={24} color={C.ink25} />
        </View>
      </Pressable>
      {a.status === "open" ? (
        <Button label={t("On my way", "Yoldayam")} icon="walk" busy={busy} onPress={() => void go(a)} style={{ marginHorizontal: 16, marginBottom: 16, height: 56 }} />
      ) : null}
    </View>
  );
}

function CamerasTab() {
  const { t, tx } = useLang();
  const { data, wardId, server, alerts } = useWard();
  if (!data) return null;
  const cams = data.cameras.filter((c) => c.wardId === wardId);
  return (
    <View style={{ gap: 12 }}>
      <Text style={font("regular", 14.5, C.ink50)}>{t("Tap a room to watch its camera live.", "Kameranı canlı izləmək üçün palataya toxunun.")}</Text>
      <View style={st.grid}>
        {cams.map((c) => {
          const hot = alerts.find((a) => isActive(a) && a.cameraId === c.id);
          const names = data.beds
            .filter((b) => b.roomId === c.roomId && b.patientId)
            .map((b) => data.patients.find((p) => p.id === b.patientId)?.name)
            .filter(Boolean);
          const off = c.status === "offline";
          return (
            <Pressable
              key={c.id}
              onPress={() => router.push({ pathname: "/camera/[id]", params: { id: c.id } })}
              style={({ pressed }) => [st.tile, hot && st.tileHot, pressed && { opacity: 0.85 }]}
            >
              <View style={st.thumb}>
                {off ? (
                  <View style={st.thumbOff}>
                    <Icon name="video-off-outline" size={24} color="rgba(255,255,255,0.7)" />
                  </View>
                ) : (
                  <Image source={{ uri: media(server, c.feed) }} style={StyleSheet.absoluteFill} />
                )}
                <View style={st.rec}>
                  <Dot color={off ? "#8a94a6" : "#ff4d4f"} size={7} />
                  <Text style={font("heavy", 11, "#fff")}>{off ? t("OFF", "SÖNÜB") : t("LIVE", "CANLI")}</Text>
                </View>
                {hot ? (
                  <View style={st.hot}>
                    <KindIcon kind={hot.kind} size={14} color="#fff" />
                    <Text style={font("heavy", 12, "#fff")}>{tx(hot.summary.label)}</Text>
                  </View>
                ) : null}
              </View>
              <View style={{ padding: 12, paddingTop: 9 }}>
                <Text style={font("heavy", 15.5)}>{tx(data.rooms.find((r) => r.id === c.roomId)?.name ?? c.name)}</Text>
                <Text numberOfLines={1} style={font("regular", 12.5, C.ink50)}>
                  {names.length ? names.join(", ") : t("No patient", "Xəstə yoxdur")}
                </Text>
              </View>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  top: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 16, paddingBottom: 12, backgroundColor: C.pg },
  link: { flexDirection: "row", alignItems: "center", gap: 7, height: 32, paddingHorizontal: 12, borderRadius: 999, backgroundColor: C.card, borderWidth: 1, borderColor: C.ink07 },
  offline: { flexDirection: "row", alignItems: "center", gap: 10, marginHorizontal: 16, marginBottom: 8, padding: 12, borderRadius: 12, backgroundColor: C.redSoft },
  h: { flexDirection: "row", alignItems: "center", gap: 8 },
  calm: { alignItems: "center", gap: 10, paddingTop: 70, paddingHorizontal: 12 },
  calmBadge: { width: 96, height: 96, borderRadius: 30, backgroundColor: C.tealSoft, alignItems: "center", justifyContent: "center", marginBottom: 8 },
  ticket: { backgroundColor: C.card, borderRadius: 20, borderWidth: 1, borderColor: C.ink07, overflow: "hidden", ...shadow },
  ticketStop: { borderColor: "rgba(229,72,77,0.45)", borderWidth: 1.5 },
  kind: { width: 50, height: 50, borderRadius: 15, alignItems: "center", justifyContent: "center" },
  hist: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 14, paddingVertical: 11 },
  histIco: { width: 38, height: 38, borderRadius: 11, backgroundColor: C.tealSoft, alignItems: "center", justifyContent: "center" },
  tabbar: { position: "absolute", left: 0, right: 0, bottom: 0, flexDirection: "row", paddingTop: 8, paddingHorizontal: 12, backgroundColor: C.card, borderTopWidth: 1, borderTopColor: C.ink07 },
  tab: { flex: 1, alignItems: "center", gap: 4, paddingVertical: 4 },
  tabIco: { width: 68, height: 34, borderRadius: 17, alignItems: "center", justifyContent: "center" },
  badge: { position: "absolute", top: -3, right: 8, minWidth: 20, height: 20, paddingHorizontal: 5, borderRadius: 10, backgroundColor: C.red, borderWidth: 2, borderColor: "#fff", alignItems: "center", justifyContent: "center" },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  tile: { width: "47.8%", flexGrow: 1, backgroundColor: C.card, borderRadius: 18, borderWidth: 1, borderColor: C.ink07, overflow: "hidden", ...shadow },
  tileHot: { borderColor: C.red, borderWidth: 2 },
  thumb: { aspectRatio: 16 / 9, backgroundColor: C.camera },
  thumbOff: { ...fill, alignItems: "center", justifyContent: "center" },
  rec: { position: "absolute", top: 7, left: 7, flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6, backgroundColor: "rgba(0,0,0,0.45)" },
  hot: { position: "absolute", left: 8, bottom: 8, flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: 9, paddingVertical: 4, borderRadius: 999, backgroundColor: C.red },
});
