"use client";
import type { Room } from "@/lib/room";
import { newChess } from "@/lib/chess-clock";
import { randomId } from "@/lib/code";
import { freshDare, freshKnow } from "@/lib/talk-games";
import {
  EMPTY_FOUR, fourTurn, fourWin, PAIRS, shuffled,
  type ChessGame, type Four, type Game, type Match, type Pick, type Seat,
} from "@/lib/games";
import { PAIR_COUNT } from "@/lib/board-games";
import { freshWords } from "@/lib/words-game";
import ChessBoard from "./Chess";
import FourBoard from "./FourBoard";
import GameArt from "./GameArt";
import Dare from "./Dare";
import Dots from "./Dots";
import Know from "./Know";
import Memory from "./Memory";
import Sketch from "./Sketch";
import Tic, { Mark } from "./Tic";
import Words from "./Words";

const MENU: { kind: Game["kind"]; name: string; about: string }[] = [
  { kind: "match", name: "Same pick", about: "Two options. Choose in secret, then see who thinks alike. Two or more." },
  { kind: "know", name: "Know me", about: "One of you answers in secret, the rest guess. Two or more." },
  { kind: "dare", name: "Truth or dare", about: "Take turns with kind questions and silly dares. Two or more." },
  { kind: "sketch", name: "Sketch and guess", about: "One person draws, the rest type guesses. Two or more." },
  { kind: "words", name: "Girl, boy, flower, fruit", about: "One letter. Race to write a word for every box. Two or more." },
  { kind: "tic", name: "Tic tac toe", about: "Get three in a row. Quick rounds. Two players." },
  { kind: "four", name: "Four in a row", about: "Drop discs and line up four. Two players." },
  { kind: "memory", name: "Memory", about: "Turn two cards and find the pairs. Two players." },
  { kind: "dots", name: "Dots and boxes", about: "Draw lines, close boxes, keep the turn. Two players." },
  { kind: "chess", name: "Chess", about: "Full rules, with a clock if you want one. Two players." },
];

export const people = (room: Room) => {
  const seen = new Map<string, string>();
  for (const p of room.peers) seen.set(p.uid, p.name);
  return [...seen].map(([uid, name]) => ({ uid, name }));
};

function fresh(kind: Game["kind"], room: Room, seats: [Seat, Seat]): Game {
  const gid = randomId(8);
  const me = { uid: room.me.uid, name: room.me.name };
  if (kind === "four") return { kind, gid, seats, cells: EMPTY_FOUR, last: -1 };
  if (kind === "chess") return newChess(gid, seats);
  if (kind === "memory") return { kind, gid, seats, deck: shuffled(PAIR_COUNT * 2).map((n) => n >> 1), flips: [], at: 0 };
  if (kind === "dots") return { kind, gid, seats, lines: [] };
  if (kind === "tic") return { kind, gid, seats, moves: [], won: [] };
  if (kind === "know") return freshKnow(gid, me);
  if (kind === "dare") return freshDare(gid, me);
  if (kind === "words") return freshWords(gid);
  if (kind === "match") return { kind, gid, round: 0, order: shuffled(PAIRS.length), same: 0, done: 0 };
  return { kind, gid, round: 0, phase: "ready", drawer: me, letters: "", word: null, endsAt: 0, solved: [], scores: {} };
}

export default function Games({ room }: { room: Room }) {
  const game = room.game;
  const start = (kind: Game["kind"]) => {
    if (kind === "sketch") room.clearInk();
    // The two people who have been here longest get the seats.
    const [a, b] = people(room);
    room.set("game", fresh(kind, room, [a ?? null, b ?? null]));
  };
  if (!game) {
    return (
      <div className="games-menu">
        <h2>Pick a game</h2>
        <ul>
          {MENU.map((g) => (
            <li key={g.kind}>
              <button onClick={() => start(g.kind)}>
                <GameArt kind={g.kind} />
                <span><strong>{g.name}</strong>{g.about}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    );
  }
  return (
    <div className="game" data-kind={game.kind}>
      <header className="game-head">
        <h2>{MENU.find((g) => g.kind === game.kind)?.name}</h2>
        <button className="link" onClick={() => room.set("game", null)}>Choose another game</button>
      </header>
      {game.kind === "four" && <FourGame room={room} game={game} />}
      {game.kind === "chess" && <ChessBoard room={room} game={game} />}
      {game.kind === "memory" && <Memory room={room} game={game} />}
      {game.kind === "dots" && <Dots room={room} game={game} />}
      {game.kind === "tic" && <Tic room={room} game={game} />}
      {game.kind === "match" && <MatchGame room={room} game={game} />}
      {game.kind === "know" && <Know key={game.gid} room={room} game={game} />}
      {game.kind === "dare" && <Dare key={game.gid} room={room} game={game} />}
      {game.kind === "sketch" && <Sketch room={room} game={game} />}
      {game.kind === "words" && <Words room={room} game={game} />}
    </div>
  );
}

type Seated = Extract<Game, { seats: [Seat, Seat] }>;
export const PLAYER_NAMES = { memory: ["Yellow", "Coral"], dots: ["Yellow", "Coral"], four: ["Yellow", "Coral"], tic: ["X", "O"], chess: ["White", "Black"] };

export function Seats({ room, game, turn }: { room: Room; game: Seated; turn: 0 | 1 | null }) {
  const mine = game.seats.findIndex((s) => s?.uid === room.me.uid);
  const here = new Set(room.peers.map((p) => p.uid));
  const sit = (i: number, seat: Seat) => {
    const seats = [...game.seats] as [Seat, Seat];
    seats[i] = seat;
    room.set("game", { ...game, seats });
  };
  return (
    <div className="seats">
      {game.seats.map((seat, i) => {
        const open = !seat || !here.has(seat.uid);
        return (
          <div key={i} className="seat" data-turn={turn === i || undefined}>
            <i className="disc" data-kind={game.kind} data-who={i}>{game.kind === "tic" && <Mark who={i as 0 | 1} />}</i>
            <span>{open ? `${PLAYER_NAMES[game.kind][i]} is free` : seat.name}</span>
            {open && mine < 0 && <button className="link" onClick={() => sit(i, { uid: room.me.uid, name: room.me.name })}>Take this seat</button>}
            {mine === i && <button className="link" onClick={() => sit(i, null)}>Stand up</button>}
          </div>
        );
      })}
    </div>
  );
}

export function rematch(room: Room, game: Seated) {
  // Swap sides so the other person starts.
  const next = fresh(game.kind, room, [game.seats[1], game.seats[0]]);
  room.set("game", next.kind === "tic" && game.kind === "tic" ? { ...next, won: game.won } : next);
}

function FourGame({ room, game }: { room: Room; game: Four }) {
  const win = fourWin(game.cells);
  const full = !game.cells.includes(".");
  const turn = fourTurn(game.cells);
  const over = !!win || full;
  const winner = win ? game.seats[Number(game.cells[win[0]])]?.name ?? PLAYER_NAMES.four[Number(game.cells[win[0]])] : null;
  const myTurn = !over && game.seats[turn]?.uid === room.me.uid;
  return (
    <>
      <Seats room={room} game={game} turn={over ? null : turn} />
      <div className="r-board"><FourBoard cells={game.cells} last={game.last} disabled={!myTurn} onDrop={(cells, last) => room.set("game", { ...game, cells, last })} /></div>
      <p className="game-say" role="status">
        {winner ? `${winner} wins.` : full ? "Board full. It's a draw." : myTurn ? "Your turn." : `Waiting for ${game.seats[turn]?.name ?? PLAYER_NAMES.four[turn]}.`}
      </p>
      {over && <button className="btn r-act" onClick={() => rematch(room, game)}>Play again</button>}
    </>
  );
}

function MatchGame({ room, game }: { room: Room; game: Match }) {
  const pair = PAIRS[game.order[game.round % game.order.length]] ?? PAIRS[0];
  const all = people(room);
  const pickOf = (uid: string) => {
    const p = room.get<Pick>(`pick:${uid}`);
    return p && p.gid === game.gid && p.round === game.round ? p.choice : null;
  };
  const picks = all.map((p) => ({ ...p, choice: pickOf(p.uid) }));
  const mine = pickOf(room.me.uid);
  const waiting = picks.filter((p) => p.choice === null);
  const open = all.length > 1 && waiting.length === 0;
  const same = open && picks.every((p) => p.choice === picks[0].choice);
  const next = () =>
    room.set("game", { ...game, round: game.round + 1, done: game.done + 1, same: game.same + (same ? 1 : 0) });
  return (
    <div className="match">
      <div className="match-pair">
        {([0, 1] as const).map((i) => (
          <button
            key={i}
            className="paper"
            aria-pressed={mine === i}
            disabled={open}
            onClick={() => room.set(`pick:${room.me.uid}`, { gid: game.gid, round: game.round, choice: i } satisfies Pick)}
          >
            <strong>{pair[i]}</strong>
            <span className="match-who">
              {open && picks.filter((p) => p.choice === i).map((p) => <b key={p.uid} className={`hue-${room.hue(p.uid) % 6}`}>{p.name}</b>)}
            </span>
          </button>
        ))}
      </div>
      <p className="game-say" role="status">
        {all.length < 2 ? "This needs one more person. Share the room link."
          : open ? (same ? "Same pick!" : "You differ on this one.")
          : mine === null ? "Pick one. Nobody sees it until everyone has chosen."
          : `Waiting for ${waiting.map((p) => p.name).join(", ")}.`}
      </p>
      <div className="r-act">
        {open && <button className="btn" onClick={next}>Next question</button>}
        {game.done > 0 && <p className="quiet">Same pick on {game.same} of {game.done} so far.</p>}
      </div>
    </div>
  );
}
