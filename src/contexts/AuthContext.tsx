import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { getLang } from "@/i18n";

/**
 * Who is signed in.
 *
 * There is no backend yet, so accounts live in this browser: an email, a name, a role and
 * a salted SHA-256 of the password in localStorage, and the session beside them. That is
 * enough to try the console end to end; a real deployment replaces this file with the
 * hospital's own sign-in (Active Directory or SSO), and nothing else has to change.
 *
 * Two roles. A nurse watches a ward: live cameras, alerts and patients. An administrator
 * also connects cameras and sets up wards.
 */
export type AccountType = "nurse" | "admin";

export interface AppUser {
  id: string;
  email: string;
  displayName: string | null;
  firstName: string | null;
  hasPassword: boolean;
  /** No Google sign-in in this build; kept so the pages that ask can stay simple. */
  hasGoogle: boolean;
}

type Result = { error: { message: string; code?: string } | null };

interface AuthContextType {
  user: AppUser | null;
  loading: boolean;
  googleAvailable: boolean;
  googleError: string | null;
  accountType: AccountType | null;
  setAccountType: (t: AccountType) => void;
  signIn: (email: string, password: string) => Promise<Result>;
  /** Sign in to the shared demo nurse or demo administrator, with no email or password. */
  signInDemo: (kind: AccountType) => Promise<Result>;
  signUp: (email: string, password: string, displayName?: string, kind?: AccountType) => Promise<Result>;
  signOut: () => Promise<void>;
  /** Make a one-time link to set a new password. There is no mail server, so it is returned. */
  sendPasswordReset: (email: string) => Promise<Result & { link?: string }>;
  confirmReset: (token: string, password: string) => Promise<Result>;
  changePassword: (current: string, next: string) => Promise<Result>;
  updateName: (name: string) => Promise<Result>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const ACCOUNTS = "palata.accounts.v1";
const SESSION = "palata.session.v1";
const RESETS = "palata.resets.v1";

type Stored = { id: string; email: string; name: string; role: AccountType; salt: string; hash: string };

const DEMOS: Record<AccountType, { email: string; name: string }> = {
  nurse: { email: "nurse@demo.palata", name: "Leyla İsmayılova" },
  admin: { email: "admin@demo.palata", name: "Rauf Kərimov" },
};

function read<T>(key: string, fallback: T): T {
  try {
    const v = localStorage.getItem(key);
    return v ? (JSON.parse(v) as T) : fallback;
  } catch {
    return fallback;
  }
}

function write(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Private windows may refuse storage; the session then lasts this tab only.
  }
}

const accounts = () => read<Record<string, Stored>>(ACCOUNTS, {});
const norm = (email: string) => email.trim().toLowerCase();

function randomHex(bytes = 16) {
  const a = new Uint8Array(bytes);
  crypto.getRandomValues(a);
  return [...a].map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function hashOf(password: string, salt: string) {
  const data = new TextEncoder().encode(`${salt}:${password}`);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function toUser(s: Stored): AppUser {
  const name = s.name.trim() || null;
  return {
    id: s.id,
    email: s.email,
    displayName: name,
    firstName: name ? name.split(/\s+/)[0] : null,
    hasPassword: true,
    hasGoogle: false,
  };
}

const ok: Result = { error: null };
/** An error in the language on screen. */
const fail = (en: string, az: string, code?: string): Result => ({ error: { message: getLang() === "az" ? az : en, code } });

/** A small pause, so buttons show their busy state as they would against a server. */
const settle = () => new Promise((r) => window.setTimeout(r, 380));

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [account, setAccount] = useState<Stored | null>(() => {
    const s = read<{ email: string } | null>(SESSION, null);
    return s ? accounts()[s.email] ?? null : null;
  });

  // Another tab signing in or out moves this one too.
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key !== SESSION && e.key !== ACCOUNTS) return;
      const s = read<{ email: string } | null>(SESSION, null);
      setAccount(s ? accounts()[s.email] ?? null : null);
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const save = useCallback((s: Stored) => {
    write(ACCOUNTS, { ...accounts(), [s.email]: s });
  }, []);

  const begin = useCallback((s: Stored) => {
    write(SESSION, { email: s.email });
    setAccount(s);
  }, []);

  const create = useCallback(
    async (email: string, password: string, name: string, role: AccountType) => {
      const salt = randomHex();
      const s: Stored = { id: `u-${randomHex(6)}`, email, name, role, salt, hash: await hashOf(password, salt) };
      save(s);
      return s;
    },
    [save],
  );

  const signIn = useCallback(async (email: string, password: string): Promise<Result> => {
    await settle();
    const s = accounts()[norm(email)];
    if (!s || (await hashOf(password, s.salt)) !== s.hash) return fail("That email and password do not match an account here.", "Bu e-poçt və şifrə heç bir hesaba uyğun gəlmir.", "bad_login");
    begin(s);
    return ok;
  }, [begin]);

  const signInDemo = useCallback(
    async (kind: AccountType): Promise<Result> => {
      await settle();
      const d = DEMOS[kind];
      const s = accounts()[d.email] ?? (await create(d.email, randomHex(), d.name, kind));
      begin(s);
      return ok;
    },
    [begin, create],
  );

  const signUp = useCallback(
    async (email: string, password: string, displayName = "", kind: AccountType = "nurse"): Promise<Result> => {
      await settle();
      const e = norm(email);
      if (accounts()[e]) return fail("An account with this email already exists. Sign in instead.", "Bu e-poçtla hesab artıq var. Daxil olun.", "exists");
      begin(await create(e, password, displayName, kind));
      return ok;
    },
    [begin, create],
  );

  const signOut = useCallback(async () => {
    try {
      localStorage.removeItem(SESSION);
    } catch {
      /* storage refused */
    }
    setAccount(null);
  }, []);

  const sendPasswordReset = useCallback(async (email: string) => {
    await settle();
    const e = norm(email);
    if (!accounts()[e]) return { error: null };
    const token = randomHex(20);
    write(RESETS, { ...read<Record<string, { email: string; exp: number }>>(RESETS, {}), [token]: { email: e, exp: Date.now() + 60 * 60_000 } });
    return { error: null, link: `/reset-password#token=${token}` };
  }, []);

  const confirmReset = useCallback(
    async (token: string, password: string): Promise<Result> => {
      await settle();
      const resets = read<Record<string, { email: string; exp: number }>>(RESETS, {});
      const r = resets[token];
      if (!r || r.exp < Date.now()) return fail("This link has expired or was already used. Ask for a new one.", "Bu linkin vaxtı bitib və ya artıq istifadə olunub. Yenisini istəyin.", "expired");
      const s = accounts()[r.email];
      if (!s) return fail("The account for this link no longer exists.", "Bu linkin hesabı artıq mövcud deyil.", "gone");
      delete resets[token];
      write(RESETS, resets);
      const salt = randomHex();
      const next = { ...s, salt, hash: await hashOf(password, salt) };
      save(next);
      begin(next);
      return ok;
    },
    [begin, save],
  );

  const changePassword = useCallback(
    async (current: string, nextPassword: string): Promise<Result> => {
      await settle();
      if (!account) return fail("Sign in first.", "Əvvəlcə daxil olun.");
      if ((await hashOf(current, account.salt)) !== account.hash) return fail("Your current password is not right.", "Hazırkı şifrə düzgün deyil.", "bad_password");
      const salt = randomHex();
      const next = { ...account, salt, hash: await hashOf(nextPassword, salt) };
      save(next);
      setAccount(next);
      return ok;
    },
    [account, save],
  );

  const updateName = useCallback(
    async (name: string): Promise<Result> => {
      await settle();
      if (!account) return fail("Sign in first.", "Əvvəlcə daxil olun.");
      const next = { ...account, name: name.trim() };
      save(next);
      setAccount(next);
      return ok;
    },
    [account, save],
  );

  const setAccountType = useCallback(
    (t: AccountType) => {
      if (!account) return;
      const next = { ...account, role: t };
      save(next);
      setAccount(next);
    },
    [account, save],
  );

  const value = useMemo<AuthContextType>(
    () => ({
      user: account ? toUser(account) : null,
      loading: false,
      googleAvailable: false,
      googleError: null,
      accountType: account?.role ?? null,
      setAccountType,
      signIn,
      signInDemo,
      signUp,
      signOut,
      sendPasswordReset,
      confirmReset,
      changePassword,
      updateName,
    }),
    [account, setAccountType, signIn, signInDemo, signUp, signOut, sendPasswordReset, confirmReset, changePassword, updateName],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}

export const ROLE_LABEL: Record<AccountType, { en: string; az: string }> = {
  nurse: { en: "Nurse", az: "Tibb bacısı" },
  admin: { en: "Administrator", az: "Administrator" },
};
