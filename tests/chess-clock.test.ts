import assert from "node:assert/strict";
import { test } from "node:test";
import { Chess } from "chess.js";
import {
  afterMove, afterSeat, canMate, clockText, lead, newChess, openOffer, readClock, readEnd, taken, timeLeft, timeUp,
} from "../lib/chess-clock.ts";
import type { ChessGame, Seat } from "../lib/games.ts";

const seats: [Seat, Seat] = [{ uid: "a", name: "Maya" }, { uid: "b", name: "Sam" }];
const T = 1_800_000_000_000;
const fast = { base: 60_000, inc: 2000 };
const pieces = (fen: string) => new Chess(fen).board().flat().filter((p) => p !== null);

test("both first moves are free, then the clock runs and adds seconds", () => {
  let g = newChess("g", seats, fast);
  g = { ...g, ...afterMove(g, 0, T, false) };
  assert.equal(g.since, null);
  g = { ...g, ...afterMove(g, 1, T + 50_000, false) };
  assert.deepEqual([g.left, g.since], [[60_000, 60_000], T + 50_000]);
  const c = readClock(g)!;
  assert.equal(timeLeft(c, 0, 0, T + 60_000), 50_000);
  assert.equal(timeLeft(c, 1, 0, T + 60_000), 60_000);
  assert.equal(timeLeft(c, 0, 0, T), 60_000); // a clock slightly behind never adds time
  g = { ...g, ...afterMove(g, 2, T + 60_000, false) };
  assert.deepEqual([g.left, g.since], [[52_000, 60_000], T + 60_000]);
  assert.equal(afterMove(g, 3, T + 61_000, true).since, null); // mate stops it
});

test("an empty seat stops the time and a new person carries on with what was left", () => {
  let g: ChessGame = { ...newChess("g", seats, fast), since: T };
  const gone: [Seat, Seat] = [null, seats[1]];
  g = { ...g, seats: gone, ...afterSeat(g, 4, T + 10_000, gone) };
  assert.deepEqual([g.left, g.since], [[50_000, 60_000], null]);
  g = { ...g, seats, ...afterSeat(g, 4, T + 90_000, seats) };
  assert.deepEqual([g.left, g.since], [[50_000, 60_000], T + 90_000]);
});

test("old games and bad numbers do not break the clock", () => {
  const old: ChessGame = { kind: "chess", gid: "g", seats, moves: ["e4"] };
  assert.equal(readClock(old), null);
  assert.deepEqual(afterMove(old, 1, T, false), {});
  for (const time of [{ base: NaN, inc: 0 }, { base: -1, inc: 0 }, { base: 60_000, inc: "x" }, "soon", 5]) {
    assert.equal(readClock({ ...old, time } as unknown as ChessGame), null);
  }
  const bad = { ...old, time: fast, left: ["x", -4], since: "yesterday" } as unknown as ChessGame;
  assert.deepEqual(readClock(bad), { time: fast, left: [60_000, 60_000], since: null });
  for (const end of [null, 7, { why: "magic", winner: 0 }, { why: "resign", winner: 9 }]) {
    assert.equal(readEnd({ ...old, end } as unknown as ChessGame), null);
  }
});

test("time runs out: the other side wins, or draws when it cannot mate", () => {
  const g: ChessGame = { ...newChess("g", seats, fast), since: T };
  const won = timeUp(g, 0, pieces("4k3/7p/8/8/8/8/8/4K2R w - - 0 1"));
  assert.deepEqual([won.end, won.left, won.since], [{ why: "time", winner: 1 }, [0, 60_000], null]);
  assert.deepEqual(readEnd(won), won.end);
  assert.deepEqual(timeUp(g, 0, pieces("4k1n1/8/8/8/8/8/8/4K2R w - - 0 1")).end, { why: "time", winner: null });
  assert.equal(canMate(pieces("4k3/8/8/8/8/8/8/2B1K1N1 w - - 0 1"), "w"), true);
  assert.equal(canMate(pieces("4k3/8/8/8/8/8/8/1N2K1N1 w - - 0 1"), "w"), false);
});

test("taken pieces are sorted and the lead counts a new queen", () => {
  const c = new Chess();
  for (const m of ["e4", "d5", "exd5", "Qxd5", "Nc3", "Qxg2", "Bxg2"]) c.move(m);
  assert.deepEqual(taken(c.history({ verbose: true })), [["p", "q"], ["p", "p"]]);
  assert.equal(lead(pieces(c.fen())), 8);
  const p = new Chess("4k3/P7/8/8/8/8/8/4K3 w - - 0 1");
  assert.equal(lead(pieces(p.fen())), 1);
  p.move("a8=Q");
  assert.equal(lead(pieces(p.fen())), 9);
  assert.deepEqual(taken(p.history({ verbose: true })), [[], []]);
});

test("a draw offer lasts until the other side moves", () => {
  const offer = { gid: "g", by: 0 as const, ply: 4 };
  assert.equal(openOffer(offer, "g", 4), 0);
  assert.equal(openOffer(offer, "g", 5), 0); // White made its own move
  assert.equal(openOffer(offer, "g", 6), null);
  assert.equal(openOffer(offer, "other", 4), null);
  assert.equal(openOffer({ gid: "g", by: 0, ply: -1e12 }, "g", 4), null);
});

test("clock text", () => {
  assert.deepEqual([600_000, 65_000, 9_960, 340, 0, 3_700_000].map(clockText), ["10:00", "1:05", "0:09.9", "0:00.3", "0:00", "1:01:40"]);
});
