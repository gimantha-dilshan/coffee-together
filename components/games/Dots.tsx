"use client";
import "../../app/board-games.css";
import { useMemo, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { lineAt, LINES, playDots, readDots, SIDE, stepLine, type Dots as Game } from "@/lib/board-games";
import type { Room } from "@/lib/room";
import { PLAYER_NAMES, rematch, Seats } from "./Games";

const ALL = Array.from({ length: LINES }, (_, n) => n);
const DOTS = Array.from({ length: (SIDE + 1) ** 2 }, (_, n) => n);
const spot = (x: number, y: number) => ({ "--x": x, "--y": y }) as CSSProperties;

function where(n: number) {
  const { down, row, col } = lineAt(n);
  if (down) return col < SIDE ? `Left of box ${col + 1} in row ${row + 1}` : `Right of box ${SIDE} in row ${row + 1}`;
  return row < SIDE ? `Top of box ${col + 1} in row ${row + 1}` : `Bottom of box ${col + 1} in row ${SIDE}`;
}

export default function Dots({ room, game: raw }: { room: Room; game: Game }) {
  const game = useMemo(() => readDots(raw), [raw]);
  return game ? <Table room={room} game={game} /> : <p className="game-say" role="alert">This game did not arrive in one piece. Choose another game.</p>;
}

function Table({ room, game }: { room: Room; game: Game }) {
  const { turn, owner, boxes, drawnBy, over } = useMemo(() => playDots(game.lines), [game]);
  const [at, setAt] = useState(0);
  const board = useRef<HTMLDivElement>(null);
  const last = game.lines.at(-1);
  const nameOf = (i: number) => game.seats[i]?.name ?? PLAYER_NAMES.dots[i];
  const myTurn = !over && game.seats[turn]?.uid === room.me.uid;

  const draw = (line: number) => {
    // Look at the room itself: a second tap can come before this redraws.
    const g = readDots(room.game);
    if (room.game?.kind !== "dots" || !g || g.gid !== game.gid || g.lines.includes(line)) return;
    if (g.seats[playDots(g.lines).turn]?.uid !== room.me.uid) return;
    room.set("game", { ...g, lines: [...g.lines, line] });
  };
  const keys = (e: KeyboardEvent) => {
    if (!e.key.startsWith("Arrow")) return;
    e.preventDefault();
    const to = stepLine(at, e.key);
    setAt(to);
    board.current?.querySelector<HTMLElement>(`[data-line="${to}"]`)?.focus();
  };
  // Closing a box keeps the turn, which is easy to miss.
  const again = last !== undefined && drawnBy.get(last) === turn;

  return (
    <>
      <Seats room={room} game={game} turn={over ? null : turn} />
      <div className="r-board">
        <div className="dots" ref={board} role="group" aria-label="Board. Arrow keys move between lines." data-turn={turn} data-mine={myTurn || undefined} onKeyDown={keys}>
          {owner.map((who, i) => who !== null && (
            <span key={i} className="dots-box" data-who={who} style={spot(i % SIDE, Math.floor(i / SIDE))} aria-hidden="true">{[...nameOf(who)][0]?.toUpperCase()}</span>
          ))}
          {ALL.map((n) => {
            const { down, row, col } = lineAt(n);
            const by = drawnBy.get(n);
            return (
              <button
                key={n}
                className="dots-line"
                data-line={n}
                data-down={down || undefined}
                data-drawn={by !== undefined || undefined}
                data-last={last === n || undefined}
                style={spot(col, row)}
                tabIndex={at === n ? 0 : -1}
                aria-disabled={!myTurn || by !== undefined}
                aria-label={`${where(n)}${by !== undefined ? `, drawn by ${nameOf(by)}${last === n ? ", the last line" : ""}` : ""}`}
                onFocus={() => setAt(n)}
                onClick={() => myTurn && draw(n)}
              ><i /></button>
            );
          })}
          {DOTS.map((n) => <span key={n} className="dots-dot" style={spot(n % (SIDE + 1), Math.floor(n / (SIDE + 1)))} />)}
        </div>
      </div>
      <p className="game-say" role="status">
        {over ? `${nameOf(boxes[0] > boxes[1] ? 0 : 1)} wins.`
          : myTurn ? (again ? "You closed a box. Go again." : "Your turn. Draw a line.")
          : again ? `${nameOf(turn)} closed a box and goes again.` : `Waiting for ${nameOf(turn)}.`}
      </p>
      <div className="r-act bg-act">
        <p>Boxes: {nameOf(0)} {boxes[0]}, {nameOf(1)} {boxes[1]}</p>
        {over && <button className="btn" onClick={() => rematch(room, game)}>Play again</button>}
      </div>
    </>
  );
}
