import { test } from "node:test";
import assert from "node:assert/strict";
import { openDb, openLocal, type BusHandlers, type OpenBus, type Peer } from "../lib/bus.ts";
import { MAX_PEOPLE } from "../lib/limits.ts";
import { Room, type Options } from "../lib/room.ts";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const person = (id: string, joined: number, uid = `u-${id}`): Peer => ({ peerId: id, uid, name: id, joined });
const crowd = (n: number, joined = 1) => Array.from({ length: n }, (_, i) => person(`P${i}`, joined + i));

/** One room whose connection the test plays by hand. */
function door(id = "Me", now = 1000, more: Partial<Options> = {}) {
  const me = person(id, now);
  const seen = { closed: 0, sent: [] as string[], saved: 0 };
  let on!: BusHandlers;
  const room = new Room("test", me, {
    open: (_code, _me, handlers) => { on = handlers; return { send: (name) => void seen.sent.push(name), close: () => void seen.closed++ }; },
    now: () => now, wait: 10, save: () => void seen.saved++, ...more,
  });
  room.start();
  return { room, me, seen, on };
}

test("one too many is refused and leaves no trace", () => {
  const { room, on, seen } = door();
  assert.equal(on.enter(crowd(MAX_PEOPLE)), false);
  assert.equal(room.full, true);
  room.persist();
  room.stop();
  assert.deepEqual(seen, { closed: 1, sent: [], saved: 0 });
});

test("the last seat is free to take, and connections of one person count once", () => {
  assert.equal(door().on.enter(crowd(MAX_PEOPLE - 1)), true);
  assert.equal(door().on.enter([...crowd(MAX_PEOPLE - 1), person("P0-again", 50, "u-P0")]), true);
});

test("a reload gets back in while the old connection lingers", () => {
  const { room, me, on } = door();
  const inside = [...crowd(MAX_PEOPLE - 1), person("Old me", 90, "u-Me")];
  assert.equal(on.enter(inside), true);
  on.peers([...inside, me]);
  assert.equal(room.full, false);
  room.stop();
});

test("a race for the last seat has exactly one winner, whatever the clocks say", () => {
  for (const [a, b] of [[1000, 1001], [1001, 1000], [1000, 1000], [5, 1000]]) {
    const inside = crowd(MAX_PEOPLE - 1, 2000); // their clocks run ahead
    const one = door("A", a), two = door("B", b);
    assert.ok(one.on.enter(inside) && two.on.enter(inside));
    for (const d of [one, two]) d.on.peers([...inside, one.me, two.me]);
    assert.equal(Number(one.room.full) + Number(two.room.full), 1);
    one.room.stop();
    two.room.stop();
  }
});

test("presence that comes late still turns a newcomer away", () => {
  const { room, me, on } = door();
  assert.equal(on.enter([]), true);
  on.status("open");
  on.peers([me]);
  assert.equal(room.full, false);
  on.peers([...crowd(MAX_PEOPLE), me]);
  assert.equal(room.full, true);
});

test("people who are in stay in", async () => {
  const { room, me, on } = door("Me", 1000, { race: 20 });
  on.enter([]);
  on.status("open");
  on.peers([me, ...crowd(MAX_PEOPLE, 3000)]); // others came later
  assert.equal(room.full, false);
  await sleep(40);
  on.status("lost");
  on.status("open");
  on.peers([me, ...crowd(MAX_PEOPLE)]); // now they look earlier: too late to matter
  assert.equal(room.full, false);
  assert.equal(room.peers.length, MAX_PEOPLE + 1);
  room.stop();
});

test("answer waits for a decision, but not for ever", async () => {
  const slow = door();
  await slow.room.answer(10);
  assert.equal(slow.room.status, "connecting");
  const refused = door();
  const told = refused.room.answer(60_000);
  refused.on.enter(crowd(MAX_PEOPLE));
  await told;
  slow.room.stop();
});

/** A stand-in for Supabase. Presence arrives when the test says so. */
function fakeDb() {
  const log: string[] = [];
  const hear: Record<string, (x: any) => void> = {};
  let state: Record<string, Peer[]> = {};
  let status!: (s: string) => void;
  const channel = {
    on: (type: string, _f: unknown, fn: (x: any) => void) => { hear[type] = fn; return channel; },
    subscribe: (fn: (s: string) => void) => { status = fn; return channel; },
    presenceState: () => state,
    track: async () => void log.push("track"),
    send: async (m: any) => void log.push(m.payload.event),
  };
  const db = { channel: () => channel, removeChannel: async () => void log.push("removed") };
  return {
    log, db: Promise.resolve(db as any),
    status: (s: string) => status(s),
    sync: (peers: Peer[]) => { state = Object.fromEntries(peers.map((p) => [p.peerId, [p]])); hear.presence({}); },
    event: () => hear.broadcast({ payload: { event: "chat", payload: { id: "m1", uid: "u-P0", name: "P0", text: "hi", at: 1, hearts: {} } } }),
  };
}
const overDb = (fake: ReturnType<typeof fakeDb>, patience: number) =>
  door("Me", 1000, { open: (code, me, on) => openDb(fake.db, code, me, on, patience) }).room;

test("Supabase: looks first, and is never present in a full room", async () => {
  const fake = fakeDb();
  const room = overDb(fake, 20);
  await sleep(5);
  fake.status("SUBSCRIBED");
  fake.event();
  assert.deepEqual(fake.log, []);
  fake.sync(crowd(MAX_PEOPLE));
  assert.equal(room.full, true);
  await sleep(40);
  assert.deepEqual(fake.log, ["removed"]);
  assert.equal(room.chat.length, 0);
});

test("Supabase: goes in after the first look, and a reconnect never asks again", async () => {
  const fake = fakeDb();
  const room = overDb(fake, 1000);
  await sleep(5);
  fake.status("SUBSCRIBED");
  fake.sync(crowd(MAX_PEOPLE - 1));
  await sleep(5);
  assert.equal(room.status, "open");
  assert.deepEqual(fake.log.slice(0, 2), ["track", "hello"]);
  fake.status("CHANNEL_ERROR");
  assert.equal(room.status, "lost");
  fake.status("SUBSCRIBED");
  await sleep(5);
  assert.equal(room.status, "open");
  room.stop();
});

test("Supabase: no presence at all does not lock anyone out", async () => {
  const fake = fakeDb();
  const room = overDb(fake, 20);
  await sleep(5);
  fake.status("SUBSCRIBED");
  await sleep(40);
  assert.equal(room.status, "open");
  room.stop();
});

test("test mode: tabs fill the room, one is refused, and a free seat can be taken", async () => {
  const g = globalThis as any;
  g.addEventListener ??= () => {};
  g.removeEventListener ??= () => {};
  const open: OpenBus = openLocal;
  const enter = (id: string) => {
    const room = new Room("tabs", person(id, Date.now()), { open, now: Date.now, wait: 10 });
    room.start();
    return room;
  };
  const inside: Room[] = [];
  try {
    for (let i = 0; i < MAX_PEOPLE - 1; i++) {
      inside.push(enter(`P${i}`));
      await inside[i].answer(1000);
    }
    const racers = [enter("A"), enter("B")];
    await Promise.all(racers.map((r) => r.answer(1000)));
    await sleep(50);
    assert.equal(racers.filter((r) => r.full).length, 1);
    inside.push(racers.find((r) => !r.full)!);
    const before = inside.map((r) => r.comings.length);
    const late = enter("Late");
    await late.answer(1000);
    await sleep(30);
    assert.equal(late.full, true);
    assert.deepEqual(inside.map((r) => r.comings.length), before);
    assert.ok(inside.every((r) => !r.full && r.peers.length === MAX_PEOPLE));
    inside.shift()!.stop();
    const again = enter("Late");
    inside.push(again);
    await again.answer(1000);
    assert.equal(again.status, "open");
  } finally {
    inside.forEach((r) => r.stop());
  }
});
