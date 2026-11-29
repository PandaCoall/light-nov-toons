import { useState, type FormEvent } from "react";
import { GROK_PROVIDERS, authClient, signIn } from "@/lib/auth/client";

type Mode = "in" | "up";

function keepPreviewSession(token: string | null | undefined) {
  if (!token || typeof window === "undefined") return;
  if (!window.location.hostname.endsWith(".grok-sandbox.com")) return;
  try {
    window.sessionStorage.setItem("grok-auth.bearer-token", token);
  } catch {
    /* private mode */
  }
}

function explain(message: string | undefined, code: string | undefined, mode: Mode) {
  const text = `${code ?? ""} ${message ?? ""}`.toLowerCase();
  if (text.includes("already") || text.includes("exist")) return "That email already has an account. Sign in instead.";
  if (text.includes("invalid email or password") || text.includes("invalid_email_or_password")) return "That email or password does not match.";
  if (text.includes("too short") || text.includes("password_too_short")) return "Use at least 8 characters.";
  if (text.includes("invalid email") || text.includes("invalid_email")) return "Enter a valid email address.";
  if (text.includes("popup") || text.includes("pop-up") || text.includes("cancelled")) return message ?? "Sign-in was cancelled.";
  return mode === "up" ? "Could not create the account. Check the email and try again." : "Could not sign in. Check the email and password.";
}

export function AccountAuth({
  redirectTo,
  onDone,
  compact = false,
}: {
  redirectTo?: string;
  onDone?: () => void;
  compact?: boolean;
}) {
  const [mode, setMode] = useState<Mode>("up");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    if (mode === "up" && name.trim().length < 2) {
      setError("Add the name you want on your account.");
      return;
    }
    if (!email.includes("@") || !email.includes(".")) {
      setError("Enter a valid email address.");
      return;
    }
    if (password.length < 8) {
      setError("Use at least 8 characters.");
      return;
    }
    setBusy(true);
    const result = mode === "up"
      ? await authClient.signUp.email({ email: email.trim(), password, name: name.trim() })
      : await authClient.signIn.email({ email: email.trim(), password, rememberMe: true });
    if (result.error || !result.data) {
      setBusy(false);
      setError(explain(result.error?.message, result.error?.code, mode));
      return;
    }
    keepPreviewSession("token" in result.data ? result.data.token : null);
    try {
      await authClient.getSession();
    } catch {
      /* the session store retries */
    }
    setBusy(false);
    onDone?.();
    if (redirectTo && typeof window !== "undefined") window.location.assign(redirectTo);
  }

  return (
    <div className={`w-full ${compact ? "" : "mx-auto max-w-md rounded-3xl border border-[#eadfd4] bg-white p-6"}`}>
      <p className="font-display text-3xl">Light Nov Toons</p>
      <h1 className="mt-2 text-lg font-medium">{mode === "up" ? "Create your account" : "Sign in"}</h1>
      <p className="mt-1 text-sm text-ink-soft">
        Email, Google, or X. Your plan and public assets stay on this account.
      </p>
      <div className="mt-4 grid grid-cols-2 gap-1 rounded-xl bg-[#f6f1eb] p-1">
        <button type="button" onClick={() => { setMode("up"); setError(null); }} className={`h-9 rounded-lg text-sm ${mode === "up" ? "bg-white font-medium" : "text-ink-soft"}`}>
          Sign up
        </button>
        <button type="button" onClick={() => { setMode("in"); setError(null); }} className={`h-9 rounded-lg text-sm ${mode === "in" ? "bg-white font-medium" : "text-ink-soft"}`}>
          Sign in
        </button>
      </div>
      <form onSubmit={(event) => void submit(event)} className="mt-4 flex flex-col gap-2">
        {mode === "up" ? (
          <label className="text-xs text-muted">
            Name
            <input
              value={name}
              onChange={(event) => setName(event.target.value)}
              autoComplete="name"
              className="mt-1 h-11 w-full rounded-xl border border-[#eadfd4] bg-white px-3 text-sm text-ink outline-none"
            />
          </label>
        ) : null}
        <label className="text-xs text-muted">
          Email
          <input
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            autoComplete="email"
            className="mt-1 h-11 w-full rounded-xl border border-[#eadfd4] bg-white px-3 text-sm text-ink outline-none"
          />
        </label>
        <label className="text-xs text-muted">
          Password
          <input
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoComplete={mode === "up" ? "new-password" : "current-password"}
            className="mt-1 h-11 w-full rounded-xl border border-[#eadfd4] bg-white px-3 text-sm text-ink outline-none"
          />
        </label>
        {error ? <p className="text-xs text-vermilion">{error}</p> : null}
        <button type="submit" disabled={busy} className="mt-1 h-11 rounded-xl bg-vermilion text-sm font-medium text-white disabled:opacity-50">
          {busy ? "Saving…" : mode === "up" ? "Create account" : "Sign in"}
        </button>
      </form>
      <p className="my-3 text-center text-xs text-muted">or</p>
      <div className="flex flex-col gap-2">
        {GROK_PROVIDERS.map((provider) => (
          <button
            key={provider.providerId}
            type="button"
            onClick={() => {
              setError(null);
              void signIn(provider.providerId, { callbackURL: redirectTo ?? "/" }).catch((reason: unknown) => {
                setError(reason instanceof Error ? reason.message : "Sign-in was cancelled.");
              });
            }}
            className="h-11 rounded-xl border border-[#eadfd4] bg-white text-sm font-medium"
          >
            Continue with {provider.label}
          </button>
        ))}
      </div>
    </div>
  );
}
