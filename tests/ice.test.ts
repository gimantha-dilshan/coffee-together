import assert from "node:assert/strict";
import { test } from "node:test";
import { readRelay } from "../lib/ice.ts";

test("a bare host gets UDP and TCP", () => {
  assert.deepEqual(readRelay("relay.example.com:3478", " me ", "pw"), {
    urls: ["turn:relay.example.com:3478", "turn:relay.example.com:3478?transport=tcp"], username: "me", credential: "pw",
  });
});
test("full addresses are kept as given, bad ones dropped", () => {
  assert.deepEqual(readRelay("turn:a.com:80?transport=udp, turns:b.com:443 https://c.com turn:d.com:99999", "u", "p")?.urls, [
    "turn:a.com:80?transport=udp", "turns:b.com:443?transport=tcp",
  ]);
});
test("nothing usable means no relay", () => {
  assert.equal(readRelay(), null);
  assert.equal(readRelay("relay.example.com", "u", ""), null);
  assert.equal(readRelay("http://x y:z", "u", "p"), null);
});
