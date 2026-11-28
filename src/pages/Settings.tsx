import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ClipboardList, FlaskConical, KeyRound, Languages, LogOut, User, UserCog } from "lucide-react";
import { useAuth, type AccountType } from "@/contexts/AuthContext";
import { useWard } from "@/contexts/WardContext";
import { Page, PageHead, Panel, Rise, Seg } from "@/components/console/kit";
import { WARDS } from "@/data/ward";
import { dayAndTime } from "@/hooks/useNow";
import { useLang, type Lang } from "@/i18n";

export default function Settings() {
  const navigate = useNavigate();
  const { user, accountType, setAccountType, updateName, changePassword, signOut } = useAuth();
  const { simulation, setSimulation, wardId, setWardId, audit } = useWard();
  const { t, tx, lang, setLang } = useLang();
  const [name, setName] = useState(user?.displayName ?? "");
  const [pw, setPw] = useState({ current: "", next: "", again: "" });
  const [note, setNote] = useState<{ key: string; tone: "ok" | "error"; text: string } | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const first = user?.displayName?.split(/\s+/)[0];
  const mine = audit.filter((a) => first && a.who.startsWith(first)).slice(0, 6);

  const saveName = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy("name");
    const { error } = await updateName(name);
    setBusy(null);
    setNote(error ? { key: "name", tone: "error", text: error.message } : { key: "name", tone: "ok", text: t("Saved.", "Saxlanıldı.") });
  };

  const savePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pw.next.length < 8) return setNote({ key: "password", tone: "error", text: t("Use at least 8 characters.", "Ən azı 8 simvol yazın.") });
    if (pw.next !== pw.again) return setNote({ key: "password", tone: "error", text: t("The new passwords do not match.", "Yeni şifrələr eyni deyil.") });
    setBusy("password");
    const { error } = await changePassword(pw.current, pw.next);
    setBusy(null);
    if (error) return setNote({ key: "password", tone: "error", text: error.message });
    setPw({ current: "", next: "", again: "" });
    setNote({ key: "password", tone: "ok", text: t("Password changed.", "Şifrə dəyişdirildi.") });
  };

  const say = (key: string) =>
    note?.key === key ? (
      <p className={`v-note v-note--${note.tone}`} role="status">
        {note.text}
      </p>
    ) : null;

  return (
    <Page>
      <PageHead title={t("Settings", "Parametrlər")} />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Rise>
          <Panel title={t("Profile", "Profil")} icon={User}>
            <form className="v-form" onSubmit={saveName}>
              <label className="v-field">
                <span>{t("Name", "Ad")}</span>
                <input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
              </label>
              <label className="v-field">
                <span>{t("Email", "E-poçt")}</span>
                <input value={user?.email ?? ""} readOnly aria-readonly="true" />
              </label>
              <div className="v-form__acts">
                <button className="btn btn--primary" disabled={busy === "name" || name === (user?.displayName ?? "")}>
                  {busy === "name" ? t("Saving…", "Saxlanılır…") : t("Save", "Saxla")}
                </button>
                {say("name")}
              </div>
            </form>
          </Panel>
        </Rise>

        <Rise delay={0.04}>
          <Panel title={t("Password", "Şifrə")} icon={KeyRound}>
            <form className="v-form" onSubmit={savePassword}>
              <label className="v-field">
                <span>{t("Current password", "Hazırkı şifrə")}</span>
                <input type="password" autoComplete="current-password" value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} />
              </label>
              <label className="v-field">
                <span>{t("New password", "Yeni şifrə")}</span>
                <input type="password" autoComplete="new-password" value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} />
              </label>
              <label className="v-field">
                <span>{t("Repeat the new password", "Yeni şifrəni təkrarlayın")}</span>
                <input type="password" autoComplete="new-password" value={pw.again} onChange={(e) => setPw({ ...pw, again: e.target.value })} />
              </label>
              <div className="v-form__acts">
                <button className="btn btn--primary" disabled={busy === "password" || !pw.current || !pw.next}>
                  {busy === "password" ? t("Saving…", "Saxlanılır…") : t("Change password", "Şifrəni dəyiş")}
                </button>
                {say("password")}
              </div>
            </form>
          </Panel>
        </Rise>

        <Rise delay={0.06}>
          <Panel title={t("Role and ward", "Rol və şöbə")} icon={UserCog}>
            <div className="v-form">
              <Seg<AccountType>
                id="account-type"
                value={accountType ?? "nurse"}
                onChange={(v) => v !== accountType && setAccountType(v)}
                options={[
                  { value: "nurse", label: t("Nurse", "Tibb bacısı") },
                  { value: "admin", label: t("Administrator", "Administrator") },
                ]}
              />
              <label className="v-field">
                <span>{t("Ward", "Şöbə")}</span>
                <select value={wardId} onChange={(e) => setWardId(e.target.value)}>
                  {WARDS.map((w) => (
                    <option key={w.id} value={w.id}>
                      {tx(w.name)} · {tx(w.specialty)}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </Panel>
        </Rise>

        <Rise delay={0.08}>
          <Panel title={t("Language and demo", "Dil və demo")} icon={Languages}>
            <div className="v-form">
              <Seg<Lang>
                id="lang"
                value={lang}
                onChange={setLang}
                options={[
                  { value: "az", label: "Azərbaycanca" },
                  { value: "en", label: "English" },
                ]}
              />
              <div className="v-form__acts">
                <FlaskConical size={16} />
                <Seg<"on" | "off">
                  id="simulation"
                  value={simulation ? "on" : "off"}
                  onChange={(v) => setSimulation(v === "on")}
                  options={[
                    { value: "on", label: t("Simulated alerts on", "Simulyasiya açıq") },
                    { value: "off", label: t("Off", "Bağlı") },
                  ]}
                />
              </div>
            </div>
          </Panel>
        </Rise>
      </div>

      <Rise delay={0.1}>
        <Panel title={t("Your activity", "Fəaliyyətiniz")} icon={ClipboardList}>
          {mine.length ? (
            <ul className="vg-audit">
              {mine.map((a, i) => (
                <li key={a.at + a.what.en + i}>
                  <time>{dayAndTime(a.at)}</time>
                  <span>{tx(a.what)}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="v-prose v-prose--quiet">{t("Nothing yet.", "Hələ heç nə yoxdur.")}</p>
          )}
        </Panel>
      </Rise>

      <Rise delay={0.12}>
        <Panel>
          <div className="v-form__acts">
            <button
              className="btn btn--ghost"
              onClick={async () => {
                await signOut();
                navigate("/login", { replace: true });
              }}
            >
              <LogOut />
              {t("Sign out", "Çıxış")}
            </button>
          </div>
        </Panel>
      </Rise>
    </Page>
  );
}
