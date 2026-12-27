import type { Seat } from "./games.ts";

// Both games keep only the list of moves, in order. Everything else (whose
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
