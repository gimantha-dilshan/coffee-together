import { isId, isText } from "./chat.ts";
import { MAX_PEOPLE } from "./limits.ts";

export type Person = { uid: string; name: string };
export type Total = Person & { points: number };

export const BOXES = ["girl", "boy", "flower", "fruit", "animal", "place", "food", "thing"] as const;
export type Box = (typeof BOXES)[number];
export const BOX_NAMES: Record<Box, string> = {
  girl: "Girl", boy: "Boy", flower: "Flower", fruit: "Fruit", animal: "Animal", place: "Place", food: "Food", thing: "Thing",
};
export const MIN_BOXES = 2, MAX_BOXES = 6;
export const TIMES = [60, 90] as const;
export const ROUNDS = [3, 5, 8] as const;
/** Letters that have common names, flowers and fruit. */
export const LETTERS = "ABCDFGHJLMNOPRSTW";
export const MAX_WORD = 30;
/** From the press to the letter: 3, 2, 1. */
export const LEAD_MS = 3400;
export const STOP_MS = 5000;
/** After the lock, this long for a slow browser to send its words. */
export const GRACE_MS = 4000;

export type Words = {
  kind: "words";
  gid: string;
  phase: "setup" | "play" | "results" | "end";
  boxes: Box[];
  secs: (typeof TIMES)[number];
  rounds: (typeof ROUNDS)[number];
  /** Every letter so far. The last one is this round's, so the length is the round number. */
  letters: string;
  /** Who plays this round. Anyone who comes later joins the next one. */
  players: Person[];
  startsAt: number;
  stop: { uid: string; at: number } | null;
  /** One list per player, in the same order. Written once, when the round is over. */
  answers: string[][] | null;
  /** Points from the rounds before this one. */
  totals: Total[];
};
/** One person's words, kept in the slice `words:<uid>` and sent only after the lock. */
export type Sheet = { gid: string; round: number; words: string[] };
/** The answers one person objects to, kept in the slice `words-no:<uid>`. */
export type Marks = { gid: string; round: number; out: number[] };
export type Cell = { word: string; state: "empty" | "wrong" | "out" | "same" | "only"; points: 0 | 5 | 10; against: number };

/** Two answers with the same key are the same answer: no case, spaces, accents or punctuation. */
export const wordKey = (s: string) =>
  s.toLowerCase().replace(/[øłđæœß]/g, (c) => ({ ø: "o", ł: "l", đ: "d", æ: "ae", œ: "oe", ß: "ss" })[c]!)
    .normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^\p{L}\p{M}\p{N}]/gu, "");
export const fits = (word: string, letter: string) => !!letter && wordKey(word).startsWith(letter.toLowerCase());
/** One line, no invisible characters, not too long. */
export const tidy = (s: string) => s.replace(/[\p{Cc}\p{Cf}\p{Cs}\p{Zl}\p{Zp}]/gu, "").replace(/\s+/g, " ").trim().slice(0, MAX_WORD);

export const roundOf = (g: Words) => g.letters.length;
export const letterOf = (g: Words) => g.letters.slice(-1);
export const endsAt = (g: Words) => g.startsAt + g.secs * 1000;
export const lockAt = (g: Words) => Math.min(endsAt(g), g.stop ? g.stop.at + STOP_MS : Infinity);
export const cellId = (player: number, box: number) => player * MAX_BOXES + box;
export const plays = (g: Words, uid: string) => g.players.some((p) => p.uid === uid);

export const freshWords = (gid: string, like?: Words): Words => ({
  kind: "words", gid, phase: "setup", boxes: like?.boxes ?? ["girl", "boy", "flower", "fruit"], secs: like?.secs ?? 60, rounds: like?.rounds ?? 5,
  letters: "", players: [], startsAt: 0, stop: null, answers: null, totals: [],
});

export function flipBox(g: Words, box: Box): Words {
  const boxes = BOXES.filter((b) => (b === box) !== g.boxes.includes(b));
  return boxes.length < MIN_BOXES || boxes.length > MAX_BOXES ? g : { ...g, boxes };
}

/** The first round, or the next one. `totals` are the points up to now. */
export function beginRound(g: Words, all: Person[], at: number, totals: Total[] = [], random = Math.random): Words {
  const left = [...LETTERS].filter((l) => !g.letters.includes(l));
  const players = all.filter((p) => isId(p.uid)).slice(0, MAX_PEOPLE).map((p) => ({ uid: p.uid, name: String(p.name).slice(0, 40) || "Someone" }));
  return {
    ...g, phase: "play", letters: g.letters + left[Math.floor(random() * left.length)], players, totals,
    startsAt: Math.round(at) + LEAD_MS, stop: null, answers: null,
  };
}

export const filled = (g: Words, words: string[]) => g.boxes.every((_, i) => fits(words[i] ?? "", letterOf(g)));

export const stopRound = (g: Words, uid: string, at: number): Words =>
  g.phase === "play" && !g.stop && at >= g.startsAt && at < endsAt(g) ? { ...g, stop: { uid, at: Math.round(at) } } : g;

/** Puts everyone's words on the table. Whoever sent nothing has empty boxes. */
export const closeRound = (g: Words, wordsOf: (uid: string) => string[] | null): Words => ({
  ...g, phase: "results", answers: g.players.map((p) => wordsOf(p.uid) ?? g.boxes.map(() => "")),
});

/** Points for one round. Only players who are still here can object. */
export function scoreRound(g: Words, here: string[], marksOf: (uid: string) => number[]): Cell[][] {
  const answers = g.answers ?? [];
  const judges = g.players.filter((p) => here.includes(p.uid)).map((p) => ({ uid: p.uid, out: marksOf(p.uid) }));
  const keys = answers.map((row) => row.map(wordKey));
  return answers.map((row, p) => row.map((word, b): Cell => {
    const others = judges.filter((j) => j.uid !== g.players[p].uid);
    const against = others.filter((j) => j.out.includes(cellId(p, b))).length;
    if (!keys[p][b]) return { word: "", state: "empty", points: 0, against: 0 };
    if (!fits(word, letterOf(g))) return { word, state: "wrong", points: 0, against: 0 };
    if (against * 2 > others.length) return { word, state: "out", points: 0, against };
    const same = keys.some((other, i) => i !== p && other[b] === keys[p][b]);
    return { word, state: same ? "same" : "only", points: same ? 5 : 10, against };
  }));
}

export const sum = (row: Cell[] | undefined) => (row ?? []).reduce((n, c) => n + c.points, 0);

/** The points before this round and the points in it, best first. */
export function addUp(g: Words, cells: Cell[][]): Total[] {
  const totals = new Map(g.totals.map((t) => [t.uid, t]));
  g.players.forEach((p, i) => totals.set(p.uid, { ...p, points: (totals.get(p.uid)?.points ?? 0) + sum(cells[i]) }));
  return [...totals.values()].sort((a, b) => b.points - a.points);
}

export const finish = (g: Words, totals: Total[]): Words => ({ ...g, phase: "end", totals, answers: null, stop: null });
/** Everyone with the most points. Nobody, if there are no points at all. */
export const winners = (totals: Total[]) => {
  const top = Math.max(0, ...totals.map((t) => t.points));
  return top ? totals.filter((t) => t.points === top) : [];
};

// What another browser sent may be anything, so every part is checked and built again.
const isWhole = (v: unknown, min: number, max: number): v is number => Number.isSafeInteger(v) && (v as number) >= min && (v as number) <= max;
const isList = (v: unknown, min: number, max: number): v is any[] => Array.isArray(v) && v.length >= min && v.length <= max;
const noTwice = (list: unknown[]) => new Set(list).size === list.length;
const isPerson = (v: any) => !!v && isId(v.uid) && isId(v.name);
const isWords = (v: unknown, min: number, max: number) => isList(v, min, max) && v.every((w) => isText(w, MAX_WORD));
const LAST = ROUNDS[ROUNDS.length - 1];
const MAX_POINTS = LAST * MAX_BOXES * 10;

export function readWords(g: any): Words | null {
  if (!g || g.kind !== "words" || !isId(g.gid) || !["setup", "play", "results", "end"].includes(g.phase)) return null;
  if (!isList(g.boxes, MIN_BOXES, MAX_BOXES) || !g.boxes.every((b: any) => BOXES.includes(b)) || !noTwice(g.boxes)) return null;
  if (!TIMES.includes(g.secs) || !ROUNDS.includes(g.rounds)) return null;
  const setup = g.phase === "setup";
  if (!isText(g.letters, g.rounds) || setup !== !g.letters || ![...g.letters].every((l) => LETTERS.includes(l)) || !noTwice([...g.letters])) return null;
  if (!isList(g.players, setup ? 0 : 1, MAX_PEOPLE) || !g.players.every(isPerson) || !noTwice(g.players.map((p: any) => p.uid))) return null;
  if (!isList(g.totals, 0, LAST * MAX_PEOPLE) || !g.totals.every((t: any) => isPerson(t) && isWhole(t.points, 0, MAX_POINTS)) || !noTwice(g.totals.map((t: any) => t.uid))) return null;
  if (!isWhole(g.startsAt, 0, 1e14)) return null;
  const { stop, answers } = g;
  if (stop !== null && !(stop && isId(stop.uid) && isWhole(stop.at, g.startsAt, g.startsAt + g.secs * 1000))) return null;
  const n = g.boxes.length;
  if (g.phase === "results" ? !isList(answers, g.players.length, g.players.length) || !answers.every((a) => isWords(a, n, n)) : answers !== null) return null;
  const person = (p: any) => ({ uid: p.uid, name: p.name });
  return {
    kind: "words", gid: g.gid, phase: g.phase, boxes: [...g.boxes], secs: g.secs, rounds: g.rounds, letters: g.letters,
    players: g.players.map(person), startsAt: g.startsAt, stop: stop && { uid: stop.uid, at: stop.at },
    answers: answers && answers.map((a: string[]) => a.map(tidy)), totals: g.totals.map((t: any) => ({ ...person(t), points: t.points })),
  };
}

export const readSheet = (s: any): Sheet | null =>
  s && isId(s.gid) && isWhole(s.round, 1, LAST) && isWords(s.words, MIN_BOXES, MAX_BOXES) ? { gid: s.gid, round: s.round, words: s.words.map(tidy) } : null;

export const readMarks = (m: any): Marks | null =>
  m && isId(m.gid) && isWhole(m.round, 1, LAST) && isList(m.out, 0, MAX_PEOPLE * MAX_BOXES) && m.out.every((n: any) => isWhole(n, 0, MAX_PEOPLE * MAX_BOXES - 1))
    ? { gid: m.gid, round: m.round, out: [...new Set<number>(m.out)] } : null;

const isNow = (v: Sheet | Marks | null, g: Words) => !!v && v.gid === g.gid && v.round === roundOf(g);
export function wordsFrom(s: unknown, g: Words): string[] | null {
  const sheet = readSheet(s);
  return isNow(sheet, g) && sheet!.words.length === g.boxes.length ? sheet!.words : null;
}
export function marksFrom(m: unknown, g: Words): number[] {
  const marks = readMarks(m);
  return isNow(marks, g) ? marks!.out : [];
}

/** For the room: a checked copy of a value of this game, null if it makes no sense, undefined if it is not ours. */
export function cleanWords(key: string, v: any): Words | Sheet | Marks | null | undefined {
  if (key === "game") return v?.kind === "words" ? readWords(v) : undefined;
  if (key.startsWith("words:")) return isId(key.slice(6)) ? readSheet(v) : null;
  if (key.startsWith("words-no:")) return isId(key.slice(9)) ? readMarks(v) : null;
}
