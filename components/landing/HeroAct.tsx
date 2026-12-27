"use client";
import Link from "next/link";
import { StartButton, useRecentRooms } from "@/components/Start";
import { whoWith } from "@/lib/recent";

/** New visitors get two choices. People with a room get a second row, below, so nothing they saw moves. */
export default function HeroAct() {
  const rooms = useRecentRooms();
  const last = rooms[0];
  const who = whoWith(last?.label);
  return (
    <div className="h-act" data-back={last ? "" : undefined}>
      <StartButton />
      <a href="#join">Join with a link</a>
      {last && (
        <div className="h-return">
          <Link href={`/room/${last.code}`} prefetch={false} className="btn cut h-back">
            <span>{who ? <>Back to your room with <bdi>{who}</bdi></> : "Back to your last room"}</span>
          </Link>
          {rooms.length > 1 && <a href="#recent">All your rooms ({rooms.length})</a>}
        </div>
      )}
    </div>
  );
}
