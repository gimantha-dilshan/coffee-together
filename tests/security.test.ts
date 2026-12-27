import { test } from "node:test";
import assert from "node:assert/strict";
import { cleanPeers, type BusHandlers, type Peer } from "../lib/bus.ts";
import { cleanLabel, fromHere, readSmall, tooMany } from "../lib/guard.ts";
import { cleanRecent, cutName } from "../lib/me.ts";
import { Mesh } from "../lib/mesh.ts";
import { cleanSlice, EMPTY_TV, Room } from "../lib/room.ts";

const person = (id: string, joined: number): Peer => ({ peerId: id, uid: `u-${id}`, name: id, joined });

async function seat() {
  let on!: BusHandlers;
  const sent: { name: string; p: any }[] = [];
  const me = person("Me", 100);
  const room = new Room("test", me, {
    open: (_c, _m, handlers) => { on = handlers; return { send: (name, p) => void sent.push({ name, p }), close() {} }; },
    now: () => Date.now(), wait: 5, hold: 10,
  });
  room.start();
  on.peers([me]);
  on.status("open");
  await new Promise((r) => setTimeout(r, 20));
  return { room, on, sent, me };
}
const slice = (v: unknown, rev = 5) => ({ rev, by: "x", v });

test("odd messages of every kind do not throw and change nothing", async () => {
  const { room, on } = await seat();
  const warn = console.warn;
  console.warn = () => {};
  const before = JSON.stringify([[...room.slices], room.chat, room.ink, room.guesses, room.cheers, [...room.typing]]);
  const odd: any[] = [undefined, null, 0, "x", [], [null], {}, { toString: 1 }, { key: { toString: 1 } }, { key: ["tv"], slice: slice(EMPTY_TV) },
    { to: "Me", slices: [null, 5, {}, [], [["tv"], slice(EMPTY_TV)]], chat: [null, 5], ink: [null, 5] },
    { id: {}, uid: {}, name: {}, text: {}, pts: {}, emoji: {}, act: {}, peerId: {} }];
  for (const name of ["hello", "state", "set", "chat", "react", "edit", "delete", "vote", "typing", "cheer", "tv-act", "ink", "guessed", "sig", "__proto__"]) {
    for (const p of odd) assert.doesNotThrow(() => on.event(name, p), name);
  }
  console.warn = warn;
  assert.equal(JSON.stringify([[...room.slices], room.chat, room.ink, room.guesses, room.cheers, [...room.typing]]), before);
  room.stop();
});

test("a listener that trips over a message does not stop the next one", async () => {
  const { room, on } = await seat();
  const warn = console.warn;
  console.warn = () => {};
  room.on("guess", () => { throw new Error("odd"); });
  on.event("guess", {});
  on.event("chat", { id: "a", uid: "u", name: "Sam", text: "hi", at: 1 });
  console.warn = warn;
  assert.equal(room.chat.length, 1);
  room.stop();
});

test("slices: wrong shapes and huge ones are refused, usual ones pass", () => {
  const ok = (key: unknown, v: unknown) => !!cleanSlice(key, slice(v));
  const item = { key: "k", id: "dQw4w9WgXcQ", title: "t", by: "Sam" };
  assert.ok(ok("tv", { ...EMPTY_TV, id: item.id, queue: [item] }));
  assert.ok(!ok("tv", { ...EMPTY_TV, title: "x".repeat(301) }));
  assert.ok(!ok("tv", { ...EMPTY_TV, rate: -1 }));
  assert.ok(!ok("tv", { ...EMPTY_TV, queue: Array(101).fill(item) }));
  assert.ok(ok("tv", { ...EMPTY_TV, queue: Array(100).fill({ ...item, title: "ක".repeat(100) }) }));
  assert.ok(ok("media:p", { mic: true, stream: "{a}", screen: null }));
  for (const bad of [null, 5, {}, { mic: 1, stream: "a", screen: null }, { mic: true, stream: "a", screen: {} }]) assert.ok(!ok("media:p", bad));
  assert.ok(ok("game", null));
  assert.ok(!ok("game", { kind: "four", cells: ".".repeat(70_000) }));
  assert.ok(!ok("know:u", "x".repeat(5000)));
  assert.ok(!ok("x".repeat(61), 1));
  assert.ok(!ok(["tv"], EMPTY_TV));
});

test("nobody can pile up slices, ink, typing or answers", async () => {
  const { room, on, sent, me } = await seat();
  on.peers([me, person("Sam", 200)]);
  on.event("set", { key: "name:u-Sam", slice: slice("Sam") });
  for (let i = 0; i < 2000; i++) on.event("set", { key: `name:fake${i}`, slice: slice("x") });
  assert.ok(room.slices.size <= 400);
  assert.equal(room.get("name:u-Sam"), "Sam"); // people who are here keep theirs
  assert.equal(room.get("name:u-Me"), "Me");
  on.event("set", { key: "theme", slice: slice("rain") });
  assert.equal(room.theme, "rain");

  for (let i = 0; i < 100; i++) on.event("typing", { uid: `t${i}`, name: "x" });
  assert.equal(room.typing.size, 20);

  const pts = Array(20_000).fill(1);
  for (let i = 0; i < 30; i++) on.event("ink", { id: "one", color: "#000000", size: 9, pts });
  assert.ok(room.ink[0].pts.length <= 200_000);
  on.event("ink", { id: "two", color: ["#000000"], size: 9, pts: [1, 1] });
  on.event("ink", { id: "three", color: "#000000", size: 1e9, pts: [1, 1] });
  assert.equal(room.ink.length, 1);

  sent.length = 0;
  for (let i = 0; i < 100; i++) on.event("hello", { peerId: "Sam", all: true });
  assert.equal(sent.filter((m) => m.name === "state").length, 12);
  room.stop();
});

test("a full room still answers a newcomer below the limit of one message", async () => {
  const { room, on, sent } = await seat();
  for (let i = 0; i < 390; i++) on.event("set", { key: `know:${i}`, slice: slice("x".repeat(3900)) });
  on.event("set", { key: "theme", slice: slice("beach") });
  for (let i = 0; i < 300; i++) on.event("chat", { id: `c${i}`, uid: "u", name: "Sam", text: "x".repeat(1000), at: i });
  sent.length = 0;
  on.event("hello", { peerId: "New", all: true });
  const { p } = sent.find((m) => m.name === "state")!;
  assert.ok(JSON.stringify(p).length < 210_000);
  assert.ok(p.slices.some(([key]: [string]) => key === "theme"));
  room.stop();
});

test("people: only sound entries, each connection once, and always me", () => {
  const good = person("Sam", 1);
  const out = cleanPeers([null, 5, {}, { ...good, peerId: {} }, { ...good, uid: "" }, { ...good, joined: "1" }, { ...good, extra: 1 }, { ...good, name: "Twin" }, { ...person("B", 2), name: { x: 1 } }], "Me");
  assert.deepEqual(out, [good, { ...person("B", 2), name: "" }]);
  const crowd = [...Array.from({ length: 500 }, (_, i) => person(`p${i}`, i)), person("Me", 999)];
  const kept = cleanPeers(crowd, "Me");
  assert.ok(kept.length <= 61 && kept.some((p) => p.peerId === "Me"));
});

test("no call for someone who is not at the table; early signals wait for them", async () => {
  const g = globalThis as any;
  const made: any[] = [];
  g.MediaStream ??= class { getTracks() { return []; } getAudioTracks() { return []; } getVideoTracks() { return []; } };
  g.RTCPeerConnection = class {
    signalingState = "stable"; connectionState = "new"; localDescription: any = null; took: string[] = [];
    constructor() { made.push(this); }
    async setRemoteDescription(d: any) { this.took.push(d.sdp); }
    async createAnswer() { return { type: "answer", sdp: "" }; }
    async setLocalDescription(d: any) { this.localDescription = d; }
    async addIceCandidate() {}
    getSenders() { return []; }
    close() {}
  };
  const { room, on, sent, me } = await seat();
  const mesh = new Mesh(room, [], async () => []);
  const offer = (from: string) => on.event("sig", { to: "Me", from, end: "e1", description: { type: "offer", sdp: from } });
  offer("Ghost");
  offer("Sam");
  for (let i = 0; i < 500; i++) offer(`g${i % 5}`);
  await new Promise((r) => setTimeout(r, 5));
  assert.equal(made.length, 0);
  assert.ok(!sent.some((m) => m.name === "sig"));
  on.peers([me, person("Sam", 200)]);
  await new Promise((r) => setTimeout(r, 5));
  assert.equal(made.length, 1);
  assert.deepEqual(made[0].took, ["Sam"]);
  assert.deepEqual(sent.filter((m) => m.name === "sig").map((m) => m.p.to), ["Sam"]);
  on.peers([me, ...Array.from({ length: 50 }, (_, i) => person(`p${i}`, 300 + i))]);
  assert.ok(made.length <= 16);
  mesh.close();
  room.stop();
});

test("stored values: bad recent rooms and names are left out", () => {
  const good = { code: "abcd-efgh-2345", label: "Sam", at: 5 };
  assert.deepEqual(cleanRecent([good, null, 5, { ...good, code: "../x" }, { ...good, at: "soon" }, { ...good, label: {} }, { ...good, at: undefined }]), [good]);
  for (const bad of [null, "x", {}, 5]) assert.deepEqual(cleanRecent(bad), []);
  assert.equal(cutName("x".repeat(60)).length, 24);
  assert.equal(cutName("x".repeat(23) + "🦊"), "x".repeat(23));
});

const call = (headers: Record<string, string>, method = "GET", body?: string) =>
  new Request("http://app.test/api/rooms", { method, headers, body });

test("calls from other websites are refused", () => {
  assert.ok(fromHere(call({ "sec-fetch-site": "same-origin" }, "POST")));
  for (const site of ["cross-site", "same-site"]) assert.ok(!fromHere(call({ "sec-fetch-site": site })));
  assert.ok(fromHere(call({ "sec-fetch-site": "none" })));
  assert.ok(!fromHere(call({ "sec-fetch-site": "none" }, "POST")));
  // Old browsers, and plain http on a home network, send only the origin.
  assert.ok(fromHere(call({ origin: "http://app.test", host: "app.test" }, "POST")));
  assert.ok(!fromHere(call({ origin: "http://evil.test", host: "app.test" }, "POST")));
  assert.ok(!fromHere(call({ origin: "null", host: "app.test" }, "POST")));
});

test("request bodies: small JSON only", async () => {
  const json = { "content-type": "application/json" };
  assert.deepEqual(await readSmall(call(json, "POST", '{"a":1}')), { a: 1 });
  assert.equal(await readSmall(call(json, "POST", "{")), null);
  assert.equal(await readSmall(call(json, "POST", JSON.stringify("x".repeat(3000)))), null);
  assert.equal(await readSmall(call({ "content-type": "text/plain" }, "POST", '{"a":1}')), null);
  assert.equal(cleanLabel("a\u0000b", 120), "a b");
  assert.ok(cleanLabel("x".repeat(119) + "🦊", 120).isWellFormed());
  assert.equal(cleanLabel({ toString: 1 }, 120), "");
});

test("the limit counts per address and per minute", () => {
  const from = (ip: string) => call({ "x-real-ip": ip });
  for (let i = 0; i < 3; i++) assert.ok(!tooMany(from("1.1.1.1"), "t", 3, 1000));
  assert.ok(tooMany(from("1.1.1.1"), "t", 3, 1000));
  assert.ok(!tooMany(from("2.2.2.2"), "t", 3, 1000));
  assert.ok(!tooMany(from("1.1.1.1"), "other", 3, 1000));
  assert.ok(!tooMany(from("1.1.1.1"), "t", 3, 62_000));
});
