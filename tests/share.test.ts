import { test } from "node:test";
import assert from "node:assert/strict";
import { choppy, orderCodecs, tooMuchWork, wantStereo } from "../lib/share.ts";

test("AV1 first, H264 next, the rest keeps its order", () => {
  const names = (l: string[]) => orderCodecs(l.map((mimeType) => ({ mimeType }))).map((c) => c.mimeType);
  assert.deepEqual(names(["video/VP8", "video/rtx", "video/H264", "video/AV1"]), ["video/AV1", "video/H264", "video/VP8", "video/rtx"]);
  assert.deepEqual(names(["video/VP8", "video/H264"]), ["video/H264", "video/VP8"]);
});

test("stereo is asked for on opus lines only, once", () => {
  const sdp = "a=rtpmap:111 opus/48000/2\r\na=fmtp:111 minptime=10;useinbandfec=1\r\na=rtpmap:96 H264/90000\r\na=fmtp:96 level-asymmetry-allowed=1\r\n";
  const out = wantStereo(sdp);
  assert.ok(out.includes("a=fmtp:111 minptime=10;useinbandfec=1;stereo=1\r\n"));
  assert.ok(out.includes("a=fmtp:96 level-asymmetry-allowed=1\r\n"));
  assert.equal(wantStereo(out), out);
});

test("too much work", () => {
  assert.equal(tooMuchWork(undefined, { frames: 72, seconds: 9, source: 0 }), false);
  assert.equal(tooMuchWork({ frames: 0, seconds: 0, source: 0 }, { frames: 72, seconds: 1.5, source: 0 }), false);
  assert.equal(tooMuchWork({ frames: 0, seconds: 0, source: 0 }, { frames: 60, seconds: 2.4, source: 0 }), true);
  assert.equal(tooMuchWork(undefined, { frames: 5, seconds: 0.1, source: 0, limit: "cpu" }), true);
});

test("dropped frames count only when the connection is the cause", () => {
  const start = { frames: 0, seconds: 0, source: 0 };
  assert.equal(choppy(start, { frames: 15, seconds: 1, source: 72, limit: "bandwidth" }), true);
  assert.equal(choppy(start, { frames: 70, seconds: 1, source: 72, limit: "bandwidth" }), false);
  assert.equal(choppy(start, { frames: 2, seconds: 1, source: 6, limit: "bandwidth" }), false);
  assert.equal(choppy(start, { frames: 15, seconds: 1, source: 72, limit: "none" }), false);
});
