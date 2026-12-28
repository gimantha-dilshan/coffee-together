import type { ChessEnd, ChessTime } from "./chess-clock.ts";

import type { Dots, Memory, Tic } from "./board-games.ts";
import type { Dare, Know } from "./talk-games.ts";
import type { Words } from "./words-game.ts";

export type Seat = { uid: string; name: string } | null;

export type Four = { kind: "four"; gid: string; seats: [Seat, Seat]; cells: string; last: number };
export type ChessGame = {
  kind: "chess";
  gid: string;
  seats: [Seat, Seat];
  moves: string[];
  /** Not in games that began before there was a clock. Read them with `readClock` and `readEnd`. */
  time?: ChessTime | null;
  left?: [number, number];
  since?: number | null;
  end?: ChessEnd;
};
export type Match = { kind: "match"; gid: string; round: number; order: number[]; same: number; done: number };
export type Sketch = {
  kind: "sketch";
  gid: string;
  round: number;
  phase: "ready" | "drawing" | "over";
  drawer: { uid: string; name: string };
  letters: string;
  word: string | null;
  endsAt: number;
  solved: string[];
  scores: Record<string, { name: string; points: number }>;
};
export type Game = Know | Dare | Memory | Dots | Tic | Four | ChessGame | Match | Sketch | Words;
export type Pick = { gid: string; round: number; choice: 0 | 1 };

// Four in a row. `cells` is 42 characters, row by row from the top:
// "." empty, "0" first player, "1" second player.
export const COLS = 7;
export const ROWS = 6;
export const EMPTY_FOUR = ".".repeat(COLS * ROWS);

export const fourTurn = (cells: string): 0 | 1 =>
  ((cells.replaceAll(".", "").length % 2) as 0 | 1);

export function dropFour(cells: string, col: number): { cells: string; at: number } | null {
  for (let row = ROWS - 1; row >= 0; row--) {
    const at = row * COLS + col;
    if (cells[at] === ".") {
      return { at, cells: cells.slice(0, at) + fourTurn(cells) + cells.slice(at + 1) };
    }
  }
  return null;
}

export function fourWin(cells: string): number[] | null {
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const who = cells[r * COLS + c];
      if (who === ".") continue;
      for (const [dr, dc] of [[0, 1], [1, 0], [1, 1], [1, -1]]) {
        const line = [0, 1, 2, 3].map((n) => [r + dr * n, c + dc * n]);
        if (line.every(([y, x]) => y < ROWS && x >= 0 && x < COLS && cells[y * COLS + x] === who)) {
          return line.map(([y, x]) => y * COLS + x);
        }
      }
    }
  }
  return null;
}

export function shuffled(length: number): number[] {
  const list = Array.from({ length }, (_, i) => i);
  for (let i = length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

export const PAIRS: [string, string][] = [
  ["Beach at noon", "Forest in the rain"], ["Cook at home", "Order in"],
  ["Early flight", "Night train"], ["Window seat", "Aisle seat"],
  ["Save it for later", "Eat it now"], ["Text me", "Call me"],
  ["Big party", "Three close friends"], ["Rewatch a favourite", "Try something new"],
  ["Sweet breakfast", "Salty breakfast"], ["City break", "Cabin in the woods"],
  ["Plan every day", "See what happens"], ["Karaoke", "Board games"],
  ["Too hot", "Too cold"], ["Read the book", "Watch the film"],
  ["Dog", "Cat"], ["Sunrise", "Sunset"], ["Long hug", "Good joke"],
  ["Front row", "Back row"], ["Surprise gift", "Exactly what I asked for"],
  ["Sing in the shower", "Sing in the car"], ["Spicy", "Mild"],
  ["Live by the sea", "Live in the mountains"], ["Always early", "Always late"],
  ["Scary film", "Sad film"], ["Share dessert", "Get your own"],
  ["Fix it myself", "Call someone"], ["Tea", "Coffee"],
  ["Fly", "Be invisible"], ["Past", "Future"], ["Sofa all day", "Out all day"],
];

export const WORDS = (
  "umbrella,volcano,sandwich,lighthouse,penguin,guitar,rocket,snowman,bicycle,octopus,castle,pizza," +
  "cactus,sunflower,dragon,helicopter,mushroom,treasure,rainbow,camera,elephant,ladder,balloon,anchor," +
  "candle,dinosaur,skateboard,waterfall,teapot,butterfly,robot,pineapple,sailboat,scarecrow,spider," +
  "telescope,tractor,violin,windmill,zebra,backpack,campfire,snail,mermaid,popcorn,hammock,igloo," +
  "jellyfish,kangaroo,lemon,mountain,necklace,owl,parachute,scissors,toothbrush,whale,bridge,crown,ghost"
).split(",");

export const plain = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[^a-z]/g, "");
export const ROUND_MS = 80_000;
