"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useRef, useState } from "react";
import { createUserWithEmailAndPassword, GoogleAuthProvider, isSignInWithEmailLink, sendEmailVerification, sendPasswordResetEmail, sendSignInLinkToEmail, signInWithEmailAndPassword, signInWithEmailLink, signInWithPopup, updateProfile } from "firebase/auth";
import { FirebaseError } from "firebase/app";
import { ArrowRight, MailCheck } from "lucide-react";
import { firebaseAuth, firebaseReady } from "../../lib/firebase";
import { useAuth } from "./auth";
import { SetupNotice } from "./setup-notice";

// "link" (passwordless, the default) suits buyers who checked out as guests: their account is simply their email.
type Mode = "link" | "confirm" | "signin" | "signup" | "reset";
const EMAIL_KEY = "vacaycious-signin-email";

const ERRORS: Record<string, string> = {
  "auth/invalid-credential": "That email and password don’t match. Try again, or get a sign-in link instead.",
  "auth/invalid-email": "Enter a valid email address.",
  "auth/email-already-in-use": "An account already exists for this email. Sign in instead.",
  "auth/weak-password": "Use a password with at least 6 characters.",
  "auth/too-many-requests": "Too many attempts. Wait a moment and try again.",
  "auth/popup-closed-by-user": "The Google window was closed before signing in.",
  "auth/invalid-action-code": "This sign-in link has expired or was already used. Request a new one.",
  "auth/expired-action-code": "This sign-in link has expired. Request a new one.",
  "auth/unauthorized-domain": "This domain isn’t authorised in Firebase yet. Add it under Authentication → Settings → Authorised domains.",
  "auth/unauthorized-continue-uri": "This domain isn’t authorised in Firebase yet. Add it under Authentication → Settings → Authorised domains.",
  "auth/operation-not-allowed": "This sign-in method isn’t enabled in Firebase yet.",
  "auth/network-request-failed": "Network error. Check your connection and try again.",
};

function message(error: unknown) {
  if (error instanceof FirebaseError) return ERRORS[error.code] ?? "Something went wrong. Please try again.";
  return "Something went wrong. Please try again.";
}

function rememberEmail(value: string) { try { localStorage.setItem(EMAIL_KEY, value); } catch { /* Ignore unavailable storage. */ } }
function recallEmail() { try { return localStorage.getItem(EMAIL_KEY) || ""; } catch { return ""; } }
function forgetEmail() { try { localStorage.removeItem(EMAIL_KEY); } catch { /* Ignore unavailable storage. */ } }

function GoogleMark() {
  return <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" /><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" /><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" /><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" /></svg>;
}

const COPY: Record<Mode, { heading: string; lead: string; submit: string }> = {
  link: { heading: "Sign in to your account.", lead: "Use the email you bought with. We’ll send you a one-click sign-in link, no password needed.", submit: "Email me a sign-in link" },
  confirm: { heading: "Confirm your email.", lead: "Enter the email you asked for the sign-in link with.", submit: "Finish signing in" },
  signin: { heading: "Welcome back.", lead: "Sign in with your email and password.", submit: "Sign in" },
  signup: { heading: "Create your account.", lead: "Use the email you bought with, and your past orders will be waiting for you.", submit: "Create account" },
  reset: { heading: "Reset your password.", lead: "We’ll email you a link to choose a new password.", submit: "Send reset link" },
};

export function LoginClient({ next, initialEmail }: { next: string; initialEmail: string }) {
  const auth = useAuth();
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("link");
  const [name, setName] = useState("");
  const [email, setEmail] = useState(initialEmail);
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState("");
  const linkHandled = useRef(false);

  useEffect(() => { if (auth.ready && auth.user && !busy) router.replace(next); }, [auth.ready, auth.user, busy, next, router]);

  // Arriving from an emailed sign-in link. The email is only asked for when the link is opened in a different browser.
  useEffect(() => {
    if (linkHandled.current || !firebaseReady || !isSignInWithEmailLink(firebaseAuth(), window.location.href)) return;
    linkHandled.current = true;
    const saved = recallEmail();
    queueMicrotask(() => {
      if (!saved) { setMode("confirm"); return; }
      setBusy(true);
      signInWithEmailLink(firebaseAuth(), saved, window.location.href)
        .then(() => forgetEmail())
        .catch((caught) => { setError(message(caught)); setMode("link"); })
        .finally(() => setBusy(false));
    });
  }, []);

  if (!auth.configured) return <main className="wrap utility-page auth-page"><SetupNotice /></main>;

  function switchMode(to: Mode) { setMode(to); setError(""); setSent(""); }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true); setError("");
    const firebase = firebaseAuth();
    try {
      if (mode === "link") {
        await sendSignInLinkToEmail(firebase, email, { url: `${window.location.origin}/login?${new URLSearchParams({ next })}`, handleCodeInApp: true });
        rememberEmail(email);
        setSent(`We’ve emailed a sign-in link to ${email}. Open it to finish signing in. Check spam if it doesn’t arrive.`);
      } else if (mode === "confirm") {
        await signInWithEmailLink(firebase, email, window.location.href);
        forgetEmail();
      } else if (mode === "reset") {
        await sendPasswordResetEmail(firebase, email);
        setSent(`Check ${email} for a link to choose a new password.`);
      } else if (mode === "signup") {
        const { user } = await createUserWithEmailAndPassword(firebase, email, password);
        await updateProfile(user, { displayName: name.trim() });
        // Orders are matched by email, so they stay hidden until the email is confirmed.
        await sendEmailVerification(user, { url: `${window.location.origin}/account` });
        await auth.refreshProfile();
      } else await signInWithEmailAndPassword(firebase, email, password);
    } catch (caught) { setError(message(caught)); }
    setBusy(false);
  }

  async function google() {
    if (busy) return;
    setBusy(true); setError("");
    try { await signInWithPopup(firebaseAuth(), new GoogleAuthProvider()); } catch (caught) { setError(message(caught)); }
    setBusy(false);
  }

  const copy = COPY[mode];
  const usesGoogle = mode === "link" || mode === "signin" || mode === "signup";
  return <main className="wrap utility-page auth-page"><div className="auth-card">
    <p className="eyebrow">Your Vacaycious account</p>
    <h1>{copy.heading}</h1>
    <p className="auth-lead">{copy.lead}</p>
    {sent ? <><p className="auth-success" role="status"><MailCheck size={18} /> {sent}</p><button type="button" className="text-button auth-again" onClick={() => setSent("")}>Use a different email</button></> : <>
      {usesGoogle && <><button type="button" className="google-button" onClick={google} disabled={busy}><GoogleMark /> Continue with Google</button><div className="auth-divider"><span>or with email</span></div></>}
      <form onSubmit={submit} className="auth-form">
        {mode === "signup" && <label>Full name<input required minLength={2} maxLength={100} autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} placeholder="Your name" /></label>}
        <label>Email address<input required type="email" maxLength={254} autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" /></label>
        {(mode === "signin" || mode === "signup") && <label>Password<input required type="password" minLength={6} autoComplete={mode === "signup" ? "new-password" : "current-password"} value={password} onChange={(event) => setPassword(event.target.value)} placeholder={mode === "signup" ? "At least 6 characters" : "Your password"} /></label>}
        {mode === "signin" && <button type="button" className="text-button auth-forgot" onClick={() => switchMode("reset")}>Forgot password?</button>}
        {error && <p className="form-message" role="alert">{error}</p>}
        <button type="submit" className="pill-button" disabled={busy}>{busy ? "Please wait…" : copy.submit} <ArrowRight size={18} /></button>
      </form>
    </>}
    {mode !== "confirm" && <p className="auth-switch">{mode === "link" ? <>Prefer a password? <button type="button" className="text-button" onClick={() => switchMode("signin")}>Sign in with a password</button></> : <>{mode === "signin" && <>New here? <button type="button" className="text-button" onClick={() => switchMode("signup")}>Create an account</button> or </>}<button type="button" className="text-button" onClick={() => switchMode("link")}>{mode === "signin" ? "get a sign-in link" : "Email me a sign-in link instead"}</button></>}</p>}
    <p className="auth-fineprint">No account is needed to buy a guide. Everything you buy is saved to your email. <Link href="/guides">Browse guides</Link></p>
  </div></main>;
}
