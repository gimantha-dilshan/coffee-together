import test from "node:test";
import assert from "node:assert/strict";
import {
  addUp, beginRound, BOXES, cellId, cleanWords, closeRound, filled, finish, fits, flipBox, freshWords, LEAD_MS, LETTERS, letterOf, lockAt, marksFrom,
  MAX_WORD, readMarks, readSheet, readWords, roundOf, scoreRound, STOP_MS, stopRound, sum, tidy, winners, wordKey, wordsFrom, type Words,
} from "../lib/words-game.ts";

const [maya, sam, noor] = ["Maya", "Sam", "Noor"].map((name) => ({ uid: name.toLowerCase(), name }));
const wire = (v: unknown) => JSON.parse(JSON.stringify(v));
const none = () => [];
/** A round with the letter M that is over. */
function over(sheets: Record<string, string[]>, all = [maya, sam, noor]): Words {
  const g = { ...beginRound(freshWords("g"), all, 1000), letters: "M" };
  return closeRound(g, (uid) => sheets[uid] ?? null);
}
const M = ["Mia", "Max", "Marigold", "Mango"];

test("set up: two to six boxes, always in the same order", () => {
  let g = freshWords("g");
  assert.deepEqual(g.boxes, ["girl", "boy", "flower", "fruit"]);
  for (const b of ["thing", "animal"] as const) g = flipBox(g, b);
  assert.deepEqual(g.boxes, ["girl", "boy", "flower", "fruit", "animal", "thing"]);
  assert.equal(flipBox(g, "food"), g, "six is the most");
  for (const b of BOXES.slice(0, 4)) g = flipBox(g, b);
  assert.equal(flipBox(g, "thing"), g, "two is the least");
  assert.ok(readWords(wire(g)));
});

test("no letter comes twice, and hard ones never", () => {
  for (const l of "QUXYZ") assert.ok(!LETTERS.includes(l));
  for (const random of [Math.random, () => 0, () => 0.9999]) {
    let g = freshWords("g");
    for (let i = 1; i <= 8; i++) {
      g = beginRound(g, [maya, sam], 0, [], random);
      assert.equal(roundOf(g), i);
    }
    assert.equal(new Set(g.letters).size, 8);
  }
});

test("a round starts after the count, and at most six play", () => {
  const all = Array.from({ length: 9 }, (_, i) => ({ uid: `u${i}`, name: i ? "x".repeat(90) : "" }));
  const g = beginRound(freshWords("g"), all, 1000.4);
  assert.equal(g.startsAt, 1000 + LEAD_MS);
  assert.equal(g.players.length, 6);
  assert.ok(readWords(wire(g)), "odd names do not break it");
});

test("the lock: time is up, or five seconds after Stop", () => {
  const g = beginRound(freshWords("g"), [maya, sam], 0), start = g.startsAt;
  assert.equal(lockAt(g), start + 60_000);
  assert.equal(stopRound(g, "sam", start - 1), g, "not before the start");
  const stopped = stopRound(g, "sam", start + 10_000);
  assert.equal(lockAt(stopped), start + 10_000 + STOP_MS);
  assert.equal(stopRound(stopped, "maya", start + 11_000), stopped, "the first one counts");
  assert.equal(lockAt(stopRound(g, "sam", start + 58_000)), start + 60_000, "never later than the end");
  assert.ok(readWords(wire(stopped)));
});

test("the letter check ignores case, spaces, accents and marks", () => {
  for (const w of ["mango", " Mango", "MANGO", "'mango'", "ḿango"]) assert.ok(fits(w, "M"), w);
  for (const w of ["", " ", "amango", "1 mango", "?"]) assert.ok(!fits(w, "M"), w);
  assert.ok(fits("Émile", "E") && fits("Østen", "O") && fits("Łucja", "L"));
  assert.equal(wordKey("Passion-Fruit "), wordKey("passion fruit"));
  assert.equal(wordKey("José"), wordKey("jose"));
  assert.notEqual(wordKey("Mia"), wordKey("Maia"));
  const g = { ...beginRound(freshWords("g"), [maya, sam], 0), letters: "M" };
  assert.ok(filled(g, M) && !filled(g, ["Mia", "Max", "Rose", "Mango"]) && !filled(g, []));
});

test("10 alone, 5 shared, 0 empty or wrong", () => {
  const g = over({ maya: M, sam: ["MIA ", "Mark", "Rose", ""], noor: ["mía", "", "Magnolia", "Melon"] });
  const cells = scoreRound(g, ["maya", "sam", "noor"], none);
  assert.deepEqual(cells.map((r) => r.map((c) => c.points)), [[5, 10, 10, 10], [5, 10, 0, 0], [5, 0, 10, 10]]);
  assert.deepEqual(cells[1].map((c) => c.state), ["same", "only", "wrong", "empty"]);
  assert.deepEqual(cells.map(sum), [35, 15, 25]);
});

test("whoever sent nothing has empty boxes", () => {
  const g = over({ maya: M });
  assert.deepEqual(g.answers![1], ["", "", "", ""]);
  assert.deepEqual(scoreRound(g, ["maya"], none).map(sum), [40, 0, 0]);
  assert.ok(readWords(wire(g)));
});

test("objections: more than half of the others", () => {
  const g = over({ maya: M, sam: M, noor: M });
  const by = (marks: Record<string, number[]>, here = ["maya", "sam", "noor"]) => scoreRound(g, here, (uid) => marks[uid] ?? [])[0][3];
  const mango = cellId(0, 3);
  assert.deepEqual([by({ sam: [mango] }).points, by({ sam: [mango] }).against], [5, 1], "one of two is only half");
  assert.equal(by({ sam: [mango], noor: [mango] }).state, "out");
  assert.equal(by({ maya: [mango] }).against, 0, "your own mark does not count");
  assert.equal(by({ ghost: [mango] }).against, 0, "only players count");
  assert.equal(by({ sam: [mango] }, ["maya", "sam"]).state, "out", "someone left, so one other is enough");
  assert.equal(by({ sam: [mango] }, ["maya"]).points, 5, "nobody left to object");
  const two = over({ maya: M }, [maya, sam]);
  assert.equal(scoreRound(two, ["maya", "sam"], (uid) => (uid === "sam" ? [mango] : []))[0][3].points, 0, "with two players one is enough");
});

test("points add up over rounds, also for people who left or came later", () => {
  const first = over({ maya: M, sam: ["Mia"].concat(["", "", ""]) }, [maya, sam]);
  const one = addUp(first, scoreRound(first, [], none));
  assert.deepEqual(one.map((t) => t.points), [35, 5]);
  const second = closeRound(beginRound(first, [maya, noor], 0, one), () => null);
  const two = addUp(second, scoreRound(second, [], none));
  assert.deepEqual(two.map((t) => [t.uid, t.points]), [["maya", 35], ["sam", 5], ["noor", 0]]);
  const end = finish(second, two);
  assert.ok(readWords(wire(end)));
  assert.deepEqual(winners(two).map((t) => t.uid), ["maya"]);
  assert.equal(winners([{ ...maya, points: 9 }, { ...sam, points: 9 }]).length, 2);
  assert.equal(winners([{ ...maya, points: 0 }]).length, 0);
});

test("words and marks count only for their own game and round", () => {
  const g = over({}), sheet = { gid: "g", round: 1, words: M };
  assert.deepEqual(wordsFrom(sheet, g), M);
  for (const bad of [{ ...sheet, gid: "x" }, { ...sheet, round: 2 }, { ...sheet, words: ["Mia", "Max"] }, null, "x"]) assert.equal(wordsFrom(bad, g), null);
  assert.deepEqual(marksFrom({ gid: "g", round: 1, out: [3, 3, 4] }, g), [3, 4]);
  assert.deepEqual(marksFrom({ gid: "g", round: 2, out: [3] }, g), []);
});

test("what makes no sense is refused", () => {
  const play = beginRound(freshWords("g"), [maya, sam], 0), done = over({ maya: M });
  for (const bad of [null, 3, "x", [], {}, { kind: "words" }]) assert.equal(readWords(bad), null);
  for (const part of [{ gid: "" }, { phase: "x" }, { boxes: ["girl"] }, { boxes: ["girl", "girl"] }, { boxes: ["girl", "car"] }, { secs: 1 }, { rounds: 99 }, { letters: "" },
    { letters: "AA" }, { letters: "Q" }, { letters: ["A"] }, { letters: "ABCDFG" }, { players: [] }, { players: [maya, maya] }, { players: [{ uid: {}, name: "x" }] },
    { startsAt: NaN }, { startsAt: -1 }, { stop: { uid: "a", at: 1 } }, { stop: undefined }, { answers: [] }, { totals: [{ ...maya, points: 1e9 }] }, { totals: [{ ...maya, points: -5 }] }, { totals: null }]) {
    assert.equal(readWords(wire({ ...play, ...part })), null, JSON.stringify(part));
  }
  for (const answers of [null, [], [M], [M, M, ["x"]], [M, M, [1, 2, 3, 4]], [M, M, ["x".repeat(MAX_WORD + 1), "", "", ""]]]) assert.equal(readWords(wire({ ...done, answers })), null);
  assert.ok(!("extra" in readWords({ ...play, extra: "x" })!), "nothing else is passed along");
  assert.equal(readSheet({ gid: "g", round: 1, words: Array(7).fill("") }), null);
  assert.equal(readMarks({ gid: "g", round: 1, out: [36] }), null);
  assert.equal(tidy(" Ma\u202E\u0000n  go\n"), "Man go");
});

test("the room keeps only checked values", () => {
  const play = beginRound(freshWords("g"), [maya, sam], 0);
  assert.equal(cleanWords("game", null), undefined);
  assert.equal(cleanWords("game", { kind: "four" }), undefined);
  assert.equal(cleanWords("tv", {}), undefined);
  assert.equal(cleanWords("game", { ...play, secs: 5 }), null);
  assert.deepEqual(cleanWords("game", play), play);
  assert.equal(cleanWords("words:", { gid: "g", round: 1, words: M }), null);
  assert.ok(cleanWords("words:sam", { gid: "g", round: 1, words: M }));
  assert.ok(cleanWords("words-no:sam", { gid: "g", round: 1, out: [] }));
  assert.equal(cleanWords("words-no:sam", { gid: "g", round: 1, words: M }), null);
});

test("the whole state stays small", () => {
  const all = Array.from({ length: 6 }, (_, i) => ({ uid: `u${i}`.padEnd(40, "x"), name: "n".repeat(40) }));
  let g = freshWords("g");
  for (const b of ["animal", "thing"] as const) g = flipBox(g, b);
  g = closeRound(beginRound(g, all, 0), () => Array(6).fill("m".repeat(30)));
  assert.ok(JSON.stringify(g).length < 3000);
});
