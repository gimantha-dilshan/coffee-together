"use client";
import { useEffect, useRef, useState, type CSSProperties } from "react";

type Side = "yellow" | "coral";
const other = { yellow: "coral", coral: "yellow" } as const;

const GIFTS = [
  { name: "heart", art: <path fill="#e8543a" d="M50 90C22 68 8 50 8 32a22 22 0 0 1 42-10 22 22 0 0 1 42 10c0 18-14 36-42 58z" /> },
  { name: "laugh", art: <><circle cx="50" cy="50" r="42" fill="#ffd968" /><path fill="none" stroke="#2a150c" strokeWidth="6" strokeLinecap="round" d="m24 42 9-8 9 8M58 42l9-8 9 8" /><path fill="#2a150c" d="M24 54h52a26 26 0 0 1-52 0z" /><path fill="#ff8f70" d="M36 72a20 20 0 0 1 28 0 26 26 0 0 1-28 0z" /></> },
  { name: "wave", art: <g transform="rotate(14 50 56)"><path fill="none" stroke="#f0b27a" strokeWidth="12" strokeLinecap="round" d="M35 56V26M48 52V16M61 52V20M74 56V32M30 72 14 54" /><path fill="#f0b27a" d="M29 50h51v20a24 24 0 0 1-24 24h-4a26 26 0 0 1-23-20z" /></g> },
] as const;

const PAINT = {
  yellow: { body: "#ffc93c", shade: "#e0a51f", rim: "#ffe08a", shadow: "#54301c" },
  coral: { body: "#ff8f70", shade: "#e56f50", rim: "#ffb8a2", shadow: "#a9673a" },
};

/** The logo's mug with a rim. Drawn for the left side, mirrored for the right. */
function Mug({ side }: { side: Side }) {
  const c = PAINT[side];
  return (
    <svg viewBox="30 214 226 204" aria-hidden="true">
      <path d="M106 268H84a40 40 0 0 0 0 80h26" fill="none" stroke={c.body} strokeWidth="26" />
      <path d="M100 232h148v124a60 60 0 0 1-60 60h-28a60 60 0 0 1-60-60z" fill={c.body} />
      <path d="M222 232h26v124a60 60 0 0 1-60 60h-26a60 60 0 0 0 60-60z" fill={c.shade} />
      <ellipse cx="174" cy="232" rx="74" ry="13" fill={c.rim} />
      <ellipse cx="174" cy="233" rx="64" ry="8.500" fill="#4a2617" />
    </svg>
  );
}

export default function HeroMugs() {
  const [sent, setSent] = useState<{ id: number; from: Side; gift: number; mine: boolean } | null>(null);
  const count = useRef(0);

  const send = (from: Side, mine = true) => {
    const id = count.current++;
    setSent({ id, from, gift: id % GIFTS.length, mine });
  };

  // One heart crosses by itself, to show what the mugs do.
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setTimeout(() => { if (!count.current) send("yellow", false); }, 1400);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    if (!sent) return;
    const t = setTimeout(() => setSent(null), 1900);
    return () => clearTimeout(t);
  }, [sent]);

  return (
    <div className="h-mugs">
      <svg className="h-shadows" viewBox="30 400 452 60" aria-hidden="true">
        <path fill={PAINT.yellow.shadow} d="M156 412c4-14 34-16 58-12 24 5 38 14 42 28v18c-60 0-96-12-100-34z" />
        <path fill={PAINT.coral.shadow} d="M356 412c-4-14-34-16-58-12-24 5-38 14-42 28v18c60 0 96-12 100-34z" />
      </svg>
      <svg className="h-steam" viewBox="-110 -190 220 200" aria-hidden="true">
        <g fill="none" strokeWidth="11" strokeLinejoin="round" strokeLinecap="round">
          <path stroke="#edf5ee" d="M-74 14C-104-24-58-34-36-46S-10-64 0-78c-34-24-56-42-56-68a29 29 0 0 1 56-12" />
          <path stroke="#fffdf6" d="M74 14C104-24 58-34 36-46S10-64 0-78c34-24 56-42 56-68a29 29 0 0 0-56-12" />
        </g>
      </svg>
      {(["yellow", "coral"] as const).map((side) => (
        <button
          key={side}
          type="button"
          className={`h-mug h-${side}`}
          aria-label={`Send something from the ${side} mug to the ${other[side]} mug`}
          onClick={() => send(side)}
        >
          {/* A new key restarts the bounce for every gift. */}
          <span key={sent && sent.from !== side ? sent.id : "still"} className={sent && sent.from !== side ? "h-catch" : undefined}><Mug side={side} /></span>
        </button>
      ))}
      {sent && (
        <svg key={sent.id} className="h-gift" viewBox="0 0 100 100" aria-hidden="true" style={{ "--dir": sent.from === "yellow" ? 1 : -1 } as CSSProperties}>
          {GIFTS[sent.gift].art}
        </svg>
      )}
      <p className="sr" role="status">{sent?.mine ? `The ${other[sent.from]} mug got a ${GIFTS[sent.gift].name}.` : ""}</p>
    </div>
  );
}
