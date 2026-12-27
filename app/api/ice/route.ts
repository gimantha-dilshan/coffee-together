import { fromHere, no, tooMany } from "@/lib/guard";
import { readRelay, STUN, type IceServer } from "@/lib/ice";

export const dynamic = "force-dynamic";

async function cloudflare(): Promise<IceServer[]> {
  const id = process.env.CLOUDFLARE_TURN_KEY_ID;
  const token = process.env.CLOUDFLARE_TURN_API_TOKEN;
  if (!id || !token) return [];
  try {
    const res = await fetch(
      `https://rtc.live.cloudflare.com/v1/turn/keys/${id}/credentials/generate-ice-servers`,
      {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ ttl: 6 * 60 * 60 }),
        signal: AbortSignal.timeout(2500),
      },
    );
    if (res.ok) return [(await res.json()).iceServers].flat().filter(Boolean);
    console.error("Cloudflare relay failed:", res.status);
  } catch (error) {
    console.error("Cloudflare relay failed:", error);
  }
  return [];
}

/** Servers that help two browsers find each other, and relays for when they cannot. */
export async function GET(request: Request) {
  if (!fromHere(request)) return no(403, "Not from this site");
  if (tooMany(request, "ice", 60)) return no(429, "Too many requests"); // the browser goes on without a relay
  const { TURN_URLS, TURN_USERNAME, TURN_PASSWORD } = process.env;
  const relay = readRelay(TURN_URLS, TURN_USERNAME, TURN_PASSWORD);
  if (!relay && (TURN_URLS || TURN_USERNAME || TURN_PASSWORD)) {
    console.error("TURN_URLS, TURN_USERNAME and TURN_PASSWORD must all be filled in correctly. Relay is off.");
  }
  const iceServers = [...STUN, ...(relay ? [relay] : []), ...(await cloudflare())];
  return Response.json({ iceServers }, { headers: { "Cache-Control": "no-store" } });
}
