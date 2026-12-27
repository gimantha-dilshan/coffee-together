import { test } from "node:test";
import assert from "node:assert/strict";
import { Room, EMPTY_TV } from "../lib/room.ts";
import type { BusHandlers, OpenBus, Peer } from "../lib/bus.ts";
import { actWords, cleanNote, mergeAct, playAct, seekAct } from "../lib/tv-act.ts";

const VID = "dQw4w9WgXcQ";
const VID2 = "aqz-KE-bpKQ";
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

function table() {
  const on = new Map<string, BusHandlers>();
  const people: Peer[] = [];
  const sent: string[] = [];
  const open: OpenBus = (_code, me, handlers) => {
    on.set(me.peerId, handlers);
    people.push(me);
    queueMicrotask(() => { on.forEach((h) => h.peers([...people])); handlers.status("open"); });
    return {
      send(name, payload) {
        sent.push(name);
        const copy = JSON.stringify(payload);
        for (const [id, h] of on) if (id !== me.peerId) queueMicrotask(() => h.event(name, JSON.parse(copy)));
      },
      close() {},
    };
  };
  const sit = (id: string, name: string, extra = {}) => {
    const room = new Room("test", { peerId: id, uid: `u-${id}`, name, joined: people.length }, { open, now: () => Date.now(), wait: 40, ...extra });
    room.start();
    return room;
  };
  return { on, sent, sit };
}
const words = (r: Room) => r.tvNote && `${r.tvNote.name} ${actWords(r.tvNote.act)}`;

test("words for each action", () => {
  assert.equal(actWords({ kind: "pause" }), "paused");
  assert.equal(actWords({ kind: "seek", from: 200, pos: 102 }), "went back to 1:42");
  assert.equal(actWords({ kind: "seek", from: 20, pos: 190 }), "skipped to 3:10");
  assert.equal(actWords({ kind: "rate", rate: 1.5 }), "set the speed to 1.5x");
  assert.equal(actWords({ kind: "start", title: "" }), "started a video");
  assert.ok([...actWords({ kind: "start", title: "x".repeat(90) })].length <= 48);
});

test("steps of one move become one action", () => {
  const seek = { kind: "seek", from: 10, pos: 50 } as const;
  assert.deepEqual(mergeAct({ kind: "pause" }, seek), seek);
  assert.deepEqual(mergeAct(seek, { kind: "play" }), seek);
  assert.deepEqual(mergeAct(seek, { kind: "seek", from: 50, pos: 90 }), { kind: "seek", from: 10, pos: 90 });
  assert.equal(mergeAct({ kind: "pause" }, { kind: "play" }), null);
});

test("play from the same place is play, from another place is a seek; catching up is nothing", () => {
  assert.equal(playAct(60, 61.8, 1).kind, "play");
  assert.equal(playAct(60, 63.5, 2).kind, "play");
  assert.equal(playAct(60, 65, 1).kind, "seek");
  assert.equal(playAct(60, 40, 1).kind, "seek");
  assert.equal(seekAct(30, 60.4, 60), undefined);
  assert.equal(seekAct(60, 30, 60)?.kind, "seek");
});

test("everyone sees one label with the name, and it goes away", async () => {
  const t = table();
  const a = t.sit("a", "Maya"), b = t.sit("b", "Sam");
  await sleep(70);
  a.enqueue(VID, "Song");
  await sleep(550);
  assert.equal(words(b), "Maya started Song");
  assert.equal(words(a), "Maya started Song");
  b.setTv({ playing: false, pos: 30 }, { kind: "pause" });
  b.setTv({ pos: 100 }, { kind: "seek", from: 30, pos: 100 });
  b.setTv({ playing: true, pos: 102 }, { kind: "play" });
  await sleep(1100);
  assert.equal(words(a), "Sam skipped to 1:40");
  assert.equal(t.sent.filter((n) => n === "tv-act").length, 2);
  await sleep(3000);
  assert.equal(a.tvNote, null);
  assert.equal(b.tvNote, null);
  a.stop(); b.stop();
});

test("what happens by itself gets no label", async () => {
  const t = table();
  const a = t.sit("a", "Maya", { load: () => ({ chat: [], tv: { ...EMPTY_TV, id: VID, title: "Old", pos: 9 } }) });
  await sleep(70);
  a.setTv({ playing: true });
  a.enqueue(VID2, "Two");
  a.next(VID, 200); // the video ended
  a.setTv({ playing: false }); // a screen share began
  const late = t.sit("b", "Sam");
  await sleep(600);
  assert.equal(late.tv.id, VID2);
  assert.equal(late.tvNote, null);
  assert.equal(a.tvNote, null);
  assert.ok(!t.sent.includes("tv-act"));
  a.stop(); late.stop();
});

test("skipping by hand is labelled", async () => {
  const t = table();
  const a = t.sit("a", "Maya");
  await sleep(70);
  a.setTv({ id: VID, queue: [{ key: "k", id: VID2, title: "Two", by: "x" }] });
  a.next(VID, 0, "next");
  await sleep(500);
  assert.equal(words(a), "Maya went to the next video: Two");
  a.stop();
});

test("labels from outside are checked, and names come from who is here", async () => {
  for (const act of [null, { kind: "x" }, { kind: "seek", from: 0, pos: -1 }, { kind: "seek", from: 0, pos: "9" }, { kind: "rate", rate: 99 }, { kind: "start", title: {} }]) {
    assert.equal(cleanNote({ by: "b", name: "Sam", act }), null);
  }
  assert.equal(cleanNote({ by: 5, act: { kind: "play" } }), null);
  const t = table();
  const a = t.sit("a", "Maya"), b = t.sit("b", "Sam");
  await sleep(70);
  t.on.get("a")!.event("tv-act", { by: "b", name: "Fake", act: { kind: "pause" } });
  assert.equal(words(a), "Sam paused");
  t.on.get("a")!.event("tv-act", { by: "a", name: "Maya", act: { kind: "play" } });
  assert.equal(words(a), "Sam paused");
  t.on.get("a")!.event("tv-act", { by: "gone", name: "x".repeat(99), act: { kind: "play" } });
  assert.equal(words(a), "Someone pressed play");
  a.stop(); b.stop();
});
