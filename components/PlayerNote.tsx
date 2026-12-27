import type { Room } from "@/lib/room";
import { actWords, shorten } from "@/lib/tv-act";
import Cup from "./Cup";

/** Says who just touched the video. The empty box stays, so screen readers hear each new label. */
export default function PlayerNote({ room }: { room: Room }) {
  const note = room.tvNote;
  const peer = note && room.peers.find((p) => p.peerId === note.by);
  const name = note?.by === room.me.peerId ? room.me.name : note?.name ?? "";
  return (
    <div className="player-act" role="status">
      {note && (
        <p key={note.id} className="paper">
          <span aria-hidden="true"><Cup hue={room.hue(peer?.uid ?? room.me.uid)} size="1.5rem">{[...name][0]?.toUpperCase()}</Cup></span>
          <span><b>{note.by === room.me.peerId ? "You" : shorten(name, 18)}</b> {actWords(note.act, room.thing)}</span>
        </p>
      )}
    </div>
  );
}
