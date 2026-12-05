"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { LockKeyhole, Settings2, ShieldAlert } from "lucide-react";
import { useAuth } from "../account/auth";

type Problem = "denied" | "unverified" | "stale" | "error";

/**
 * Shown instead of the admin until the server sees a valid admin session. A signed-in Firebase user is
 * exchanged for a session cookie automatically; everyone else is sent through the normal sign-in page.
 */
export function AdminGate({ gaps }: { gaps: string[] }) {
  const auth = useAuth();
  const router = useRouter();
  const [problem, setProblem] = useState<Problem | null>(null);
  const [opening, setOpening] = useState(false);
  const user = auth.user;

  useEffect(() => {
    if (gaps.length || !user) return;
    let cancelled = false;
    user.getIdToken()
      .then((idToken) => fetch("/api/admin/session", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ idToken }) }))
      .then(async (response) => {
        if (cancelled) return;
        if (response.ok) { setOpening(true); router.refresh(); return; }
        const code = (await response.json().catch(() => null))?.error;
        setProblem(code === "not-admin" ? "denied" : code === "unverified" ? "unverified" : code === "recent-login" ? "stale" : "error");
      })
      .catch(() => { if (!cancelled) setProblem("error"); });
    return () => { cancelled = true; };
  }, [gaps.length, user, router]);

  // If the refreshed page still can't see the session, stop waiting and say so.
  useEffect(() => {
    if (!opening) return;
    const timer = setTimeout(() => { setOpening(false); setProblem("error"); }, 8000);
    return () => clearTimeout(timer);
  }, [opening]);

  async function switchAccount() {
    await auth.signOut().catch(() => undefined);
    router.push("/login?next=/admin");
  }

  let body;
  if (gaps.length) {
    body = <>
      <span className="adm-gate-icon"><Settings2 size={22} /></span>
      <h1>Finish setting up the admin.</h1>
      <p>Add these to <code>.env.local</code> and to your Vercel project, then restart the server:</p>
      <ul className="adm-gate-list">{gaps.map((gap) => <li key={gap}>{gap}</li>)}</ul>
    </>;
  } else if (!auth.ready || (user && !problem)) {
    body = <><span className="adm-gate-spinner" aria-hidden="true" /><h1>{user ? "Opening the admin…" : "Checking your session…"}</h1></>;
  } else if (!user) {
    body = <>
      <span className="adm-gate-icon"><LockKeyhole size={22} /></span>
      <h1>Admin sign in.</h1>
      <p>Sign in with an email on the admin list. Google or a one-click email link both work.</p>
      <Link href="/login?next=/admin" className="adm-btn">Sign in</Link>
    </>;
  } else {
    const copy: Record<Problem, [string, string]> = {
      denied: ["This account can’t open the admin.", `${user.email} isn’t on the admin list. Sign in with an admin email, or add this one to ADMIN_EMAILS.`],
      unverified: ["Confirm your email first.", `Open the verification email sent to ${user.email}, then try again.`],
      stale: ["Sign in again to continue.", "For your security, opening the admin needs a sign-in from the last few minutes."],
      error: ["Couldn’t open the admin.", "Check your connection and try again. If it keeps happening, sign out and back in."],
    };
    const [title, text] = copy[problem!];
    body = <>
      <span className="adm-gate-icon warn"><ShieldAlert size={22} /></span>
      <h1>{title}</h1>
      <p>{text}</p>
      <div className="adm-gate-actions">
        {problem === "stale" ? <button type="button" className="adm-btn" onClick={switchAccount}>Sign in again</button> : problem === "denied" ? <button type="button" className="adm-btn" onClick={switchAccount}>Use another account</button> : <button type="button" className="adm-btn" onClick={() => window.location.reload()}>Try again</button>}
        {problem !== "denied" && problem !== "stale" && <button type="button" className="adm-btn ghost" onClick={switchAccount}>Use another account</button>}
      </div>
    </>;
  }

  return <main className="adm-gate">
    <div className="adm-gate-card" role="status" aria-live="polite">
      <img src="/assets/vacaycious-logo.svg" alt="Vacaycious" className="adm-gate-logo" />
      {body}
      <Link href="/" className="adm-gate-back">← Back to the store</Link>
    </div>
  </main>;
}
