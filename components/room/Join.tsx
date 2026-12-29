"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { MAX_PEOPLE } from "@/lib/limits";
import { readName } from "@/lib/me";
import { AccountName } from "../Account";
import Cup from "../Cup";
import Logo from "../Logo";

const MOST = ["One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight"][MAX_PEOPLE - 1] ?? MAX_PEOPLE;

export default function Join({ code, busy, full, activity, onJoin }: { code: string; busy: boolean; full: boolean; activity: boolean; onJoin: (name: string, mic: boolean) => void }) {
  const [name, setName] = useState("");
  const [mic, setMic] = useState(false);
  useEffect(() => setName(readName()), []);
  const fill = useCallback((n: string) => setName((old) => old || n), []);
  const letter = [...name.trim()][0]?.toUpperCase();
  return (
    <main className="r-door">
      <AccountName onName={fill} />
      <Link href="/" className="r-home"><Logo /></Link>
      <div className="r-door-table">
        <div className="r-door-cup" aria-hidden="true">
          <Cup hue={0} size="var(--seat)">{letter}</Cup>
          <span>{name.trim() || "Your seat"}</span>
        </div>
        <form className="paper" onSubmit={(e) => { e.preventDefault(); if (name.trim() && !busy) onJoin(name.trim(), mic); }}>
          <div>
            <h1>Join the room</h1>
            <p className="quiet">Room code {code}</p>
          </div>
          <label className="field">Your name
            <input value={name} onChange={(e) => setName(e.target.value)} maxLength={24} required autoComplete="nickname" autoFocus />
          </label>
          {activity && <small className="quiet">The site owner records your display name and join time for this room. You can use a nickname.</small>}
          <label className="check"><input type="checkbox" checked={mic} onChange={(e) => setMic(e.target.checked)} /> Turn on my microphone</label>
          {full && <p className="r-full" role="alert"><b>This room is full</b> {MOST} people is the most. Try again when someone leaves.</p>}
          <button className="btn" disabled={busy}>{busy ? "Joining" : full ? "Try again" : "Join room"}</button>
        </form>
      </div>
    </main>
  );
}
