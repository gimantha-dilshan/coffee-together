import { test } from "node:test";
import assert from "node:assert/strict";
import { Room, type Options } from "../lib/room.ts";
import type { BusHandlers, Peer } from "../lib/bus.ts";

const WAIT = 20, HOLD = 60;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const person = (id: string, joined: number, uid = `u-${id}`): Peer => ({ peerId: id, uid, name: id, joined });

/** One room whose connection the test plays by hand. */
async function seat(others: Peer[] = []) {
  const me = person("Me", 100);
  const sent: string[] = [];
  const saved: string[] = [];
  let on!: BusHandlers;
  const room = new Room("test", me, {
    open: (_code, _me, handlers) => { on = handlers; return { send: (name, p) => void sent.push(name + JSON.stringify(p)), close() {} }; },
    now: () => Date.now(), wait: WAIT, hold: HOLD, save: (data) => void saved.push(JSON.stringify(data)),
  } satisfies Options);
  room.start();
  const here = (...list: Peer[]) => on.peers([me, ...list]);
  here(...others);
  on.status("open");
  const settle = () => sleep(WAIT * 2 + 15);
  return { room, on, here, settle, sent, saved, lines: () => room.comings.map((c) => `${c.name} ${c.what}`) };
}

test("coming and going each give one line, and stay on this device", async () => {
  const { room, here, settle, lines, sent, saved } = await seat();
  await settle();
  here(person("Sam", 200));
  here(person("Sam", 200));
  assert.deepEqual(lines(), ["Sam joined"]);
  here();
  assert.deepEqual(lines(), ["Sam joined"]);
  await sleep(HOLD + 30);
  assert.deepEqual(lines(), ["Sam joined", "Sam left"]);
  here(person("Sam", 200));
  assert.deepEqual(lines(), ["Sam joined", "Sam left", "Sam joined"]);
  room.say("hi");
  assert.ok(![...sent, ...saved].some((x) => x.includes("Sam")));
  assert.equal(room.chat.length, 1);
  room.stop();
});

test("a reload and a second tab are quiet", async () => {
  const { room, here, settle, lines } = await seat([person("Sam", 50)]);
  await settle();
  here();
  await sleep(HOLD / 3);
  here(person("Sam-2", 300, "u-Sam"));
  here(person("Sam-2", 300, "u-Sam"), person("Sam-3", 310, "u-Sam"), person("My tab", 320, "u-Me"));
  here(person("Sam-3", 310, "u-Sam"));
  await sleep(HOLD + 30);
  assert.deepEqual(lines(), []);
  room.stop();
});

test("people who were here first are not news, even when they show up late", async () => {
  const { room, here, settle, lines } = await seat();
  here(person("Sam", 50));
  here(person("Sam", 50), person("Ali", 101));
  await settle();
  assert.deepEqual(lines(), ["Ali joined"]);
  room.stop();
});

test("my own dropped connection does not announce everyone", async () => {
  const { room, on, here, settle, lines } = await seat([person("Sam", 50), person("Ali", 60)]);
  await settle();
  here();
  on.status("lost");
  here();
  await sleep(HOLD + 30);
  on.status("open");
  here(person("Sam", 50), person("Ali", 60));
  await sleep(HOLD + 30);
  assert.deepEqual(lines(), []);
  on.status("lost");
  here(person("Sam", 50));
  on.status("open");
  await sleep(HOLD + 30);
  assert.deepEqual(lines(), ["Ali left"]);
  room.stop();
});

test("bad people are skipped and the list stays short", async () => {
  const { room, here, settle, lines } = await seat();
  await settle();
  here({ ...person("a", 200), name: { x: 1 } as any }, { ...person("b", 200), name: " " }, { ...person("c", 200), uid: 5 as any }, { ...person("d", 200), name: "x".repeat(41) });
  assert.deepEqual(lines(), []);
  here(...Array.from({ length: 50 }, (_, i) => person(`p${i}`, 200)));
  assert.equal(lines().length, 30);
  room.stop();
});

test("a floating reaction carries a valid name", async () => {
  const { room, on, sent } = await seat();
  const cheer = (name?: unknown) => on.event("cheer", { id: "x", emoji: "🦊", x: 0.5, name });
  for (const bad of [undefined, 5, { x: 1 }, "", "  ", "x".repeat(41)]) cheer(bad);
  assert.equal(room.cheers.length, 0);
  cheer("Sam");
  room.cheer("🔥");
  assert.deepEqual(room.cheers.map((c) => c.name), ["Sam", "Me"]);
  assert.ok(sent.some((x) => x.startsWith("cheer") && x.includes('"name":"Me"')));
  room.stop();
});

test("a late answer still leaves everyone with their own colour", async () => {
  const { room, on, settle } = await seat([person("Ann", 50)]);
  await settle(); // nobody answered, so we took the first colour
  assert.equal(room.hue("u-Me"), 0);
  // "u-Ann" sorts before "u-Me", so we are the one who moves.
  on.event("state", { to: "Me", slices: [["hue:u-Ann", { rev: 1, by: "Ann", v: 0 }]], chat: [], ink: [] });
  assert.notEqual(room.hue("u-Me"), room.hue("u-Ann"));
  room.stop();
});
