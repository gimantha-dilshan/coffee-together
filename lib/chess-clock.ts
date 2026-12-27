import type { ChessGame, Seat } from "./games.ts";

// Everybody works the clock out from the last move, so a running clock
// sends nothing. `left` is what each side had when `since` was written.
export type ChessTime = { base: number; inc: number };
export type ChessEnd = { why: "time" | "resign" | "draw"; winner: 0 | 1 | null };
export type Clock = { time: ChessTime; left: [number, number]; since: number | null };
export type Side = 0 | 1;

const MIN = 60_000;
export const TIMES: { name: string; time: ChessTime | null }[] = [
  { name: "No timer", time: null },
  { name: "3 min", time: { base: 3 * MIN, inc: 0 } },
  { name: "5 min", time: { base: 5 * MIN, inc: 0 } },
  { name: "10 min", time: { base: 10 * MIN, inc: 0 } },
  { name: "15 min + 10 s", time: { base: 15 * MIN, inc: 10_000 } },
];
export const TEN: ChessTime = { base: 10 * MIN, inc: 0 };

const within = (n: unknown, low: number, high: number): n is number =>
  typeof n === "number" && Number.isFinite(n) && n >= low && n <= high;

/** The clock of a game, or null when it has none or the numbers make no sense. */
export function readClock(g: ChessGame): Clock | null {
  const t = g.time;
  if (!t || !within(t.base, 1000, 180 * MIN) || !within(t.inc, 0, MIN)) return null;
  const left = [0, 1].map((i) => {
    const ms = Array.isArray(g.left) ? g.left[i] : undefined;
    // Quick moves with extra seconds can take you above the starting time.
    return within(ms, 0, 24 * 60 * MIN) ? ms : t.base;
  }) as [number, number];
  return { time: { base: t.base, inc: t.inc }, left, since: within(g.since, 1, Number.MAX_SAFE_INTEGER) ? g.since : null };
}

export const timeLeft = (c: Clock, side: Side, turn: Side, at: number): number =>
  side === turn && c.since !== null ? Math.max(0, c.left[side] - Math.max(0, at - c.since)) : c.left[side];

export const lowAt = (c: Clock) => Math.min(30_000, c.time.base / 10);

/** Each side's first move is free. The clock runs from White's second turn, while both seats are taken. */
const runs = (plies: number, seats: [Seat, Seat]) => plies >= 2 && !!seats[0] && !!seats[1];

type Fields = Pick<ChessGame, "left" | "since">;
const spent = (c: Clock, turn: Side, at: number) =>
  c.left.map((ms, i) => (i === turn ? timeLeft(c, turn, turn, at) : ms)) as [number, number];

/** Clock fields after a move. `plies` counts the moves before it. */
export function afterMove(g: ChessGame, plies: number, at: number, over: boolean): Fields {
  const c = readClock(g);
  if (!c) return {};
  const turn = (plies % 2) as Side;
  const left = spent(c, turn, at);
  if (c.since !== null) left[turn] += c.time.inc;
  return { left, since: !over && runs(plies + 1, g.seats) ? at : null };
}

/** Clock fields when someone sits down or stands up: an empty seat stops the time. */
export function afterSeat(g: ChessGame, plies: number, at: number, seats: [Seat, Seat]): Fields {
  const c = readClock(g);
  if (!c) return {};
  return { left: spent(c, (plies % 2) as Side, at), since: runs(plies, seats) ? at : null };
}

export function newChess(gid: string, seats: [Seat, Seat], time: ChessTime | null = TEN): ChessGame {
  return { kind: "chess", gid, seats, moves: [], time, left: time ? [time.base, time.base] : [0, 0], since: null };
}

type Piece = { type: string; color: string };

/** A king alone, or with one bishop, one knight or two knights, cannot force mate. */
export function canMate(pieces: Piece[], color: "w" | "b"): boolean {
  const own = pieces.filter((p) => p.color === color && p.type !== "k").map((p) => p.type).join("");
  return !["", "b", "n", "nn"].includes(own);
}

/** The same answer in every browser, so it does not matter whose arrives first. */
export function timeUp(g: ChessGame, turn: Side, pieces: Piece[]): ChessGame {
  const left = [...(readClock(g)?.left ?? [0, 0])] as [number, number];
  left[turn] = 0;
  const other = (1 - turn) as Side;
  return { ...g, left, since: null, end: { why: "time", winner: canMate(pieces, other ? "b" : "w") ? other : null } };
}

export function readEnd(g: ChessGame): ChessEnd | null {
  const e = g.end;
  if (!e || !["time", "resign", "draw"].includes(e.why)) return null;
  const winner = e.winner === 0 || e.winner === 1 ? e.winner : null;
  if (e.why === "draw") return { why: "draw", winner: null };
  return e.why === "resign" && winner === null ? null : { why: e.why, winner };
}

/** 9:05, and tenths in the last ten seconds. */
export function clockText(ms: number): string {
  if (ms > 0 && ms < 10_000) return `0:0${(Math.floor(ms / 100) / 10).toFixed(1)}`;
  const s = Math.ceil(ms / 1000);
  const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, two = (n: number) => String(n).padStart(2, "0");
  return h ? `${h}:${two(m)}:${two(s % 60)}` : `${m}:${two(s % 60)}`;
}

const ORDER = "pbnrq";
const WORTH: Record<string, number> = { p: 1, n: 3, b: 3, r: 5, q: 9 };

/** What each side has captured, small pieces first. */
export function taken(moves: { color: string; captured?: string }[]): [string[], string[]] {
  const by = (color: string) =>
    moves.flatMap((m) => (m.color === color && m.captured ? [m.captured] : [])).sort((a, b) => ORDER.indexOf(a) - ORDER.indexOf(b));
  return [by("w"), by("b")];
}

/** White's lead in points, counted on the board so that a new queen counts too. */
export const lead = (pieces: Piece[]) =>
  pieces.reduce((sum, p) => sum + (p.color === "w" ? 1 : -1) * (WORTH[p.type] ?? 0), 0);

/** An offer to draw stays open until the other side answers it with a move. */
export type DrawOffer = { gid: string; by: Side; ply: number };
export function openOffer(o: DrawOffer | null | undefined, gid: string, plies: number): Side | null {
  if (!o || o.gid !== gid || (o.by !== 0 && o.by !== 1) || !within(o.ply, 0, plies)) return null;
  for (let ply = o.ply; ply < plies; ply++) if (ply % 2 !== o.by) return null;
  return o.by;
}
