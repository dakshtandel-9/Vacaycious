import type { Metadata } from "next";
import { LoginClient } from "../../components/account/login";
export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; email?: string }> }) {
  const { next = "", email = "" } = await searchParams;
  // Only same-site paths, so the redirect can't be used to send people elsewhere.
  return <LoginClient next={next.startsWith("/") && !next.startsWith("//") ? next : "/account"} initialEmail={email.slice(0, 254)} />;
}
