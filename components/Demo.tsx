"use client";
import { useEffect, useRef, useState } from "react";
import { dropFour, EMPTY_FOUR, fourTurn, fourWin } from "@/lib/games";
import { clockLabel } from "@/lib/youtube";
import FourBoard from "./games/FourBoard";

const LENGTH = 120;
const mix = (a: number[], b: number[], t: number) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(" ")})`;

/** A short drawn film: a boat crosses the bay while the sun goes down. */
export function Scene({ at }: { at: number }) {
  const t = at / LENGTH;
  const dusk = Math.min(1, t * 1.35);
  const bob = Math.sin(at * 1.6) * 2;
  const x = 40 + t * 540;
  return (
    <svg className="scene" viewBox="0 0 640 360" role="img" aria-label={`Drawn film at ${clockLabel(at)}: a small boat crosses a bay as the sun sets`}>
      <rect width="640" height="360" fill={mix([134, 199, 214], [28, 45, 79], dusk)} />
      <circle cx="450" cy={70 + t * 230} r="44" fill={mix([255, 222, 122], [240, 106, 62], dusk)} />
      <path d="M0 236 90 176l74 40 92-78 118 98z" fill={mix([84, 138, 128], [20, 38, 58], dusk)} />
      <rect y="232" width="640" height="128" fill={mix([48, 118, 138], [15, 32, 56], dusk)} />
      {[0, 1, 2, 3, 4].map((i) => (
        <rect key={i} x={450 - 40 + i * 6 + Math.sin(at + i) * 6} y={244 + i * 20} width={80 - i * 12} height="5" fill={mix([255, 232, 160], [240, 126, 82], dusk)} />
      ))}
      <g transform={`translate(${x} ${262 + bob})`}>
        <path d="M-34 0h68l-12 18h-44z" fill="#b8402a" />
        <path d="M0-4V-74L34-10z" fill="#f4f1e6" />
        <path d="M-4-10V-58L-26-10z" fill="#ffc93c" />
      </g>
    </svg>
  );
}

export function SyncDemo() {
  const [at, setAt] = useState(34);
  const [playing, setPlaying] = useState(false);
  const [who, setWho] = useState("Press play on either screen.");
  useEffect(() => {
    if (!playing) return;
    let frame = 0, prev = performance.now();
    const step = (time: number) => {
      const dt = (time - prev) / 1000;
      prev = time;
      setAt((v) => (v + dt) % LENGTH);
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [playing]);
  const screen = (name: string, other: string) => (
    <div className="twin">
      <Scene at={at} />
      <div className="twin-bar">
        <button className="btn" onClick={() => { setPlaying(!playing); setWho(`${name} ${playing ? "paused" : "pressed play"}. ${other} ${playing ? "paused" : "started"} too.`); }}>
          {playing ? "Pause" : "Play"}
        </button>
        <input
          type="range" min={0} max={LENGTH} step={1} value={Math.floor(at)}
          aria-label={`${name}'s position in the film`} aria-valuetext={clockLabel(at)}
          onChange={(e) => { setAt(Number(e.target.value)); setWho(`${name} moved to ${clockLabel(Number(e.target.value))}. So did ${other}.`); }}
        />
        <span>{clockLabel(at)}</span>
      </div>
      <p>{name}&rsquo;s screen</p>
    </div>
  );
  return (
    <div className="twins">
      {screen("Maya", "Sam")}
      {screen("Sam", "Maya")}
      <p className="twins-say" role="status">{who}</p>
    </div>
  );
}

export function ChatDemo() {
  const [at, setAt] = useState(8);
  const says: [string, string, number, string][] = [
    ["Sam", "look how bright it is at ", 12, ""],
    ["Maya", "wait, go back to ", 58, ", the sun touches the hill"],
    ["Sam", "ok ", 108, " is my new wallpaper"],
  ];
  return (
    <div className="chat-demo">
      <Scene at={at} />
      <ul>
        {says.map(([name, before, time, after], i) => (
          <li key={time}>
            <b className={`hue-${i % 2}`}>{name}</b> {before}
            <button className="chip" aria-pressed={at === time} onClick={() => setAt(time)}>{clockLabel(time)}</button>{after}
          </li>
        ))}
      </ul>
    </div>
  );
}

export function FourDemo() {
  const start = [3, 2, 3, 4, 2, 3].reduce((c, col) => dropFour(c, col)!.cells, EMPTY_FOUR);
  const [cells, setCells] = useState(start);
  const [last, setLast] = useState(-1);
  const board = useRef<HTMLDivElement>(null);
  const win = fourWin(cells);
  const names = ["Yellow", "Coral"];
  return (
    <div className="four-demo" ref={board}>
      <FourBoard cells={cells} last={last} onDrop={(c, at) => { setCells(c); setLast(at); }} />
      <p role="status">
        {win ? `${names[Number(cells[win[0]])]} wins.` : cells.includes(".") ? `${names[fourTurn(cells)]} to play. Take turns with someone next to you.` : "Board full. It's a draw."}
        {" "}<button className="link" onClick={() => { setCells(EMPTY_FOUR); setLast(-1); }}>Clear board</button>
      </p>
    </div>
  );
}
