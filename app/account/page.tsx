import type { Metadata } from "next";
import { AccountClient } from "../../components/account/account-page";
export const metadata: Metadata = { title: "Your account" };

export default function AccountPage() {
  return <AccountClient />;
}
