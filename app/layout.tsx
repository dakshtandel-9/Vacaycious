import type { Metadata } from "next";
import { CartProvider } from "../components/storefront/cart";
import { StoreHeader } from "../components/storefront/header";
import { StoreFooter } from "../components/storefront/footer";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Vacaycious — Know more. Go well.", template: "%s | Vacaycious" },
  description: "Digital travel guides and thoughtful trip planning. Explore destinations and find the guide for your next journey.",
  icons: { icon: "/favicon.svg", shortcut: "/favicon.ico" },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body><CartProvider><StoreHeader />{children}<StoreFooter /></CartProvider></body></html>;
}
