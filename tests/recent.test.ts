import { test } from "node:test";
import assert from "node:assert/strict";
import { whoWith } from "../lib/recent.ts";

test("a saved room is named after the people in it, shortened", () => {
  assert.equal(whoWith("Sam"), "Sam");
  assert.equal(whoWith("Sam, Noor"), "Sam and Noor");
  assert.equal(whoWith("Sam, Noor, Ali, Mo"), "Sam and 3 others");
  assert.equal(whoWith("Bartholomew Longfellow"), "Bartholomew Longf…");
  assert.equal(whoWith("Bartholomew, Maximilianus"), "Bartholomew and Maximilian…");
  assert.equal(whoWith("😀".repeat(30)), `${"😀".repeat(17)}…`);
  for (const none of ["", " , ", null, undefined, 7, {}]) assert.equal(whoWith(none), "");
});
