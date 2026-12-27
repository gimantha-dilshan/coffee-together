"use client";
import { useEffect, useRef, useState, type PointerEvent } from "react";
import type { Room, Stroke } from "@/lib/room";
import { now } from "@/lib/clock";
import { randomId } from "@/lib/code";
import { plain, ROUND_MS, WORDS, type Sketch as Game } from "@/lib/games";
import { people } from "./Games";

const W = 1000, H = 750;
const INKS = ["#16211d", "#d8452e", "#e39a00", "#2c8a4b", "#2468b4", "#ffffff"];
const INK_NAMES = ["Black", "Red", "Amber", "Green", "Blue", "Eraser"];

// The word stays on the drawer's device until the round ends.
const wordKey = (g: Game) => `st:word:${g.gid}:${g.round}`;

function paint(ctx: CanvasRenderingContext2D, s: Stroke) {
  ctx.strokeStyle = ctx.fillStyle = s.color;
  ctx.lineWidth = s.size;
  ctx.lineCap = ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(s.pts[0], s.pts[1]);
  if (s.pts.length === 2) ctx.lineTo(s.pts[0] + 0.1, s.pts[1]);
  for (let i = 2; i < s.pts.length; i += 2) ctx.lineTo(s.pts[i], s.pts[i + 1]);
  ctx.stroke();
}

export default function Sketch({ room, game }: { room: Room; game: Game }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const live = useRef<{ stroke: Stroke; sent: number } | null>(null);
  const [ink, setInk] = useState(0);
  const [text, setText] = useState("");
  const [left, setLeft] = useState(0);
  const all = people(room);
  const mine = game.drawer.uid === room.me.uid;
  const drawing = game.phase === "drawing";
  const canDraw = mine && drawing;
  const solved = game.solved.includes(room.me.uid);
  const word = canDraw ? sessionStorage.getItem(wordKey(game)) : null;

  useEffect(() => {
    const ctx = canvas.current?.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, W, H);
    room.ink.forEach((s) => paint(ctx, s));
    if (live.current) paint(ctx, live.current.stroke);
  }, [room, room.ink]);

  const finish = () => {
    const g = room.game;
    if (g?.kind !== "sketch" || g.phase !== "drawing") return;
    room.set("game", { ...g, phase: "over", word: sessionStorage.getItem(wordKey(g)) });
  };

  useEffect(() => {
    if (!drawing) return;
    const tick = () => {
      const ms = game.endsAt - now();
      setLeft(Math.max(0, Math.ceil(ms / 1000)));
      if (ms <= 0 && mine) finish();
    };
    tick();
    const t = setInterval(tick, 500);
    return () => clearInterval(t);
  }, [drawing, game.endsAt, mine]);

  // The drawer's browser is the judge.
  useEffect(() => {
    if (!canDraw) return;
    return room.on("guess", (p) => {
      const g = room.game;
      if (g?.kind !== "sketch" || g.phase !== "drawing" || typeof p?.text !== "string" || typeof p.uid !== "string") return;
      if (g.solved.includes(p.uid)) return;
      const name = String(p.name).slice(0, 40);
      const answer = sessionStorage.getItem(wordKey(g));
      const right = !!answer && plain(p.text) === plain(answer);
      const shown = { id: randomId(8), uid: p.uid, name, text: right ? "" : p.text.slice(0, 60), right };
      room.addGuess(shown);
      room.send("guessed", shown);
      if (!right) return;
      const add = (uid: string, who: string, points: number) => ({
        name: who, points: (g.scores[uid]?.points ?? 0) + points,
      });
      const next: Game = {
        ...g,
        solved: [...g.solved, p.uid],
        scores: {
          ...g.scores,
          [p.uid]: add(p.uid, name, 1 + Math.ceil((Math.max(0, g.endsAt - now()) / ROUND_MS) * 4)),
          [g.drawer.uid]: add(g.drawer.uid, g.drawer.name, 2),
        },
      };
      const done = people(room).every((x) => x.uid === g.drawer.uid || next.solved.includes(x.uid));
      room.set("game", done ? { ...next, phase: "over", word: answer } : next);
    });
  }, [room, canDraw]);

  const begin = () => {
    const pick = WORDS[Math.floor(Math.random() * WORDS.length)];
    sessionStorage.setItem(wordKey(game), pick);
    room.clearInk();
    room.set("game", { ...game, phase: "drawing", letters: pick.replace(/\S/g, "_"), word: null, solved: [], endsAt: now() + ROUND_MS });
  };
  const pass = () => {
    const at = all.findIndex((p) => p.uid === game.drawer.uid);
    room.clearInk();
    room.set("game", { ...game, phase: "ready", round: game.round + 1, drawer: all[(at + 1) % all.length], word: null, solved: [] });
  };

  const point = (e: PointerEvent) => {
    const r = canvas.current!.getBoundingClientRect();
    return [Math.round(((e.clientX - r.left) / r.width) * W), Math.round(((e.clientY - r.top) / r.height) * H)];
  };
  const flush = () => {
    const l = live.current;
    if (!l || l.stroke.pts.length <= l.sent) return;
    room.addInk({ ...l.stroke, pts: l.stroke.pts.slice(l.sent) });
    l.sent = l.stroke.pts.length;
  };
  useEffect(() => {
    if (!canDraw) return;
    const t = setInterval(flush, 120);
    return () => clearInterval(t);
  }, [canDraw]);

  const scores = Object.entries(game.scores).sort((a, b) => b[1].points - a[1].points);
  const drawerHere = all.some((p) => p.uid === game.drawer.uid);

  return (
    <div className="sketch">
      <p className="sketch-word" role="status">
        {drawing && mine && <>Draw <strong>{word}</strong></>}
        {drawing && !mine && (solved ? "You got it." : <span aria-label={`${game.letters.length} letters`}>{game.letters.split("").join(" ")}</span>)}
        {game.phase === "over" && <>The word was <strong>{game.word ?? "lost"}</strong></>}
        {game.phase === "ready" && (mine ? "You draw this round." : `${game.drawer.name} draws this round.`)}
        {drawing && <span className="sketch-time">{left} s</span>}
      </p>
      <div className="r-board"><canvas
        ref={canvas}
        width={W}
        height={H}
        data-draw={canDraw || undefined}
        aria-label="Drawing"
        onPointerDown={(e) => {
          if (!canDraw) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          live.current = { stroke: { id: randomId(8), color: INKS[ink], size: ink === 5 ? 44 : 9, pts: point(e) }, sent: 0 };
          paint(canvas.current!.getContext("2d")!, live.current.stroke);
        }}
        onPointerMove={(e) => {
          const l = live.current;
          if (!l) return;
          l.stroke.pts.push(...point(e));
          paint(canvas.current!.getContext("2d")!, { ...l.stroke, pts: l.stroke.pts.slice(-4) });
        }}
        onPointerUp={() => { flush(); live.current = null; }}
        onPointerCancel={() => { flush(); live.current = null; }}
      /></div>
      {canDraw && (
        <div className="inks" role="radiogroup" aria-label="Pen">
          {INKS.map((c, i) => (
            <button key={c} role="radio" aria-checked={ink === i} aria-label={INK_NAMES[i]} style={{ background: c }} onClick={() => setInk(i)}>
              {i === 5 && "Erase"}
            </button>
          ))}
          <button className="link" onClick={() => room.clearInk(false)}>Clear all</button>
        </div>
      )}
      {drawing && !mine && !solved && (
        <form
          className="line-form"
          onSubmit={(e) => {
            e.preventDefault();
            if (text.trim()) room.send("guess", { uid: room.me.uid, name: room.me.name, text: text.trim() });
            setText("");
          }}
        >
          <input value={text} onChange={(e) => setText(e.target.value)} maxLength={60} placeholder="Type your guess" aria-label="Your guess" autoComplete="off" />
          <button className="btn">Guess</button>
        </form>
      )}
      <div className="sketch-foot r-act">
        {game.phase === "ready" && mine && all.length > 1 && <button className="btn" onClick={begin}>Get a word</button>}
        {all.length < 2 && <p className="quiet">This needs one more person. Share the room link.</p>}
        {game.phase === "over" && <button className="btn" onClick={pass}>Next drawer</button>}
        {game.phase !== "over" && !drawerHere && <button className="btn" onClick={pass}>{game.drawer.name} left. Pass the pen</button>}
        {room.guesses.length > 0 && game.phase !== "ready" && (
          <ul className="guesses" aria-label="Guesses">
            {room.guesses.slice(-5).map((g) => (
              <li key={g.id}><b className={`hue-${room.hue(g.uid) % 6}`}>{g.name}</b> {g.right ? "got it" : g.text}</li>
            ))}
          </ul>
        )}
        {scores.length > 0 && <p className="quiet">{scores.map(([uid, s]) => `${s.name} ${s.points}`).join(", ")} points</p>}
      </div>
    </div>
  );
}
