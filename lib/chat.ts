import { isEmoji } from "./emoji.ts";
import { isSticker, stickerName, type StickerId } from "./stickers.ts";

// The notes people write to each other. Everything here may come from another
// person's browser, so each field is checked and rebuilt, never passed along.
export type Quote = { name: string; text: string; id?: string };
export type Line = { ink: 0 | 1; pts: number[] };
/** `n` counts how often this person voted; the highest one counts. `pick` -1 takes the vote back. */
export type Vote = { pick: number; n: number };
export type Poll = { q: string; options: string[]; votes: Record<string, Vote> };
export type Message = {
  id: string;
  uid: string;
  name: string;
  text: string;
  at: number;
  re?: Quote;
  hearts: Record<string, string[]>;
  sticker?: StickerId;
  doodle?: Line[];
  poll?: Poll;
  /** How many times the text was changed. */
  ed?: number;
  gone?: true;
};

export const MAX_TEXT = 1000;
export const KEEP = 200;
export const MAX_KINDS = 12;
const MAX_PEOPLE = 50;
export const MAX_QUESTION = 120;
export const MAX_OPTION = 60;
/** A doodle is drawn on a grid this big, as whole numbers. */
export const PAD = { w: 320, h: 200, lines: 80, numbers: 2400 };
const DAY = 86_400_000;

export const isText = (v: unknown, max: number): v is string => typeof v === "string" && v.length <= max;
export const isId = (v: unknown): v is string => isText(v, 40) && v.length > 0;
const isCount = (v: unknown): v is number => Number.isSafeInteger(v) && (v as number) > 0;

export const heartKinds = (hearts: Message["hearts"]) => Object.entries(hearts).filter(([, who]) => who.length > 0);

function cleanHearts(raw: any): Message["hearts"] {
  if (!raw || typeof raw !== "object") return {};
  const kinds: [string, string[]][] = [];
  for (const [emoji, who] of Object.entries(raw)) {
    if (kinds.length >= MAX_KINDS) break;
    if (!isEmoji(emoji) || !Array.isArray(who)) continue;
    const people = [...new Set(who.filter(isId))].slice(0, MAX_PEOPLE);
    if (people.length) kinds.push([emoji, people]);
  }
  return Object.fromEntries(kinds);
}

export function cleanDoodle(raw: any): Line[] | undefined {
  if (!Array.isArray(raw) || !raw.length || raw.length > PAD.lines) return;
  let total = 0;
  const lines: Line[] = [];
  for (const line of raw) {
    const pts = line?.pts;
    if (!Array.isArray(pts) || pts.length < 2 || pts.length % 2 || (total += pts.length) > PAD.numbers) return;
    if (!pts.every((v, i) => Number.isInteger(v) && v >= 0 && v <= (i % 2 ? PAD.h : PAD.w))) return;
    lines.push({ ink: line.ink === 1 ? 1 : 0, pts: [...pts] });
  }
  return lines;
}

const cleanVote = (v: any, options: number): Vote | null =>
  v && Number.isInteger(v.pick) && v.pick >= -1 && v.pick < options && isCount(v.n) ? { pick: v.pick, n: v.n } : null;

export function cleanPoll(raw: any): Poll | undefined {
  if (!raw || !isText(raw.q, MAX_QUESTION) || !raw.q.trim() || !Array.isArray(raw.options)) return;
  const { options } = raw;
  if (options.length < 2 || options.length > 4 || !options.every((o: unknown) => isText(o, MAX_OPTION) && o.trim())) return;
  const votes: [string, Vote][] = [];
  for (const [uid, v] of Object.entries(raw.votes ?? {})) {
    const vote = cleanVote(v, options.length);
    if (vote && isId(uid) && votes.length < MAX_PEOPLE) votes.push([uid, vote]);
  }
  return { q: raw.q, options: [...options], votes: Object.fromEntries(votes) };
}

export function cleanMessage(m: any, now: number): Message | null {
  if (!m || !isId(m.id) || !isId(m.uid) || !isText(m.name, 40) || !isText(m.text, MAX_TEXT)) return null;
  if (!Number.isFinite(m.at) || m.at < 0 || m.at > now + DAY) return null;
  const base = { id: m.id, uid: m.uid, name: m.name, at: m.at };
  if (m.gone === true) return { ...base, text: "", hearts: {}, gone: true };
  const out: Message = { ...base, text: m.text, hearts: cleanHearts(m.hearts) };
  if (m.re && isText(m.re.name, 40) && isText(m.re.text, MAX_TEXT)) {
    out.re = { name: m.re.name, text: m.re.text, ...(isId(m.re.id) && { id: m.re.id }) };
  }
  if (isCount(m.ed)) out.ed = m.ed;
  const doodle = cleanDoodle(m.doodle), poll = cleanPoll(m.poll);
  if (isSticker(m.sticker)) out.sticker = m.sticker;
  else if (doodle) out.doodle = doodle;
  else if (poll) out.poll = poll;
  else if (!m.text.trim()) return null;
  return out;
}

/**
 * Two copies of one note become one. The author never changes, the latest edit
 * wins, a deleted note stays deleted, and every person's latest vote counts.
 * We know best what we reacted ourselves; for others the incoming copy does.
 */
export function mergeMessage(old: Message, next: Message, myUid: string): Message {
  if (old.uid !== next.uid || old.gone) return old;
  if (next.gone) return next;
  const text = (next.ed ?? 0) > (old.ed ?? 0) ? next : old;
  const hearts = new Map(heartKinds(next.hearts).map(([e, who]) => [e, who.filter((u) => u !== myUid)]));
  for (const [e, who] of heartKinds(old.hearts)) if (who.includes(myUid)) hearts.set(e, [...(hearts.get(e) ?? []), myUid]);
  let poll = old.poll;
  if (poll && next.poll) {
    for (const [uid, v] of Object.entries(next.poll.votes)) poll = addVote(poll, uid, v);
  }
  return { ...old, text: text.text, ed: text.ed, poll, hearts: Object.fromEntries([...hearts].filter(([, who]) => who.length)) };
}

export function addVote(poll: Poll, uid: unknown, raw: unknown): Poll {
  const vote = cleanVote(raw, poll.options.length);
  if (!vote || !isId(uid)) return poll;
  const old = Object.hasOwn(poll.votes, uid) ? poll.votes[uid] : undefined;
  if (old ? old.n >= vote.n : Object.keys(poll.votes).length >= MAX_PEOPLE) return poll;
  return { ...poll, votes: { ...poll.votes, [uid]: vote } };
}

export function setHeart(hearts: Message["hearts"], emoji: string, uid: string, on: boolean): Message["hearts"] {
  const who = (hearts[emoji] ?? []).filter((u) => u !== uid);
  if (on && (who.length >= MAX_PEOPLE || (!who.length && !hearts[emoji]?.length && heartKinds(hearts).length >= MAX_KINDS))) return hearts;
  return { ...hearts, [emoji]: on ? [...who, uid] : who };
}

/** One short line that says what a note is, for quotes and the pinned bar. */
export function gist(m: Message): string {
  if (m.gone) return "Deleted note";
  if (m.sticker) return `Sticker: ${stickerName(m.sticker)}`;
  if (m.doodle) return "A drawing";
  if (m.poll) return `Poll: ${m.poll.q}`;
  return m.text.slice(0, 140);
}

const encoder = new TextEncoder();
export const bytes = (v: unknown) => encoder.encode(JSON.stringify(v) ?? "").length;

/** The newest items that fit in `limit` bytes, in their own order. `first` gets a place before the rest. */
export function newest<T>(list: T[], limit: number, first?: T): T[] {
  const kept = new Set<T>();
  let left = limit;
  for (const item of [...(first ? [first] : []), ...list.toReversed()]) {
    if (kept.has(item)) continue;
    const size = bytes(item) + 1;
    if (size > left) {
      if (item === first) continue;
      break;
    }
    left -= size;
    kept.add(item);
  }
  return list.filter((item) => kept.has(item));
}
