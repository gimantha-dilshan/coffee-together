"use client";
import { useEffect, useRef } from "react";
import type { Room } from "@/lib/room";
import { cardText, nextDare, readDare, swapCard, SWAPS, turnOver, type Card, type Dare as Game } from "@/lib/talk-games";
import { people } from "./Games";
import Players, { Broken } from "./Players";
import "@/app/talk-games.css";

const PILES: { card: Card; name: string; about: string }[] = [
  { card: "truth", name: "Truth", about: "Answer a question" },
  { card: "dare", name: "Dare", about: "Do something silly" },
];

/** The back of a card: a speech bubble with a heart for truth, a cup in mid-jump for dare. */
function Back({ card }: { card: Card }) {
  return (
    <svg viewBox="0 0 120 100" aria-hidden="true">
      {card === "truth" ? (
        <>
          <path d="M14 12h92v58H58L38 90V70H14z" fill="#ffc93c" />
          <path d="M60 60C45 49 37 42 41 32c3-8 14-9 19 0 5-9 16-8 19 0 4 10-4 17-19 28z" fill="#a3391a" />
        </>
      ) : (
        <>
          <path d="M84 34h8a13 13 0 0 1 0 26h-8" fill="none" stroke="#ff8f70" strokeWidth="8" transform="rotate(12 60 45)" />
          <path d="M32 22h54v32a16 16 0 0 1-16 16H48a16 16 0 0 1-16-16z" fill="#ff8f70" transform="rotate(12 60 45)" />
          <g fill="none" stroke="#4a2617" strokeWidth="5" strokeLinecap="round"><path d="M50 38v4M70 42v4M49 54c5 7 12 8 18 4" /><path d="M36 90h40M22 78l-8 6M100 80l8 6" /></g>
        </>
      )}
    </svg>
  );
}

export default function Dare({ room, game }: { room: Room; game: Game }) {
  const good = readDare(game);
  return good ? <Turn room={room} game={good} /> : <Broken />;
}

function Turn({ room, game }: { room: Room; game: Game }) {
  const open = useRef<HTMLDivElement>(null);
  const pressed = useRef(false);
  const all = people(room);
  const { who, card } = game;
  const mine = who.uid === room.me.uid;
  const here = all.some((p) => p.uid === who.uid);
  const enough = all.length > 1;
  const text = cardText(game);
  const left = SWAPS - game.swaps;

  // The pressed button is gone after each step, so hand the focus on.
  useEffect(() => {
    if (pressed.current) open.current?.focus();
    pressed.current = false;
  }, [text, who.uid]);
  const go = (next: Game) => {
    pressed.current = true;
    room.set("game", next);
  };

  const say = !enough ? "This needs one more person. Share the room link."
    : !here ? `${who.name} left the table.`
    : card ? (mine ? `Your ${card}. Press Done when you have done it.` : `${who.name} is on. Listen, and cheer.`)
    : mine ? "Your turn. Truth or dare?" : `${who.name} is choosing.`;
  return (
    <div className="talk">
      <Players room={room} scores={game.scores} turn={who.uid} unit="done" />
      <div className="talk-board">
        <div className="dare" ref={open} tabIndex={-1} role="group" aria-label={card ? "The card" : "Two piles of cards"}>
          {card ? (
            <div className="dare-card paper" key={text} data-card={card}>
              <p className="dare-for">{card === "truth" ? "Truth" : "Dare"} for <b className={`hue-${room.hue(who.uid) % 6}`}>{mine ? "you" : who.name}</b></p>
              <p className="dare-text">{text}</p>
              <Back card={card} />
            </div>
          ) : PILES.map((p) => (
            <button key={p.card} className="dare-pile paper" disabled={!mine || !enough} onClick={() => go(turnOver(game, p.card))}>
              <Back card={p.card} />
              <strong>{p.name}</strong>
              <span>{p.about}</span>
            </button>
          ))}
        </div>
      </div>
      <p className="game-say" role="status">{card && <span className="sr">{text} </span>}{say}</p>
      {enough && (!here || (mine && card)) && (
        <div className="r-act">
          {here ? (
            <>
              <button className="btn" onClick={() => go(nextDare(game, all, true))}>Done</button>
              {left > 0
                ? <button className="btn quiet-btn" onClick={() => go(swapCard(game))}>Swap card ({left} left)</button>
                : <button className="btn quiet-btn" onClick={() => go(nextDare(game, all, false))}>Pass this time</button>}
            </>
          ) : <button className="btn" onClick={() => go(nextDare(game, all, false))}>Next person</button>}
        </div>
      )}
    </div>
  );
}
