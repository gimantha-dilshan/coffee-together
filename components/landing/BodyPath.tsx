"use client";
import { useState } from "react";
import Cup from "@/components/Cup";

const PATHS = [
  { name: "Voice, camera and screen", about: "They go straight from browser to browser, encrypted.", via: "" },
  { name: "The same, on a strict network", about: "Some networks block the straight way. Then a relay passes the encrypted stream along.", via: "Relay" },
  { name: "Chat messages", about: "They pass through the live sync service on the way. The history is kept on the devices of the people in the room.", via: "Live sync service" },
];

export default function BodyPath() {
  const [on, setOn] = useState(0);
  const { via } = PATHS[on];
  return (
    <div className="b-paths">
      <div className="b-paths-list" role="group" aria-label="Show the way of">
        {PATHS.map((p, i) => (
          <button key={p.name} aria-pressed={on === i} onClick={() => setOn(i)}><strong>{p.name}</strong><span>{p.about}</span></button>
        ))}
      </div>
      <div className="b-way" data-kind={on} role="img" aria-label={via ? `Maya, then ${via.toLowerCase()}, then Sam` : "Maya straight to Sam"}>
        <span className="b-way-end"><Cup hue={0} handle="left">M</Cup><span>Maya</span></span>
        <span className="b-way-line" key={`a${on}`} />
        {via && <><span className="b-way-via">{via}</span><span className="b-way-line" key={`b${on}`} /></>}
        <span className="b-way-end"><Cup hue={1}>S</Cup><span>Sam</span></span>
      </div>
    </div>
  );
}
