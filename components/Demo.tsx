"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { dropFour, EMPTY_FOUR, fourTurn, fourWin } from "@/lib/games";
import { clockLabel } from "@/lib/youtube";
import FourBoard from "./games/FourBoard";
import { Mugs } from "./Logo";

const LENGTH = 120;
type Rgb = [number, number, number];
/** Day to sunset to night, as one flat colour. */
const tone = (day: Rgb, sunset: Rgb, night: Rgb, t: number) => {
  const [a, b, k] = t < 0.5 ? [day, sunset, t * 2] : [sunset, night, Math.min(1, (t - 0.5) * 2.6)];
  return `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * k)).join(" ")})`;
};
const fix = (n: number) => Number(n.toFixed(1));
const STARS = [[60, 40], [122, 88], [178, 30], [236, 70], [300, 24], [338, 98], [396, 50], [470, 28], [522, 84], [604, 46]];

/** A short drawn film: a boat crosses the bay, the sun sets behind the hill, the lighthouse comes on. */
export function Scene({ at }: { at: number }) {
  const t = at / LENGTH;
  const sun = fix(56 + t * 224);
  const night = fix(Math.max(0, Math.min(1, (t - 0.68) * 6)));
  const glow = fix(Math.max(0, 1 - Math.max(0, t - 0.5) * 5));
  return (
    <svg className="scene" viewBox="0 0 640 360" role="img" aria-label={`Drawn film at ${clockLabel(at)}: a small boat crosses a bay as the sun sets behind a hill`}>
      <rect width="640" height="360" fill={tone([132, 198, 212], [240, 158, 104], [22, 34, 64], t)} />
      <rect y="120" width="640" height="60" fill={tone([152, 209, 216], [246, 178, 112], [28, 42, 74], t)} />
      <rect y="180" width="640" height="60" fill={tone([178, 221, 219], [252, 200, 124], [36, 52, 84], t)} />
      {night > 0 && <g fill="#fbf6ea" opacity={night}>{STARS.map(([x, y], i) => <circle key={x} cx={x} cy={y} r={i % 3 ? 1.8 : 2.8} />)}</g>}
      <circle cx="450" cy={sun} r="40" fill={tone([255, 236, 158], [255, 226, 128], [240, 106, 62], t)} />
      <path d="M0 240v-34l64-34 52 26 78-62 74 58 60 46z" fill={tone([122, 168, 158], [158, 104, 98], [24, 40, 64], t)} />
      <path d="M296 240c60-6 92-32 154-38 58-6 112-34 190-40v78z" fill={tone([72, 128, 104], [92, 66, 74], [14, 28, 46], t)} />
      <path d="M560 172l5-66h16l5 64z" fill={tone([251, 246, 234], [246, 214, 184], [150, 158, 172], t)} />
      <path d="M562 146l1.500-18h19l1.500 18z" fill="#b8402a" />
      <path d="M562 106v-14l11-9 11 9v14z" fill={night > 0 ? "#ffc93c" : "#5b3326"} />
      {night > 0 && <path d="M562 99 0 6v134z" fill="#ffc93c" opacity={fix(night * 0.3)} />}
      <rect y="236" width="640" height="124" fill={tone([44, 116, 134], [134, 86, 94], [12, 26, 48], t)} />
      <g fill={tone([255, 238, 180], [255, 214, 130], [240, 126, 82], t)} opacity={glow}>
        {[0, 1, 2, 3, 4].map((i) => <rect key={i} x={fix(410 + i * 7 + Math.sin(at + i) * 6)} y={246 + i * 19} width={80 - i * 14} height="5" />)}
      </g>
      <g fill={tone([82, 148, 160], [166, 110, 106], [28, 46, 74], t)}>
        <rect x="70" y="262" width="96" height="4" /><rect x="190" y="318" width="130" height="4" /><rect x="520" y="300" width="84" height="4" /><rect x="24" y="334" width="60" height="4" />
      </g>
      <g transform={`translate(${fix(70 + t * 440)} ${fix(280 + Math.sin(at * 1.6) * 2)})`}>
        <path d="M-52 2H52L36 28h-70z" fill="#b8402a" /><path d="M-52 2H52l-4 7h-93z" fill="#fbf6ea" />
        <path d="M-2-112h4V2h-4z" fill="#4a2617" /><path d="M6-108 50-8H6z" fill="#fbf6ea" /><path d="M-6-90v82h-34z" fill="#ffc93c" />
      </g>
    </svg>
  );
}

const Moon = () => (
  <svg className="b-window" viewBox="0 0 120 150" aria-hidden="true">
    <path fill="#0a1424" d="M0 0h120v150H0z" /><path fill="#f3e6bd" d="M78 28a22 22 0 1 0 14 38 26 26 0 0 1-14-38z" />
    <path fill="#1d3352" d="M8 142V98h26v-14h22v24h20V92h36v50z" /><path fill="#ffc93c" d="M16 108h7v9h-7zM42 96h7v9h-7zM88 104h7v9h-7z" />
    <path fill="none" stroke="#2e4666" strokeWidth="8" d="M4 4h112v142H4zM60 4v142M4 75h112" />
  </svg>
);
const Mug = () => (
  <svg className="b-mug" viewBox="0 0 150 130" aria-hidden="true">
    <path d="M104 34h14a24 24 0 0 1 0 48h-18" fill="none" stroke="#ff8f70" strokeWidth="13" /><path d="M10 16h96v72a42 42 0 0 1-42 42H52a42 42 0 0 1-42-42z" fill="#ff8f70" /><path d="M10 16h96v9H10z" fill="#4a2617" />
  </svg>
);
const Morning = () => (
  <svg className="b-window" viewBox="0 0 120 150" aria-hidden="true">
    <path fill="#a9dbe4" d="M0 0h120v150H0z" /><circle cx="84" cy="62" r="20" fill="#ffc93c" /><path fill="#6fa583" d="M0 104c30-22 56-18 76-4s34 8 44 2v48H0z" /><path fill="#4c8468" d="M0 128c40-16 80-10 120 0v22H0z" />
    <path fill="none" stroke="#fbf6ea" strokeWidth="8" d="M4 4h112v142H4zM60 4v142M4 75h112" />
  </svg>
);

export function SyncDemo() {
  const [at, setAt] = useState(34);
  const [playing, setPlaying] = useState(false);
  const [say, setSay] = useState("Press play on either screen.");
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
  const place = (name: string, other: string, side: "night" | "morning", when: string, view: ReactNode) => (
    <div className="b-place" data-side={side}>
      <div className="b-place-top"><p><b>{name}</b> {when}</p>{view}</div>
      <div className="b-device">
        <Scene at={at} />
        <div className="b-remote">
          <button className="btn" aria-label={`${playing ? "Pause" : "Play"} on ${name}'s screen`} onClick={() => { setPlaying(!playing); setSay(`${name} ${playing ? "paused" : "pressed play"}. ${other}'s film ${playing ? "stopped" : "started"} too.`); }}>
            {playing ? "Pause" : "Play"}
          </button>
          <input
            type="range" min={0} max={LENGTH} step={1} value={Math.floor(at)}
            aria-label={`${name}'s position in the film`} aria-valuetext={clockLabel(at)}
            onChange={(e) => { const v = Number(e.target.value); setAt(v); setSay(`${name} moved to ${clockLabel(v)}. So did ${other}.`); }}
          />
          <span>{clockLabel(at)}</span>
        </div>
      </div>
      {side === "morning" && <Mug />}
    </div>
  );
  return (
    <div className="b-places">
      {place("Maya", "Sam", "night", "at night", <Moon />)}
      <p className="b-places-say" role="status">{say}</p>
      {place("Sam", "Maya", "morning", "in the morning", <Morning />)}
    </div>
  );
}

const MOODS = ["❤️", "😂", "😮", "🍿"];
const POLL = ["The one with the train", "Something short", "You choose"];

export function ChatDemo() {
  const [at, setAt] = useState(12);
  const [mine, setMine] = useState<string[]>([]);
  const [vote, setVote] = useState(-1);
  const [text, setText] = useState("");
  const [sent, setSent] = useState<string[]>([]);
  const jump = (label: string, key?: number) => {
    const [m, s] = label.split(":").map(Number);
    const time = m * 60 + s;
    if (s > 59 || time > LENGTH) return label;
    return <button key={key} className="chip" aria-pressed={Math.floor(at) === time} aria-label={`Go to ${label} in the film`} onClick={() => setAt(time)}>{label}</button>;
  };
  const votes = POLL.map((_, i) => (i === 0 ? 1 : 0) + (vote === i ? 1 : 0));
  const total = votes.reduce((a, b) => a + b);
  return (
    <div className="b-chat">
      <figure className="b-chat-film"><Scene at={at} /><figcaption>The film is at {clockLabel(at)}</figcaption></figure>
      <div className="b-sheet paper">
        <ul>
          <li><b className="hue-1">Sam</b><p>look how bright it is at {jump("0:12")}</p></li>
          <li>
            <b className="hue-0">Maya</b><p>wait, go back to {jump("0:58")}, the sun touches the hill</p>
            <div className="b-moods" role="group" aria-label="React to Maya's message">
              {MOODS.map((m, i) => {
                const on = mine.includes(m), n = (i === 0 ? 1 : 0) + (on ? 1 : 0);
                return <button key={m} aria-pressed={on} aria-label={`React with ${m}`} onClick={() => setMine(on ? mine.filter((x) => x !== m) : [...mine, m])}>{m}{n > 0 && <span>{n}</span>}</button>;
              })}
            </div>
          </li>
          <li><b className="hue-1">Sam</b><p className="b-re">Maya: the sun touches the hill</p><p>and {jump("1:48")} is my new wallpaper</p></li>
          <li className="b-sticker"><b className="hue-0">Maya</b><span role="img" aria-label="Sticker: two mugs and a heart"><Mugs /></span></li>
          <li>
            <b className="hue-1">Sam</b><p id="b-poll">What do we watch next?</p>
            <div className="b-poll" role="group" aria-labelledby="b-poll">
              {POLL.map((o, i) => (
                <button key={o} aria-pressed={vote === i} onClick={() => setVote(vote === i ? -1 : i)}>
                  <i style={{ width: `${(votes[i] / total) * 100}%` }} /><span>{o}</span><span>{votes[i]}</span>
                </button>
              ))}
            </div>
          </li>
          <li><b className="hue-0">Maya</b>
            <svg className="b-doodle" viewBox="0 0 230 96" role="img" aria-label="Doodle note: a cat asleep beside a cup">
              <path d="M22 82c-10-26 8-46 40-48 34-2 58 14 56 36-1 12-10 14-26 14H40M44 38l-8-18 20 12c5-2 10-2 15 0l17-13-4 20M46 52c4 4 8 4 12 0M68 52c4 4 8 4 12 0M60 60l3 3 3-3M116 74c18 6 32-2 26-16-3-7-12-5-11 1" />
              <path d="M168 48h38v22c0 10-6 14-14 14h-10c-8 0-14-4-14-14zM206 54c14-3 14 18 0 16M180 38c-4-6 4-9 0-16M194 38c-4-6 4-9 0-16" />
            </svg>
          </li>
          {sent.map((s, i) => <li key={i}><b className="hue-2">You</b><p>{s.split(/(\b\d{1,2}:\d{2}\b)/).map((part, k) => (k % 2 ? jump(part, k) : part))}</p></li>)}
        </ul>
        <form onSubmit={(e) => { e.preventDefault(); if (text.trim()) setSent([...sent, text.trim()].slice(-3)); setText(""); }}>
          <label className="sr" htmlFor="b-say">Try a message with a time in it</label>
          <input id="b-say" value={text} onChange={(e) => setText(e.target.value)} maxLength={80} placeholder="Try: what is that at 1:35" autoComplete="off" />
          <button className="btn">Send</button>
        </form>
      </div>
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
