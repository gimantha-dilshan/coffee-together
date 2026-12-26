export const dynamic = "force-dynamic";

const STUN = [{ urls: ["stun:stun.cloudflare.com:3478", "stun:stun.l.google.com:19302"] }];

/** Servers that help two browsers find each other. */
export async function GET() {
  const id = process.env.CLOUDFLARE_TURN_KEY_ID;
  const token = process.env.CLOUDFLARE_TURN_API_TOKEN;
  if (id && token) {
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
      if (res.ok) {
        const { iceServers } = await res.json();
        return Response.json({ iceServers: [iceServers].flat() });
      }
      console.error("TURN credentials failed:", res.status);
    } catch (error) {
      console.error("TURN credentials failed:", error);
    }
  }
  return Response.json({ iceServers: STUN });
}
