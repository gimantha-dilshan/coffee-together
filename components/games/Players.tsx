"use client";
import type { Room } from "@/lib/room";
import Cup from "../Cup";
import { people } from "./Games";

export const Initial = ({ name }: { name: string }) => <span aria-hidden="true">{[...name][0]?.toUpperCase()}</span>;

/** Someone's browser sent a game this one cannot read. */
export const Broken = () => <p className="game-say" role="status">This game got mixed up. Choose another game, then start it again.</p>;

/** Everyone at the table with their points. The person whose turn it is gets the lit row. */
export default function Players({ room, scores, turn, ready, unit }: {
  room: Room;
  scores: Record<string, { points: number }>;
  turn: string;
  ready?: (uid: string) => boolean;
  unit: string;
}) {
  return (
    <ul className="talk-players" aria-label="Players">
      {people(room).map((p) => (
        <li key={p.uid} data-turn={p.uid === turn || undefined}>
          <Cup hue={room.hue(p.uid)} size="2rem"><Initial name={p.name} /></Cup>
          <span>{p.uid === room.me.uid ? "You" : p.name}</span>
          <small>{ready?.(p.uid) ? "Has picked" : `${scores[p.uid]?.points ?? 0} ${unit}`}</small>
        </li>
      ))}
    </ul>
  );
}
