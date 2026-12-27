import { isVideoId } from "@/lib/youtube";

const DAY = { next: { revalidate: 86400 }, signal: undefined };

/** ?id= gives a title. ?q= searches, when a YouTube key is set. With &music=1 it looks for music only. */
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const id = params.get("id");
  if (isVideoId(id)) {
    const watch = encodeURIComponent(`https://www.youtube.com/watch?v=${id}`);
    const res = await fetch(`https://www.youtube.com/oembed?format=json&url=${watch}`, DAY).catch(() => null);
    const title = res?.ok ? String((await res.json()).title ?? "") : "";
    return Response.json({ title: title || "YouTube video" });
  }

  const q = params.get("q")?.trim().slice(0, 100);
  const key = process.env.YOUTUBE_API_KEY;
  if (!q || !key) return Response.json({ error: "Search is not set up" }, { status: 400 });
  const query = new URLSearchParams({
    part: "snippet", type: "video", videoEmbeddable: "true", maxResults: "8", q, key,
  });
  if (params.get("music") === "1") query.set("videoCategoryId", "10");
  const res = await fetch(`https://www.googleapis.com/youtube/v3/search?${query}`, DAY).catch(() => null);
  if (!res?.ok) return Response.json({ error: "YouTube search failed" }, { status: 502 });
  const { items = [] } = await res.json();
  return Response.json({
    items: items
      .filter((x: any) => isVideoId(x.id?.videoId))
      .map((x: any) => ({
        id: x.id.videoId,
        // The API sends titles with HTML entities.
        title: String(x.snippet.title)
          .replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&"),
        by: String(x.snippet.channelTitle),
      })),
  });
}
