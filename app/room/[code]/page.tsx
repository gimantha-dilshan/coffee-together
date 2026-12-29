import type { Metadata } from "next";
import { notFound } from "next/navigation";
import RoomPage from "@/components/RoomPage";
import { activityEnabled } from "@/lib/activity";
import { isRoomCode } from "@/lib/code";
import { shareCard } from "@/lib/share-card";
import "../../room.css";
import "../../chat.css";

// A room link is the key to the room, so keep it out of search engines.
export const metadata: Metadata = {
  title: "Room",
  robots: { index: false, follow: false },
  ...shareCard("Let's meet on Coffee Together", "Come sit with me. We can watch YouTube in sync, talk, chat and play small games."),
};

export default async function Page({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  if (!isRoomCode(code)) notFound();
  return <RoomPage code={code} search={Boolean(process.env.YOUTUBE_API_KEY)} activity={activityEnabled()} />;
}
