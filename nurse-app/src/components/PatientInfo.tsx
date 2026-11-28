import { StyleSheet, Text, View } from "react-native";
import type { Bed, Patient } from "../api";
import { useLang } from "../i18n";
import { C } from "../theme";
import { Avatar, font, Icon, RiskPill, type IconName } from "./ui";

/** Who the patient is: photo, name, age, bed and fall risk. */
export function PatientHead({ p, bed, server }: { p: Patient; bed?: Bed; server: string }) {
  const { t, tx } = useLang();
  const sex = p.sex === "F" ? t("woman", "qadın") : p.sex === "M" ? t("man", "kişi") : "";
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 14, flex: 1 }}>
      <Avatar name={p.name} photo={p.photo} server={server} size={64} />
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={font("heavy", 20, C.ink, { letterSpacing: -0.5 })}>{p.name}</Text>
        <Text style={font("medium", 14.5, C.ink60, { marginBottom: 6 })}>
          {t(`${p.age} years`, `${p.age} yaş`)}
          {sex ? ` · ${sex}` : ""}
          {bed ? ` · ${tx(bed.label)}` : ""}
        </Text>
        <RiskPill risk={p.risk} morse={p.morse} />
      </View>
    </View>
  );
}

function Fact({ icon, label, value, warn }: { icon: IconName; label: string; value: string; warn?: boolean }) {
  return (
    <View style={st.fact}>
      <View style={[st.ico, warn && { backgroundColor: C.redSoft }]}>
        <Icon name={icon} size={18} color={warn ? C.red2 : C.blue} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={font("bold", 12.5, C.ink50)}>{label}</Text>
        <Text style={font(warn ? "bold" : "medium", 15.5, warn ? C.redText : C.ink, { lineHeight: 21 })}>{value}</Text>
      </View>
    </View>
  );
}

/** What a nurse needs before walking in: how the patient moves, what is attached, allergies, medicines and notes. */
export function PatientFacts({ p }: { p: Patient }) {
  const { t, tx } = useLang();
  return (
    <View style={st.facts}>
      <Fact icon="account-outline" label={t("Why they are here", "Qəbul səbəbi")} value={tx(p.reason)} />
      {p.walking ? <Fact icon="walk" label={t("Walking order", "Yerimə göstərişi")} value={tx(p.walking)} /> : null}
      <Fact icon="human-cane" label={t("Mobility", "Hərəkət")} value={tx(p.mobility)} />
      {p.cognition ? <Fact icon="brain" label={t("Awareness", "Şüur")} value={tx(p.cognition)} /> : null}
      {p.lines.length ? <Fact icon="iv-bag" label={t("Lines and tubes", "Kateter və borular")} value={p.lines.map((l) => tx(l)).join(" · ")} /> : null}
      {p.allergies ? <Fact icon="alert" label={t("Allergies", "Allergiyalar")} value={tx(p.allergies)} warn /> : null}
      {p.drugs ? <Fact icon="pill" label={t("Medicines", "Dərmanlar")} value={tx(p.drugs)} /> : null}
      {p.procedure ? <Fact icon="content-cut" label={t("Operation", "Əməliyyat")} value={tx(p.procedure)} /> : null}
      {p.head ? (
        <Fact icon="alert" label={t("Head and spine", "Baş və onurğa")} value={tx(p.head.label) + (p.head.notes ? `: ${tx(p.head.notes)}` : "")} warn />
      ) : null}
      {p.notes.map((n, i) => (
        <Fact key={i} icon="note-text-outline" label={t("Note", "Qeyd")} value={tx(n)} />
      ))}
      <Fact icon="account" label={t("Patient's nurse", "Xəstənin tibb bacısı")} value={p.nurse} />
    </View>
  );
}

const st = StyleSheet.create({
  facts: { marginTop: 14, borderTopWidth: 1, borderTopColor: C.ink07 },
  fact: { flexDirection: "row", gap: 12, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: C.ink07 },
  ico: { width: 36, height: 36, borderRadius: 11, backgroundColor: C.sky3, alignItems: "center", justifyContent: "center" },
});
