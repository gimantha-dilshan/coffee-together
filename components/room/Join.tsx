"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { readName } from "@/lib/me";
import { AccountName } from "../Account";
import Cup from "../Cup";
import Logo from "../Logo";

export default function Join({ code, busy, onJoin }: { code: string; busy: boolean; onJoin: (name: string, mic: boolean, cam: boolean) => void }) {
  const [name, setName] = useState("");
  const [mic, setMic] = useState(false);
  const [cam, setCam] = useState(false);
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
        <form className="paper" onSubmit={(e) => { e.preventDefault(); if (name.trim() && !busy) onJoin(name.trim(), mic, cam); }}>
          <div>
            <h1>Join the room</h1>
            <p className="quiet">Room code {code}</p>
          </div>
          <label className="field">Your name
            <input value={name} onChange={(e) => setName(e.target.value)} maxLength={24} required autoComplete="nickname" autoFocus />
          </label>
          <div>
            <label className="check"><input type="checkbox" checked={mic} onChange={(e) => setMic(e.target.checked)} /> Turn on my microphone</label>
            <label className="check"><input type="checkbox" checked={cam} onChange={(e) => setCam(e.target.checked)} /> Turn on my camera</label>
          </div>
          <button className="btn" disabled={busy}>{busy ? "Joining" : "Join room"}</button>
        </form>
      </div>
    </main>
  );
}
