"use client";
import { useRef, useState, type PointerEvent } from "react";
import { PAD, type Line } from "@/lib/chat";
import ChatIcon from "./ChatIcon";

export const INKS = ["#4a2617", "#c2371f"];
const INK_NAMES = ["Brown pen", "Red pen"];

/** Curves through the middle of each step, so few points still look smooth. */
function path(p: number[]) {
  let d = `M${p[0]} ${p[1]}`;
  if (p.length === 2) return `${d}h.1`;
  for (let i = 2; i < p.length - 2; i += 2) d += `Q${p[i]} ${p[i + 1]} ${(p[i] + p[i + 2]) / 2} ${(p[i + 1] + p[i + 3]) / 2}`;
  return `${d}L${p.at(-2)} ${p.at(-1)}`;
}

/** Drops points that lie on a nearly straight line between their neighbours. */
function thin(p: number[]): number[] {
  const n = p.length / 2;
  if (n < 3) return p;
  const keep = new Set([0, n - 1]);
  const work: [number, number][] = [[0, n - 1]];
  while (work.length) {
    const [a, b] = work.pop()!;
    const dx = p[b * 2] - p[a * 2], dy = p[b * 2 + 1] - p[a * 2 + 1], size = Math.hypot(dx, dy);
    let far = 0, at = -1;
    for (let i = a + 1; i < b; i++) {
      const x = p[i * 2] - p[a * 2], y = p[i * 2 + 1] - p[a * 2 + 1];
      const off = size ? Math.abs(x * dy - y * dx) / size : Math.hypot(x, y);
      if (off > far) [far, at] = [off, i];
    }
    if (far > 0.9) {
      keep.add(at);
      work.push([a, at], [at, b]);
    }
  }
  return p.filter((_, i) => keep.has(i >> 1));
}

const Lines = ({ lines }: { lines: Line[] }) => (
  <g fill="none" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round">
    {lines.map((l, i) => <path key={i} d={path(l.pts)} stroke={INKS[l.ink]} />)}
  </g>
);

export function DoodleView({ lines, by }: { lines: Line[]; by: string }) {
  return (
    <svg className="c-doodle" viewBox={`0 0 ${PAD.w} ${PAD.h}`} role="img" aria-label={`Drawing by ${by}`}>
      <Lines lines={lines} />
    </svg>
  );
}

export function DoodlePad({ lines, setLines, onSend }: { lines: Line[]; setLines: (l: Line[]) => void; onSend: () => void }) {
  const [ink, setInk] = useState<0 | 1>(0);
  const [live, setLive] = useState<number[] | null>(null);
  const pts = useRef<number[] | null>(null);
  const used = lines.reduce((n, l) => n + l.pts.length, 0);
  const full = lines.length >= PAD.lines || used >= PAD.numbers - 40;

  const point = (e: PointerEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const fit = (v: number, max: number) => Math.max(0, Math.min(max, Math.round(v * max)));
    return [fit((e.clientX - r.left) / r.width, PAD.w), fit((e.clientY - r.top) / r.height, PAD.h)];
  };
  const stop = () => {
    if (!pts.current) return;
    setLines([...lines, { ink, pts: thin(pts.current).slice(0, PAD.numbers - used) }]);
    pts.current = null;
    setLive(null);
  };
  return (
    <div className="c-pad">
      <svg
        className="c-pad-paper"
        viewBox={`0 0 ${PAD.w} ${PAD.h}`}
        role="img"
        aria-label="Drawing area. Draw with a mouse, pen or finger."
        onPointerDown={(e) => {
          if (full || e.button) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          pts.current = point(e);
          setLive(pts.current);
        }}
        onPointerMove={(e) => {
          const p = pts.current;
          if (!p) return;
          const [x, y] = point(e);
          if (Math.hypot(x - p.at(-2)!, y - p.at(-1)!) < 2 || p.length > 6000) return;
          pts.current = [...p, x, y];
          setLive(pts.current);
        }}
        onPointerUp={stop}
        onPointerCancel={stop}
      >
        <Lines lines={live ? [...lines, { ink, pts: live }] : lines} />
      </svg>
      {full && <p className="c-hint" role="status">This drawing is full. Send it or undo a line.</p>}
      <div className="c-pad-tools">
        <div role="group" aria-label="Pen">
          {INKS.map((color, i) => (
            <button key={color} className="c-icon" aria-label={INK_NAMES[i]} aria-pressed={ink === i} style={{ color }} onClick={() => setInk(i as 0 | 1)}><i className="c-ink" /></button>
          ))}
        </div>
        <button className="c-icon" aria-label="Undo the last line" disabled={!lines.length} onClick={() => setLines(lines.slice(0, -1))}><ChatIcon name="undo" /></button>
        <button className="c-icon" aria-label="Clear the drawing" disabled={!lines.length} onClick={() => setLines([])}><ChatIcon name="bin" /></button>
        <button className="btn" disabled={!lines.length} onClick={onSend}>Send drawing</button>
      </div>
    </div>
  );
}
