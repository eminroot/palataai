import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { LinearGradient } from "expo-linear-gradient";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { clock, stopwatch, useNow } from "../../api";
import { useLang } from "../../i18n";
import { C, GRAD } from "../../theme";
import { useWard } from "../../ward";
import { PatientFacts, PatientHead } from "../../components/PatientInfo";
import { Button, Card, font, Icon, IconButton, KindIcon, LiveVideo, Sheet, StatusChip, toneOf } from "../../components/ui";

/**
 * One alert on one screen: what happened and where, the room's live camera, who is going,
 * and the patient's care plan. The button at the bottom is always the next thing to do:
 * "On my way", then "Done" with what was found.
 */
export default function AlertScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t, tx } = useLang();
  const insets = useSafeAreaInsets();
  const { alerts, data, server, me, offset, busy, go, close } = useWard();
  const now = useNow(1000) + offset;
  const [closing, setClosing] = useState(false);
  const a = alerts.find((x) => x.id === id);
  if (!a) return <View style={{ flex: 1, backgroundColor: C.pg }} />;

  const camera = data?.cameras.find((c) => c.id === a.cameraId);
  const ward = data?.wards.find((w) => w.id === a.wardId);
  const room = data?.rooms.find((r) => r.id === a.roomId);
  const patient = data?.patients.find((p) => p.id === a.patientId);
  const bed = data?.beds.find((b) => b.id === a.bedId);
  const others = (data?.beds ?? [])
    .filter((b) => b.roomId === a.roomId && b.patientId && b.patientId !== a.patientId)
    .map((b) => data?.patients.find((p) => p.id === b.patientId))
    .filter((p) => !!p);
  const tone = toneOf(a);
  const active = a.status === "open" || a.status === "acknowledged";
  const mine = a.status === "acknowledged" && a.ackBy === me;
  const outcomes = data?.outcomes[a.kind] ?? [];
  const falseAlarm = a.kind === "fall" ? { en: "False alarm: nobody had fallen", az: "Yanlış siqnal: heç kim yıxılmayıb" } : { en: "False alarm", az: "Yanlış siqnal" };

  return (
    <View style={{ flex: 1, backgroundColor: C.pg }}>
      <StatusBar style="light" />
      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + (active ? 110 : 30) }}>
        <LinearGradient
          colors={tone === "stop" ? GRAD.stop : tone === "warn" ? GRAD.warn : tone === "done" ? GRAD.done : GRAD.blue}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[st.band, { paddingTop: insets.top + 10 }]}
        >
          <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
            <IconButton icon="arrow-left" label={t("Back", "Geri")} onPress={() => router.back()} onColor />
            <View style={st.kind}>
              <KindIcon kind={a.kind} size={16} color="#fff" />
              <Text style={font("bold", 14, "#fff")}>{tx(a.summary.label)}</Text>
            </View>
            <Text style={font("heavy", 24, "#fff", { marginLeft: "auto", fontVariant: ["tabular-nums"] })}>{active ? stopwatch(a.at, now) : clock(a.at)}</Text>
          </View>
          <Text style={font("heavy", 30, "#fff", { letterSpacing: -1, lineHeight: 34, marginTop: 18, marginBottom: 8 })}>{tx(a.summary.title)}</Text>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
            <Icon name="map-marker" size={19} color="#fff" />
            <Text style={font("heavy", 19, "#fff")}>{tx(a.summary.room)}</Text>
            {a.summary.bed ? <Text style={font("medium", 16, "#fff")}>· {tx(a.summary.bed)}</Text> : null}
          </View>
          <Text style={font("semi", 14.5, "rgba(255,255,255,0.85)", { marginTop: 4, marginLeft: 25 })}>
            {tx(a.summary.ward)}
            {ward ? ` · ${t(`Floor ${ward.floor}`, `Mərtəbə ${ward.floor}`)}` : ""}
          </Text>
        </LinearGradient>

        <View style={{ padding: 16, gap: 16 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
            <StatusChip a={a} me={me} />
            {a.ackAt && a.status === "acknowledged" ? (
              <Text style={font("semi", 13, C.ink50)}>{t(`answered in ${stopwatch(a.at, a.ackAt)}`, `${stopwatch(a.at, a.ackAt)} ərzində cavab verildi`)}</Text>
            ) : null}
            {a.simulated ? <Text style={st.tag}>{t("DRILL", "TƏLİM")}</Text> : null}
          </View>

          {camera ? (
            <Pressable onPress={() => router.push({ pathname: "/camera/[id]", params: { id: camera.id } })} style={st.cam} accessibilityLabel={t("Open the live camera", "Canlı kameranı aç")}>
              <LiveVideo camera={camera} server={server}>
                <View style={st.camOpen}>
                  <Icon name="fullscreen" size={17} color="#fff" />
                  <Text style={font("bold", 14, "#fff")}>{t("Live camera", "Canlı kamera")}</Text>
                </View>
              </LiveVideo>
            </Pressable>
          ) : null}

          {!active && a.outcome ? (
            <Card style={{ backgroundColor: a.status === "false" ? C.card : C.tealSoft, borderColor: "transparent" }}>
              <Text style={font("bold", 13, a.status === "false" ? C.ink50 : C.tealText)}>
                {a.status === "false" ? t("Marked as a false alarm", "Yanlış siqnal kimi qeyd olundu") : t("What was found", "Nə tapıldı")}
              </Text>
              <Text style={font("semi", 16, C.ink, { marginTop: 4, lineHeight: 22 })}>{tx(a.outcome)}</Text>
              {a.ackBy ? <Text style={font("medium", 13.5, C.ink50, { marginTop: 4 })}>{a.ackBy}</Text> : null}
            </Card>
          ) : null}

          {patient ? (
            <Card>
              <PatientHead p={patient} bed={bed} server={server} />
              <PatientFacts p={patient} />
            </Card>
          ) : (
            <Card>
              <Text style={font("semi", 15, C.ink75, { lineHeight: 21 })}>
                {t("The camera could not tell which patient this is. Check every bed in the room.", "Kamera bunun hansı xəstə olduğunu müəyyən edə bilmədi. Palatadakı bütün çarpayılara baxın.")}
              </Text>
            </Card>
          )}

          {others.length ? (
            <Card style={{ backgroundColor: "rgba(255,255,255,0.65)" }}>
              <Text style={font("bold", 15, C.ink, { marginBottom: 8 })}>
                {t(`Also in ${room ? tx(room.name) : "the room"}`, `${room ? tx(room.name) : "Palatada"}: digər xəstələr`)}
              </Text>
              {others.map((p) => (
                <Text key={p!.id} style={font("regular", 15, C.ink75, { lineHeight: 22 })}>
                  • <Text style={font("bold", 15)}>{p!.name}</Text>, {t(`${p!.age} years`, `${p!.age} yaş`)} · {tx(p!.reason)}
                </Text>
              ))}
            </Card>
          ) : null}
        </View>
      </ScrollView>

      {active ? (
        <View style={[st.action, { paddingBottom: insets.bottom + 14 }]}>
          {a.status === "open" ? (
            <Button big icon="walk" label={t("On my way", "Yoldayam")} busy={busy} onPress={() => void go(a)} />
          ) : (
            <Button
              big
              variant={mine ? "primary" : "ghost"}
              icon="check"
              label={mine ? t("Done: say what you found", "Bitdi: nə tapdığınızı qeyd edin") : t("Close this alert", "Siqnalı bağla")}
              busy={busy}
              onPress={() => setClosing(true)}
            />
          )}
        </View>
      ) : null}

      <Sheet title={t("What did you find?", "Nə tapdınız?")} visible={closing} onClose={() => setClosing(false)}>
        {outcomes.map((o) => (
          <Choice
            key={o.en}
            label={tx(o)}
            onPress={() => {
              setClosing(false);
              void close(a, o, false);
            }}
          />
        ))}
        <Choice
          muted
          label={tx(falseAlarm)}
          onPress={() => {
            setClosing(false);
            void close(a, falseAlarm, true);
          }}
        />
      </Sheet>
    </View>
  );
}

function Choice({ label, muted, onPress }: { label: string; muted?: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [st.choice, muted && { backgroundColor: C.pg }, pressed && { backgroundColor: C.sky3, borderColor: C.sky }]}>
      <Text style={font("semi", 16, muted ? C.ink75 : C.ink, { lineHeight: 22 })}>{label}</Text>
    </Pressable>
  );
}

const st = StyleSheet.create({
  band: { paddingHorizontal: 16, paddingBottom: 24, borderBottomLeftRadius: 28, borderBottomRightRadius: 28 },
  kind: { flexDirection: "row", alignItems: "center", gap: 6, height: 32, paddingHorizontal: 12, borderRadius: 999, backgroundColor: "rgba(255,255,255,0.18)" },
  tag: { paddingHorizontal: 9, paddingVertical: 3, borderRadius: 6, backgroundColor: C.ink07, color: C.ink60, fontFamily: "PlusJakartaSans_700Bold", fontSize: 12, letterSpacing: 0.4 },
  cam: { borderRadius: 20, overflow: "hidden" },
  camOpen: { position: "absolute", right: 10, bottom: 10, flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999, backgroundColor: "rgba(15,31,61,0.72)" },
  action: { position: "absolute", left: 0, right: 0, bottom: 0, paddingHorizontal: 16, paddingTop: 14, backgroundColor: "rgba(237,243,253,0.96)" },
  choice: { minHeight: 60, justifyContent: "center", paddingHorizontal: 16, paddingVertical: 14, borderRadius: 16, borderWidth: 1, borderColor: C.ink07, backgroundColor: C.card },
});
