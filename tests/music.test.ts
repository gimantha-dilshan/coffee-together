import { test } from "node:test";
import assert from "node:assert/strict";
import { Room } from "../lib/room.ts";
import type { BusHandlers, OpenBus } from "../lib/bus.ts";
import { actWords } from "../lib/tv-act.ts";
import { cleanVolume, heard, volume } from "../lib/my-player.ts";

const A = "dQw4w9WgXcQ", B = "aqz-KE-bpKQ", C = "M7lc1UVf-VE";

function alone() {
  let bus!: BusHandlers;
  const open: OpenBus = (_code, me, handlers) => {
    bus = handlers;
    queueMicrotask(() => { handlers.peers([me]); handlers.status("open"); });
    return { send() {}, close() {} };
  };
  const room = new Room("test", { peerId: "sam", uid: "u-sam", name: "Sam", joined: 0 }, { open, now: () => Date.now(), wait: 5 });
  room.start();
  return { room, hear: (name: string, data: unknown) => bus.event(name as any, data as any) };
}

test("a song started or added in Music stays in Music, elsewhere it opens Watch", () => {
  const { room } = alone();
  room.set("view", "music");
  room.enqueue(A, "First");
  assert.equal(room.view, "music");
  assert.equal(room.tv.id, A);
  assert.equal(room.tv.by, "Sam");
  room.enqueue(B, "Second");
  assert.equal(room.view, "music");
  assert.equal(room.tv.queue.length, 1);
  room.set("view", "games");
  room.play(C, "Third");
  assert.equal(room.view, "watch");
  room.stop();
});

test("changing the view leaves the song alone", () => {
  const { room } = alone();
  room.set("view", "music");
  room.enqueue(A, "First");
  const before = room.tv;
  for (const v of ["games", "watch", "music"]) room.set("view", v);
  assert.equal(room.tv, before);
  room.stop();
});

test("the next song keeps who added it, and a song added after the last one starts", () => {
  const { room } = alone();
  room.set("view", "music");
  room.enqueue(A, "First");
  room.setTv({ queue: [{ key: "k", id: B, title: "Second", by: "Alex" }] });
  room.next(A, 0, "next");
  assert.equal(room.tv.by, "Alex");
  room.next(B, 200);
  assert.equal(room.tv.done, true);
  assert.equal(room.tv.playing, false);
  room.enqueue(C, "Third");
  assert.equal(room.tv.id, C);
  assert.equal(room.tv.playing, true);
  assert.ok(!room.tv.done);
  room.stop();
});

test("a view or song from others that makes no sense is ignored", () => {
  const { room, hear } = alone();
  room.set("view", "music");
  const tv = { id: A, title: "x", playing: true, pos: 0, at: 0, rate: 1, queue: [] };
  for (const v of ["disco", "", null, 4, {}, ["music"], "constructor"]) hear("set", { key: "view", slice: { rev: 999, by: "zed", v } });
  assert.equal(room.view, "music");
  for (const bad of [{ title: {} }, { by: {} }, { queue: [{ key: "k", id: B, title: {}, by: "x" }] }]) {
    hear("set", { key: "tv", slice: { rev: 999, by: "zed", v: { ...tv, ...bad } } });
  }
  assert.equal(room.tv.id, null);
  // The same way in works for good values, also without the new fields.
  hear("set", { key: "view", slice: { rev: 999, by: "zed", v: "games" } });
  hear("set", { key: "tv", slice: { rev: 999, by: "zed", v: tv } });
  assert.equal(room.view, "games");
  assert.equal(room.tv.id, A);
  room.stop();
});

test("it says song in Music and video elsewhere", () => {
  assert.equal(actWords({ kind: "start", title: "" }, "song"), "started a song");
  assert.equal(actWords({ kind: "start", title: "" }), "started a video");
  assert.match(actWords({ kind: "next", title: "Hey" }, "song"), /next song/);
});

test("volume is checked and only tells watchers about real changes", () => {
  assert.deepEqual(cleanVolume({ level: 140.4, muted: false }), { level: 100, muted: false });
  for (const bad of [null, 5, {}, { level: "5", muted: false }, { level: 5 }, { level: NaN, muted: true }]) assert.equal(cleanVolume(bad), null);
  let told = 0;
  const off = volume.subscribe(() => told++);
  volume.set({ level: 40, muted: false });
  volume.set({ level: 40, muted: false });
  assert.equal(told, 1);
  off();
  volume.set({ level: 50, muted: true });
  assert.equal(told, 1);
  assert.equal(heard.get()?.sounding, false);
});
