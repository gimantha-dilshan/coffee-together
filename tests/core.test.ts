import { test } from "node:test";
import assert from "node:assert/strict";
import { Room, tvPosition, EMPTY_TV } from "../lib/room.ts";
import type { BusHandlers, OpenBus, Peer } from "../lib/bus.ts";
import { isRoomCode, newRoomCode, readRoomCode } from "../lib/code.ts";
import { clockLabel, readClock, readVideoId } from "../lib/youtube.ts";
import { dropFour, EMPTY_FOUR, fourTurn, fourWin } from "../lib/games.ts";

const VID = "dQw4w9WgXcQ";
const VID2 = "aqz-KE-bpKQ";
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** An in-memory stand-in for the network. `cut` drops one peer's traffic. */
function network() {
  const members = new Map<string, { me: Peer; on: BusHandlers; cut: boolean }>();
  const announce = () => members.forEach((m) => m.on.peers([...members.values()].map((x) => x.me)));
  const open: OpenBus = (_code, me, on) => {
    members.set(me.peerId, { me, on, cut: false });
    queueMicrotask(() => { announce(); on.status("open"); });
    return {
      send(name, payload) {
        const from = members.get(me.peerId);
        if (!from || from.cut) return;
        const copy = JSON.stringify(payload ?? null);
        for (const m of members.values()) {
          if (m.me.peerId !== me.peerId && !m.cut) queueMicrotask(() => m.on.event(name, JSON.parse(copy)));
        }
      },
      close() { members.delete(me.peerId); announce(); },
    };
  };
  return { open, members };
}

let joined = 0;
const person = (id: string): Peer => ({ peerId: id, uid: `u-${id}`, name: id, joined: ++joined });
function join(net: ReturnType<typeof network>, id: string, extra = {}) {
  const room = new Room("test", person(id), { open: net.open, now: () => Date.now(), wait: 40, ...extra });
  room.start();
  return room;
}

test("a late joiner gets the video, queue, chat and its own colour", async () => {
  const net = network();
  const a = join(net, "a");
  await sleep(60);
  a.enqueue(VID, "One");
  a.enqueue(VID2, "Two");
  a.say("hi");
  const b = join(net, "b");
  await sleep(60);
  assert.equal(b.tv.id, VID);
  assert.equal(b.tv.queue[0].id, VID2);
  assert.equal(b.chat[0].text, "hi");
  assert.notEqual(a.hue("u-a"), b.hue("u-b"));
  a.stop(); b.stop();
});

test("writes made at the same moment settle on one answer", async () => {
  const net = network();
  const a = join(net, "a"), b = join(net, "b");
  await sleep(60);
  a.set("view", "games");
  b.set("view", "screen");
  await sleep(10);
  assert.equal(a.view, b.view);
  a.stop(); b.stop();
});

test("two browsers reaching the end skip only one video", async () => {
  const net = network();
  const a = join(net, "a"), b = join(net, "b");
  await sleep(60);
  a.enqueue(VID, "One"); a.enqueue(VID2, "Two"); a.enqueue("M7lc1UVf-VE", "Three");
  await sleep(10);
  a.next(VID); b.next(VID);
  await sleep(10);
  for (const r of [a, b]) {
    assert.equal(r.tv.id, VID2);
    assert.equal(r.tv.queue.length, 1);
  }
  a.stop(); b.stop();
});

test("changes made while cut off come back after a reconnect", async () => {
  const net = network();
  const a = join(net, "a"), b = join(net, "b");
  await sleep(60);
  const line = net.members.get("b")!;
  line.cut = true;
  b.set("view", "games");
  a.say("you there?");
  await sleep(5);
  assert.equal(a.view, "watch");
  line.cut = false;
  line.on.status("open");
  await sleep(10);
  assert.equal(a.view, "games");
  assert.equal(b.chat.at(-1)?.text, "you there?");
  a.stop(); b.stop();
});

test("a saved video returns only when nobody else is in the room", async () => {
  const saved = { chat: [], tv: { ...EMPTY_TV, id: VID, title: "Old", pos: 90 } };
  const alone = network();
  const a = join(alone, "a", { load: () => saved });
  await sleep(60);
  assert.equal(a.tv.pos, 90);
  a.stop();

  const net = network();
  const b = join(net, "b");
  await sleep(60);
  b.play(VID2, "Live");
  const c = join(net, "c", { load: () => saved });
  await sleep(60);
  assert.equal(c.tv.id, VID2);
  b.stop(); c.stop();
});

test("bad data from the network is ignored", async () => {
  const net = network();
  const a = join(net, "a");
  await sleep(60);
  const { on } = net.members.get("a")!;
  on.event("set", { key: "tv", slice: { rev: 99, by: "z", v: { id: "<script>", queue: [] } } });
  on.event("chat", { id: "x", text: { evil: true } });
  on.event("state", null);
  on.event("ink", { id: "x", pts: ["a"], color: "red", size: 1 });
  assert.equal(a.tv.id, null);
  assert.equal(a.chat.length, 0);
  assert.equal(a.ink.length, 0);
  a.stop();
});

test("reactions toggle on both sides", async () => {
  const net = network();
  const a = join(net, "a"), b = join(net, "b");
  await sleep(60);
  a.say("hello");
  await sleep(5);
  b.react(b.chat[0].id, "❤️");
  await sleep(5);
  assert.deepEqual(a.chat[0].hearts["❤️"], ["u-b"]);
  b.react(b.chat[0].id, "❤️");
  await sleep(5);
  assert.deepEqual(a.chat[0].hearts["❤️"], []);
  a.stop(); b.stop();
});

test("people who arrive together end up with different colours", async () => {
  const net = network();
  const rooms = ["a", "b", "c"].map((id) => join(net, id));
  await sleep(80);
  assert.equal(new Set(rooms.map((r) => r.hue(r.me.uid))).size, 3);
  assert.equal(rooms[0].hue("u-b"), rooms[1].hue("u-b"));
  rooms.forEach((r) => r.stop());
});

test("position follows the clock and the speed", () => {
  const tv = { ...EMPTY_TV, playing: true, pos: 10, at: 1000, rate: 2 };
  assert.equal(tvPosition(tv, 4000), 16);
  assert.equal(tvPosition({ ...tv, playing: false }, 4000), 10);
});

test("room codes and video links", () => {
  const code = newRoomCode();
  assert.ok(isRoomCode(code));
  assert.equal(readRoomCode(`https://x.app/room/${code}`), code);
  assert.equal(readRoomCode(code.replaceAll("-", "").toUpperCase()), code);
  assert.equal(readRoomCode("nope"), null);
  for (const link of [VID, `https://www.youtube.com/watch?v=${VID}&t=4`, `youtu.be/${VID}?si=1`, `https://m.youtube.com/shorts/${VID}`, `https://youtube.com/live/${VID}`]) {
    assert.equal(readVideoId(link), VID, link);
  }
  assert.equal(readVideoId(`https://evil.com/watch?v=${VID}`), null);
  assert.equal(clockLabel(3725), "1:02:05");
  assert.equal(readClock("1:02:05"), 3725);
});

test("four in a row: turns, full columns and all directions", () => {
  let cells = EMPTY_FOUR;
  for (const col of [0, 1, 0, 1, 0, 1]) cells = dropFour(cells, col)!.cells;
  assert.equal(fourTurn(cells), 0);
  assert.equal(fourWin(cells), null);
  assert.equal(fourWin(dropFour(cells, 0)!.cells)?.length, 4);
  let diag = EMPTY_FOUR;
  for (const col of [0, 1, 1, 2, 2, 3, 2, 3, 3, 6, 3]) diag = dropFour(diag, col)!.cells;
  assert.equal(fourWin(diag)?.length, 4);
  let full = EMPTY_FOUR;
  for (let i = 0; i < 6; i++) full = dropFour(full, 3)!.cells;
  assert.equal(dropFour(full, 3), null);
  // A row must not wrap round the edge of the board.
  assert.equal(fourWin("....000" + "0......" + ".".repeat(28)), null);
});
