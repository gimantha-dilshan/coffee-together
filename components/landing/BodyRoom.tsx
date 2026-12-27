"use client";
import { useState } from "react";
import Cup from "@/components/Cup";
import { Scene } from "@/components/Demo";

const VIEWS = ["A video", "A shared screen", "A game"];
const SAYS = ["The lighthouse is on", "This is the flat I found", "You always start in the middle"];

function SharedPage() {
  return (
    <svg viewBox="0 0 640 360" role="img" aria-label="Drawn web page with a flat for rent and a small map">
      <path fill="#dfe7e4" d="M0 0h640v360H0z" /><path fill="#b9c9c4" d="M0 0h640v34H0z" /><path fill="#fff" d="M84 8h380v18H84z" /><circle cx="22" cy="17" r="6" fill="#ff8f70" /><circle cx="42" cy="17" r="6" fill="#ffc93c" />
      <path fill="#f0c98f" d="M28 60h330v190H28z" /><path fill="#8a4d2a" d="M28 214h330v36H28z" /><path fill="#a9dbe4" d="M64 86h96v80H64z" /><path fill="none" stroke="#fbf6ea" strokeWidth="7" d="M64 86h96v80H64zM112 86v80" /><path fill="#1b443a" d="M196 170h134v28H196zM188 152h20v62h-20zM322 152h20v62h-20zM204 136h118v34H204z" />
      <path fill="#33564c" d="M28 268h200v14H28zM28 294h290v8H28zM28 312h250v8H28z" />
      <path fill="#c9dfc0" d="M386 60h226v274H386z" /><path fill="#7fb9cc" d="M386 250c70-34 120 6 226-40v124H386z" /><path fill="none" stroke="#fff" strokeWidth="9" d="M386 122h226M452 60v190M540 60v172M386 196l226-34" /><path fill="#b8402a" d="M496 146c-22-26-14-46 0-46s22 20 0 46z" />
    </svg>
  );
}

const CELLS = "........................01.....010....1001";
function GameView() {
  return (
    <svg viewBox="0 0 640 360" role="img" aria-label="Four in a row, with discs on the board">
      <path fill="#1b443a" d="M0 0h640v360H0z" /><path fill="#2c6b5c" d="M128 16h384v328H128z" />
      {[...CELLS].map((c, i) => <circle key={i} cx={158 + (i % 7) * 54} cy={45 + Math.floor(i / 7) * 54} r="22" fill={c === "0" ? "#ffc93c" : c === "1" ? "#ff8f70" : "#0c241e"} />)}
    </svg>
  );
}

export default function BodyRoom() {
  const [view, setView] = useState(0);
  return (
    <figure className="b-room-fig">
      <div className="b-switch" role="group" aria-label="What is on the wall">
        <span>On the wall:</span>
        {VIEWS.map((v, i) => <button key={v} aria-pressed={view === i} onClick={() => setView(i)}>{v}</button>)}
      </div>
      <div className="b-mini">
        <div className="b-mini-screen">{view === 0 ? <Scene at={104} /> : view === 1 ? <SharedPage /> : <GameView />}</div>
        <div className="b-mini-table">
          <ul>
            <li><Cup hue={0} handle="left">M</Cup><span>Maya</span></li>
            <li><Cup hue={1}>S</Cup><span>Sam</span></li>
            <li><Cup hue={2}>N</Cup><span>Noor</span></li>
          </ul>
        </div>
        <div className="b-mini-chat paper">
          <p><b className="hue-0">Maya</b> I have popcorn</p>
          <p><b className="hue-1">Sam</b> I have breakfast</p>
          <p><b className="hue-2">Noor</b> I brought a blanket</p>
          <p><b className="hue-0">Maya</b> {SAYS[view]}</p>
          <span className="b-mini-write">Message</span>
        </div>
      </div>
      <figcaption>A drawn preview. The people and messages are made up.</figcaption>
    </figure>
  );
}
