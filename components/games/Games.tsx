"use client";
import { useMemo, useState } from "react";
import { Chess, type Square } from "chess.js";
import type { Room } from "@/lib/room";
import { randomId } from "@/lib/code";
import {
  EMPTY_FOUR, fourTurn, fourWin, PAIRS, shuffled,
  type ChessGame, type Four, type Game, type Match, type Pick, type Seat,
} from "@/lib/games";
import FourBoard from "./FourBoard";
import GameArt from "./GameArt";
import Sketch from "./Sketch";

const MENU: { kind: Game["kind"]; name: string; about: string }[] = [
  { kind: "match", name: "Same pick", about: "Two options. Choose in secret, then see who thinks alike. Two or more." },
  { kind: "sketch", name: "Sketch and guess", about: "One person draws, the rest type guesses. Two or more." },
  { kind: "four", name: "Four in a row", about: "Drop discs and line up four. Two players." },
  { kind: "chess", name: "Chess", about: "Full rules, no clock. Two players." },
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
  if (kind === "chess") return { kind, gid, seats, moves: [] };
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
      {game.kind === "match" && <MatchGame room={room} game={game} />}
      {game.kind === "sketch" && <Sketch room={room} game={game} />}
    </div>
  );
}

const PLAYER_NAMES = { four: ["Yellow", "Coral"], chess: ["White", "Black"] };

function Seats({ room, game, turn }: { room: Room; game: Four | ChessGame; turn: 0 | 1 | null }) {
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
            <i className="disc" data-kind={game.kind} data-who={i} />
            <span>{open ? `${PLAYER_NAMES[game.kind][i]} is free` : seat.name}</span>
            {open && mine < 0 && <button className="link" onClick={() => sit(i, { uid: room.me.uid, name: room.me.name })}>Take this seat</button>}
            {mine === i && <button className="link" onClick={() => sit(i, null)}>Stand up</button>}
          </div>
        );
      })}
    </div>
  );
}

function rematch(room: Room, game: Four | ChessGame) {
  // Swap sides so the other person starts.
  room.set("game", fresh(game.kind, room, [game.seats[1], game.seats[0]]));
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

const GLYPH: Record<string, string> = { k: "♚", q: "♛", r: "♜", b: "♝", n: "♞", p: "♟" };
const PIECE: Record<string, string> = { k: "king", q: "queen", r: "rook", b: "bishop", n: "knight", p: "pawn" };

function ChessBoard({ room, game }: { room: Room; game: ChessGame }) {
  const [from, setFrom] = useState<Square | null>(null);
  const chess = useMemo(() => {
    const c = new Chess();
    try {
      for (const m of game.moves) c.move(m);
    } catch {
      // Ignore moves that are not legal: the board stops at the last good one.
    }
    return c;
  }, [game.moves]);
  const turn = chess.turn() === "w" ? 0 : 1;
  const mine = game.seats.findIndex((s) => s?.uid === room.me.uid);
  const over = chess.isGameOver();
  const myTurn = !over && mine === turn;
  const targets = from && myTurn ? chess.moves({ square: from, verbose: true }) : [];
  const lastMove = chess.history({ verbose: true }).at(-1);
  const files = [..."abcdefgh"], ranks = [..."87654321"];
  if (mine === 1) (files.reverse(), ranks.reverse());

  const tap = (sq: Square) => {
    if (!myTurn) return;
    const move = targets.find((m) => m.to === sq);
    if (move) {
      // Promotion is always to a queen. Verbose moves list the queen among four.
      const pick = targets.find((m) => m.to === sq && m.promotion === "q") ?? move;
      room.set("game", { ...game, moves: [...chess.history(), pick.san] });
      setFrom(null);
    } else setFrom(chess.get(sq)?.color === chess.turn() && sq !== from ? sq : null);
  };
  const nameOf = (i: number) => game.seats[i]?.name ?? PLAYER_NAMES.chess[i];
  return (
    <>
      <Seats room={room} game={game} turn={over ? null : turn} />
      <div className="r-board"><div className="chess">
        {ranks.flatMap((r) =>
          files.map((f) => {
            const sq = (f + r) as Square;
            const p = chess.get(sq);
            return (
              <button
                key={sq}
                className="sq"
                data-dark={(f.charCodeAt(0) + Number(r)) % 2 === 0 || undefined}
                data-on={from === sq || undefined}
                data-target={targets.some((m) => m.to === sq) || undefined}
                data-last={lastMove?.from === sq || lastMove?.to === sq || undefined}
                data-color={p?.color}
                aria-label={`${sq}${p ? `, ${p.color === "w" ? "white" : "black"} ${PIECE[p.type]}` : ""}`}
                onClick={() => tap(sq)}
              >
                {p && GLYPH[p.type] + "\uFE0E"}
              </button>
            );
          }),
        )}
      </div></div>
      <p className="game-say" role="status">
        {chess.isCheckmate() ? `Checkmate. ${nameOf(1 - turn)} wins.` : over ? "It's a draw." : `${chess.isCheck() ? "Check. " : ""}${myTurn ? "Your turn." : `Waiting for ${nameOf(turn)}.`}`}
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
