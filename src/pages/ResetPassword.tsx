import React, { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Eye, EyeOff, KeyRound, Lock } from "lucide-react";
import AuthShell from "@/components/auth/AuthShell";
import { Btn } from "@/components/lp/primitives";
import { useAuth } from "@/contexts/AuthContext";
import { useLang } from "@/i18n";
import { SpinIcon } from "./Login";

/**
 * Setting a new password from the one-time link. The token sits in the address's fragment
 * (#token=...), which is taken out of the address bar as soon as the page reads it.
 */
export default function ResetPassword() {
  const location = useLocation();
  const navigate = useNavigate();
  const { confirmReset } = useAuth();
  const { t } = useLang();
  const [token] = useState(() => new URLSearchParams(location.hash.slice(1)).get("token") ?? "");
  const [linkError, setLinkError] = useState<string | null>(token ? null : t("This link is incomplete. Ask for a new one.", "Bu link natamamdır. Yenisini istəyin."));
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // The token opens the account: keep it out of the history and of a copied address.
  useEffect(() => {
    if (location.hash) navigate(location.pathname, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) {
      return setError(t("Use at least 8 characters, with letters and numbers.", "Hərf və rəqəmlə ən azı 8 simvol yazın."));
    }
    if (password !== confirm) return setError(t("The passwords do not match.", "Şifrələr eyni deyil."));
    setBusy(true);
    const { error: err } = await confirmReset(token, password);
    setBusy(false);
    if (!err) return navigate("/dashboard", { replace: true });
    if (err.code === "expired" || err.code === "gone") setLinkError(err.message);
    else setError(err.message);
  };

  if (linkError) {
    return (
      <AuthShell solo title={t("This link does not work", "Bu link işləmir")} subtitle={linkError} alt={{ to: "/login", quiet: t("Know it?", "Yadınızdadır?"), cta: t("Sign in", "Daxil ol") }}>
        <Btn to="/forgot-password" label={t("Get a new link", "Yeni link alın")} size="wide" />
      </AuthShell>
    );
  }

  return (
    <AuthShell solo title={t("Choose a new password", "Yeni şifrə seçin")} alt={{ to: "/login", quiet: t("Remembered it?", "Yadınıza düşdü?"), cta: t("Sign in", "Daxil ol") }}>
      <form className="auth-form" onSubmit={submit} noValidate>
        <label className="field">
          <span className="field__label">{t("New password", "Yeni şifrə")}</span>
          <span className="field__wrap">
            <KeyRound strokeWidth={1.6} />
            <input type={show ? "text" : "password"} autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder={t("At least 8 characters", "Ən azı 8 simvol")} />
            <button type="button" className="field__eye" onClick={() => setShow((v) => !v)} aria-label={show ? t("Hide password", "Şifrəni gizlət") : t("Show password", "Şifrəni göstər")}>
              {show ? <EyeOff size={17} /> : <Eye size={17} />}
            </button>
          </span>
        </label>
        <label className="field">
          <span className="field__label">{t("Repeat it", "Təkrar yazın")}</span>
          <span className="field__wrap">
            <Lock strokeWidth={1.6} />
            <input type={show ? "text" : "password"} autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
          </span>
        </label>
        {error ? (
          <div className="lp-alert lp-alert--error" role="alert">
            {error}
          </div>
        ) : null}
        <Btn type="submit" size="wide" label={busy ? t("Saving…", "Saxlanılır…") : t("Save the new password", "Yeni şifrəni saxla")} icon={busy ? SpinIcon : undefined} disabled={busy} />
      </form>
      <div className="lp-auth__switch">
        <Link to="/forgot-password">{t("Get a new link instead", "Yeni link alın")}</Link>
      </div>
    </AuthShell>
  );
}
