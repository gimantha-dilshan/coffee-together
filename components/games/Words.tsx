"use client";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import type { Room } from "@/lib/room";
import { now } from "@/lib/clock";
import { randomId } from "@/lib/code";
import {
  addUp, beginRound, BOXES, BOX_NAMES, cellId, closeRound, filled, finish, fits, flipBox, freshWords, GRACE_MS, letterOf, lockAt, marksFrom,
  MAX_BOXES, MAX_WORD, MIN_BOXES, plays, readWords, roundOf, ROUNDS, scoreRound, stopRound, sum, tidy, TIMES, winners, wordsFrom,
  type Cell, type Marks, type Sheet, type Total, type Words as Game,
} from "@/lib/words-game";
import Cup from "../Cup";
import { people } from "./Games";
import { Broken, Initial } from "./Players";
import "@/app/talk-games.css";
import "@/app/words-game.css";

const list = (names: string[]) => new Intl.ListFormat("en").format(names);
const points = (n: number) => `${n} ${n === 1 ? "point" : "points"}`;

export default function Words({ room, game }: { room: Room; game: Game }) {
  const good = readWords(game);
  return good ? <Table room={room} game={good} raw={game} /> : <Broken />;
}

// What is typed so far stays on this device, so a reload does not lose it.
const DRAFT = "st:words";
type Draft = { gid: string; round: number; words: string[] };
function readDraft(): Draft | null {
  try {
    const d = JSON.parse(sessionStorage.getItem(DRAFT) ?? "null");
    return Array.isArray(d?.words) && d.words.every((w: unknown) => typeof w === "string") ? d : null;
  } catch {
    return null;
  }
}
function saveDraft(d: Draft) {
  try {
    sessionStorage.setItem(DRAFT, JSON.stringify(d));
  } catch {}
}

function Table({ room, game, raw }: { room: Room; game: Game; raw: Game }) {
  const root = useRef<HTMLDivElement>(null);
  const inside = useRef(false);
  const since = useRef(0);
  const [, tick] = useState(0);
  const [draft, setDraft] = useState(readDraft);
  const all = people(room);
  const here = all.map((p) => p.uid);
  const me = room.me.uid;
  const { phase } = game;
  const round = roundOf(game), playing = phase === "play", mine = plays(game, me);
  const t = now(), started = t >= game.startsAt, lock = lockAt(game);
  const words = draft?.gid === game.gid && draft.round === round ? draft.words : [];
  const sent = (uid: string) => wordsFrom(room.get(`words:${uid}`), game);
  const marks = (uid: string) => marksFrom(room.get(`words-no:${uid}`), game);
  const cells = phase === "results" ? scoreRound(game, here, marks) : [];
  const totals = phase === "results" ? addUp(game, cells) : game.totals;

  useEffect(() => {
    since.current = now();
    const look = (e: FocusEvent) => { inside.current = !!root.current?.contains(e.target as Node); };
    document.addEventListener("focusin", look);
    return () => document.removeEventListener("focusin", look);
  }, []);
  useEffect(() => {
    if (!playing) return;
    const timer = setInterval(() => tick((n) => n + 1), 200);
    return () => clearInterval(timer);
  }, [playing]);

  // After the lock everyone sends their own words. The person who has been here longest puts them
  // on the table; if that browser is asleep, the next one does it a second later.
  useEffect(() => {
    if (!playing || room.game !== raw || now() < lock) return;
    if (mine && !sent(me)) room.set(`words:${me}`, { gid: game.gid, round, words: game.boxes.map((_, i) => tidy(words[i] ?? "")) } satisfies Sheet);
    const turn = Math.max(0, here.indexOf(me)) * 1000;
    const complete = game.players.every((p) => sent(p.uid));
    if (now() >= (complete ? lock : Math.max(lock, since.current) + GRACE_MS) + turn) room.set("game", closeRound(game, sent));
  });

  // Boxes and buttons come and go with each step, so hand the focus on, but never take it from the chat.
  const step = `${game.gid} ${phase} ${round} ${playing && started}`;
  const last = useRef(step);
  useEffect(() => {
    if (last.current === step) return;
    last.current = step;
    const at = document.activeElement;
    if (playing && started) {
      const busy = at?.matches("input, textarea, select, iframe") || at?.closest("dialog, [role=dialog]");
      if (!busy) root.current?.querySelector<HTMLElement>(".words-box input")?.focus();
    } else if (inside.current && (!at || at === document.body)) root.current?.querySelector<HTMLElement>("h3")?.focus({ preventScroll: phase === "play" });
  });

  const type = (i: number, value: string) => {
    if (now() >= lockAt(game)) return;
    const next = { gid: game.gid, round, words: game.boxes.map((_, n) => (n === i ? value.slice(0, MAX_WORD) : words[n] ?? "")) };
    setDraft(next);
    saveDraft(next);
  };
  const begin = () => room.set("game", beginRound(game, all, now(), totals));
  const object = (id: number) => {
    const out = marks(me);
    room.set(`words-no:${me}`, { gid: game.gid, round, out: out.includes(id) ? out.filter((n) => n !== id) : [...out, id] } satisfies Marks);
  };

  const left = Math.min(game.secs, Math.max(0, Math.ceil((lock - t) / 1000)));
  const name = (p: { uid: string; name: string }) => (p.uid === me ? "you" : p.name);
  const stopper = game.stop && (game.stop.uid === me ? "You" : game.players.find((p) => p.uid === game.stop!.uid)?.name ?? "Someone");
  const best = winners(totals);
  const enough = all.length > 1, lastRound = round >= game.rounds;
  const say = phase === "setup" ? (enough ? "Choose the boxes, then start. Everyone in the room plays." : "This needs one more person. Share the room link.")
    : playing ? (
      !started ? `Round ${round} of ${game.rounds}. Get ready.`
        : t >= lock ? "Pens down. Collecting the words."
        : !mine ? `The letter is ${letterOf(game)}. You play from the next round.`
        : stopper ? `${stopper} pressed Stop. ${stopper === "You" ? "The others have" : "You have"} 5 seconds.`
        : left <= 10 ? "Last 10 seconds."
        : `The letter is ${letterOf(game)}. You have ${game.secs} seconds.`)
    : phase === "results" ? `Round ${round} of ${game.rounds} is over. ${mine ? `You got ${points(sum(cells[game.players.findIndex((p) => p.uid === me)]))}.` : lastRound ? "" : "You play from the next round."}`
    : !best.length ? "Nobody has any points."
    : best.length > 1 ? `It is a tie between ${list(best.map(name))}.`
    : best[0].uid === me ? "You win." : `${best[0].name} wins.`;

  return (
    <div className="talk words" ref={root} data-phase={phase}>
      <ul className="talk-players" aria-label="Players">
        {all.map((p) => (
          <li key={p.uid}>
            <Cup hue={room.hue(p.uid)} size="2rem"><Initial name={p.name} /></Cup>
            <span>{p.uid === me ? "You" : p.name}</span>
            <small>{phase === "setup" ? "Ready to play" : playing && !plays(game, p.uid) ? "Plays next round" : points(totals.find((x) => x.uid === p.uid)?.points ?? 0)}</small>
          </li>
        ))}
      </ul>
      <div className="talk-board">
        {phase === "setup" && <SetUp game={game} change={(next) => room.set("game", next)} />}
        {playing && (
          <Slip key={`${game.gid} ${round}`} game={game} words={words} mine={mine} open={started && t < lock} started={started} left={left}
            count={Math.min(3, Math.max(1, Math.ceil((game.startsAt - t) / 1000)))} note={stopper && `${stopper} pressed Stop`} locked={stopper === "You"}
            type={type} stop={() => room.set("game", stopRound(game, me, now()))} />
        )}
        {phase === "results" && <Results room={room} game={game} cells={cells} totals={totals} here={here} marks={mine ? marks(me) : null} object={object} />}
        {phase === "end" && <End room={room} totals={totals} best={best} />}
      </div>
      <p className="game-say" role="status">{say}</p>
      {!playing && (
        <div className="r-act">
          {phase === "setup" && <button className="btn" disabled={!enough} onClick={begin}>Start</button>}
          {phase === "results" && (lastRound || !enough
            ? <button className="btn" onClick={() => room.set("game", finish(game, totals))}>See who won</button>
            : <button className="btn" onClick={begin}>Next round</button>)}
          {phase === "end" && <button className="btn" onClick={() => room.set("game", freshWords(randomId(8), game))}>Play again</button>}
        </div>
      )}
    </div>
  );
}

function SetUp({ game, change }: { game: Game; change: (g: Game) => void }) {
  return (
    <section className="words-set paper" aria-label="Set up the game">
      <h3 tabIndex={-1}>One letter, a word for every box</h3>
      <p>A word that nobody else has gives 10 points. The same word as someone else gives 5.</p>
      <fieldset>
        <legend>Boxes, {MIN_BOXES} to {MAX_BOXES}</legend>
        {BOXES.map((b) => {
          const on = game.boxes.includes(b);
          const stuck = game.boxes.length === (on ? MIN_BOXES : MAX_BOXES);
          return <label key={b}><input type="checkbox" checked={on} disabled={stuck} onChange={() => change(flipBox(game, b))} /><span>{BOX_NAMES[b]}</span></label>;
        })}
      </fieldset>
      <div>
        <fieldset>
          <legend>Seconds</legend>
          {TIMES.map((n) => <label key={n}><input type="radio" name="words-secs" checked={game.secs === n} onChange={() => change({ ...game, secs: n })} /><span>{n}</span></label>)}
        </fieldset>
        <fieldset>
          <legend>Rounds</legend>
          {ROUNDS.map((n) => <label key={n}><input type="radio" name="words-rounds" checked={game.rounds === n} onChange={() => change({ ...game, rounds: n })} /><span>{n}</span></label>)}
        </fieldset>
      </div>
    </section>
  );
}

/** The slip of paper everyone writes on. */
function Slip({ game, words, mine, open, started, left, count, note, locked, type, stop }: {
  game: Game; words: string[]; mine: boolean; open: boolean; started: boolean; left: number; count: number; note: string | null | false; locked: boolean;
  type: (i: number, value: string) => void; stop: () => void;
}) {
  const form = useRef<HTMLFormElement>(null);
  const letter = letterOf(game);
  const full = filled(game, words);
  const can = open && full && !game.stop;
  const enter = (e: KeyboardEvent, i: number) => {
    if (e.key !== "Enter" || e.nativeEvent.isComposing) return;
    e.preventDefault();
    // The next box, or the first one that still needs a word, or the Stop button.
    const bad = game.boxes.findIndex((_, n) => n !== i && !fits(words[n] ?? "", letter));
    const next = i + 1 < game.boxes.length ? i + 1 : bad;
    (next < 0 ? form.current?.querySelector("button") : form.current?.querySelectorAll("input")[next])?.focus();
  };
  return (
    <form ref={form} className="words-sheet paper" aria-label="Your words" onSubmit={(e) => e.preventDefault()}>
      <div className="words-top">
        <h3 tabIndex={-1} className="words-letter" data-count={!started || undefined}>
          <span className="sr">{started ? "The letter is " : "Starts in "}</span><span key={started ? letter : count}>{started ? letter : count}</span>
        </h3>
        <p className="words-time" data-low={(open && (left <= 10 || !!note)) || undefined}>
          <strong role="timer">{started ? left : game.secs}</strong>
          <span>{note || "seconds left"}</span>
        </p>
      </div>
      {mine ? (
        <>
          {game.boxes.map((b, i) => {
            const word = words[i] ?? "", wrong = !!word.trim() && !fits(word, letter);
            return (
              <div key={b} className="words-box">
                <label htmlFor={`words-${b}`}>{BOX_NAMES[b]}</label>
                <input
                  id={`words-${b}`} value={word} maxLength={MAX_WORD} disabled={!started} readOnly={started && (!open || locked)}
                  onChange={(e) => type(i, e.target.value)} onKeyDown={(e) => enter(e, i)} aria-invalid={wrong || undefined} aria-describedby={`words-${b}-hint`}
                  autoComplete="off" autoCorrect="off" autoCapitalize="words" spellCheck={false} enterKeyHint={i + 1 < game.boxes.length ? "next" : "done"}
                />
                <small id={`words-${b}-hint`}>{started && wrong && `Starts with ${letter}`}</small>
              </div>
            );
          })}
          <div className="words-foot">
            {/* A press must not take the focus from the box: on a phone the page would move under the finger. */}
            <button type="button" className="btn" aria-disabled={!can || undefined} aria-describedby="words-stop" onMouseDown={(e) => e.preventDefault()} onClick={() => can && stop()}>Stop</button>
            <p id="words-stop">{full ? "All full. Stop gives the others 5 seconds." : "Fill every box to press Stop."}</p>
          </div>
        </>
      ) : <p className="words-watch">{list(game.players.map((p) => p.name))} {game.players.length > 1 ? "are" : "is"} writing: {list(game.boxes.map((b) => BOX_NAMES[b].toLowerCase()))}. You play from the next round.</p>}
    </form>
  );
}

const WHY: Record<Cell["state"], string> = { only: "", same: "Same word", wrong: "Wrong letter", out: "Not accepted", empty: "" };

function Results({ room, game, cells, totals, here, marks, object }: {
  room: Room; game: Game; cells: Cell[][]; totals: Total[]; here: string[]; marks: number[] | null; object: (id: number) => void;
}) {
  const me = room.me.uid;
  const judges = game.players.filter((p) => p.uid !== me && here.includes(p.uid)).length + (marks ? 1 : 0);
  // Roles are written out, because on narrow screens the table is laid out as cards.
  return (
    <section className="words-results paper" aria-label="Results">
      <h3 tabIndex={-1}><span className="words-letter" aria-hidden="true">{letterOf(game)}</span>Words with {letterOf(game)}</h3>
      <table role="table" data-boxes={game.boxes.length}>
        <thead role="rowgroup">
          <tr role="row"><th role="columnheader">Name</th>{game.boxes.map((b) => <th role="columnheader" key={b}>{BOX_NAMES[b]}</th>)}<th role="columnheader">Round</th><th role="columnheader">Total</th></tr>
        </thead>
        <tbody role="rowgroup">
          {game.players.map((p, row) => (
            <tr role="row" key={p.uid}>
              <th role="rowheader"><b className={`hue-${room.hue(p.uid) % 6}`}>{p.uid === me ? "You" : p.name}</b></th>
              {game.boxes.map((b, i) => {
                const c = cells[row][i], id = cellId(row, i), on = !!marks?.includes(id);
                const can = marks && p.uid !== me && c.state !== "empty" && c.state !== "wrong";
                const inside = c.state === "empty" ? <span className="words-none">No word</span> : (
                  <>
                    <bdi>{c.word}</bdi>
                    <span><i data-points={c.points}><span className="sr">, </span>{c.points}<span className="sr"> points. </span></i>{[WHY[c.state], c.against > 0 && c.state !== "out" && `${c.against} ${c.against > 1 ? "objections" : "objection"}`].filter(Boolean).join(", ")}</span>
                  </>
                );
                return (
                  <td role="cell" key={b} data-box={BOX_NAMES[b]} data-state={c.state}>
                    {can ? <button aria-pressed={on} title={on ? "Take your objection back" : "Object to this word"} onClick={() => object(id)}>{inside}<span className="sr">. Object to this word</span></button> : <div>{inside}</div>}
                  </td>
                );
              })}
              <td role="cell" className="words-sum" data-box="Round">{sum(cells[row])}</td>
              <td role="cell" className="words-sum" data-box="Total">{totals.find((x) => x.uid === p.uid)?.points ?? 0}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {marks && judges > 1 && (
        <p>Is a word not real? Tap it to object, tap again to take it back. {judges === 2 ? "With two players, one objection makes it 0, so be kind." : "It gets 0 when more than half of the other players object."}</p>
      )}
    </section>
  );
}

function End({ room, totals, best }: { room: Room; totals: Total[]; best: Total[] }) {
  const me = room.me.uid;
  return (
    <section className="words-end paper" aria-label="Final table">
      <h3 tabIndex={-1}>{!best.length ? "No points this time" : best.length > 1 ? "It is a tie" : best[0].uid === me ? "You win" : `${best[0].name} wins`}</h3>
      <ol>
        {totals.map((p) => (
          <li key={p.uid} data-best={best.some((x) => x.uid === p.uid) || undefined}>
            <span>{totals.findIndex((x) => x.points === p.points) + 1}</span>
            <Cup hue={room.hue(p.uid)} size="2.4rem"><Initial name={p.name} /></Cup>
            <b>{p.uid === me ? "You" : p.name}</b>
            <span>{points(p.points)}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}
