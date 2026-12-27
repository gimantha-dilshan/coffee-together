import type { NextConfig } from "next";

const youtube = '"https://www.youtube.com"';

const headers = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  // Room codes are in the address. Other sites learn only our domain, which YouTube's player needs.
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // No page of another site may show ours in a frame and trick people into clicking.
  { key: "X-Frame-Options", value: "DENY" },
  // Scripts are not limited here: that needs a fresh key in every page and a test with live Clerk and YouTube.
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'; base-uri 'self'; object-src 'none'; form-action 'self'" },
  {
    key: "Permissions-Policy",
    value: [
      "camera=()", "geolocation=()", "usb=()", "serial=()", "hid=()", "midi=()",
      "microphone=(self)", "display-capture=(self)",
      ...["autoplay", "fullscreen", "encrypted-media", "picture-in-picture"].map((name) => `${name}=(self ${youtube})`),
    ].join(", "),
  },
];

const config: NextConfig = {
  poweredByHeader: false,
  turbopack: { root: import.meta.dirname },
  headers: async () => [
    { source: "/:path*", headers },
    { source: "/room/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] },
  ],
};

export default config;
