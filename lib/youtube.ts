export const isVideoId = (s: unknown): s is string =>
  typeof s === "string" && /^[\w-]{11}$/.test(s);

export function readVideoId(input: string): string | null {
  const text = input.trim();
  if (isVideoId(text)) return text;
  let url: URL;
  try {
    url = new URL(/^https?:\/\//i.test(text) ? text : `https://${text}`);
  } catch {
    return null;
  }
  const host = url.hostname.replace(/^(www|m|music)\./, "");
  const parts = url.pathname.split("/").filter(Boolean);
  let id: string | null | undefined;
  if (host === "youtu.be") id = parts[0];
  else if (host === "youtube.com" || host === "youtube-nocookie.com") {
    id = ["shorts", "live", "embed", "v"].includes(parts[0]) ? parts[1] : url.searchParams.get("v");
  }
  return isVideoId(id) ? id : null;
}

export function clockLabel(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const ss = String(s % 60).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${ss}` : `${m}:${ss}`;
}

export const readClock = (label: string) =>
  label.split(":").reduce((total, part) => total * 60 + Number(part), 0);
