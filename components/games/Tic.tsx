"use client";
import "../../app/board-games.css";
import { useMemo, useRef, useState, type KeyboardEvent } from "react";
import { moveTic, playTic, readTic, stepTic, type Tic as Game } from "@/lib/board-games";
import type { Room } from "@/lib/room";
import { PLAYER_NAMES, rematch, Seats } from "./Games";

/** X is made of two strokes and O is a ring, so nobody has to go by the colour. */
export const Mark = ({ who }: { who: 0 | 1 }) => (
  <svg viewBox="0 0 48 48" aria-hidden="true">
    {who ? <circle cx="24" cy="24" r="16" /> : <path d="m9 9 30 30M39 9 9 39" />}
  </svg>
);

const middle = (cell: number) => [(cell % 3) * 100 + 50, Math.floor(cell / 3) * 100 + 50];
/** From just outside the first mark to just outside the last. */
function strike(line: number[]) {
  const [x, y] = middle(line[0]), [a, b] = middle(line[2]);
  const dx = Math.sign(a - x) * 38, dy = Math.sign(b - y) * 38;
  return `M${x - dx} ${y - dy}L${a + dx} ${b + dy}`;
}

export default function Tic({ room, game: raw }: { room: Room; game: Game }) {
  const game = useMemo(() => readTic(raw), [raw]);
  return game ? <Table room={room} game={game} /> : <p className="game-say" role="alert">This game did not arrive in one piece. Choose another game.</p>;
}

function Table({ room, game }: { room: Room; game: Game }) {
  const { turn, owner, last, line, over } = useMemo(() => playTic(game.moves), [game]);
  const [at, setAt] = useState(4);
  const board = useRef<HTMLDivElement>(null);
  const nameOf = (i: number) => game.seats[i]?.name ?? PLAYER_NAMES.tic[i];
  const winsOf = (i: number) => game.won.filter((uid) => uid === game.seats[i]?.uid).length;
  const myTurn = !over && game.seats[turn]?.uid === room.me.uid;

  const put = (cell: number) => {
    // Look at the room itself: a second tap can come before this redraws.
    const g = room.game?.kind === "tic" ? readTic(room.game) : null;
    const next = g?.gid === game.gid && moveTic(g, cell, room.me.uid);
    if (next) room.set("game", next);
  };
  const keys = (e: KeyboardEvent) => {
    if (!e.key.startsWith("Arrow")) return;
    e.preventDefault();
    const to = stepTic(at, e.key);
    setAt(to);
    board.current?.querySelectorAll("button")[to]?.focus();
  };

  return (
    <>
      <Seats room={room} game={game} turn={over ? null : turn} />
      <div className="r-board">
        <div className="tic" ref={board} role="group" aria-label="Board. Arrow keys move between squares." data-turn={turn} data-won={!!line || undefined} onKeyDown={keys}>
          {owner.map((who, i) => (
            <button
              key={i}
              className="tic-cell"
              data-who={who ?? undefined}
              data-last={last === i || undefined}
              data-win={line?.includes(i) || undefined}
              tabIndex={at === i ? 0 : -1}
              aria-disabled={!myTurn || who !== null}
              aria-label={`Row ${Math.floor(i / 3) + 1}, column ${(i % 3) + 1}, ${who === null ? "empty" : PLAYER_NAMES.tic[who]}${line?.includes(i) ? ", in the winning line" : ""}`}
              onFocus={() => setAt(i)}
              onClick={() => put(i)}
            >
              {who !== null ? <Mark who={who} /> : myTurn && <Mark who={turn} />}
            </button>
          ))}
          {line && <svg className="tic-line" viewBox="0 0 300 300" aria-hidden="true"><path pathLength="1" d={strike(line)} /></svg>}
        </div>
      </div>
      <p className="game-say" role="status">
        {line ? `${nameOf(turn ? 0 : 1)} wins.` : over ? "Board full. It's a draw."
          : myTurn ? `Your turn. You are ${PLAYER_NAMES.tic[turn]}.` : `Waiting for ${nameOf(turn)}.`}
      </p>
      <div className="r-act bg-act">
        {game.won.length > 0 && <p>Rounds won: {nameOf(0)} {winsOf(0)}, {nameOf(1)} {winsOf(1)}</p>}
        {over && <button className="btn" onClick={() => rematch(room, game)}>Play again</button>}
      </div>
    </>
  );
}
