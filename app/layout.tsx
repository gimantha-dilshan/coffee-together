import type { Metadata, Viewport } from "next";
import { ClerkProvider } from "@clerk/nextjs";
import { hasClerk } from "@/lib/config";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Coffee Together: watch, talk and play in one room", template: "%s | Coffee Together" },
  description: "A shared room for couples and friends. Watch YouTube in sync, share a screen, talk face to face, chat and play small games.",
};
export const viewport: Viewport = { themeColor: "#12332b", interactiveWidget: "resizes-content" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{hasClerk ? <ClerkProvider>{children}</ClerkProvider> : children}</body>
    </html>
  );
}
