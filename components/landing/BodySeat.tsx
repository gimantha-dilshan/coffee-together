"use client";
import { useState } from "react";
import Cup from "@/components/Cup";

/** Type a name and a cup lands on the table. Six places, three still free. */
export default function BodySeat() {
  const [name, setName] = useState("");
  const clean = name.trim();
  return (
    <>
      <label className="b-seat-name field">Try it: type a name
        <input value={name} onChange={(e) => setName(e.target.value)} maxLength={14} autoComplete="off" />
      </label>
      <ul className="b-seats" aria-label="Places at the table">
        <li><Cup hue={0} handle="left">M</Cup><span>Maya</span></li>
        <li><Cup hue={1}>S</Cup><span>Sam</span></li>
        <li>{clean ? <Cup hue={2} className="b-lands">{[...clean][0].toUpperCase()}</Cup> : <i className="b-ring" />}<span>{clean || "Free place"}</span></li>
        {[1, 2, 3].map((i) => <li key={i}><i className="b-ring" /><span>Free place</span></li>)}
      </ul>
    </>
  );
}
