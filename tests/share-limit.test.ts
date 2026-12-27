import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { MAX_PEOPLE, MAX_SHARE } from "../lib/limits.ts";
import { CUT_SHORT, Mesh, TOO_MANY } from "../lib/mesh.ts";
import { Room } from "../lib/room.ts";
import type { BusHandlers, Peer } from "../lib/bus.ts";

const person = (id: string, uid = `u-${id}`): Peer => ({ peerId: id, uid, name: id, joined: 1 });

class Track {
  kind = "video"; contentHint = ""; stopped = false; onended: (() => void) | null = null;
  stop() { this.stopped = true; }
}
class Stream {
  id = "s"; tracks: Track[];
  constructor(tracks: Track[] = []) { this.tracks = [...tracks]; }
  getTracks() { return [...this.tracks]; }
  getVideoTracks() { return this.getTracks(); }
  getAudioTracks() { return []; }
  addTrack(t: Track) { this.tracks.push(t); }
  removeTrack(t: Track) { this.tracks = this.tracks.filter((x) => x !== t); }
}
class Pc {
  connectionState = "new"; signalingState = "stable"; senders: { track: Track | null; getParameters: () => object }[] = [];
  addTrack(track: Track) { const s = { track, getParameters: () => ({}) }; this.senders.push(s); return s; }
  removeTrack(s: { track: Track | null }) { s.track = null; }
  getSenders() { return this.senders; }
  getTransceivers() { return []; }
  close() {}
}

function seat(t: TestContext) {
  const me = person("Me");
  const picked: Track[] = [];
  const pick = { during: () => {} };
  const fake = (name: string, value: unknown) => {
    const old = Object.getOwnPropertyDescriptor(globalThis, name);
    Object.defineProperty(globalThis, name, { configurable: true, writable: true, value });
    t.after(() => void (old ? Object.defineProperty(globalThis, name, old) : Reflect.deleteProperty(globalThis, name)));
  };
  fake("MediaStream", Stream);
  fake("RTCPeerConnection", Pc);
  fake("RTCRtpReceiver", { getCapabilities: () => null });
  fake("navigator", { mediaDevices: { getDisplayMedia: async () => {
    pick.during();
    const track = new Track();
    picked.push(track);
    return new Stream([track]);
  } } });
  let on!: BusHandlers;
  const room = new Room("test", me, { open: (_c, _m, handlers) => { on = handlers; return { send() {}, close() {} }; }, now: () => Date.now() });
  const mesh = new Mesh(room, [], async () => []);
  t.after(() => { mesh.close(); room.stop(); });
  room.start();
  const here = (...others: Peer[]) => on.peers([me, ...others]);
  here();
  return { room, mesh, here, picked, pick };
}
const [sam, ali] = [person("Sam"), person("Ali")];

test("sharing starts only while few enough people are here", async (t) => {
  const { mesh, here, picked } = seat(t);
  for (let count = 1; count <= MAX_PEOPLE; count++) {
    here(...Array.from({ length: count - 1 }, (_, i) => person(`P${i}`)));
    await mesh.startScreen();
    assert.equal(!!mesh.screen, count <= MAX_SHARE, `${count} here`);
    assert.equal(mesh.limit, count <= MAX_SHARE ? "" : TOO_MANY);
    mesh.stopScreen();
  }
  assert.equal(picked.length, MAX_SHARE, "the picker stays shut after that");
});

test("a third person ends the share, and it works again once they leave", async (t) => {
  const { room, mesh, here, picked } = seat(t);
  here(sam);
  room.set("view", "games");
  await mesh.startScreen();
  assert.equal(room.view, "screen");
  here(sam, ali);
  assert.equal(mesh.screen, null);
  assert.ok(picked[0].stopped);
  assert.equal(room.view, "games");
  assert.equal(room.media("Me")?.screen, null);
  assert.equal(mesh.limit, CUT_SHORT);
  here(sam);
  assert.equal(mesh.limit, "");
  await mesh.startScreen();
  assert.ok(mesh.screen);
});

test("someone comes in while the picker is open", async (t) => {
  const { room, mesh, here, picked, pick } = seat(t);
  here(sam);
  pick.during = () => here(sam, ali);
  await mesh.startScreen();
  assert.equal(mesh.screen, null);
  assert.ok(picked[0].stopped);
  assert.equal(mesh.limit, TOO_MANY);
  assert.equal(room.view, "watch");
});

test("an old connection of the same person does not end the share", async (t) => {
  const { mesh, here } = seat(t);
  here(sam);
  await mesh.startScreen();
  here(sam, person("Sam-2", sam.uid));
  assert.ok(mesh.screen);
  assert.equal(mesh.limit, "");
});

test("nothing reacts after close", async (t) => {
  const { room, mesh, here, picked, pick } = seat(t);
  here(sam);
  pick.during = () => mesh.close();
  await mesh.startScreen();
  here(sam, ali);
  assert.ok(picked[0].stopped);
  assert.equal(mesh.limit, "");
  assert.equal(room.media("Me"), undefined);
});
