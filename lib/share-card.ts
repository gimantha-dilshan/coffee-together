import type { Metadata } from "next";

export const about = "A shared room for couples and friends. Watch YouTube in sync, share a screen, talk by voice, chat and play small games.";

/** Vercel sets this to the site's own domain. Chat apps need a full picture address. */
const host = process.env.VERCEL_PROJECT_PRODUCTION_URL;
export const siteUrl = new URL(host ? `https://${host}` : "http://localhost:3000");

/** The card WhatsApp and other chat apps show under a link. */
export function shareCard(title: string, description = about): Pick<Metadata, "openGraph" | "twitter"> {
  const images = [{ url: "/share.png", width: 1200, height: 630, type: "image/png", alt: "Two coffee cups with a heart above them" }];
  return {
    openGraph: { type: "website", siteName: "Coffee Together", title, description, images },
    twitter: { card: "summary_large_image", title, description, images },
  };
}
