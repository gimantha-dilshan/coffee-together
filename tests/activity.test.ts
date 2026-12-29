import test from "node:test";
import assert from "node:assert/strict";
import { isOwner, joinRecord } from "../lib/activity.ts";

const join = { code: "abcd-efgh-jkmn", uid: "abcdefghjk", peerId: "abcdefghjkmn", name: " Maya " };

test("only the configured account can read activity", () => {
  assert.equal(isOwner(null, undefined), false);
  assert.equal(isOwner("user_b", "user_a"), false);
  assert.equal(isOwner("user_a", "user_a"), true);
});

test("retries deduplicate, rejoins keep the room session and other rooms are separate", () => {
  const first = joinRecord(join)!;
  assert.equal(first.display_name, "Maya");
  assert.deepEqual(joinRecord(join), first);
  const again = joinRecord({ ...join, peerId: "abcdefghjkmp" })!;
  assert.notEqual(first.join_id, again.join_id);
  assert.equal(first.session_id, again.session_id);
  assert.notEqual(first.session_id, joinRecord({ ...join, code: "abcd-efgh-jkmp" })!.session_id);
  assert.notEqual(first.session_id, joinRecord({ ...join, uid: "abcdefghjm" })!.session_id);
  assert.ok(!JSON.stringify(first).includes(join.code));
});

test("reject malformed activity", () => {
  for (const bad of [{ code: "x" }, { uid: "" }, { name: "  " }, { peerId: 1 }]) {
    assert.equal(joinRecord({ ...join, ...bad }), null);
  }
});
