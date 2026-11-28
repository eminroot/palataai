import React, { useState } from "react";
import { Building2, Loader2, Stethoscope } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import type { AccountType } from "@/contexts/AuthContext";
import { useLang } from "@/i18n";

/** One click into a demo account, a nurse or an administrator, with no email or password. */
export default function DemoSignIn() {
  const { signInDemo } = useAuth();
  const { t } = useLang();
  const [busy, setBusy] = useState<AccountType | null>(null);
  const [error, setError] = useState<string | null>(null);

  const demos: { kind: AccountType; icon: React.ElementType; title: string; body: string }[] = [
    { kind: "nurse", icon: Stethoscope, title: t("Demo nurse", "Demo tibb bacısı"), body: t("Ward 3B, alerts and patients", "3B şöbəsi, xəbərdarlıqlar və xəstələr") },
    { kind: "admin", icon: Building2, title: t("Demo administrator", "Demo administrator"), body: t("Also cameras and setup", "Həmçinin kameralar və ayarlar") },
  ];

  const go = async (kind: AccountType) => {
    setBusy(kind);
    setError(null);
    const { error: err } = await signInDemo(kind);
    setBusy(null);
    if (err) setError(err.message);
  };

  return (
    <section className="auth-demo" aria-label={t("Demo accounts", "Demo hesablar")}>
      <p className="auth-demo__k">{t("Open the demo ward, no sign-up needed", "Demo şöbəni qeydiyyatsız açın")}</p>
      <div className="auth-demo__row">
        {demos.map((d) => (
          <button key={d.kind} type="button" className="auth-demo__btn" onClick={() => void go(d.kind)} disabled={busy !== null}>
            <span className="auth-demo__ico" aria-hidden="true">
              {busy === d.kind ? <Loader2 className="spin" /> : <d.icon />}
            </span>
            <span className="auth-demo__text">
              <b>{d.title}</b>
              <em>{d.body}</em>
            </span>
          </button>
        ))}
      </div>
      {error ? (
        <p className="auth-demo__err" role="alert">
          {error}
        </p>
      ) : null}
    </section>
  );
}
