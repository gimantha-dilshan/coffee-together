import type { Bus, OpenBus, Peer, Status } from "./bus.ts";
import { randomId } from "./code.ts";
import { isVideoId } from "./youtube.ts";
import type { Game } from "./games.ts";

// Shared state is a set of named slices. Each write bumps the slice's
// revision; the newest revision wins everywhere, ties go to the higher
// peer id. So all browsers settle on the same thing with no server.
export type Slice<T = any> = { rev: number; by: string; v: T };

export type QueueItem = { key: string; id: string; title: string; by: string };
export type Tv = {
  id: string | null;
  title: string;
  playing: boolean;
  /** Position in seconds at moment `at` (shared clock, ms). */
  pos: number;
  at: number;
  rate: number;
  queue: QueueItem[];
};
export type View = "watch" | "screen" | "games";
export type Media = { mic: boolean; cam: boolean; stream: string; screen: string | null };
export type Message = {
  id: string;
  uid: string;
  name: string;
  text: string;
  at: number;
  re?: { name: string; text: string };
  hearts: Record<string, string[]>;
};
export type Stroke = { id: string; color: string; size: number; pts: number[] };
export type Guess = { id: string; uid: string; name: string; text: string; right: boolean };
export type Cheer = { id: string; emoji: string; x: number };

export const EMPTY_TV: Tv = { id: null, title: "", playing: false, pos: 0, at: 0, rate: 1, queue: [] };
export const REACTIONS = ["❤️", "😂", "😮", "😢", "👏", "🔥"];
export const MAX_TEXT = 1000;
const KEEP = 200;

export function tvPosition(tv: Tv, at: number): number {
  return tv.playing ? Math.max(0, tv.pos + ((at - tv.at) / 1000) * tv.rate) : tv.pos;
}

export const newer = (a: Slice, b: Slice | undefined) =>
  !b || a.rev > b.rev || (a.rev === b.rev && a.by > b.by);

const isText = (v: unknown, max: number): v is string => typeof v === "string" && v.length <= max;

function cleanMessage(m: any): Message | null {
  if (!m || !isText(m.id, 40) || !isText(m.uid, 40) || !isText(m.name, 40)) return null;
  if (!isText(m.text, MAX_TEXT) || !Number.isFinite(m.at)) return null;
  const hearts: Message["hearts"] = {};
  for (const emoji of REACTIONS) {
    const who = m.hearts?.[emoji];
    if (Array.isArray(who) && who.length) hearts[emoji] = who.filter((u) => isText(u, 40)).slice(0, 50);
  }
  const re = m.re && isText(m.re.name, 40) && isText(m.re.text, MAX_TEXT) ? { name: m.re.name, text: m.re.text } : undefined;
  return { id: m.id, uid: m.uid, name: m.name, text: m.text, at: m.at, re, hearts };
}

function cleanSlice(key: string, s: any): Slice | null {
  if (!s || !Number.isSafeInteger(s.rev) || typeof s.by !== "string" || key.length > 60) return null;
  if (key === "tv") {
    const tv = s.v;
    if (!tv || (tv.id !== null && !isVideoId(tv.id)) || !Array.isArray(tv.queue)) return null;
    if (![tv.pos, tv.at, tv.rate].every(Number.isFinite)) return null;
    if (!tv.queue.every((q: any) => q && isVideoId(q.id))) return null;
  }
  return { rev: s.rev, by: s.by, v: s.v };
}

type Saved = { chat: Message[]; tv: Tv | null };
export type Options = {
  open: OpenBus;
  now: () => number;
  load?: () => Saved | null;
  save?: (data: Saved) => void;
  /** How long to wait for someone to answer before assuming we're alone. */
  wait?: number;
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
  typing = new Map<string, { name: string; until: number }>();

  readonly code: string;
  readonly me: Peer;
  private opts: Options;
  private bus: Bus | null = null;
  private watchers = new Set<() => void>();
  private listeners = new Map<string, Set<(payload: any) => void>>();
  private version = 0;
  private timers = new Set<ReturnType<typeof setTimeout>>();
  private lastTyping = 0;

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
        this.changed();
      },
      status: (status) => {
        this.status = status;
        if (status === "open") this.askForState(saved?.tv ?? null);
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
  setTv(change: Partial<Tv>) {
    const at = this.opts.now();
    this.set("tv", { ...this.tv, pos: tvPosition(this.tv, at), at, ...change });
  }
  play(id: string, title: string) {
    this.setTv({ id, title, playing: true, pos: 0, rate: 1 });
    if (this.view !== "watch") this.set("view", "watch");
  }
  enqueue(id: string, title: string) {
    if (!this.tv.id) return this.play(id, title);
    const item: QueueItem = { key: randomId(8), id, title, by: this.me.name };
    this.setTv({ queue: [...this.tv.queue, item].slice(0, 100) });
  }
  /** `ended` guards against two browsers skipping twice for one ending. */
  next(ended: string | null, stoppedAt = 0) {
    if (this.tv.id !== ended) return;
    const [first, ...queue] = this.tv.queue;
    if (first) this.setTv({ id: first.id, title: first.title, playing: true, pos: 0, rate: 1, queue });
    else this.setTv({ playing: false, pos: stoppedAt });
  }

  // Chat
  say(text: string, re?: Message["re"]) {
    const body = text.trim().slice(0, MAX_TEXT);
    if (!body) return;
    const msg: Message = {
      id: randomId(12), uid: this.me.uid, name: this.me.name, text: body, at: this.opts.now(), re, hearts: {},
    };
    this.mergeChat([msg]);
    this.send("chat", msg);
    this.lastTyping = 0;
    this.persist();
    this.changed();
  }
  react(id: string, emoji: string) {
    const msg = this.chat.find((m) => m.id === id);
    if (!msg) return;
    const change = { id, emoji, uid: this.me.uid, on: !msg.hearts[emoji]?.includes(this.me.uid) };
    this.applyReaction(change);
    this.send("react", change);
    this.persist();
  }
  noteTyping() {
    const t = Date.now();
    if (t - this.lastTyping < 2000) return;
    this.lastTyping = t;
    this.send("typing", { uid: this.me.uid, name: this.me.name });
  }
  cheer(emoji: string) {
    const c: Cheer = { id: randomId(8), emoji, x: Math.random() };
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

  private askForState(savedTv: Tv | null) {
    const wait = this.opts.wait ?? 1500;
    this.send("hello", { peerId: this.me.peerId, all: false });
    if (this.synced) return; // a reconnect: we still hold our own copy
    this.after(wait / 2, () => {
      if (!this.synced) this.send("hello", { peerId: this.me.peerId, all: true });
    });
    this.after(wait, () => {
      if (this.synced) return;
      // Nobody answered, so pick up where this device left off.
      if (!this.slices.has("tv") && cleanSlice("tv", { rev: 1, by: "", v: savedTv })) {
        this.set("tv", { ...savedTv, playing: false });
      }
      this.finishSync();
    });
  }

  private finishSync() {
    this.synced = true;
    this.pickHue();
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
        this.send("state", {
          to: p.peerId,
          slices: [...this.slices],
          chat: this.chat.slice(-60),
          ink: this.ink,
        });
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
        if (!this.synced) this.finishSync();
        break;
      }
      case "set": {
        const slice = cleanSlice(String(p?.key), p?.slice);
        if (slice && newer(slice, this.slices.get(p.key))) this.slices.set(p.key, slice);
        if (this.synced && String(p?.key).startsWith("hue:")) this.pickHue();
        break;
      }
      case "chat":
        this.mergeChat([p]);
        this.typing.delete(p?.uid);
        this.persist();
        break;
      case "react":
        this.applyReaction(p);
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
        if (isText(p?.id, 40) && REACTIONS.includes(p.emoji) && Number.isFinite(p.x)) this.addCheer(p);
        break;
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

  private mergeChat(incoming: unknown[]) {
    const byId = new Map(this.chat.map((m) => [m.id, m]));
    for (const raw of incoming) {
      const m = cleanMessage(raw);
      if (m) byId.set(m.id, m);
    }
    this.chat = [...byId.values()].sort((a, b) => a.at - b.at).slice(-KEEP);
  }

  private applyReaction(p: any) {
    if (!REACTIONS.includes(p?.emoji) || !isText(p.uid, 40)) return;
    this.chat = this.chat.map((m) => {
      if (m.id !== p.id) return m;
      const who = (m.hearts[p.emoji] ?? []).filter((u) => u !== p.uid);
      return { ...m, hearts: { ...m.hearts, [p.emoji]: p.on ? [...who, p.uid] : who } };
    });
    this.changed();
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
    this.opts.save?.({ chat: this.chat, tv });
  }
}
