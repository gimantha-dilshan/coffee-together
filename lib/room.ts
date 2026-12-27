import type { Bus, OpenBus, Peer, Status } from "./bus.ts";
import { randomId } from "./code.ts";
import { isVideoId } from "./youtube.ts";
import type { Game } from "./games.ts";
import {
  addVote, bytes, cleanDoodle, cleanMessage, cleanPoll, isId, isText, KEEP, MAX_TEXT, mergeMessage, newest, setHeart,
  type Line, type Message, type Quote,
} from "./chat.ts";
import { isEmoji } from "./emoji.ts";
import { isSticker, type StickerId } from "./stickers.ts";
import { cleanNote, mergeAct, settleTime, type TvAct, type TvNote } from "./tv-act.ts";

export { MAX_TEXT, type Message } from "./chat.ts";

// Shared state is a set of named slices. Each write bumps the slice's
// revision; the newest revision wins everywhere, ties go to the higher
// peer id. So all browsers settle on the same thing with no server.
export type Slice<T = any> = { rev: number; by: string; v: T };

export type QueueItem = { key: string; id: string; title: string; by: string };
export type Tv = {
  id: string | null;
  title: string;
  /** Who added what plays now, when known. */
  by?: string;
  /** It ran to the end and nothing followed. */
  done?: boolean;
  playing: boolean;
  /** Position in seconds at moment `at` (shared clock, ms). */
  pos: number;
  at: number;
  rate: number;
  queue: QueueItem[];
};
export const VIEWS = ["watch", "screen", "music", "games"] as const;
export type View = (typeof VIEWS)[number];
export type Media = { mic: boolean; stream: string; screen: string | null };
export type Stroke = { id: string; color: string; size: number; pts: number[] };
export type Guess = { id: string; uid: string; name: string; text: string; right: boolean };
export type Cheer = { id: string; emoji: string; x: number; name: string };
/** Someone came or went. Only this browser knows: never sent or saved. */
export type Coming = { id: string; what: "joined" | "left"; name: string; at: number };

export const EMPTY_TV: Tv = { id: null, title: "", playing: false, pos: 0, at: 0, rate: 1, queue: [] };
/** The quick set. Any other emoji works too. */
export const REACTIONS = ["❤️", "😂", "😮", "😢", "👏", "🔥"];
// A broadcast may be 256 KB at most, so what a late joiner gets stays well below.
const STATE_BYTES = 200_000;
const CHAT_BYTES = 120_000;
const INK_BYTES = 80_000;
const MAX_COMINGS = 30;

export function tvPosition(tv: Tv, at: number): number {
  return tv.playing ? Math.max(0, tv.pos + ((at - tv.at) / 1000) * tv.rate) : tv.pos;
}

export const newer = (a: Slice, b: Slice | undefined) =>
  !b || a.rev > b.rev || (a.rev === b.rev && a.by > b.by);

function cleanSlice(key: string, s: any): Slice | null {
  if (!s || !Number.isSafeInteger(s.rev) || typeof s.by !== "string" || key.length > 60) return null;
  if (key === "tv") {
    const tv = s.v;
    if (!tv || (tv.id !== null && !isVideoId(tv.id)) || !Array.isArray(tv.queue)) return null;
    if (![tv.pos, tv.at, tv.rate].every(Number.isFinite)) return null;
    if (typeof tv.title !== "string" || (tv.by !== undefined && typeof tv.by !== "string")) return null;
    if (!tv.queue.every((q: any) => q && isVideoId(q.id) && [q.key, q.title, q.by].every((x) => typeof x === "string"))) return null;
  }
  if (key === "view" && !VIEWS.includes(s.v)) return null;
  if (key === "pin" && s.v !== null && !isId(s.v)) return null;
  if (key.startsWith("name:") && !isText(s.v, 40)) return null;
  if (key.startsWith("hue:") && !(Number.isSafeInteger(s.v) && s.v >= 0)) return null;
  return { rev: s.rev, by: s.by, v: s.v };
}

type Saved = { chat: Message[]; tv: Tv | null; pin?: string | null };
export type Options = {
  open: OpenBus;
  now: () => number;
  load?: () => Saved | null;
  save?: (data: Saved) => void;
  /** How long to wait for someone to answer before assuming we're alone. */
  wait?: number;
  /** How long someone may be gone (a reload, a short drop) before we say they left. */
  hold?: number;
};

export class Room {
  peers: Peer[] = [];
  status: Status = "connecting";
  synced = false;
  slices = new Map<string, Slice>();
  chat: Message[] = [];
  ink: Stroke[] = [];
  guesses: Guess[] = [];
  cheers: Cheer[] = [];
  comings: Coming[] = [];
  typing = new Map<string, { name: string; until: number }>();
  /** Who just touched the video, for a few seconds. */
  tvNote: (TvNote & { id: string }) | null = null;
  private tvAct: { act: TvAct | null } | null = null;

  readonly code: string;
  readonly me: Peer;
  private opts: Options;
  private bus: Bus | null = null;
  private watchers = new Set<() => void>();
  private listeners = new Map<string, Set<(payload: any) => void>>();
  private version = 0;
  private timers = new Set<ReturnType<typeof setTimeout>>();
  private lastTyping = 0;
  private known = new Map<string, string>();
  private leaving = new Map<string, symbol>();
  private openedAt = 0;

  constructor(code: string, me: Peer, opts: Options) {
    this.code = code;
    this.me = me;
    this.opts = opts;
  }

  start() {
    const saved = this.opts.load?.();
    if (Array.isArray(saved?.chat)) this.mergeChat(saved.chat);
    this.bus = this.opts.open(this.code, this.me, {
      event: (name, payload) => this.receive(name, payload),
      peers: (peers) => {
        this.peers = [...peers].sort((a, b) => a.joined - b.joined || (a.peerId < b.peerId ? -1 : 1));
        this.noticePeople();
        this.changed();
      },
      status: (status) => {
        this.status = status;
        if (status === "open") {
          this.openedAt ||= Date.now();
          this.askForState(saved ?? null);
          this.noticePeople();
        } else this.leaving.clear(); // we are the one who dropped out
        this.changed();
      },
    });
  }

  stop() {
    this.persist();
    for (const t of this.timers) clearTimeout(t);
    this.timers.clear();
    this.bus?.close();
    this.bus = null;
  }

  // React wiring
  subscribe = (fn: () => void) => {
    this.watchers.add(fn);
    return () => void this.watchers.delete(fn);
  };
  getVersion = () => this.version;
  changed() {
    this.version++;
    for (const fn of this.watchers) fn();
  }

  on(name: string, fn: (payload: any) => void) {
    const set = this.listeners.get(name) ?? new Set();
    this.listeners.set(name, set.add(fn));
    return () => void set.delete(fn);
  }
  send(name: string, payload: unknown) {
    this.bus?.send(name, payload);
  }

  // Slices
  get<T>(key: string): T | undefined {
    return this.slices.get(key)?.v as T | undefined;
  }
  set(key: string, v: unknown) {
    const slice: Slice = { rev: (this.slices.get(key)?.rev ?? 0) + 1, by: this.me.peerId, v };
    this.slices.set(key, slice);
    this.send("set", { key, slice });
    this.changed();
  }
  get tv(): Tv {
    return this.get<Tv>("tv") ?? EMPTY_TV;
  }
  get view(): View {
    return this.get<View>("view") ?? "watch";
  }
  /** What people call the thing that plays. */
  get thing(): "song" | "video" {
    return this.view === "music" ? "song" : "video";
  }
  get game(): Game | null {
    return this.get<Game>("game") ?? null;
  }
  media(peerId: string) {
    return this.get<Media>(`media:${peerId}`);
  }
  hue(uid: string) {
    return this.get<number>(`hue:${uid}`) ?? 0;
  }

  // Video
  /** `act` is what a person did. Leave it out when the change happens by itself. */
  setTv(change: Partial<Tv>, act?: TvAct) {
    const at = this.opts.now();
    this.set("tv", { ...this.tv, pos: tvPosition(this.tv, at), at, done: undefined, ...change });
    if (act) this.tellAct(act);
  }
  private tellAct(act: TvAct) {
    const held = { act: this.tvAct ? mergeAct(this.tvAct.act, act) : act };
    this.tvAct = held;
    this.after(settleTime(held.act), () => {
      if (this.tvAct !== held) return;
      this.tvAct = null;
      if (!held.act) return;
      const note: TvNote = { by: this.me.peerId, name: this.me.name, act: held.act };
      this.send("tv-act", note);
      this.showAct(note);
    });
  }
  private showAct(note: TvNote) {
    const shown = { ...note, id: randomId(8) };
    this.tvNote = shown;
    this.changed();
    this.after(3000, () => {
      if (this.tvNote !== shown) return;
      this.tvNote = null;
      this.changed();
    });
  }
  /** Someone picked this video. */
  playNow(id: string, title: string, queue = this.tv.queue, by = this.me.name) {
    this.setTv({ id, title, by, playing: true, pos: 0, rate: 1, queue }, { kind: "start", title: String(title).slice(0, 200) });
  }
  jumpTo(pos: number) {
    this.setTv({ pos }, { kind: "seek", from: tvPosition(this.tv, this.opts.now()), pos });
  }
  play(id: string, title: string) {
    this.playNow(id, title);
    if (this.view !== "watch" && this.view !== "music") this.set("view", "watch");
  }
  enqueue(id: string, title: string) {
    if (!this.tv.id) return this.play(id, title);
    if (this.tv.done) return this.playNow(id, title); // the last one is over, so there is nothing to wait for
    const item: QueueItem = { key: randomId(8), id, title, by: this.me.name };
    this.setTv({ queue: [...this.tv.queue, item].slice(0, 100) });
  }
  /** `ended` guards against two browsers skipping twice for one ending. */
  next(ended: string | null, stoppedAt = 0, act?: "next") {
    if (this.tv.id !== ended) return;
    const [first, ...queue] = this.tv.queue;
    if (first) this.setTv({ id: first.id, title: first.title, by: first.by, playing: true, pos: 0, rate: 1, queue }, act && { kind: act, title: String(first.title).slice(0, 200) });
    else this.setTv({ playing: false, pos: stoppedAt, done: true });
  }

  // Chat
  private post(part: Partial<Message>, re?: Quote) {
    const msg: Message = {
      id: randomId(12), uid: this.me.uid, name: this.me.name, text: "", at: this.opts.now(), re, hearts: {}, ...part,
    };
    this.addNew(msg);
    this.send("chat", msg);
    this.lastTyping = 0;
    this.persist();
    this.changed();
  }
  say(text: string, re?: Quote) {
    const body = text.trim().slice(0, MAX_TEXT);
    if (body) this.post({ text: body }, re);
  }
  stick(sticker: StickerId, re?: Quote) {
    if (isSticker(sticker)) this.post({ sticker }, re);
  }
  draw(lines: Line[], re?: Quote) {
    const doodle = cleanDoodle(lines);
    if (doodle) this.post({ doodle }, re);
  }
  ask(q: string, options: string[]) {
    const poll = cleanPoll({ q: q.trim(), options: options.map((o) => o.trim()).filter(Boolean) });
    if (poll) this.post({ poll });
  }
  note(id: string) {
    return this.chat.find((m) => m.id === id);
  }
  /** Changes a note here and tells the others. Only your own notes can be changed or deleted. */
  private act(name: "react" | "edit" | "delete" | "vote", change: object) {
    this.applyToChat(name, change);
    this.send(name, change);
    this.persist();
    this.changed();
  }
  react(id: string, emoji: string) {
    const msg = this.note(id);
    if (msg && isEmoji(emoji)) this.act("react", { id, emoji, uid: this.me.uid, on: !msg.hearts[emoji]?.includes(this.me.uid) });
  }
  edit(id: string, text: string) {
    const msg = this.note(id);
    const body = text.trim().slice(0, MAX_TEXT);
    if (msg?.uid !== this.me.uid || !body || body === msg.text) return;
    this.act("edit", { id, uid: this.me.uid, text: body, ed: (msg.ed ?? 0) + 1 });
  }
  remove(id: string) {
    if (this.note(id)?.uid !== this.me.uid) return;
    if (this.get("pin") === id) this.pin(null);
    this.act("delete", { id, uid: this.me.uid });
  }
  /** Each person sends only their own vote, so votes at the same moment all count. */
  vote(id: string, pick: number) {
    const mine = this.note(id)?.poll?.votes[this.me.uid];
    this.act("vote", { id, uid: this.me.uid, pick: mine?.pick === pick ? -1 : pick, n: (mine?.n ?? 0) + 1 });
  }
  pin(id: string | null) {
    this.set("pin", id);
    this.persist();
  }
  get pinned(): Message | null {
    const m = this.note(this.get<string>("pin") ?? "");
    return m && !m.gone ? m : null;
  }
  nameOf(uid: string): string {
    if (uid === this.me.uid) return this.me.name;
    return this.peers.find((p) => p.uid === uid)?.name ?? this.get<string>(`name:${uid}`)
      ?? this.chat.findLast((m) => m.uid === uid)?.name ?? "Someone";
  }
  noteTyping() {
    const t = Date.now();
    if (t - this.lastTyping < 2000) return;
    this.lastTyping = t;
    this.send("typing", { uid: this.me.uid, name: this.me.name });
  }
  cheer(emoji: string) {
    if (!isEmoji(emoji)) return;
    const c: Cheer = { id: randomId(8), emoji, x: Math.random(), name: this.me.name };
    this.addCheer(c);
    this.send("cheer", c);
  }

  // Sketch game
  addInk(stroke: Stroke) {
    this.mergeInk(stroke);
    this.send("ink", stroke);
  }
  clearInk(guesses = true) {
    this.ink = [];
    if (guesses) this.guesses = [];
    this.send("ink-clear", { guesses });
    this.changed();
  }
  addGuess(guess: Guess) {
    this.guesses = [...this.guesses.filter((g) => g.id !== guess.id), guess].slice(-50);
    this.changed();
  }

  private after(ms: number, fn: () => void) {
    const t = setTimeout(() => {
      this.timers.delete(t);
      fn();
    }, ms);
    this.timers.add(t);
  }

  private askForState(saved: Saved | null) {
    const wait = this.opts.wait ?? 1500;
    this.send("hello", { peerId: this.me.peerId, all: false });
    if (this.synced) return; // a reconnect: we still hold our own copy
    this.after(wait / 2, () => {
      if (!this.synced) this.send("hello", { peerId: this.me.peerId, all: true });
    });
    this.after(wait, () => {
      if (this.synced) return;
      // Nobody answered, so pick up where this device left off.
      if (!this.slices.has("tv") && cleanSlice("tv", { rev: 1, by: "", v: saved?.tv })) {
        this.set("tv", { ...saved!.tv, playing: false });
      }
      if (!this.slices.has("pin") && isId(saved?.pin)) this.set("pin", saved.pin);
      this.finishSync();
    });
  }

  private finishSync() {
    this.synced = true;
    this.pickHue();
    if (this.get(`name:${this.me.uid}`) !== this.me.name) this.set(`name:${this.me.uid}`, this.me.name);
    this.changed();
  }

  /** Two people who arrive together may pick one colour; the later id moves. */
  private pickHue() {
    const mine = `hue:${this.me.uid}`;
    const taken = new Map<unknown, string>();
    for (const [key, s] of this.slices) if (key.startsWith("hue:") && key !== mine) taken.set(s.v, key);
    const now = this.slices.get(mine)?.v;
    if (now !== undefined && !(taken.has(now) && taken.get(now)! < mine)) return;
    let hue = 0;
    while (taken.has(hue)) hue++;
    this.set(mine, hue);
  }

  private receive(name: string, p: any) {
    switch (name) {
      case "hello": {
        if (!this.synced || typeof p?.peerId !== "string") break;
        const oldest = this.peers.find((x) => x.peerId !== p.peerId);
        if (!p.all && oldest?.peerId !== this.me.peerId) break;
        const slices = [...this.slices];
        const ink = newest(this.ink, INK_BYTES);
        const room = STATE_BYTES - bytes([slices, ink]);
        const chat = newest(this.chat, Math.min(CHAT_BYTES, room), this.pinned ?? undefined);
        this.send("state", { to: p.peerId, slices, chat, ink });
        break;
      }
      case "state": {
        if (p?.to !== this.me.peerId || !Array.isArray(p.slices)) break;
        const theirs = new Map<string, Slice>();
        for (const [key, raw] of p.slices) {
          const slice = cleanSlice(String(key), raw);
          if (!slice) continue;
          theirs.set(key, slice);
          if (newer(slice, this.slices.get(key))) this.slices.set(key, slice);
        }
        // Anything we changed while cut off goes back out.
        for (const [key, slice] of this.slices) {
          const their = theirs.get(key);
          if (slice.by === this.me.peerId && their !== slice && newer(slice, their)) this.send("set", { key, slice });
        }
        if (Array.isArray(p.chat)) this.mergeChat(p.chat);
        if (Array.isArray(p.ink) && !this.ink.length) p.ink.forEach((s: Stroke) => this.mergeInk(s));
        if (this.synced) this.pickHue(); // a late answer: we may have picked a colour that was taken
        else this.finishSync();
        break;
      }
      case "set": {
        const slice = cleanSlice(String(p?.key), p?.slice);
        if (slice && newer(slice, this.slices.get(p.key))) this.slices.set(p.key, slice);
        if (this.synced && String(p?.key).startsWith("hue:")) this.pickHue();
        break;
      }
      case "chat":
        this.addNew(p);
        this.typing.delete(p?.uid);
        this.persist();
        break;
      case "react":
      case "edit":
      case "delete":
      case "vote":
        this.applyToChat(name, p);
        this.persist();
        break;
      case "typing": {
        if (!isText(p?.uid, 40) || !isText(p?.name, 40)) break;
        this.typing.set(p.uid, { name: p.name, until: Date.now() + 3500 });
        this.after(3600, () => {
          const t = this.typing.get(p.uid);
          if (t && t.until <= Date.now()) {
            this.typing.delete(p.uid);
            this.changed();
          }
        });
        break;
      }
      case "cheer":
        if (isText(p?.id, 40) && isEmoji(p.emoji) && p.x >= 0 && p.x <= 1 && isText(p.name, 40) && p.name.trim()) {
          this.addCheer({ id: p.id, emoji: p.emoji, x: p.x, name: p.name });
        }
        break;
      case "tv-act": {
        const note = cleanNote(p);
        if (!note || note.by === this.me.peerId) break;
        const name = this.peers.find((x) => x.peerId === note.by)?.name || note.name;
        this.showAct({ ...note, name: name || "Someone" });
        break;
      }
      case "ink":
        this.mergeInk(p);
        break;
      case "guessed":
        if (isText(p?.id, 40) && isText(p.name, 40) && isText(p.text, 60)) this.addGuess(p);
        break;
      case "ink-clear":
        this.ink = [];
        if (p?.guesses) this.guesses = [];
        break;
    }
    this.listeners.get(name)?.forEach((fn) => fn(p));
    if (name !== "sig") this.changed();
  }

  /** A note that was just written. It cannot replace one we have, or arrive with reactions and votes. */
  private addNew(raw: any) {
    const m = cleanMessage(raw, this.opts.now());
    if (!m || m.gone || this.note(m.id)) return;
    this.mergeChat([{ ...m, ed: undefined, hearts: {}, poll: m.poll && { ...m.poll, votes: {} } }]);
  }

  /** History from this device or from someone in the room. */
  private mergeChat(incoming: unknown[]) {
    const byId = new Map(this.chat.map((m) => [m.id, m]));
    for (const raw of incoming.slice(-KEEP - 1)) {
      const m = cleanMessage(raw, this.opts.now());
      if (!m) continue;
      const old = byId.get(m.id);
      byId.set(m.id, old ? mergeMessage(old, m, this.me.uid) : m);
    }
    const all = [...byId.values()].sort((a, b) => a.at - b.at || (a.id < b.id ? -1 : 1));
    const pin = this.get("pin");
    this.chat = all.filter((m, i) => i >= all.length - KEEP || m.id === pin);
  }

  private applyToChat(name: "react" | "edit" | "delete" | "vote", p: any) {
    if (!isId(p?.id) || !isId(p.uid)) return;
    this.chat = this.chat.map((m) => {
      if (m.id !== p.id || m.gone) return m;
      if (name === "react") return isEmoji(p.emoji) ? { ...m, hearts: setHeart(m.hearts, p.emoji, p.uid, p.on === true) } : m;
      if (name === "vote") return m.poll ? { ...m, poll: addVote(m.poll, p.uid, p) } : m;
      if (m.uid !== p.uid) return m;
      if (name === "delete") return { id: m.id, uid: m.uid, name: m.name, at: m.at, text: "", hearts: {}, gone: true };
      const typed = !m.sticker && !m.doodle && !m.poll;
      const valid = isText(p.text, MAX_TEXT) && p.text.trim() && Number.isSafeInteger(p.ed) && p.ed > (m.ed ?? 0);
      return typed && valid ? { ...m, text: p.text, ed: p.ed } : m;
    });
  }

  /** Compares who is here with who we knew. People are counted by uid, so two tabs are one person. */
  private noticePeople() {
    if (this.status !== "open") return;
    const here = new Set<string>();
    const settled = Date.now() - this.openedAt > 2 * (this.opts.wait ?? 1500);
    for (const p of this.peers) {
      if (!isId(p.uid) || p.uid === this.me.uid || here.has(p.uid) || !isText(p.name, 40) || !p.name.trim()) continue;
      here.add(p.uid);
      this.leaving.delete(p.uid);
      // Whoever sat here before us can show up a moment late. That is not news.
      if (!this.known.has(p.uid) && (settled || p.joined > this.me.joined)) this.addComing("joined", p.name);
      this.known.set(p.uid, p.name);
    }
    for (const uid of this.known.keys()) {
      if (here.has(uid) || this.leaving.has(uid)) continue;
      const mark = Symbol();
      this.leaving.set(uid, mark);
      this.after(this.opts.hold ?? 6000, () => {
        if (this.leaving.get(uid) !== mark) return;
        this.leaving.delete(uid);
        this.addComing("left", this.known.get(uid)!);
        this.known.delete(uid);
        this.changed();
      });
    }
  }
  private addComing(what: Coming["what"], name: string) {
    this.comings = [...this.comings, { id: randomId(8), what, name, at: this.opts.now() }].slice(-MAX_COMINGS);
  }

  private addCheer(c: Cheer) {
    this.cheers = [...this.cheers, c].slice(-30);
    this.changed();
    this.after(2600, () => {
      this.cheers = this.cheers.filter((x) => x !== c);
      this.changed();
    });
  }

  /** Strokes arrive in pieces that share an id. */
  private mergeInk(s: Stroke) {
    if (!isText(s?.id, 40) || !Array.isArray(s.pts) || !s.pts.every(Number.isFinite)) return;
    if (!/^#[0-9a-f]{6}$/i.test(s.color) || !Number.isFinite(s.size) || this.ink.length > 1500) return;
    const last = this.ink.findIndex((x) => x.id === s.id);
    this.ink = last < 0
      ? [...this.ink, s]
      : this.ink.map((x, i) => (i === last ? { ...x, pts: [...x.pts, ...s.pts] } : x));
    this.changed();
  }

  persist() {
    if (!this.synced) return;
    const tv = this.tv.id ? { ...this.tv, pos: tvPosition(this.tv, this.opts.now()), playing: false } : null;
    this.opts.save?.({ chat: newest(this.chat, STATE_BYTES, this.pinned ?? undefined), tv, pin: this.pinned?.id ?? null });
  }
}
