import { test } from "node:test";
import assert from "node:assert/strict";
import { Room } from "../lib/room.ts";
import type { BusHandlers, OpenBus, Peer } from "../lib/bus.ts";
import { bytes, MAX_KINDS, PAD, type Message } from "../lib/chat.ts";
import { isEmoji, isEmojiOnly, TONES, withTone } from "../lib/emoji.ts";
import { EMOJI } from "../lib/emoji-data.ts";

const sleep = (ms = 5) => new Promise((r) => setTimeout(r, ms));

/** An in-memory network that also keeps everything that was sent. */
function network() {
  const members = new Map<string, { me: Peer; on: BusHandlers }>();
  const sent: { name: string; payload: any }[] = [];
  const announce = () => members.forEach((m) => m.on.peers([...members.values()].map((x) => x.me)));
  const open: OpenBus = (_code, me, on) => {
    members.set(me.peerId, { me, on });
    queueMicrotask(() => { announce(); on.status("open"); });
    return {
      send(name, payload) {
        const copy = JSON.stringify(payload ?? null);
        sent.push({ name, payload: JSON.parse(copy) });
        for (const m of members.values()) {
          if (m.me.peerId !== me.peerId) queueMicrotask(() => m.on.event(name, JSON.parse(copy)));
        }
      },
      close() { members.delete(me.peerId); announce(); },
    };
  };
  return { open, members, sent };
}

let joined = 0;
function join(net: ReturnType<typeof network>, id: string, extra = {}) {
  const me: Peer = { peerId: id, uid: `u-${id}`, name: id, joined: ++joined };
  const room = new Room("test", me, { open: net.open, now: () => Date.now(), wait: 40, ...extra });
  room.start();
  return room;
}
async function pair() {
  const net = network();
  const a = join(net, "a"), b = join(net, "b");
  await sleep(60);
  const from = (name: string, payload: unknown) => net.members.get("a")!.on.event(name, payload);
  return { net, a, b, from, done: () => { a.stop(); b.stop(); } };
}

test("one emoji is an emoji, text and markup are not", () => {
  for (const e of ["😂", "❤️", "👍🏽", "👩‍💻", "👩🏽‍💻", "🏳️‍🌈", "🇱🇰", "1️⃣", "❤️‍🔥", "☕"]) assert.ok(isEmoji(e), e);
  for (const e of ["", "a", "1", "😂😂", "😂a", "<b>", " ", null, 5, {}, "😂".repeat(20)]) assert.ok(!isEmoji(e), String(e));
  for (const e of ["😂", "😂😂", "😂 ❤️ 👍🏽"]) assert.ok(isEmojiOnly(e), e);
  for (const e of ["😂😂😂😂", "hi 😂", "12", ""]) assert.ok(!isEmojiOnly(e), e);
});

test("every emoji in the picker is valid, named and listed once, with every skin tone", () => {
  const all = EMOJI.flatMap((c) => c.list);
  assert.ok(all.length >= 500, `${all.length}`);
  assert.equal(new Set(all.map((e) => e.emoji)).size, all.length);
  for (const { emoji, name } of all) {
    assert.ok(name.trim(), emoji);
    for (const tone of TONES) assert.ok(isEmoji(withTone(emoji, tone)), `${emoji} ${name}`);
  }
  assert.equal(withTone("👍", "🏽"), "👍🏽");
  assert.equal(withTone("✌️", "🏽"), "✌🏽");
  assert.equal(withTone("👩‍💻", "🏿"), "👩🏿‍💻");
  assert.equal(withTone("🍕", "🏿"), "🍕");
});

test("any emoji can be a reaction, up to a limit of kinds", async () => {
  const { a, b, from, done } = await pair();
  a.say("hello");
  await sleep();
  const { id } = a.chat[0];
  b.react(id, "🦊");
  b.react(id, "nope");
  await sleep();
  assert.deepEqual(a.chat[0].hearts, { "🦊": ["u-b"] });
  for (const { emoji } of EMOJI[0].list.slice(0, 30)) b.react(id, emoji);
  await sleep();
  assert.equal(Object.keys(a.chat[0].hearts).length, MAX_KINDS);
  assert.deepEqual(a.chat, b.chat);
  from("react", { id, emoji: "<img>", uid: "u-b", on: true });
  from("react", { id, emoji: "🦊", uid: { x: 1 }, on: true });
  assert.deepEqual(a.chat[0].hearts["🦊"], ["u-b"]);
  b.cheer("🦊"); b.cheer("bad" as string);
  from("cheer", { id: "x", emoji: "<b>", x: 0.5 });
  await sleep();
  assert.deepEqual(a.cheers.map((c) => c.emoji), ["🦊"]);
  done();
});

test("only the author can edit or delete a note", async () => {
  const { a, b, from, done } = await pair();
  a.say("first");
  await sleep();
  const { id } = a.chat[0];
  b.edit(id, "hacked"); b.remove(id);
  from("edit", { id, uid: "u-b", text: "hacked", ed: 1 });
  from("delete", { id, uid: "u-b" });
  from("chat", { ...a.chat[0], uid: "u-b", text: "hacked" });
  from("chat", { ...a.chat[0], text: "hacked", ed: 9 });
  await sleep();
  assert.equal(a.chat[0].text, "first");
  assert.equal(b.chat[0].text, "first");
  a.edit(id, "second");
  await sleep();
  assert.equal(b.chat[0].text, "second");
  assert.equal(b.chat[0].ed, 1);
  a.pin(id);
  await sleep();
  assert.equal(b.pinned?.id, id);
  a.remove(id);
  await sleep();
  assert.equal(b.chat[0].gone, true);
  assert.equal(b.chat[0].text, "");
  assert.equal(b.pinned, null);
  done();
});

test("votes made at the same moment all count, and can change", async () => {
  const { a, b, from, done } = await pair();
  a.ask("Which film?", ["Old one", "New one"]);
  await sleep();
  const { id } = a.chat[0];
  a.vote(id, 0); b.vote(id, 1);
  await sleep();
  const picks = (r: Room) => Object.fromEntries(Object.entries(r.chat[0].poll!.votes).map(([u, v]) => [u, v.pick]));
  for (const r of [a, b]) assert.deepEqual(picks(r), { "u-a": 0, "u-b": 1 });
  b.vote(id, 0);
  await sleep();
  assert.deepEqual(picks(a), { "u-a": 0, "u-b": 0 });
  from("vote", { id, uid: "u-b", pick: 1, n: 1 }); // an old vote that arrives late
  from("vote", { id, uid: "u-b", pick: 7, n: 9 });
  assert.equal(picks(a)["u-b"], 0);
  b.vote(id, 0);
  await sleep();
  assert.equal(picks(a)["u-b"], -1);
  a.ask("Only one answer", ["Yes", " "]);
  assert.equal(a.chat.length, 1);
  done();
});

test("a late joiner gets stickers, drawings, votes, reactions, edits, names and the pin", async () => {
  const { net, a, b, done } = await pair();
  a.say("look", undefined);
  await sleep();
  b.say("nice", { id: a.chat[0].id, name: "a", text: "look" });
  a.stick("hug");
  a.draw([{ ink: 1, pts: [1, 2, 30, 40] }]);
  a.ask("Tea?", ["Yes", "No"]);
  await sleep();
  a.edit(a.chat[0].id, "look here");
  b.react(a.chat[0].id, "🦊");
  b.vote(b.chat.find((m) => m.poll)!.id, 1);
  b.pin(a.chat[0].id);
  await sleep();
  const c = join(net, "c");
  await sleep(60);
  assert.deepEqual(c.chat, JSON.parse(JSON.stringify(a.chat)));
  assert.equal(c.chat.length, 5);
  assert.equal(c.pinned?.text, "look here");
  b.stop();
  assert.equal(c.nameOf("u-b"), "b");
  c.stop(); done();
});

test("what a late joiner gets stays under the broadcast limit and keeps the pin", async () => {
  const { net, a, b, done } = await pair();
  a.say("the plan");
  a.pin(a.chat[0].id);
  for (let i = 0; i < 150; i++) a.say(`${i} ${"ළ".repeat(990)}`);
  await sleep();
  const c = join(net, "c");
  await sleep(60);
  const states = net.sent.filter((s) => s.name === "state");
  assert.ok(Math.max(...states.map(bytes)) < 220_000);
  assert.equal(c.pinned?.text, "the plan");
  assert.equal(c.chat.at(-1)?.id, a.chat.at(-1)?.id);
  c.stop(); b.stop(); done();
});

test("junk notes are ignored", async () => {
  const { a, from, done } = await pair();
  const ok = { id: "x", uid: "u", name: "n", text: "t", at: Date.now() };
  const lines = (pts: unknown) => ({ ...ok, text: "", doodle: [{ ink: 0, pts }] });
  for (const bad of [
    null, 5, "x", [], {}, { ...ok, id: "" }, { ...ok, uid: 4 }, { ...ok, at: 1e300 }, { ...ok, at: Date.now() * 2 },
    { ...ok, text: "" }, { ...ok, text: "a".repeat(1001) }, { ...ok, text: "", sticker: "<svg>" },
    lines([1]), lines([1, "2"]), lines([1, 9999]), lines([1.5, 2]), lines(Array(PAD.numbers + 2).fill(1)),
    { ...ok, text: "", poll: { q: "a", options: ["b"] } }, { ...ok, text: "", poll: { q: "a", options: ["1", "2", "3", "4", "5"] } },
    { ...ok, text: "", poll: { q: {}, options: ["b", "c"] } },
  ]) from("chat", bad);
  assert.equal(a.chat.length, 0);
  from("chat", { ...ok, hearts: { "😂": ["u1"] }, evil: 1 });
  assert.deepEqual(a.chat[0].hearts, {});
  assert.ok(!("evil" in a.chat[0]));
  for (const name of ["react", "edit", "delete", "vote", "typing", "cheer", "state"]) for (const p of [null, 1, {}, { id: "x" }, { id: "x", uid: "u" }].slice(0, name === "delete" ? 4 : 5)) from(name, p);
  from("set", { key: "pin", slice: { rev: 5, by: "z", v: { id: 1 } } });
  assert.equal(a.get("pin"), undefined);
  assert.equal(a.chat[0].text, "t");
  done();
});

test("notes saved by the older version still load, and the pin comes back", async () => {
  const old = [
    { id: "m1", uid: "u-x", name: "Maya", text: "hey", at: 1000, hearts: { "😂": ["u-y"], "🔥": [] } },
    { id: "m2", uid: "u-y", name: "Sam", text: "hi", at: 2000, re: { name: "Maya", text: "hey" }, hearts: {} },
  ];
  let saved: any;
  const room = join(network(), "a", { load: () => ({ chat: old, tv: null }), save: (d: unknown) => { saved = d; } });
  await sleep(60);
  assert.deepEqual(room.chat.map((m: Message) => m.text), ["hey", "hi"]);
  assert.deepEqual(room.chat[0].hearts, { "😂": ["u-y"] });
  assert.deepEqual(room.chat[1].re, { name: "Maya", text: "hey" });
  room.pin("m1");
  room.stop();
  const again = join(network(), "b", { load: () => JSON.parse(JSON.stringify(saved)) });
  await sleep(60);
  assert.equal(again.pinned?.id, "m1");
  again.stop();
});
