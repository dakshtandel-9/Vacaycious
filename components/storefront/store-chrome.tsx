"use client";

import { usePathname } from "next/navigation";

/** The admin has its own layout, so it skips the store header and footer. */
export function StoreChrome({ header, footer, children }: { header: React.ReactNode; footer: React.ReactNode; children: React.ReactNode }) {
  const admin = usePathname().startsWith("/admin");
  return <>{!admin && header}{children}{!admin && footer}</>;
}
