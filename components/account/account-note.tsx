"use client";

import Link from "next/link";
import { ArrowRight, UserRoundCheck } from "lucide-react";
import { useAuth } from "./auth";

/** Tells a buyer where their order lives: in the account for this email, with or without signing in first. */
export function AccountNote({ email }: { email: string }) {
  const auth = useAuth();
  if (!auth.configured) return null;
  const signedInHere = auth.user?.email?.toLowerCase() === email.toLowerCase();
  return <div className="account-note">
    <span><UserRoundCheck size={20} /></span>
    <p>{signedInHere ? "Saved to your account. Download your guides and invoices again anytime." : <>Saved to the account for <strong>{email}</strong>. Sign in with this email anytime to see your guides and invoices. No password needed.</>}</p>
    <Link href={signedInHere ? "/account" : `/login?${new URLSearchParams({ next: "/account", email })}`} className="under-link">{signedInHere ? "View account" : "Sign in"} <ArrowRight size={16} /></Link>
  </div>;
}
