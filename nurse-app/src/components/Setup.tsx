import { useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { fetchWard, type WardData } from "../api";
import { useLang } from "../i18n";
import { setupNotifications } from "../notify";
import { guessServer, normalizeServer } from "../settings";
import { C, GRAD, shadow } from "../theme";
import { Avatar, Button, font, Icon, IconButton, Logo } from "./ui";

type Done = { server: string; wardId: string; nurse: string };

/**
 * First start, one question per screen with big buttons: the ward server (filled in with
 * the computer Expo is running on), the ward, the nurse, then permission to ring.
 */
export default function Setup({ initialServer, onDone }: { initialServer: string; onDone: (d: Done) => void }) {
  const { t, tx, lang, setLang } = useLang();
  const insets = useSafeAreaInsets();
  const [address, setAddress] = useState(initialServer || guessServer());
  const [server, setServer] = useState("");
  const [data, setData] = useState<WardData | null>(null);
  const [wardId, setWardId] = useState("");
  const [nurse, setNurse] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function connect() {
    const to = normalizeServer(address);
    if (!to) return;
    setBusy(true);
    setError("");
    try {
      setData(await fetchWard(to));
      setServer(to);
    } catch {
      setError(
        t(
          "Could not reach the ward server. Check that the phone is online and the address is right.",
          "Şöbə serverinə qoşulmaq olmadı. Telefonun internetə qoşulduğunu və ünvanın düzgün olduğunu yoxlayın.",
        ),
      );
    } finally {
      setBusy(false);
    }
  }

  async function finish() {
    setBusy(true);
    await setupNotifications();
    setBusy(false);
    onDone({ server, wardId, nurse });
  }

  const ward = data?.wards.find((w) => w.id === wardId);
  const step = !data ? "server" : !ward ? "ward" : !nurse ? "nurse" : "ready";
  const back = step === "ward" ? () => setData(null) : step === "nurse" ? () => setWardId("") : step === "ready" ? () => setNurse("") : null;

  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.pg }} contentContainerStyle={[st.wrap, { paddingTop: insets.top + 14, paddingBottom: insets.bottom + 24 }]} keyboardShouldPersistTaps="handled">
      <View style={st.top}>
        {back ? <IconButton icon="arrow-left" label={t("Back", "Geri")} onPress={back} /> : <Logo />}
        <View style={st.lang}>
          {(["az", "en"] as const).map((l) => (
            <Pressable key={l} onPress={() => setLang(l)} style={[st.langBtn, lang === l && { backgroundColor: C.blue }]}>
              <Text style={font("heavy", 13.5, lang === l ? "#fff" : C.ink50)}>{l.toUpperCase()}</Text>
            </Pressable>
          ))}
        </View>
      </View>

      {step === "server" && (
        <View style={{ gap: 18 }}>
          <Hero icon="bell-ring" title={t("Fall alerts on your phone", "Yıxılma xəbərdarlıqları telefonunuzda")}>
            {t(
              "When a patient on your ward falls, this phone rings with the room, the patient and the camera.",
              "Şöbənizdə xəstə yıxılanda bu telefon palata, xəstə və kamera ilə birlikdə zəng çalacaq.",
            )}
          </Hero>
          <View style={[st.card, { gap: 14 }]}>
            <Text style={font("bold", 14.5)}>{t("Ward server address", "Şöbə serverinin ünvanı")}</Text>
            <TextInput
              value={address}
              onChangeText={setAddress}
              placeholder="http://192.168.1.20:8080"
              placeholderTextColor={C.ink25}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="url"
              onSubmitEditing={() => void connect()}
              style={st.input}
            />
            <Text style={font("regular", 13.5, C.ink50, { lineHeight: 19 })}>
              {t("The hospital's ward server. Change it only if IT gives you another address.", "Xəstəxananın şöbə serveri. Yalnız İT başqa ünvan versə dəyişin.")}
            </Text>
            {error ? <Text style={st.error}>{error}</Text> : null}
            <Button big label={t("Connect", "Qoşul")} icon="wifi" busy={busy} disabled={!address.trim()} onPress={() => void connect()} />
          </View>
        </View>
      )}

      {step === "ward" && data && (
        <View style={{ gap: 12 }}>
          <Text style={st.q}>{t("Which ward do you work on?", "Hansı şöbədə işləyirsiniz?")}</Text>
          {data.wards.map((w) => (
            <Choice key={w.id} onPress={() => setWardId(w.id)}>
              <LinearGradient colors={GRAD.blue} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={st.badge}>
                <Text style={font("heavy", 16, "#fff")}>{w.id.toUpperCase()}</Text>
              </LinearGradient>
              <View style={{ flex: 1 }}>
                <Text style={font("heavy", 17.5)}>{tx(w.name)}</Text>
                <Text style={font("regular", 14, C.ink60)}>
                  {tx(w.specialty)} · {t(`Floor ${w.floor}`, `Mərtəbə ${w.floor}`)}
                </Text>
              </View>
            </Choice>
          ))}
        </View>
      )}

      {step === "nurse" && ward && (
        <View style={{ gap: 12 }}>
          <Text style={st.q}>{t("Who are you?", "Siz kimsiniz?")}</Text>
          <Text style={font("semi", 15, C.ink60, { marginTop: -6 })}>
            {tx(ward.name)} · {tx(ward.specialty)}
          </Text>
          {ward.nurses.map((n) => (
            <Choice key={n} onPress={() => setNurse(n)}>
              <Avatar name={n} server={server} size={48} />
              <View style={{ flex: 1 }}>
                <Text style={font("heavy", 17.5)}>{n}</Text>
                <Text style={font("regular", 14, C.ink60)}>{n === ward.charge ? t("Charge nurse", "Baş tibb bacısı") : t("Nurse", "Tibb bacısı")}</Text>
              </View>
            </Choice>
          ))}
        </View>
      )}

      {step === "ready" && ward && (
        <View style={{ gap: 18 }}>
          <Hero icon="bell-ring" stop title={t(`Ready, ${nurse.split(" ")[0]}`, `Hazırdır, ${nurse.split(" ")[0]}`)}>
            {t(
              `This phone will ring when a patient on ${tx(ward.name)} falls. Allow notifications when asked.`,
              `${ward.id.toUpperCase()} şöbəsində xəstə yıxılanda bu telefon zəng çalacaq. Soruşulanda bildirişlərə icazə verin.`,
            )}
          </Hero>
          <Button big label={t("Start", "Başla")} icon="bell-ring" busy={busy} onPress={() => void finish()} />
        </View>
      )}
    </ScrollView>
  );
}

function Hero({ icon, title, stop, children }: { icon: "bell-ring"; title: string; stop?: boolean; children: string }) {
  return (
    <View style={{ alignItems: "center", paddingTop: 24, paddingHorizontal: 6 }}>
      <LinearGradient colors={stop ? GRAD.stop : GRAD.blue} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={st.heroBadge}>
        <Icon name={icon} size={34} color="#fff" />
      </LinearGradient>
      <Text style={font("heavy", 28, C.ink, { textAlign: "center", letterSpacing: -0.9, lineHeight: 33, marginTop: 20, marginBottom: 10 })}>{title}</Text>
      <Text style={font("regular", 16, C.ink60, { textAlign: "center", lineHeight: 24 })}>{children}</Text>
    </View>
  );
}

function Choice({ onPress, children }: { onPress: () => void; children: React.ReactNode }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [st.choice, pressed && { backgroundColor: C.sky3, borderColor: C.sky }]}>
      {children}
      <Icon name="chevron-right" size={24} color={C.ink25} />
    </Pressable>
  );
}

const st = StyleSheet.create({
  wrap: { gap: 22, paddingHorizontal: 20 },
  top: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", minHeight: 46 },
  lang: { flexDirection: "row", padding: 4, gap: 2, borderRadius: 13, backgroundColor: C.card, borderWidth: 1, borderColor: C.ink07 },
  langBtn: { height: 36, paddingHorizontal: 13, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  card: { backgroundColor: C.card, borderRadius: 20, borderWidth: 1, borderColor: C.ink07, padding: 16, ...shadow },
  input: { height: 58, paddingHorizontal: 16, borderRadius: 14, borderWidth: 1.5, borderColor: C.ink12, backgroundColor: C.sky3, fontFamily: "PlusJakartaSans_700Bold", fontSize: 18, color: C.ink },
  error: { padding: 12, borderRadius: 12, backgroundColor: C.redSoft, color: C.redText, fontFamily: "PlusJakartaSans_600SemiBold", fontSize: 14.5, lineHeight: 20 },
  q: { fontFamily: "PlusJakartaSans_800ExtraBold", fontSize: 28, color: C.ink, letterSpacing: -0.9, lineHeight: 33, marginTop: 6 },
  choice: { flexDirection: "row", alignItems: "center", gap: 14, minHeight: 76, paddingHorizontal: 16, paddingVertical: 14, backgroundColor: C.card, borderRadius: 18, borderWidth: 1, borderColor: C.ink07, ...shadow },
  badge: { width: 50, height: 50, borderRadius: 15, alignItems: "center", justifyContent: "center" },
  heroBadge: { width: 80, height: 80, borderRadius: 26, alignItems: "center", justifyContent: "center" },
});
