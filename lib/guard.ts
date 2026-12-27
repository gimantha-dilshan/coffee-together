// Small checks for the API routes.

/** False when another website's page is behind the call. Tools outside a browser send neither header and carry no cookies. */
export function fromHere(request: Request): boolean {
  const site = request.headers.get("sec-fetch-site");
  if (site) return site === "same-origin" || (site === "none" && request.method === "GET");
  const origin = request.headers.get("origin");
  if (!origin) return true;
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  return URL.canParse(origin) && new URL(origin).host === host;
}

const MINUTE = 60_000;
const MOST_KEPT = 5000;
const counts = new Map<string, { n: number; until: number }>();

/** An IPv6 home owns many addresses, so only the first half counts. */
function address(request: Request): string {
  const ip = request.headers.get("x-real-ip") ?? request.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "";
  return ip.includes(":") && !ip.includes(".") ? ip.split(":").slice(0, 4).join(":") : ip;
}

/**
 * More than `max` calls in a minute from one address. Each server keeps its own
 * count and forgets it on a restart, and off Vercel the address can be made up.
 * So this slows abuse down. The real limits are the quotas at each provider.
 */
export function tooMany(request: Request, what: string, max: number, now = Date.now()): boolean {
  const key = `${what} ${address(request)}`;
  const old = counts.get(key);
  if (old && old.until > now) return ++old.n > max;
  counts.delete(key);
  if (counts.size >= MOST_KEPT) {
    for (const [k, c] of counts) if (c.until <= now) counts.delete(k);
    if (counts.size >= MOST_KEPT) counts.delete(counts.keys().next().value!);
  }
  counts.set(key, { n: 1, until: now + MINUTE });
  return false;
}

export const no = (status: number, error: string) =>
  Response.json({ error }, { status, headers: { "Cache-Control": "no-store" } });

/** A small JSON body, or null when it is too long, not JSON or not sent as JSON. */
export async function readSmall(request: Request, max = 2000): Promise<any> {
  if (!request.headers.get("content-type")?.startsWith("application/json")) return null;
  const reader = request.body?.getReader();
  if (!reader) return null;
  const parts: Uint8Array[] = [];
  let size = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      if ((size += value.length) > max) {
        await reader.cancel();
        return null;
      }
      parts.push(value);
    }
    return JSON.parse(await new Blob(parts as BlobPart[]).text());
  } catch {
    return null;
  }
}

/** Text the database can store: no control characters, no half emoji. */
export const cleanLabel = (v: unknown, max: number) =>
  typeof v === "string" ? v.replace(/\p{Cc}/gu, " ").slice(0, max).toWellFormed() : "";
