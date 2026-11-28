import { useState } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { isActive } from "../../api";
import { useLang } from "../../i18n";
import { C, GRAD } from "../../theme";
import { useWard } from "../../ward";
import { PatientFacts, PatientHead } from "../../components/PatientInfo";
import { Button, Card, font, Icon, IconButton, KindIcon, LiveVideo, Sheet } from "../../components/ui";
import { LinearGradient } from "expo-linear-gradient";

/**
 * One camera, live, with the patients in its room underneath. "Full screen" turns the
 * picture sideways to fill the phone; the arrows step to the next room on the ward.
 */
export default function CameraScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t, tx } = useLang();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const { data, server, alerts, openAlert } = useWard();
  const [full, setFull] = useState(false);
  const [patientId, setPatientId] = useState<string | null>(null);
  const cam = data?.cameras.find((c) => c.id === id);
  if (!data || !cam) return <View style={{ flex: 1, backgroundColor: C.camera }} />;

  const name = (c: typeof cam) => tx(data.rooms.find((r) => r.id === c.roomId)?.name ?? c.name);
  const siblings = data.cameras.filter((c) => c.wardId === cam.wardId);
  const i = siblings.findIndex((c) => c.id === cam.id);
  const prev = siblings[(i - 1 + siblings.length) % siblings.length];
  const next = siblings[(i + 1) % siblings.length];
  const beds = data.beds.filter((b) => b.roomId === cam.roomId);
  const hot = alerts.filter((a) => isActive(a) && a.cameraId === cam.id);
  const shown = data.patients.find((p) => p.id === patientId);
  const step = (to: string) => router.replace({ pathname: "/camera/[id]", params: { id: to } });

  return (
    <View style={{ flex: 1, backgroundColor: C.pg }}>
      <StatusBar style="light" />
      <View style={[st.stage, { paddingTop: insets.top + 8 }]}>
        <View style={st.bar}>
          <IconButton icon="arrow-left" label={t("Back", "Geri")} onPress={() => router.back()} onColor />
          <Text style={font("bold", 19, "#fff", { flex: 1, textAlign: "center" })}>{name(cam)}</Text>
          <IconButton icon="fullscreen" label={t("Full screen", "Tam ekran")} onPress={() => setFull(true)} onColor />
        </View>
        <LiveVideo key={cam.id} camera={cam} server={server} />
        <View style={st.step}>
          <Button variant="dark" icon="chevron-left" label={name(prev)} onPress={() => step(prev.id)} />
          <Button variant="dark" icon="chevron-right" label={name(next)} onPress={() => step(next.id)} />
        </View>
      </View>

      <ScrollView contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: insets.bottom + 24 }}>
        {hot.map((a) => (
          <Pressable key={a.id} onPress={() => openAlert(a.id)}>
            <LinearGradient colors={GRAD.stop} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={st.banner}>
              <KindIcon kind={a.kind} size={24} color="#fff" />
              <View style={{ flex: 1 }}>
                <Text style={font("heavy", 16, "#fff")}>{tx(a.summary.title)}</Text>
                {a.summary.patient ? <Text style={font("medium", 13.5, "rgba(255,255,255,0.9)")}>{a.summary.patient}</Text> : null}
              </View>
              <Icon name="chevron-right" size={24} color="#fff" />
            </LinearGradient>
          </Pressable>
        ))}
        <Text style={font("bold", 15, C.ink75)}>{t("In this room", "Bu palatada")}</Text>
        {beds.some((b) => b.patientId) ? (
          beds.map((b) => {
            const p = data.patients.find((x) => x.id === b.patientId);
            return p ? (
              <Card key={b.id} onPress={() => setPatientId(p.id)} style={{ flexDirection: "row", alignItems: "center" }}>
                <PatientHead p={p} bed={b} server={server} />
                <Icon name="chevron-right" size={24} color={C.ink25} />
              </Card>
            ) : null;
          })
        ) : (
          <Text style={font("regular", 14.5, C.ink50)}>{t("Nobody is admitted to this room.", "Bu palataya xəstə qəbul edilməyib.")}</Text>
        )}
      </ScrollView>

      <Modal visible={full} animationType="fade" onRequestClose={() => setFull(false)} statusBarTranslucent supportedOrientations={["portrait", "landscape"]}>
        <View style={st.full}>
          {/* Sideways, so a phone held upright still shows the room at its widest. */}
          <View style={{ width: height, height: width, transform: [{ rotate: "90deg" }] }}>
            <LiveVideo camera={cam} server={server} fit />
          </View>
          <View style={[st.fullClose, { bottom: insets.bottom + 16 }]}>
            <IconButton icon="fullscreen-exit" label={t("Exit full screen", "Tam ekrandan çıx")} onPress={() => setFull(false)} onColor />
          </View>
        </View>
      </Modal>

      <Sheet title={shown?.name ?? ""} visible={!!shown} onClose={() => setPatientId(null)}>
        {shown ? (
          <>
            <PatientHead p={shown} bed={beds.find((b) => b.patientId === shown.id)} server={server} />
            <PatientFacts p={shown} />
          </>
        ) : null}
      </Sheet>
    </View>
  );
}

const st = StyleSheet.create({
  stage: { backgroundColor: C.camera, paddingBottom: 14, borderBottomLeftRadius: 24, borderBottomRightRadius: 24, overflow: "hidden" },
  bar: { flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 12, paddingBottom: 10 },
  step: { flexDirection: "row", justifyContent: "space-between", gap: 10, paddingHorizontal: 12, paddingTop: 12 },
  banner: { flexDirection: "row", alignItems: "center", gap: 12, padding: 14, borderRadius: 16 },
  full: { flex: 1, backgroundColor: "#000", alignItems: "center", justifyContent: "center" },
  fullClose: { position: "absolute", right: 16 },
});
