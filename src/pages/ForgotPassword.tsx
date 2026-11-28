import React, { useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { KeyRound, Mail } from "lucide-react";
import AuthShell from "@/components/auth/AuthShell";
import { Btn } from "@/components/lp/primitives";
import { useAuth } from "@/contexts/AuthContext";
import { useLang } from "@/i18n";
import { SpinIcon } from "./Login";

/**
 * Asking for a link to set a new password. A hospital deployment emails it; this build has
 * no mail server, so the link is shown on the page for an account that exists here.
 */
export default function ForgotPassword() {
  const { sendPasswordReset } = useAuth();
  const { t } = useLang();
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [link, setLink] = useState<string | undefined>();
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return setError(t("Enter a valid email address", "Düzgün e-poçt ünvanı yazın"));
    setBusy(true);
    const res = await sendPasswordReset(email.trim());
    setBusy(false);
    if (res.error) return setError(res.error.message);
    setLink(res.link);
    setSent(true);
  };

  return (
    <AuthShell
      solo
      title={sent ? t("Your reset link", "Bərpa linkiniz") : t("Forgot your password?", "Şifrəni unutmusunuz?")}
      subtitle={
        sent
          ? link
            ? t("There is no mail server in this demo, so the link is here. It works once, for an hour.", "Bu demoda poçt serveri yoxdur, ona görə link buradadır. Bir dəfə, bir saat ərzində işləyir.")
            : t(`There is no account for ${email} in this browser.`, `Bu brauzerdə ${email} üçün hesab yoxdur.`)
          : undefined
      }
      alt={{ to: "/login", quiet: t("Remembered it?", "Yadınıza düşdü?"), cta: t("Sign in", "Daxil ol") }}
    >
      <AnimatePresence mode="wait">
        {!sent ? (
          <motion.form key="form" className="auth-form" onSubmit={handleSubmit} noValidate initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <label className="field">
              <span className="field__label">{t("Email", "E-poçt")}</span>
              <span className={"field__wrap" + (error ? " is-bad" : "")}>
                <Mail strokeWidth={1.6} />
                <input
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    setError("");
                  }}
                  placeholder="you@hospital.az"
                />
              </span>
              {error && <span className="field__err">{error}</span>}
            </label>
            <Btn type="submit" size="wide" label={busy ? t("Making a link…", "Link hazırlanır…") : t("Get a reset link", "Bərpa linki alın")} icon={busy ? SpinIcon : undefined} disabled={busy} />
          </motion.form>
        ) : (
          <motion.div key="sent" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="v-sent">
            <span className="v-sent__ico">
              <KeyRound />
            </span>
            {link ? (
              <div className="lp-auth__actions">
                <Btn to={link} label={t("Set a new password", "Yeni şifrə təyin edin")} />
                <Btn to="/login" variant="quiet" label={t("Back to sign in", "Girişə qayıt")} />
              </div>
            ) : (
              <div className="lp-auth__actions">
                <Btn to="/signup" label={t("Create an account", "Hesab yaradın")} />
                <Btn
                  type="button"
                  variant="quiet"
                  label={t("Try another email", "Başqa e-poçt yazın")}
                  onClick={() => {
                    setSent(false);
                    setEmail("");
                  }}
                />
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
      <div className="lp-auth__switch">
        <Link to="/login">{t("Use a demo account instead", "Demo hesabla daxil olun")}</Link>
      </div>
    </AuthShell>
  );
}
