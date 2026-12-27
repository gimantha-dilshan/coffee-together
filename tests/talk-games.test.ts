import test from "node:test";
import assert from "node:assert/strict";
import {
  ABOUT, after, CARDS, cardText, freshDare, freshKnow, nextDare, nextKnow, openKnow, question, readAnswer, readDare, readKnow,
  swapCard, SWAPS, turnOver, type Dare,
} from "../lib/talk-games.ts";

const [maya, sam, noor] = ["Maya", "Sam", "Noor"].map((name) => ({ uid: name.toLowerCase(), name }));
const from = (picks: Record<string, number>) => (uid: string) => picks[uid] ?? null;
const wire = (v: unknown) => JSON.parse(JSON.stringify(v));

test("decks are large, with no doubles", () => {
  assert.ok(ABOUT.length >= 40 && CARDS.truth.length >= 40 && CARDS.dare.length >= 40);
  for (const list of [ABOUT.map(([q]) => q), CARDS.truth, CARDS.dare]) assert.equal(new Set(list).size, list.length);
  for (const [, options] of ABOUT) assert.equal(new Set(options).size, 4);
});

test("know me opens only when everyone has chosen, and pays the right guesses", () => {
  const g = freshKnow("g", maya), all = [maya, sam, noor];
  assert.equal(openKnow(g, all, from({ maya: 2, sam: 2 })), null);
  assert.equal(openKnow(g, [maya], from({ maya: 2 })), null);
  const open = openKnow(g, all, from({ maya: 2, sam: 2, noor: 0 }))!;
  assert.deepEqual(open.scores, { sam: { name: "Sam", points: 1 } });
  assert.equal(open.shown!.noor.choice, 0);
  assert.equal(openKnow(open, all, from({ maya: 2, sam: 2, noor: 2 })), null, "a late change does not count twice");
  assert.ok(readKnow(wire(open)));
});

test("know me goes on when someone leaves", () => {
  const g = freshKnow("g", maya);
  assert.ok(openKnow(g, [maya, sam], from({ maya: 1, sam: 1 })), "a guesser left");
  assert.equal(openKnow(g, [sam, noor], from({ sam: 1, noor: 1 })), null, "no true answer to show");
  assert.ok(openKnow(g, [sam, noor], from({ maya: 1, sam: 1, noor: 0 })), "answered, then left");
  assert.equal(nextKnow(g, [sam, noor]).about.uid, "sam");
});

test("turns go round the table", () => {
  assert.equal(after([maya, sam, noor], "maya").uid, "sam");
  assert.equal(after([maya, sam, noor], "noor").uid, "maya");
});

test("no question or card comes back before the pile is used up", () => {
  let know = freshKnow("g", maya);
  const asked = new Set<string>();
  for (let i = 0; i < ABOUT.length; i++, know = nextKnow(know, [maya, sam])) asked.add(question(know)[0]);
  assert.equal(asked.size, ABOUT.length);
  let dare = freshDare("g", maya);
  const seen = new Set<string>();
  for (let i = 0; i < CARDS.dare.length; i++) seen.add(cardText((dare = turnOver(dare, "dare"))));
  assert.equal(seen.size, CARDS.dare.length);
  assert.ok(cardText(turnOver(dare, "dare")), "then the pile starts again");
});

test("truth or dare: swaps run out, done counts, a pass does not", () => {
  let g: Dare = turnOver(freshDare("g", maya), "truth");
  const first = cardText(g);
  for (let i = 0; i < SWAPS; i++) g = swapCard(g);
  assert.notEqual(cardText(g), first);
  assert.equal(swapCard(g), g);
  const done = nextDare(g, [maya, sam], true);
  assert.deepEqual([done.who.uid, done.card, done.swaps, done.scores.maya.points], ["sam", null, 0, 1]);
  assert.deepEqual(nextDare(g, [maya, sam], false).scores, {});
  assert.ok(readDare(wire(g)) && readDare(wire(done)));
});

test("games that make no sense are refused", () => {
  const know = freshKnow("g", maya), dare = turnOver(freshDare("g", maya), "dare");
  for (const bad of [null, 3, "x", [], {}]) assert.ok(!readKnow(bad) && !readDare(bad));
  for (const part of [{ order: [] }, { order: [999] }, { order: "abc" }, { round: -1 }, { round: 1.5 }, { about: null }, { about: { uid: "a", name: {} } },
    { shown: undefined }, { shown: {} }, { shown: { maya: { name: "Maya", choice: 9 } } }, { scores: { a: { name: {}, points: 1 } } }, { scores: null }]) {
    assert.equal(readKnow({ ...know, ...part }), null, JSON.stringify(part));
  }
  for (const part of [{ card: "drink" }, { who: 1 }, { used: { truth: 0, dare: 0 } }, { used: null }, { order: { truth: [0] } }, { swaps: "2" }, { scores: [] }]) {
    assert.equal(readDare({ ...dare, ...part }), null, JSON.stringify(part));
  }
  assert.equal(readAnswer({ gid: "g", round: 0, choice: 3 }, know), 3);
  for (const bad of [undefined, 1, { gid: "g", round: 0, choice: 4 }, { gid: "g", round: 1, choice: 1 }, { gid: "old", round: 0, choice: 1 }]) assert.equal(readAnswer(bad, know), null);
});
