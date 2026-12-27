import { test } from "node:test";
import assert from "node:assert/strict";
import { BOXES, CARDS, LINES, playDots, playMemory, readDots, readMemory, sidesOf, stepLine } from "../lib/board-games.ts";

const deck = Array.from({ length: CARDS }, (_, i) => Math.floor(i / 2)); // 0 0 1 1 2 2 ...

test("memory: a pair gives another turn, a miss passes it", () => {
  let v = playMemory(deck, [0]);
  assert.equal(v.open, 0);
  v = playMemory(deck, [0, 1]);
  assert.deepEqual([v.turn, v.pairs, v.owner[0], v.miss], [0, [1, 0], 0, null]);
  v = playMemory(deck, [0, 1, 2, 4]);
  assert.deepEqual([v.turn, v.miss, v.open], [1, [2, 4], null]);
  v = playMemory(deck, [0, 1, 2, 4, 3]);
  assert.deepEqual([v.miss, v.open], [null, 3]);
});

test("memory: double taps and found cards do nothing", () => {
  assert.equal(playMemory(deck, [0, 0]).open, 0);
  assert.deepEqual(playMemory(deck, [0, 1, 1, 0]), playMemory(deck, [0, 1]));
});

test("memory: ends when all pairs are found", () => {
  const v = playMemory(deck, deck.map((_, i) => i));
  assert.ok(v.over);
  assert.deepEqual(v.pairs, [10, 0]);
});

test("memory: broken data is refused or cleaned", () => {
  const good = { kind: "memory", gid: "g", seats: [null, null], deck, flips: [], at: 1 };
  assert.ok(readMemory(good));
  for (const bad of [null, {}, { ...good, deck: [1, 2] }, { ...good, deck: deck.map(() => 0) }, { ...good, deck: deck.map(() => 99) }, { ...good, flips: "x" }]) {
    assert.equal(readMemory(bad), null);
  }
  const odd = readMemory({ ...good, seats: [{ uid: 1 }, "x"], flips: [-1, 1.5, "2", 99, 3], at: "soon" })!;
  assert.deepEqual([odd.seats, odd.flips, odd.at], [[null, null], [3], 0]);
});

test("dots: closing a box gives another turn", () => {
  const [a, b, c, d] = sidesOf(0);
  let v = playDots([a, b, c]);
  assert.equal(v.turn, 1);
  v = playDots([a, b, c, d]);
  assert.deepEqual([v.owner[0], v.turn, v.boxes], [1, 1, [0, 1]]);
});

test("dots: one line can close two boxes", () => {
  const [left, right] = [sidesOf(0), sidesOf(1)];
  const shared = left.find((s) => right.includes(s))!;
  const v = playDots([...new Set([...left, ...right])].filter((s) => s !== shared).concat(shared));
  assert.deepEqual([v.owner[0], v.owner[1]], [0, 0]);
  assert.deepEqual(v.boxes, [2, 0]);
});

test("dots: a full board gives every box to someone", () => {
  const v = playDots(Array.from({ length: LINES }, (_, i) => i));
  assert.ok(v.over);
  assert.equal(v.boxes[0] + v.boxes[1], BOXES);
});

test("dots: broken data is refused or cleaned", () => {
  assert.equal(readDots(null), null);
  assert.equal(readDots({ gid: "g", lines: 5 }), null);
  assert.deepEqual(readDots({ gid: "g", lines: [1, 1, -2, LINES, "3", 4] })!.lines, [1, 4]);
});

test("dots: arrow keys reach every line and stop at the edge", () => {
  assert.equal(stepLine(0, "ArrowLeft"), 0);
  assert.equal(stepLine(0, "ArrowUp"), 0);
  const seen = new Set([0]), todo = [0];
  while (todo.length) {
    const n = todo.pop()!;
    for (const k of ["ArrowRight", "ArrowLeft", "ArrowDown", "ArrowUp"]) {
      const to = stepLine(n, k);
      if (!seen.has(to)) (seen.add(to), todo.push(to));
    }
  }
  assert.equal(seen.size, LINES);
});
