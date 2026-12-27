import { fromHere, no, tooMany } from "@/lib/guard";
import { isVideoId } from "@/lib/youtube";

// Kept for a day: a search costs 100 of the 10,000 points a key gets per day.
const ask = (url: string) =>
  fetch(url, { next: { revalidate: 86400 }, signal: AbortSignal.timeout(5000) })
    .then((res) => (res.ok ? res.json() : null))
    .catch(() => null);

/** ?id= gives a title. ?q= searches, when a YouTube key is set. */
export async function GET(request: Request) {
  if (!fromHere(request)) return no(403, "Not from this site");
  const params = new URL(request.url).searchParams;
  const id = params.get("id");
  if (isVideoId(id)) {
    if (tooMany(request, "title", 60)) return no(429, "Too many requests");
    const watch = encodeURIComponent(`https://www.youtube.com/watch?v=${id}`);
    const found = await ask(`https://www.youtube.com/oembed?format=json&url=${watch}`);
    return Response.json({ title: String(found?.title ?? "").slice(0, 200) || "YouTube video" });
  }

  const q = params.get("q")?.trim().replace(/\s+/g, " ").toLowerCase().slice(0, 100);
  const key = process.env.YOUTUBE_API_KEY;
  if (!q || !key) return Response.json({ error: "Search is not set up" }, { status: 400 });
  if (tooMany(request, "search", 15)) return no(429, "Too many requests");
  const query = new URLSearchParams({
    part: "snippet", type: "video", videoEmbeddable: "true", maxResults: "8", q, key,
  });
  const found = await ask(`https://www.googleapis.com/youtube/v3/search?${query}`);
  if (!found) return Response.json({ error: "YouTube search failed" }, { status: 502 });
  const { items = [] } = found;
  return Response.json({
    items: items
      .filter((x: any) => isVideoId(x.id?.videoId))
      .map((x: any) => ({
        id: x.id.videoId,
        // The API sends titles with HTML entities.
        title: String(x.snippet.title)
          .replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&").slice(0, 200),
        by: String(x.snippet.channelTitle),
      })),
  });
}
