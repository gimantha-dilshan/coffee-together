import type { Metadata, Viewport } from "next";
import { ClerkProvider } from "@clerk/nextjs";
import { hasClerk } from "@/lib/config";
import { clerkLook, clerkWords } from "@/lib/clerk-look";
import { about, shareCard, siteUrl } from "@/lib/share-card";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: siteUrl,
  title: { default: "Coffee Together: one table for watching, talking and playing", template: "%s | Coffee Together" },
  description: about,
  ...shareCard("Coffee Together"),
};
export const viewport: Viewport = { themeColor: "#12332b", interactiveWidget: "resizes-content" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{hasClerk ? <ClerkProvider appearance={clerkLook} localization={clerkWords} signInUrl="/sign-in" signUpUrl="/sign-up">{children}</ClerkProvider> : children}</body>
    </html>
  );
}
