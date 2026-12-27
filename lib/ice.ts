export type IceServer = { urls: string | string[]; username?: string; credential?: string };

/** Finds each browser's public address. Enough for many home networks, not all. */
export const STUN: IceServer[] = [{ urls: ["stun:stun.cloudflare.com:3478", "stun:stun.l.google.com:19302"] }];

const ADDRESS = /^(?:(turns?):)?([a-z0-9](?:[a-z0-9.-]*[a-z0-9])?)(?::(\d{1,5}))?(\?transport=(?:udp|tcp))?$/i;

/**
 * A relay from any provider, out of TURN_URLS, TURN_USERNAME and
 * TURN_PASSWORD. Takes full `turn:` addresses or a bare `host:port`.
 * One bad address makes browsers refuse the whole list, so those are left out.
 */
export function readRelay(urls = "", username = "", credential = ""): IceServer | null {
  const good = urls.split(/[\s,]+/).flatMap((raw) => {
    const [, kind, host, port, transport] = raw.match(ADDRESS) ?? [];
    if (!host || Number(port ?? 1) < 1 || Number(port ?? 1) > 65535) return [];
    const base = `${(kind ?? "turn").toLowerCase()}:${host}${port ? `:${port}` : ""}`;
    if (transport) return [base + transport.toLowerCase()];
    // Some networks block UDP, so offer TCP as well.
    return kind?.toLowerCase() === "turns" ? [`${base}?transport=tcp`] : [base, `${base}?transport=tcp`];
  });
  const [user, pass] = [username.trim(), credential.trim()];
  return good.length && user && pass ? { urls: [...new Set(good)], username: user, credential: pass } : null;
}

/** Asked in the browser. With no answer, the public address servers still work. */
export async function loadIce(): Promise<IceServer[]> {
  try {
    const res = await fetch("/api/ice", { cache: "no-store", signal: AbortSignal.timeout(6000) });
    const { iceServers } = await res.json();
    if (Array.isArray(iceServers) && iceServers.length) return iceServers;
  } catch {}
  return STUN;
}
