import type { Metadata } from "next";
import { notFound } from "next/navigation";
import RoomPage from "@/components/RoomPage";
import { isRoomCode } from "@/lib/code";
import "../../room.css";
import "../../chat.css";

// A room link is the key to the room, so keep it out of search engines.
export const metadata: Metadata = { title: "Room", robots: { index: false, follow: false } };

export default async function Page({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  if (!isRoomCode(code)) notFound();
  return <RoomPage code={code} search={Boolean(process.env.YOUTUBE_API_KEY)} />;
}
