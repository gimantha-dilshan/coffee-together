"use client";
import { useState, type CSSProperties } from "react";
import { PAIRS } from "@/lib/games";

const FIRST = PAIRS.findIndex(([a]) => a === "Tea");

/** Two cups the size of the page. Press one. */
export default function BodyPick() {
  const [n, setN] = useState(FIRST < 0 ? 0 : FIRST);
  const [mine, setMine] = useState<number | null>(null);
  const pair = PAIRS[n % PAIRS.length];
  return (
    <div className="b-pick" data-picked={mine ?? undefined}>
      <div className="b-pick-cups" role="group" aria-label="Pick one">
        {pair.map((word, i) => {
          const longest = Math.max(...word.split(" ").map((w) => w.length));
          const size = Math.min(24, 74 / Math.max(longest * 0.58, 1), 74 / Math.sqrt(word.length * 1.25));
          return (
            <button key={i} className={`b-big hue-${i}`} aria-pressed={mine === i} onClick={() => setMine(i)} style={{ "--word": `${size.toFixed(1)}cqi` } as CSSProperties}>
              <span className="b-big-in"><span>{word}</span></span>
            </button>
          );
        })}
      </div>
      <div className="b-pick-foot">
        <p role="status">{mine === null ? "Press a cup. In a room, your pick stays hidden until everyone has chosen." : `You picked ${pair[mine]}. In a room, all the picks show once everyone has chosen.`}</p>
        <button className="btn" onClick={() => { setN(n + 1); setMine(null); }}>Another question</button>
      </div>
    </div>
  );
}
