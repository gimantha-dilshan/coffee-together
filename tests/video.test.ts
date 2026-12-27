import { test } from "node:test";
import assert from "node:assert/strict";
import { Room } from "../lib/room.ts";
import type { BusHandlers, OpenBus } from "../lib/bus.ts";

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

test("a video added after the last one ended starts at once", () => {
  const { room } = alone();
  room.enqueue(A, "First");
  room.enqueue(B, "Second");
  room.next(A);
  assert.equal(room.tv.id, B);
  room.next(B, 200);
  assert.equal(room.tv.done, true);
  assert.equal(room.tv.playing, false);
  room.enqueue(C, "Third");
  assert.equal(room.tv.id, C);
  assert.equal(room.tv.playing, true);
  assert.ok(!room.tv.done);
  room.stop();
});

test("a view or video from others that makes no sense is ignored", () => {
  const { room, hear } = alone();
  const tv = { id: A, title: "x", playing: true, pos: 0, at: 0, rate: 1, queue: [] };
  // "music" was a view once, so a page that was not reloaded may still send it.
  for (const v of ["music", "disco", "", null, 4, {}, ["watch"], "constructor"]) hear("set", { key: "view", slice: { rev: 999, by: "zed", v } });
  assert.equal(room.view, "watch");
  for (const bad of [{ title: {} }, { queue: [{ key: "k", id: B, title: {}, by: "x" }] }]) {
    hear("set", { key: "tv", slice: { rev: 999, by: "zed", v: { ...tv, ...bad } } });
  }
  assert.equal(room.tv.id, null);
  hear("set", { key: "view", slice: { rev: 999, by: "zed", v: "games" } });
  hear("set", { key: "tv", slice: { rev: 999, by: "zed", v: tv } });
  assert.equal(room.view, "games");
  assert.equal(room.tv.id, A);
  room.stop();
});
