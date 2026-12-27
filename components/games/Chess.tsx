"use client";
import { useEffect, useMemo, useState } from "react";
import { Chess, type Square } from "chess.js";
import type { Room } from "@/lib/room";
import {
  afterMove, afterSeat, clockText, lead, lowAt, newChess, openOffer, readClock, readEnd, taken, timeLeft, timeUp, TIMES,
  type Clock, type DrawOffer, type Side,
} from "@/lib/chess-clock";
import { now } from "@/lib/clock";
import { randomId } from "@/lib/code";
import type { ChessGame, Seat } from "@/lib/games";
import "../../app/chess.css";

const GLYPH: Record<string, string> = { k: "♚", q: "♛", r: "♜", b: "♝", n: "♞", p: "♟" };
const PIECE: Record<string, string> = { k: "king", q: "queen", r: "rook", b: "bishop", n: "knight", p: "pawn" };
const SIDES = ["White", "Black"] as const;
/** The player's own browser calls time. The opponent's steps in this much later, if that one is gone. */
const GRACE = 1500;
const OFFER = "chess-draw";

function replay(moves: string[]) {
  const c = new Chess();
  try {
    for (const m of moves) c.move(m);
  } catch {
    // Ignore moves that are not legal: the board stops at the last good one.
  }
  return c;
}
const piecesOf = (c: Chess) => c.board().flat().filter((p) => p !== null);

function Time({ clock, side, turn, name }: { clock: Clock; side: Side; turn: Side; name: string }) {
  const [at, setAt] = useState(now);
  const running = clock.since !== null && side === turn;
  useEffect(() => {
    setAt(now());
    if (!running) return;
    const t = setInterval(() => setAt(now()), 100);
    return () => clearInterval(t);
  }, [running, clock.since]);
  const left = timeLeft(clock, side, turn, at);
  return (
    <span className="ch-time" role="timer" aria-label={`Time left for ${name}`} data-run={running || undefined} data-low={left <= lowAt(clock) || undefined}>
      {clockText(left)}
    </span>
  );
}

export default function ChessBoard({ room, game }: { room: Room; game: ChessGame }) {
  const [from, setFrom] = useState<Square | null>(null);
  const [sure, setSure] = useState(false);
  const [warned, setWarned] = useState("");
  const { gid, seats } = game;
  const { chess, history, pieces } = useMemo(() => {
    const chess = replay(game.moves);
    return { chess, history: chess.history({ verbose: true }), pieces: piecesOf(chess) };
  }, [game.moves]);
  const plies = history.length;
  const turn: Side = chess.turn() === "w" ? 0 : 1;
  const mine = seats.findIndex((s) => s?.uid === room.me.uid);
  const end = readEnd(game);
  const over = !!end || chess.isGameOver();
  const myTurn = !over && mine === turn;
  const kept = readClock(game);
  const clock = kept && over ? { ...kept, since: null } : kept;
  const offer = over ? null : openOffer(room.get<DrawOffer>(OFFER), gid, plies);
  const targets = from && myTurn ? chess.moves({ square: from, verbose: true }) : [];
  const lastMove = history.at(-1);
  const files = [..."abcdefgh"], ranks = [..."87654321"];
  if (mine === 1) (files.reverse(), ranks.reverse());

  useEffect(() => setSure(false), [gid, over]);

  // One timer until the flag falls and one for the warning. No messages while the time runs.
  const since = clock?.since ?? null, ends = clock && since !== null ? since + clock.left[turn] : null;
  const low = clock ? lowAt(clock) : 0;
  useEffect(() => {
    if (ends === null || mine < 0) return;
    let flag: ReturnType<typeof setTimeout>;
    const check = () => {
      const g = room.game;
      if (g?.kind !== "chess" || g.gid !== gid || g.since !== since || readEnd(g)) return;
      const wait = ends + (mine === turn ? 0 : GRACE) - now();
      if (wait > 0) flag = setTimeout(check, wait);
      else room.set("game", timeUp(g, turn, pieces));
    };
    check();
    const warn = mine === turn ? setTimeout(() => setWarned(gid), Math.max(0, ends - low - now())) : undefined;
    return () => {
      clearTimeout(flag);
      clearTimeout(warn);
    };
  }, [room, gid, ends, since, turn, mine, low, pieces]);

  const tap = (sq: Square) => {
    if (!myTurn) return;
    const move = targets.find((m) => m.to === sq);
    if (!move) return setFrom(chess.get(sq)?.color === chess.turn() && sq !== from ? sq : null);
    setFrom(null);
    const at = now();
    if (clock && timeLeft(clock, turn, turn, at) <= 0) return room.set("game", timeUp(game, turn, pieces));
    // Promotion is always to a queen. Verbose moves list the queen among four.
    const pick = targets.find((m) => m.to === sq && m.promotion === "q") ?? move;
    const next = replay([...chess.history(), pick.san]);
    room.set("game", { ...game, moves: next.history(), ...afterMove(game, plies, at, next.isGameOver()) });
  };
  const sit = (i: number, seat: Seat) => {
    const to = [...seats] as [Seat, Seat];
    to[i] = seat;
    room.set("game", { ...game, seats: to, ...(!over && afterSeat(game, plies, now(), to)) });
  };
  const finish = (why: "resign" | "draw") => {
    const winner = why === "resign" ? ((1 - mine) as Side) : null;
    room.set("game", { ...game, ...afterSeat(game, plies, now(), [null, null]), end: { why, winner } });
  };

  const nameOf = (i: number) => seats[i]?.name ?? SIDES[i];
  const here = new Set(room.peers.map((p) => p.uid));
  const caught = taken(history), ahead = lead(pieces);
  const player = (side: Side) => {
    const seat = seats[side], open = !seat || !here.has(seat.uid);
    const more = side ? -ahead : ahead;
    const got = caught[side].map((p) => PIECE[p]).join(", ");
    return (
      <div className="ch-player" data-turn={(!over && turn === side) || undefined}>
        <i className="disc" data-kind="chess" data-who={side} />
        <p className="ch-name">
          <b>{seat ? seat.name : `${SIDES[side]} is free`}</b>
          {seat && <span className="sr">, {SIDES[side]}</span>}
          {seat && open && <span className="ch-away">away</span>}
          {open && mine < 0 && <button className="link" onClick={() => sit(side, { uid: room.me.uid, name: room.me.name })}>Take this seat</button>}
          {mine === side && <button className="link" onClick={() => sit(side, null)}>Stand up</button>}
        </p>
        <p className="ch-got">
          {got && <span className="sr">Has taken: {got}. </span>}
          <span aria-hidden="true">
            {caught[side].map((p, i) => <i key={i} data-color={side ? "w" : "b"} data-new={(i > 0 && caught[side][i - 1] !== p) || undefined}>{GLYPH[p] + "\uFE0E"}</i>)}
          </span>
          {more > 0 && <span className="ch-lead">+{more}<span className="sr"> points ahead</span></span>}
        </p>
        {clock && <Time clock={clock} side={side} turn={turn} name={nameOf(side)} />}
      </div>
    );
  };

  const near: Side = mine === 1 ? 1 : 0, far = (1 - near) as Side;
  const full = !!seats[0] && !!seats[1];
  const loser = end?.winner == null ? turn : 1 - end.winner;
  const result = end?.why === "resign" ? `${nameOf(loser)} resigned. ${nameOf(end.winner!)} wins.`
    : end?.why === "draw" ? "Both agreed to a draw."
    : end ? end.winner === null
      ? `${nameOf(turn)} ran out of time, but ${nameOf(1 - turn)} has too few pieces to win. It's a draw.`
      : `${nameOf(loser)} ran out of time. ${nameOf(end.winner)} wins.`
    : chess.isCheckmate() ? `Checkmate. ${nameOf(1 - turn)} wins.`
    : chess.isStalemate() ? "No legal move left. It's a draw."
    : "It's a draw.";
  const say = over ? result
    : `${chess.isCheck() ? "Check. " : ""}${myTurn ? "Your turn." : `Waiting for ${nameOf(turn)}.`}`;

  return (
    <>
      <div className="r-board"><div className="ch-set">
        {player(far)}
        <div className="chess">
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
        </div>
        {player(near)}
      </div></div>
      <p className="game-say" role="status">{say}</p>
      <p className="sr" role="status">{warned === gid && !over ? `${Math.round(low / 1000)} seconds left on your clock.` : ""}</p>
      <div className="r-act ch-act">
        {over && <button className="btn" onClick={() => room.set("game", newChess(randomId(8), [seats[1], seats[0]], clock?.time ?? null))}>Play again</button>}
        {!over && plies === 0 && mine >= 0 && (
          <div role="group" aria-labelledby="ch-times">
            <p id="ch-times">Time for each player</p>
            <div className="ch-row">
              {TIMES.map(({ name, time }) => (
                <button
                  key={name}
                  className="quiet-btn ch-btn"
                  aria-pressed={clock?.time.base === time?.base && clock?.time.inc === time?.inc}
                  onClick={() => room.set("game", newChess(gid, seats, time))}
                >{name}</button>
              ))}
            </div>
          </div>
        )}
        {!over && clock && plies < 2 && <p className="quiet">The clock starts once you have both made a move.</p>}
        {!over && clock && plies >= 2 && !full && <p className="quiet">The clock waits until both seats are taken.</p>}
        {!over && plies > 0 && mine >= 0 && (
          sure ? (
            <div className="ch-row" role="group" aria-label="Resign this game?">
              <button className="btn" onClick={() => finish("resign")}>Yes, resign</button>
              <button className="quiet-btn ch-btn" autoFocus onClick={() => setSure(false)}>Keep playing</button>
            </div>
          ) : offer !== null && offer !== mine ? (
            <div role="group" aria-label="Draw offer">
              <p role="status">{nameOf(offer)} offers a draw.</p>
              <div className="ch-row">
                <button className="btn" onClick={() => finish("draw")}>Accept</button>
                <button className="quiet-btn ch-btn" onClick={() => room.set(OFFER, null)}>Decline</button>
              </div>
            </div>
          ) : (
            <div className="ch-row">
              <button className="quiet-btn ch-btn" onClick={() => setSure(true)}>Resign</button>
              {offer === mine
                ? <span className="quiet" role="status">Draw offered</span>
                : full && <button className="quiet-btn ch-btn" onClick={() => room.set(OFFER, { gid, by: mine as Side, ply: plies } satisfies DrawOffer)}>Offer a draw</button>}
            </div>
          )
        )}
      </div>
    </>
  );
}
