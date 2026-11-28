import React, { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { Building2, Eye, EyeOff, Lock, Mail, Stethoscope, User } from "lucide-react";
import AuthShell from "@/components/auth/AuthShell";
import DemoSignIn from "@/components/auth/DemoSignIn";
import { Btn } from "@/components/lp/primitives";
import { useAuth, type AccountType } from "@/contexts/AuthContext";
import { useLang } from "@/i18n";
import { SpinIcon } from "./Login";

/**
 * Creating an account, for the two kinds of people who use the console: nurses, who watch
 * a ward, and administrators, who also connect cameras and set up wards.
 */

/** 0..4: length, letters and digits, mixed case, a symbol. */
function strength(pw: string) {
  let s = 0;
  if (pw.length >= 8) s++;
  if (/[A-Za-z]/.test(pw) && /\d/.test(pw)) s++;
  if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) s++;
  if (/[^A-Za-z0-9]/.test(pw) || pw.length >= 14) s++;
  return s;
}

export default function SignUp() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { signUp, user } = useAuth();
  const { t } = useLang();
  const [type, setType] = useState<AccountType>(params.get("as") === "admin" ? "admin" : "nurse");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [agree, setAgree] = useState(false);
  const [show, setShow] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const score = useMemo(() => strength(password), [password]);

  const types: { key: AccountType; icon: React.ElementType; title: string; sub: string }[] = [
    { key: "nurse", icon: Stethoscope, title: t("Nurse", "Tibb bacısı"), sub: t("Ward, alerts and patients", "Şöbə, xəbərdarlıqlar və xəstələr") },
    { key: "admin", icon: Building2, title: t("Administrator", "Administrator"), sub: t("Also cameras, wards and access", "Həmçinin kameralar, şöbələr və giriş") },
  ];
  const STRENGTH = [t("Too short", "Çox qısa"), t("Weak", "Zəif"), t("Fair", "Orta"), t("Good", "Yaxşı"), t("Strong", "Güclü")];

  // Signed in already, or just now: on to the ward.
  useEffect(() => {
    if (user) navigate("/dashboard", { replace: true });
  }, [user, navigate]);

  const validate = () => {
    const next: Record<string, string> = {};
    if (!name.trim()) next.name = t("Enter your name", "Adınızı yazın");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) next.email = t("Enter a valid email address", "Düzgün e-poçt ünvanı yazın");
    if (password.length < 8) next.password = t("Use at least 8 characters", "Ən azı 8 simvol olmalıdır");
    else if (score < 2) next.password = t("Mix letters and numbers", "Hərf və rəqəm qarışdırın");
    if (confirm !== password) next.confirm = t("The passwords do not match", "Şifrələr eyni deyil");
    if (!agree) next.agree = t("Please accept the terms to continue", "Davam etmək üçün şərtləri qəbul edin");
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!validate()) return;
    setBusy(true);
    const { error: err } = await signUp(email.trim(), password, name.trim(), type);
    setBusy(false);
    if (err) setError(err.message);
  };

  const field = (key: string) => "field__wrap" + (errors[key] ? " is-bad" : "");
  const clear = (key: string) => setErrors((p) => ({ ...p, [key]: "" }));

  return (
    <AuthShell title={t("Create your account", "Hesab yaradın")} alt={{ to: "/login", quiet: t("Have an account?", "Hesabınız var?"), cta: t("Sign in", "Daxil ol") }}>
      <DemoSignIn />
      <div className="v-types" role="radiogroup" aria-label={t("Role", "Rol")}>
        {types.map((x) => (
          <button key={x.key} type="button" role="radio" aria-checked={type === x.key} className={"v-type" + (type === x.key ? " on" : "")} onClick={() => setType(x.key)}>
            <span className="v-type__ico">
              <x.icon aria-hidden="true" />
            </span>
            <span className="v-type__say">
              <b>{x.title}</b>
              <span>{x.sub}</span>
            </span>
          </button>
        ))}
      </div>

      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        <label className="field">
          <span className="field__label">{t("Your name", "Adınız")}</span>
          <span className={field("name")}>
            <User strokeWidth={1.6} />
            <input autoComplete="name" value={name} onChange={(e) => (setName(e.target.value), clear("name"))} placeholder="Aysel Məmmədova" />
          </span>
          {errors.name && <span className="field__err">{errors.name}</span>}
        </label>

        <label className="field">
          <span className="field__label">{t("Email", "E-poçt")}</span>
          <span className={field("email")}>
            <Mail strokeWidth={1.6} />
            <input type="email" autoComplete="email" value={email} onChange={(e) => (setEmail(e.target.value), clear("email"))} placeholder="you@hospital.az" />
          </span>
          {errors.email && <span className="field__err">{errors.email}</span>}
        </label>

        <div className="field-row">
          <label className="field">
            <span className="field__label">{t("Password", "Şifrə")}</span>
            <span className={field("password")}>
              <Lock strokeWidth={1.6} />
              <input
                type={show ? "text" : "password"}
                autoComplete="new-password"
                value={password}
                onChange={(e) => (setPassword(e.target.value), clear("password"))}
                placeholder={t("At least 8 characters", "Ən azı 8 simvol")}
              />
              <button type="button" className="field__eye" onClick={() => setShow((v) => !v)} aria-label={show ? t("Hide password", "Şifrəni gizlət") : t("Show password", "Şifrəni göstər")}>
                {show ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            </span>
            {errors.password ? (
              <span className="field__err">{errors.password}</span>
            ) : password ? (
              <span className="v-strength" data-score={score}>
                <i />
                <i />
                <i />
                <i />
                <em>{STRENGTH[score]}</em>
              </span>
            ) : null}
          </label>

          <label className="field">
            <span className="field__label">{t("Repeat it", "Təkrar yazın")}</span>
            <span className={field("confirm")}>
              <Lock strokeWidth={1.6} />
              <input type={show ? "text" : "password"} autoComplete="new-password" value={confirm} onChange={(e) => (setConfirm(e.target.value), clear("confirm"))} />
            </span>
            {errors.confirm && <span className="field__err">{errors.confirm}</span>}
          </label>
        </div>

        <label className="checkbox-row">
          <input type="checkbox" checked={agree} onChange={(e) => (setAgree(e.target.checked), clear("agree"))} />
          <span>
            {t("I agree to the", "Mən")} <Link to="/terms">{t("terms", "şərtlərlə")}</Link> {t("and the", "və")}{" "}
            <Link to="/privacy">{t("privacy policy", "məxfilik siyasəti ilə")}</Link>
            {t(".", " razıyam.")}
            {errors.agree ? <em className="field__err" style={{ display: "block" }}>{errors.agree}</em> : null}
          </span>
        </label>

        <AnimatePresence>
          {error && (
            <motion.div className="lp-alert lp-alert--error" role="alert" initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
              {error}
            </motion.div>
          )}
        </AnimatePresence>

        <Btn type="submit" size="wide" label={busy ? t("Creating your account…", "Hesab yaradılır…") : t("Create account", "Hesab yaradın")} icon={busy ? SpinIcon : undefined} disabled={busy} />
      </form>

      <div className="lp-auth__switch">
        {t("Already have an account?", "Artıq hesabınız var?")} <Link to="/login">{t("Sign in", "Daxil olun")}</Link>
      </div>
    </AuthShell>
  );
}
