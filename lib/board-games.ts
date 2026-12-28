import type { Seat } from "./games.ts";

// These games keep only the list of moves, in order. Everything else (whose
// turn, who owns what) is worked out from that list, so two browsers with the
// same list always show the same board. Moves that break the rules are skipped.

type Seats = [Seat, Seat];
/** `at` is when the last card was turned (shared clock, ms). */
export type Memory = { kind: "memory"; gid: string; seats: Seats; deck: number[]; flips: number[]; at: number };
export type Dots = { kind: "dots"; gid: string; seats: Seats; lines: number[] };

export const PAIR_COUNT = 10;
export const CARDS = PAIR_COUNT * 2;
/** How long two different cards stay open. */
export const MISS_MS = 1600;
const MAX_FLIPS = 2000;

const isInt = (n: unknown, below: number): n is number => Number.isInteger(n) && (n as number) >= 0 && (n as number) < below;
const readSeat = (s: any): Seat =>
  s && typeof s.uid === "string" && typeof s.name === "string" ? { uid: s.uid, name: s.name.slice(0, 40) } : null;
const readSeats = (s: any): Seats => (Array.isArray(s) ? [readSeat(s[0]), readSeat(s[1])] : [null, null]);

/** Another browser sent this, so check its shape before drawing it. */
export function readMemory(g: any): Memory | null {
  if (typeof g?.gid !== "string" || !Array.isArray(g.deck) || g.deck.length !== CARDS || !Array.isArray(g.flips)) return null;
  const count = Array(PAIR_COUNT).fill(0);
  for (const face of g.deck) {
    if (!isInt(face, PAIR_COUNT)) return null;
    count[face]++;
  }
  if (count.some((n) => n !== 2)) return null;
  return {
    kind: "memory", gid: g.gid, seats: readSeats(g.seats), deck: g.deck,
    flips: g.flips.slice(0, MAX_FLIPS).filter((n: unknown) => isInt(n, CARDS)),
    at: Number.isFinite(g.at) ? g.at : 0,
  };
}

export type MemoryView = {
  turn: 0 | 1;
  /** Who won each card. */
  owner: (0 | 1 | null)[];
  /** The first card of a turn, while the second is still to come. */
  open: number | null;
  /** The two different cards that were just turned. */
  miss: [number, number] | null;
  pairs: [number, number];
  over: boolean;
};

export function playMemory(deck: number[], flips: number[]): MemoryView {
  const owner: MemoryView["owner"] = Array(CARDS).fill(null);
  const pairs: [number, number] = [0, 0];
  let turn: 0 | 1 = 0;
  let open: number | null = null;
  let miss: MemoryView["miss"] = null;
  for (const card of flips) {
    if (owner[card] !== null || card === open) continue;
    miss = null;
    if (open === null) {
      open = card;
      continue;
    }
    if (deck[card] === deck[open]) {
      owner[card] = owner[open] = turn;
      pairs[turn]++;
    } else {
      miss = [open, card];
      turn = turn ? 0 : 1;
    }
    open = null;
  }
  return { turn, owner, open, miss, pairs, over: pairs[0] + pairs[1] === PAIR_COUNT };
}

// Dots and boxes. Lines across come first, row by row, then lines down.
export const SIDE = 5;
const ACROSS = (SIDE + 1) * SIDE;
export const LINES = ACROSS * 2;
export const BOXES = SIDE * SIDE;

/** Row and column of a line. A line across runs right from its dot, a line down runs down from it. */
export const lineAt = (n: number) =>
  n < ACROSS
    ? { down: false, row: Math.floor(n / SIDE), col: n % SIDE }
    : { down: true, row: Math.floor((n - ACROSS) / (SIDE + 1)), col: (n - ACROSS) % (SIDE + 1) };

/** Top, bottom, left and right line of a box. */
export function sidesOf(box: number): number[] {
  const row = Math.floor(box / SIDE), col = box % SIDE;
  const left = ACROSS + row * (SIDE + 1) + col;
  return [row * SIDE + col, (row + 1) * SIDE + col, left, left + 1];
}

export function readDots(g: any): Dots | null {
  if (typeof g?.gid !== "string" || !Array.isArray(g.lines)) return null;
  const lines = [...new Set<number>(g.lines.slice(0, LINES * 2).filter((n: unknown) => isInt(n, LINES)))];
  return { kind: "dots", gid: g.gid, seats: readSeats(g.seats), lines };
}

export type DotsView = { turn: 0 | 1; owner: (0 | 1 | null)[]; boxes: [number, number]; drawnBy: Map<number, 0 | 1>; over: boolean };

export function playDots(lines: number[]): DotsView {
  const owner: DotsView["owner"] = Array(BOXES).fill(null);
  const boxes: [number, number] = [0, 0];
  const drawnBy = new Map<number, 0 | 1>();
  let turn: 0 | 1 = 0;
  for (const line of lines) {
    if (drawnBy.has(line)) continue;
    drawnBy.set(line, turn);
    let closed = false;
    for (let box = 0; box < BOXES; box++) {
      const sides = sidesOf(box);
      if (owner[box] !== null || !sides.includes(line) || !sides.every((s) => drawnBy.has(s))) continue;
      owner[box] = turn;
      boxes[turn]++;
      closed = true;
    }
    if (!closed) turn = turn ? 0 : 1;
  }
  return { turn, owner, boxes, drawnBy, over: drawnBy.size === LINES };
}

const middle = (n: number) => {
  const { down, row, col } = lineAt(n);
  return down ? [col, row + 0.5] : [col + 0.5, row];
};
/** The closest line in the direction of an arrow key. */
export function stepLine(from: number, key: string): number {
  const way = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] }[key];
  if (!way) return from;
  const [x, y] = middle(from);
  let best = from, least = Infinity;
  for (let n = 0; n < LINES; n++) {
    const [a, b] = middle(n);
    const ahead = (a - x) * way[0] + (b - y) * way[1];
    const aside = Math.abs((a - x) * way[1]) + Math.abs((b - y) * way[0]);
    // Left and right stay in one row; up and down go through the lines between.
    if (ahead <= 0 || (way[0] !== 0 && aside > 0)) continue;
    const cost = ahead + aside * 0.4;
    if (cost < least) [best, least] = [n, cost];
  }
  return best;
}

// Tic tac toe. Cells are 0 to 8, row by row. The first seat is X and always
// starts; "Play again" swaps the seats, so the start goes to the other person.
/** `won` has the uid of the winner of every round so far, so a score belongs to a person and not to a seat. */
export type Tic = { kind: "tic"; gid: string; seats: Seats; moves: number[]; won: string[] };
const MAX_WON = 200;
const THREES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];

export function readTic(g: any): Tic | null {
  if (typeof g?.gid !== "string" || !Array.isArray(g.moves)) return null;
  const moves = [...new Set<number>(g.moves.slice(0, 18).filter((n: unknown) => isInt(n, 9)))];
  const won = Array.isArray(g.won) ? g.won.slice(-MAX_WON).filter((u: unknown) => typeof u === "string" && u.length <= 64) : [];
  return { kind: "tic", gid: g.gid, seats: readSeats(g.seats), moves, won };
}

export type TicView = { turn: 0 | 1; owner: (0 | 1 | null)[]; last: number | null; line: number[] | null; over: boolean };

export function playTic(moves: number[]): TicView {
  const owner: TicView["owner"] = Array(9).fill(null);
  let turn: 0 | 1 = 0, last: number | null = null, line: number[] | null = null;
  for (const cell of moves) {
    if (line || owner[cell] !== null) continue;
    owner[cell] = turn;
    last = cell;
    line = THREES.find((three) => three.every((c) => owner[c] === turn)) ?? null;
    turn = turn ? 0 : 1;
  }
  return { turn, owner, last, line, over: !!line || !owner.includes(null) };
}

/** The game after one more move, or null when this person may not make it. */
export function moveTic(g: Tic, cell: number, uid: string): Tic | null {
  const at = playTic(g.moves);
  if (at.over || at.owner[cell] !== null || g.seats[at.turn]?.uid !== uid) return null;
  const moves = [...g.moves, cell];
  return { ...g, moves, won: playTic(moves).line ? [...g.won, uid].slice(-MAX_WON) : g.won };
}

/** The cell an arrow key leads to. The edge of the board stops it. */
export function stepTic(from: number, key: string): number {
  const row = Math.floor(from / 3), col = from % 3;
  if (key === "ArrowRight") return col < 2 ? from + 1 : from;
  if (key === "ArrowLeft") return col > 0 ? from - 1 : from;
  if (key === "ArrowDown") return row < 2 ? from + 3 : from;
  if (key === "ArrowUp") return row > 0 ? from - 3 : from;
  return from;
}
