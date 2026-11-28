import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { stopwatch, useNow, type Link } from "../api";
import { useLang } from "../i18n";
import { C, GRAD } from "../theme";
import { useWard } from "../ward";
import { Avatar, Button, Dot, font, Icon, KindIcon, RiskPill, Sheet } from "./ui";

/**
 * A new fall, over everything else, until the nurse answers: what, where and who in the
 * biggest type the screen allows, and two buttons. If someone else answers first it says
 * so and stops buzzing.
 */
export function Takeover() {
  const { takeover: a, data, server, me, offset, busy, go, openAlert, dismissTakeover } = useWard();
  const { t, tx } = useLang();
  const insets = useSafeAreaInsets();
  const now = useNow(1000) + offset;
  if (!a) return null;
  const p = data?.patients.find((x) => x.id === a.patientId);
  const taken = a.status !== "open";
  return (
    <Modal visible animationType="fade" onRequestClose={dismissTakeover} statusBarTranslucent>
      <LinearGradient
        colors={taken ? GRAD.blue : ["#f0575c", "#d63b40", "#9b1c13"]}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
        style={[st.take, { paddingTop: insets.top + 14, paddingBottom: insets.bottom + 22 }]}
      >
        <View style={st.row}>
          <View style={st.kind}>
            <KindIcon kind={a.kind} size={18} color="#fff" />
            <Text style={font("bold", 14, "#fff")}>
              {tx(a.summary.label)} · {tx(a.summary.ward)}
            </Text>
          </View>
          <Text style={font("heavy", 22, "#fff", { fontVariant: ["tabular-nums"] })}>{stopwatch(a.at, now)}</Text>
        </View>

        <View style={st.body}>
          <View style={st.ring}>
            <KindIcon kind={a.kind} size={58} color="#fff" />
          </View>
          <Text style={font("heavy", 30, "#fff", { textAlign: "center", letterSpacing: -1, marginTop: 18 })}>{tx(a.summary.title)}</Text>
          <Text style={font("heavy", 58, "#fff", { letterSpacing: -2.5, lineHeight: 64 })}>{tx(a.summary.room)}</Text>
          {a.summary.bed ? <Text style={font("bold", 19, "rgba(255,255,255,0.92)")}>{tx(a.summary.bed)}</Text> : null}
          {p ? (
            <View style={st.who}>
              <Avatar name={p.name} photo={p.photo} server={server} size={52} />
              <View style={{ gap: 4 }}>
                <Text style={font("heavy", 17, "#fff")}>
                  {p.name}, {t(`${p.age} years`, `${p.age} yaş`)}
                </Text>
                <RiskPill risk={p.risk} onColor />
              </View>
            </View>
          ) : null}
        </View>

        <View style={{ gap: 12 }}>
          {taken ? (
            <>
              <Text style={font("heavy", 20, "#fff", { textAlign: "center", marginBottom: 4 })}>
                {a.ackBy === me ? t("You are on your way.", "Siz yoldasınız.") : t(`${a.ackBy} is on the way.`, `${a.ackBy} yoldadır.`)}
              </Text>
              <Button big variant="white" label={t("See the details", "Ətraflı bax")} onPress={() => openAlert(a.id)} />
              <Button big variant="clear" label={t("OK", "Oldu")} onPress={dismissTakeover} />
            </>
          ) : (
            <>
              <Button big variant="white" icon="walk" label={t("On my way", "Yoldayam")} busy={busy} onPress={() => void go(a)} style={{ height: 66 }} />
              <Button big variant="clear" label={t("See the room and patient first", "Əvvəlcə palataya və xəstəyə bax")} onPress={() => openAlert(a.id)} />
            </>
          )}
        </View>
      </LinearGradient>
    </Modal>
  );
}

export function Toast() {
  const { toast } = useWard();
  const insets = useSafeAreaInsets();
  if (!toast) return null;
  return (
    <View pointerEvents="none" style={[st.toast, { bottom: insets.bottom + 100 }]}>
      <Text style={font("semi", 15, "#fff", { textAlign: "center" })}>{toast}</Text>
    </View>
  );
}

export const linkColor = (l: Link) => (l === "live" ? C.teal : l === "connecting" ? C.amber : C.red);

/** Who this phone belongs to, the language and the connection. */
export function SettingsSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { me, server, link, data, wardId, signOut } = useWard();
  const { t, tx, lang, setLang } = useLang();
  const ward = data?.wards.find((w) => w.id === wardId);
  return (
    <Sheet title={t("Settings", "Parametrlər")} visible={visible} onClose={onClose}>
      <Row icon="account" label={t("This phone belongs to", "Bu telefon kimindir")} value={`${me} · ${ward ? tx(ward.name) : wardId.toUpperCase()}`} />
      <View style={st.setRow}>
        <View style={st.setIco}>
          <Icon name="web" size={18} color={C.blue} />
        </View>
        <View style={{ flex: 1, gap: 6 }}>
          <Text style={font("bold", 12.5, C.ink50)}>{t("Language", "Dil")}</Text>
          <View style={{ flexDirection: "row", gap: 8 }}>
            {(["az", "en"] as const).map((l) => (
              <Pressable key={l} onPress={() => setLang(l)} style={[st.langBtn, lang === l && { backgroundColor: C.blue }]}>
                <Text style={font("bold", 14, lang === l ? "#fff" : C.ink60)}>{l === "az" ? "Azərbaycanca" : "English"}</Text>
              </Pressable>
            ))}
          </View>
        </View>
      </View>
      <View style={st.setRow}>
        <View style={st.setIco}>
          <Icon name="server" size={18} color={C.blue} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={font("bold", 12.5, C.ink50)}>{t("Ward server", "Şöbə serveri")}</Text>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <Dot color={linkColor(link)} />
            <Text style={font("medium", 15.5)}>
              {server} · {link === "live" ? t("connected", "qoşulub") : link === "connecting" ? t("connecting…", "qoşulur…") : t("not reachable", "əlçatan deyil")}
            </Text>
          </View>
        </View>
      </View>
      <Row
        icon="information-outline"
        label={t("While testing in Expo Go", "Expo Go ilə sınaqda")}
        value={t(
          "The phone rings while the app is open or was just in use. A locked phone that has not opened the app for a while needs the installed app with push notifications.",
          "Tətbiq açıq olanda və ya yenicə istifadə olunanda telefon zəng çalır. Uzun müddət açılmayan kilidli telefon üçün push bildirişli quraşdırılmış tətbiq lazımdır.",
        )}
      />
      <Button big variant="ghost" icon="logout" label={t("Not you? Change nurse or ward", "Siz deyilsiniz? Tibb bacısını və ya şöbəni dəyişin")} onPress={signOut} style={{ marginTop: 8 }} />
    </Sheet>
  );
}

function Row({ icon, label, value }: { icon: "account" | "information-outline"; label: string; value: string }) {
  return (
    <View style={st.setRow}>
      <View style={st.setIco}>
        <Icon name={icon} size={18} color={C.blue} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={font("bold", 12.5, C.ink50)}>{label}</Text>
        <Text style={font("medium", 15.5, C.ink, { lineHeight: 21 })}>{value}</Text>
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  take: { flex: 1, paddingHorizontal: 20 },
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  kind: { flexDirection: "row", alignItems: "center", gap: 7, height: 34, paddingHorizontal: 13, borderRadius: 999, backgroundColor: "rgba(255,255,255,0.18)" },
  body: { flex: 1, alignItems: "center", justifyContent: "center", gap: 6 },
  ring: { width: 124, height: 124, borderRadius: 62, backgroundColor: "rgba(255,255,255,0.18)", borderWidth: 3, borderColor: "rgba(255,255,255,0.55)", alignItems: "center", justifyContent: "center" },
  who: { flexDirection: "row", alignItems: "center", gap: 12, marginTop: 18, paddingVertical: 8, paddingLeft: 8, paddingRight: 18, borderRadius: 999, backgroundColor: "rgba(255,255,255,0.15)" },
  toast: { position: "absolute", left: 16, right: 16, alignItems: "center", padding: 13, borderRadius: 14, backgroundColor: C.ink },
  setRow: { flexDirection: "row", gap: 12, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: C.ink07 },
  setIco: { width: 36, height: 36, borderRadius: 11, backgroundColor: C.sky3, alignItems: "center", justifyContent: "center" },
  langBtn: { paddingHorizontal: 14, height: 38, borderRadius: 10, backgroundColor: C.pg, alignItems: "center", justifyContent: "center" },
});
