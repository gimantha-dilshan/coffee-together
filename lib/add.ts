import type { Room } from "./room.ts";

export async function addVideo(room: Room, id: string, title?: string) {
  if (!title) {
    const res = await fetch(`/api/youtube?id=${id}`).catch(() => null);
    title = res?.ok ? ((await res.json()) as { title: string }).title : "YouTube video";
  }
  room.enqueue(id, title);
}
