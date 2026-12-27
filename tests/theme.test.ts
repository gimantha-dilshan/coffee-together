import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { Room, type Options } from "../lib/room.ts";
import { THEMES } from "../lib/themes.ts";
import type { BusHandlers, OpenBus } from "../lib/bus.ts";

const read = (file: string) => readFileSync(new URL(`../app/${file}`, import.meta.url), "utf8");
const vars = (css: string, selector: string) => {
  const from = css.indexOf(`${selector} {`);
  const block = from < 0 ? "" : css.slice(from, css.indexOf("}", from));
  return Object.fromEntries([...block.matchAll(/--([\w-]+):\s*(#[0-9a-f]{6})\b/g)].map((m) => [m[1], m[2]]));
};
const usual = vars(read("globals.css"), ":root");
const colours = (theme: string): Record<string, string> => ({ ...usual, ...vars(read("themes.css"), `.room[data-theme="${theme}"]`) });

const light = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: string, b: string) => {
  const [hi, lo] = [light(a), light(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

test("every theme but the usual one has its own wall and table", () => {
  const seen = THEMES.map((t) => colours(t));
  assert.deepEqual(vars(read("themes.css"), '.room[data-theme="cafe"]'), {});
  assert.equal(new Set(seen.map((c) => c.wall)).size, THEMES.length);
  assert.equal(new Set(seen.map((c) => c.table)).size, THEMES.length);
});

for (const theme of THEMES) {
  test(`${theme}: words and focus outlines are easy to see`, () => {
    const c = colours(theme);
    const enough = (front: string, back: string, least: number) => {
      const got = contrast(c[front] ?? front, c[back]);
      assert.ok(got >= least, `${front} on ${back} is ${got.toFixed(2)}, not ${least}`);
    };
    for (const wall of ["wall", "wall-2", "wall-deep"]) {
      // The lamp colour and the people's colours are written on the wall in games.
      for (const front of ["text", "text-soft", "lamp", "bad", "#ff8f70", "#8cc8ff", "#ffa6c9", "#b8dc6a", "#e3cfae"]) enough(front, wall, 4.5);
    }
    for (const wood of ["table", "table-lit"]) enough("on-table", wood, 4.5);
    enough("paper", "coffee", 4.5);
  });
}

function sit(load?: Options["load"], save?: Options["save"]) {
  let bus!: BusHandlers;
  const open: OpenBus = (_code, me, handlers) => {
    bus = handlers;
    queueMicrotask(() => { handlers.peers([me]); handlers.status("open"); });
    return { send() {}, close() {} };
  };
  const room = new Room("test", { peerId: "sam", uid: "u-sam", name: "Sam", joined: 0 }, { open, now: () => Date.now(), wait: 5, load, save });
  room.start();
  return { room, hear: (v: unknown, rev: number) => bus.event("set" as any, { key: "theme", slice: { rev, by: "zed", v } } as any) };
}

test("a theme from another person arrives, an unknown one is ignored", () => {
  const { room, hear } = sit();
  assert.equal(room.theme, "cafe");
  hear("rain", 5);
  assert.equal(room.theme, "rain");
  for (const v of ["disco", "", null, 3, {}, ["night"], "constructor"]) hear(v, 99);
  assert.equal(room.theme, "rain");
  hear("night", 100);
  assert.equal(room.theme, "night");
  room.stop();
});

test("the theme is saved and comes back in an empty room", async () => {
  let saved: any;
  const first = sit(undefined, (data) => { saved = data; });
  await new Promise((r) => setTimeout(r, 40));
  first.room.set("theme", "beach");
  first.room.persist();
  first.room.stop();
  assert.equal(saved.theme, "beach");
  const second = sit(() => saved);
  await new Promise((r) => setTimeout(r, 40));
  assert.equal(second.room.theme, "beach");
  second.room.stop();
  const odd = sit(() => ({ ...saved, theme: "disco" }));
  await new Promise((r) => setTimeout(r, 40));
  assert.equal(odd.room.theme, "cafe");
  odd.room.stop();
});
