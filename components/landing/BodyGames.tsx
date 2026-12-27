"use client";
import { useState } from "react";
import { plain } from "@/lib/games";

/** One finished round of Sketch and guess: you do the guessing. */
export function GuessDemo() {
  const [text, setText] = useState("");
  const [say, setSay] = useState("");
  const right = say === "You got it.";
  return (
    <div className="b-guess paper">
      <h3>Sketch and guess</h3>
      <p>One person draws, the rest type. What is this?</p>
      <svg viewBox="0 0 360 230" role="img" aria-label={right ? "A quick drawing of a lighthouse" : "A quick drawing: a tall striped tower on rocks by the sea, with light coming from the top"}>
        <path d="M146 188l14-116h42l15 114M152 142l59-3M156 108l50-2M150 72h64M158 71l2-28 42-1 1 29M154 42l27-22 27 21M181 44v26M172 187v-24c1-12 18-12 18 0v23" />
        <path d="M214 48l96-26M216 58l104 4M146 50 58 30M145 59 44 70M92 206c20-26 60-22 90-20 40 2 62 0 84 22M20 212c14-10 24 8 38 0s24 6 36 0M268 212c14-10 24 6 36 0s22 6 34-2" />
      </svg>
      <form onSubmit={(e) => { e.preventDefault(); if (text.trim()) setSay(plain(text).replace(/^(a|the)(?=light)/, "") === "lighthouse" ? "You got it." : `Not "${text.trim()}". Look at the top.`); setText(""); }}>
        <input aria-label="Your guess" value={text} onChange={(e) => setText(e.target.value)} maxLength={24} placeholder="Type your guess" autoComplete="off" />
        <button className="btn">Guess</button>
      </form>
      <p role="status">{right ? "You got it. A lighthouse." : say}</p>
    </div>
  );
}

const PIECES: Record<string, [string, "w" | "b", string]> = {
  g8: ["♚", "b", "black king"], f7: ["♟", "b", "black pawn"], g7: ["♟", "b", "black pawn"], h7: ["♟", "b", "black pawn"], a7: ["♟", "b", "black pawn"], b6: ["♟", "b", "black pawn"],
  g1: ["♚", "w", "white king"], f2: ["♟", "w", "white pawn"], g2: ["♟", "w", "white pawn"], h2: ["♟", "w", "white pawn"], a2: ["♟", "w", "white pawn"], b2: ["♟", "w", "white pawn"],
};
const reach = (sq: string) => (sq[0] === "e" && sq !== "e1") || ["a1", "b1", "c1", "d1", "f1"].includes(sq);

/** Mate in one with the rook on e1. */
export function ChessDemo() {
  const [rook, setRook] = useState("e1");
  const won = rook === "e8";
  return (
    <div className="b-chess">
      <div className="b-chess-board" role="group" aria-label="Chess board. The white rook can move.">
        {[..."87654321"].flatMap((r) => [..."abcdefgh"].map((f) => {
          const sq = f + r, dark = (f.charCodeAt(0) + Number(r)) % 2 === 0 || undefined;
          const piece = sq === rook ? (["♜", "w", "white rook"] as const) : PIECES[sq];
          const inside = piece && <span data-color={piece[1]} role="img" aria-label={`${piece[2]} on ${sq}`}>{piece[0] + "\uFE0E"}</span>;
          return rook === "e1" && reach(sq)
            ? <button key={sq} data-dark={dark} aria-label={`Move the rook to ${sq}`} onClick={() => setRook(sq)} />
            : <div key={sq} data-dark={dark} data-last={(rook !== "e1" && (sq === rook || sq === "e1")) || undefined}>{inside}</div>;
        }))}
      </div>
      <div>
        <h3>Chess</h3>
        <p>Full rules and no clock. Here, white wins in one move. Press where the rook should go.</p>
        <p role="status">
          {rook !== "e1" && (won ? "Checkmate. The king has no way out. " : "The black king gets away. ")}
          {rook !== "e1" && <button className="link" onClick={() => setRook("e1")}>{won ? "Set it up again" : "Take the move back"}</button>}
        </p>
      </div>
    </div>
  );
}
