"use client";
import "../../app/board-games.css";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { MISS_MS, playMemory, readMemory, type Memory as Game } from "@/lib/board-games";
import { now } from "@/lib/clock";
import type { Room } from "@/lib/room";
import { PLAYER_NAMES, rematch, Seats } from "./Games";

const DARK = "#4a2617", YELLOW = "#ffc93c", CORAL = "#ff8f70", RED = "#a3391a", GREEN = "#2c6b5c", WOOD = "#c98350";

const FACES: { name: string; art: ReactNode }[] = [
  { name: "coffee cup", art: <><path fill="none" stroke={YELLOW} strokeWidth="4" d="M33 21h4a5 5 0 0 1 0 11h-5" /><path fill={YELLOW} d="M9 17h25v14a9 9 0 0 1-9 9h-7a9 9 0 0 1-9-9z" /><path fill={DARK} d="M9 15h25v5H9z" /><path fill="none" stroke={DARK} strokeWidth="2.4" strokeLinecap="round" d="M17 11c-2-3 2-3 0-6M26 11c-2-3 2-3 0-6" /></> },
  { name: "heart", art: <path fill={CORAL} stroke={RED} strokeWidth="2.4" strokeLinejoin="round" d="M24 41C13 32 7 26 7 18c0-10 13-12 17-3 4-9 17-7 17 3 0 8-6 14-17 23z" /> },
  { name: "croissant", art: <><path fill={WOOD} d="M4 32c1-14 9-21 20-21s19 7 20 21c-4 4-8 3-10-2-5-5-15-5-20 0-2 5-6 6-10 2z" /><path fill="none" stroke={DARK} strokeWidth="2.4" strokeLinecap="round" d="m13 15 4 11M24 11v14M35 15l-4 11M7 24l7 5M41 24l-7 5" /></> },
  { name: "love letter", art: <><path fill="#fff" stroke={DARK} strokeWidth="2.4" strokeLinejoin="round" d="M5 12h38v26H5z" /><path fill="none" stroke={DARK} strokeWidth="2.4" strokeLinejoin="round" d="m5 12 19 15 19-15" /><circle cx="24" cy="27" r="5.5" fill={RED} /></> },
  { name: "key", art: <><circle cx="15" cy="17" r="8" fill="none" stroke={GREEN} strokeWidth="5.5" /><path fill="none" stroke={GREEN} strokeWidth="5.5" d="m21 23 18 18M31 33l6-6M37 39l5-5" /></> },
  { name: "umbrella", art: <><path fill="none" stroke={DARK} strokeWidth="3" strokeLinecap="round" d="M24 6v31c0 6 8 6 8 0" /><path fill={CORAL} d="M4 26C5 2 43 2 44 26c-4-4-9-4-13 0-4-4-10-4-14 0-4-4-9-4-13 0z" /><path fill={RED} d="M17 26c0-9 3-15 7-18 4 3 7 9 7 18-4-4-10-4-14 0z" /></> },
  { name: "moon", art: <><path fill="#1b443a" d="M4 4h40v40H4z" /><path fill={YELLOW} d="M29 9a16 16 0 1 0 10 23A14 14 0 0 1 29 9z" /><circle cx="36" cy="14" r="2" fill="#fbf6ea" /><circle cx="38" cy="23" r="1.5" fill="#fbf6ea" /></> },
  { name: "slice of cake", art: <><path fill={CORAL} d="m5 21 31-9c5 1 7 5 7 9z" /><path fill={YELLOW} d="M5 21h38v18H5z" /><path fill={DARK} d="M5 28h38v4H5z" /><circle cx="33" cy="9" r="4.5" fill={RED} /></> },
  { name: "tulip", art: <><path fill="none" stroke={GREEN} strokeWidth="3.5" d="M24 24v20" /><path fill={GREEN} d="M24 42C13 42 9 35 9 28c9 0 15 5 15 14zM24 42c0-9 6-14 15-14 0 7-4 14-15 14z" /><path fill={RED} d="M13 7l6 5 5-8 5 8 6-5v10c0 12-22 12-22 0z" /></> },
  { name: "film ticket", art: <><path fill={GREEN} d="M4 13h40v7a4 4 0 0 0 0 8v7H4v-7a4 4 0 0 0 0-8z" /><path stroke="#fbf6ea" strokeWidth="2.4" strokeDasharray="3 3" d="M32 13v22" /><path fill={YELLOW} d="m13 17 12 7-12 7z" /></> },
];

export default function Memory({ room, game: raw }: { room: Room; game: Game }) {
  const game = useMemo(() => readMemory(raw), [raw]);
  return game ? <Table room={room} game={game} /> : <p className="game-say" role="alert">This game did not arrive in one piece. Choose another game.</p>;
}

function Table({ room, game }: { room: Room; game: Game }) {
  const { turn, owner, open, miss, pairs, over } = useMemo(() => playMemory(game.deck, game.flips), [game]);
  // Every browser closes a miss by itself, so nobody has to stay for it.
  const move = `${game.gid}:${game.flips.length}`;
  const [closed, setClosed] = useState("");
  const missed = !!miss;
  useEffect(() => {
    if (!missed) return;
    const wait = Math.min(MISS_MS, Math.max(0, game.at + MISS_MS - now()));
    const t = setTimeout(() => setClosed(move), wait);
    return () => clearTimeout(t);
  }, [move, missed, game.at]);
  const showing = missed && closed !== move;

  const nameOf = (i: number) => game.seats[i]?.name ?? PLAYER_NAMES.memory[i];
  const myTurn = !over && game.seats[turn]?.uid === room.me.uid;
  const flip = (card: number) => {
    // Look at the room itself: a second tap can come before this redraws.
    const g = readMemory(room.game);
    if (room.game?.kind !== "memory" || !g || g.gid !== game.gid || showing) return;
    const at = playMemory(g.deck, g.flips);
    if (at.over || g.seats[at.turn]?.uid !== room.me.uid || at.owner[card] !== null || at.open === card) return;
    if (at.miss && g.flips.length !== game.flips.length) return;
    room.set("game", { ...g, flips: [...g.flips, card], at: now() });
  };
  const say = over
    ? pairs[0] === pairs[1] ? "Five pairs each. It's a draw." : `${nameOf(pairs[0] > pairs[1] ? 0 : 1)} wins.`
    : showing ? "Not a pair."
    : myTurn ? (open === null ? "Your turn. Turn two cards." : "Now find its partner.")
    : `Waiting for ${nameOf(turn)}.`;

  return (
    <>
      <Seats room={room} game={game} turn={over ? null : turn} />
      <div className="r-board">
        <div className="mem" role="group" aria-label="Cards">
          {game.deck.map((face, i) => {
            const mine = owner[i];
            const up = mine !== null || open === i || (showing && miss!.includes(i));
            const can = myTurn && !showing && !up;
            return (
              <button
                key={i}
                className="mem-card"
                data-up={up || undefined}
                data-who={mine ?? undefined}
                aria-disabled={!can}
                aria-label={`Card ${i + 1}, ${up ? FACES[face].name : "face down"}${mine !== null ? `, found by ${nameOf(mine)}` : ""}`}
                onClick={() => can && flip(i)}
              >
                {up
                  ? <svg key="up" viewBox="0 0 48 48" aria-hidden="true">{FACES[face].art}</svg>
                  : <svg key="down" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="11" /></svg>}
              </button>
            );
          })}
        </div>
      </div>
      <p className="game-say" role="status">{say}</p>
      <div className="r-act bg-act">
        <p>Pairs: {nameOf(0)} {pairs[0]}, {nameOf(1)} {pairs[1]}</p>
        {over && <button className="btn" onClick={() => rematch(room, game)}>Play again</button>}
      </div>
    </>
  );
}
