import { test } from "node:test";
import assert from "node:assert/strict";
import { moveTic, playTic, readTic, stepTic, type Tic } from "../lib/board-games.ts";

const seats: Tic["seats"] = [{ uid: "a", name: "Maya" }, { uid: "b", name: "Sam" }];
const game = (moves: number[], more: Partial<Tic> = {}): Tic => ({ kind: "tic", gid: "g", seats, moves, won: [], ...more });
const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
const DRAW = [0, 1, 2, 4, 3, 5, 7, 6, 8];

test("tic: X starts and turns go back and forth", () => {
  assert.equal(playTic([]).turn, 0);
  assert.equal(playTic([4]).turn, 1);
  assert.deepEqual([playTic([4, 0]).turn, playTic([4, 0]).owner[0]], [0, 1]);
});

test("tic: all eight lines win for X and for O", () => {
  for (const line of LINES) {
    const other = [0, 1, 2, 3, 4, 5, 6, 7, 8].filter((c) => !line.includes(c));
    // Three marks of the loser that do not make a line themselves
    const [p, q] = other;
    const r = other.slice(2).find((c) => !LINES.some((l) => [p, q, c].every((n) => l.includes(n))))!;
    const x = playTic([line[0], p, line[1], q, line[2]]);
    assert.deepEqual([x.line, x.over, x.owner[line[0]]], [line, true, 0]);
    const o = playTic([p, line[0], q, line[1], r, line[2]]);
    assert.deepEqual([o.line, o.over, o.owner[line[0]]], [line, true, 1]);
  }
});

test("tic: a full board without a line is a draw, a win on the last square is a win", () => {
  const v = playTic(DRAW);
  assert.deepEqual([v.over, v.line], [true, null]);
  assert.deepEqual(playTic([0, 1, 2, 3, 4, 5, 7, 6, 8]).line, [0, 4, 8]);
});

test("tic: moves that break the rules are skipped", () => {
  assert.deepEqual(playTic([4, 4, 0]), playTic([4, 0]));
  assert.deepEqual(playTic([0, 3, 1, 4, 2, 5, 8]), playTic([0, 3, 1, 4, 2]));
  assert.equal(moveTic(game([]), 0, "b"), null, "not their turn");
  assert.equal(moveTic(game([]), 0, "c"), null, "no seat");
  assert.equal(moveTic(game([4]), 4, "b"), null, "taken");
  assert.equal(moveTic(game([]), 9, "a"), null, "off the board");
  assert.equal(moveTic(game([0, 3, 1, 4, 2]), 5, "b"), null, "over");
  assert.deepEqual(moveTic(game([4]), 0, "b")!.moves, [4, 0]);
});

test("tic: a win counts for the person, also after the seats swap", () => {
  const first = moveTic(game([0, 3, 1, 4]), 2, "a")!;
  assert.deepEqual(first.won, ["a"]);
  const swapped = game([], { seats: [seats[1], seats[0]], won: first.won });
  assert.equal(moveTic(swapped, 0, "a"), null, "the other one starts now");
  assert.deepEqual(moveTic({ ...swapped, moves: [8, 0, 7, 1, 3] }, 2, "a")!.won, ["a", "a"]);
  assert.deepEqual(moveTic(game(DRAW.slice(0, 8)), 8, "a")!.won, [], "a draw is nobody's");
});

test("tic: broken data is refused or cleaned", () => {
  for (const bad of [null, undefined, 5, {}, { gid: "g" }, { gid: 1, moves: [] }, { gid: "g", moves: "012" }]) assert.equal(readTic(bad), null);
  const odd = readTic({ gid: "g", moves: [-1, 1.5, "2", 9, null, 3, 3, 4], seats: [{ uid: 1 }], won: ["a", 7, "x".repeat(65), null] })!;
  assert.deepEqual([odd.moves, odd.seats, odd.won], [[3, 4], [null, null], ["a"]]);
  assert.deepEqual(readTic({ gid: "g", moves: [], won: "a" })!.won, []);
  assert.equal(readTic({ gid: "g", moves: [], won: Array(9999).fill("a") })!.won.length, 200);
});

test("tic: arrow keys stay on the board", () => {
  assert.deepEqual(["ArrowRight", "ArrowLeft", "ArrowDown", "ArrowUp", "a"].map((k) => stepTic(4, k)), [5, 3, 7, 1, 4]);
  assert.deepEqual([stepTic(2, "ArrowRight"), stepTic(3, "ArrowLeft"), stepTic(7, "ArrowDown"), stepTic(1, "ArrowUp")], [2, 3, 7, 1]);
});
