import React, { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { Eye, EyeOff, Loader2, Lock, Mail } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import AuthShell from "@/components/auth/AuthShell";
import DemoSignIn from "@/components/auth/DemoSignIn";
import { Btn } from "@/components/lp/primitives";
import { BRAND } from "@/lib/brand";
import { useLang } from "@/i18n";

/** The button's glyph while the request is out. */
export function SpinIcon() {
  return <Loader2 className="spin" width="24" height="24" strokeWidth={1.5} />;
}

export default function Login() {
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const { signIn, user } = useAuth();
  const { t } = useLang();
  const from = (location.state as { from?: string } | null)?.from || "/dashboard";

  // Signed in (here, or already): on to where they were going.
  useEffect(() => {
    if (user) navigate(from, { replace: true });
  }, [user, navigate, from]);

  const validate = () => {
    const next: typeof errors = {};
    if (!email.trim()) next.email = t("Enter your email address", "E-poçt ünvanınızı yazın");
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) next.email = t("That email address is not valid", "Bu e-poçt ünvanı düzgün deyil");
    if (!password) next.password = t("Enter your password", "Şifrənizi yazın");
    setErrors(next);
    return !next.email && !next.password;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!validate()) return;
    setBusy(true);
    const { error: err } = await signIn(email.trim(), password);
    setBusy(false);
    if (err) setError(err.message);
  };

  return (
    <AuthShell
      title={t("Welcome back", "Xoş gəlmisiniz")}
      alt={{ to: "/signup", quiet: t("New here?", "Yenisiniz?"), cta: t("Create account", "Hesab yaradın") }}
    >
      <DemoSignIn />
      <div className="lp-or">{t("or with your account", "və ya hesabınızla")}</div>

      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        <label className="field">
          <span className="field__label">{t("Email", "E-poçt")}</span>
          <span className={"field__wrap" + (errors.email ? " is-bad" : "")}>
            <Mail strokeWidth={1.6} />
            <input
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                setErrors((p) => ({ ...p, email: undefined }));
              }}
              placeholder="you@hospital.az"
              aria-invalid={Boolean(errors.email)}
            />
          </span>
          {errors.email && <span className="field__err">{errors.email}</span>}
        </label>

        <label className="field">
          <span className="field__label">{t("Password", "Şifrə")}</span>
          <span className={"field__wrap" + (errors.password ? " is-bad" : "")}>
            <Lock strokeWidth={1.6} />
            <input
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                setErrors((p) => ({ ...p, password: undefined }));
              }}
              placeholder="••••••••"
              aria-invalid={Boolean(errors.password)}
            />
            <button
              type="button"
              className="field__eye"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? t("Hide password", "Şifrəni gizlət") : t("Show password", "Şifrəni göstər")}
            >
              {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
            </button>
          </span>
          {errors.password && <span className="field__err">{errors.password}</span>}
        </label>

        <div className="lp-auth__row">
          <span />
          <Link to="/forgot-password">{t("Forgot your password?", "Şifrəni unutmusunuz?")}</Link>
        </div>

        <AnimatePresence>
          {error && (
            <motion.div className="lp-alert lp-alert--error" role="alert" initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
              {error}
            </motion.div>
          )}
        </AnimatePresence>

        <Btn type="submit" size="wide" label={busy ? t("Signing in…", "Daxil olunur…") : t("Sign in", "Daxil ol")} icon={busy ? SpinIcon : undefined} disabled={busy} />
      </form>

      <div className="lp-auth__switch">
        {t(`New to ${BRAND}?`, `${BRAND}-da yenisiniz?`)} <Link to="/signup">{t("Create an account", "Hesab yaradın")}</Link>
      </div>
    </AuthShell>
  );
}
