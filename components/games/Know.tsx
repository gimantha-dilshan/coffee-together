"use client";
import { useEffect, useRef } from "react";
import type { Room } from "@/lib/room";
import { nextKnow, openKnow, question, readAnswer, readKnow, type Answer, type Know as Game } from "@/lib/talk-games";
import Cup from "../Cup";
import { people } from "./Games";
import Players, { Broken, Initial } from "./Players";
import "@/app/talk-games.css";

export default function Know({ room, game }: { room: Room; game: Game }) {
  const good = readKnow(game);
  return good ? <Round room={room} game={good} /> : <Broken />;
}

function Round({ room, game }: { room: Room; game: Game }) {
  const title = useRef<HTMLHeadingElement>(null);
  const pressed = useRef(false);
  const all = people(room);
  const me = room.me.uid;
  const choiceOf = (uid: string) => readAnswer(room.get(`know:${uid}`), game);
  const { about, shown } = game;
  const [stem, options] = question(game);
  const mine = choiceOf(me);
  const isMe = about.uid === me;
  const here = all.some((p) => p.uid === about.uid);
  const stuck = !shown && !here && choiceOf(about.uid) === null;
  const waiting = all.filter((p) => choiceOf(p.uid) === null);
  const truth = shown?.[about.uid].choice;
  const right = shown ? Object.entries(shown).filter(([uid, p]) => uid !== about.uid && p.choice === truth).map(([uid, p]) => (uid === me ? "you" : p.name)) : [];

  // One browser, the one that has been here longest, turns the answers over for everyone.
  const opened = all[0]?.uid === me ? openKnow(game, all, choiceOf) : null;
  useEffect(() => {
    if (opened && room.game === game) room.set("game", opened);
  });
  // The button that was pressed is gone in the new round, so hand the focus on.
  useEffect(() => {
    if (pressed.current) title.current?.focus();
    pressed.current = false;
  }, [game.round]);

  const pick = (choice: number) => {
    if (!shown && !stuck) room.set(`know:${me}`, { gid: game.gid, round: game.round, choice } satisfies Answer);
  };
  const next = () => {
    pressed.current = true;
    room.set("game", nextKnow(game, all));
  };
  const say = all.length < 2 ? "This needs one more person. Share the room link."
    : stuck ? `${about.name} left before answering.`
    : shown ? (right.length ? `${new Intl.ListFormat("en").format(right).replace(/^you/, "You")} got it right.` : isMe ? "Nobody knew that about you." : "Nobody got it. Now you know.")
    : mine === null ? (isMe ? "This one is about you. Pick what is true. Nobody sees it yet." : `What would ${about.name} say? Take a guess.`)
    : waiting.length ? `Waiting for ${waiting.map((p) => p.name).join(", ")}. You can still change your pick.`
    : "Opening the answers.";
  return (
    <div className="talk">
      <Players room={room} scores={game.scores} turn={about.uid} ready={shown ? undefined : (uid) => choiceOf(uid) !== null} unit="right" />
      <div className="talk-board">
        <section className="know paper" aria-label="The question">
          <div className="know-ask">
            <Cup hue={room.hue(about.uid)} size="clamp(3.2rem, 6cqi, 5rem)" handle="left"><Initial name={about.name} /></Cup>
            <h3 ref={title} tabIndex={-1}><span>{isMe ? "You say" : `${about.name} says`}</span>{stem}&hellip;</h3>
          </div>
          <ul key={game.round}>
            {options.map((option, i) => {
              const who = shown ? Object.entries(shown).filter(([uid, p]) => uid !== about.uid && p.choice === i) : [];
              return (
                <li key={option}>
                  <button aria-pressed={(shown ? shown[me]?.choice : mine) === i} aria-disabled={!!shown || stuck || undefined} data-true={truth === i || undefined} onClick={() => pick(i)}>
                    <strong>{option}</strong>
                    {truth === i && <em>True</em>}
                    {who.length > 0 && (
                      <span className="know-who">
                        <span className="sr">Picked by </span>
                        {who.map(([uid, p]) => <b key={uid} className={`hue-${room.hue(uid) % 6}`}>{uid === me ? "You" : p.name}</b>)}
                      </span>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      </div>
      <p className="game-say" role="status">{shown && <span className="sr">The true answer is {options[truth!]}. </span>}{say}</p>
      {all.length > 1 && (shown || stuck) && <div className="r-act"><button className="btn" onClick={next}>Next question</button></div>}
    </div>
  );
}
