"use client";
import { useRouter } from "next/navigation";
import { useState, useSyncExternalStore } from "react";
import { newRoomCode, readRoomCode } from "@/lib/code";
import { cleanRecent, forgetRoom, readRecent, type Recent } from "@/lib/me";

export function StartButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <button className="btn cut big" disabled={busy} onClick={() => { setBusy(true); router.push(`/room/${newRoomCode()}`); }}>
      Start a room
    </button>
  );
}

export function JoinForm() {
  const router = useRouter();
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  return (
    <form
      className="join-form b-join-form"
      onSubmit={(e) => {
        e.preventDefault();
        const code = readRoomCode(text);
        if (code) router.push(`/room/${code}`);
        else setError("A room code has 12 letters and numbers, like abcd-efgh-2345.");
      }}
    >
      <label className="field">Room link or code
        <input value={text} onChange={(e) => { setText(e.target.value); setError(""); }} aria-invalid={!!error} aria-describedby="join-error" autoComplete="off" autoCapitalize="none" spellCheck={false} />
      </label>
      <button className="btn">Join room</button>
      <p id="join-error" className="error" role="alert">{error}</p>
    </form>
  );
}

const day = new Intl.DateTimeFormat("en", { day: "numeric", month: "short" });

// One list for the whole page: the button at the top and the slip below it.
const NONE: Recent[] = [];
let list = NONE;
let round = 0;
const forgotten = new Set<string>();
const watchers = new Set<() => void>();
const show = (rooms: Recent[]) => {
  list = rooms.filter((r) => !forgotten.has(r.code)).slice(0, 12);
  watchers.forEach((fn) => fn());
};
function load() {
  const mine = readRecent();
  const now = ++round;
  forgotten.clear();
  show(mine);
  fetch("/api/rooms").then((r) => r.json()).then((d: { rooms?: Recent[] }) => {
    if (now !== round || !d.rooms?.length) return;
    const all = new Map([...cleanRecent(d.rooms), ...mine].map((r) => [r.code, r]));
    show([...all.values()].sort((a, b) => b.at - a.at));
  }).catch(() => {});
}
/** The browser may bring back this page as it was, from before the last room. */
const again = (e: PageTransitionEvent) => { if (e.persisted) load(); };
function subscribe(fn: () => void) {
  watchers.add(fn);
  if (watchers.size === 1) {
    addEventListener("pageshow", again);
    load();
  }
  return () => {
    watchers.delete(fn);
    if (!watchers.size) removeEventListener("pageshow", again);
  };
}
export const useRecentRooms = () => useSyncExternalStore(subscribe, () => list, () => NONE);
function forget(code: string) {
  forgotten.add(code);
  void forgetRoom(code);
  show(list);
}

export function RecentRooms() {
  const rooms = useRecentRooms();
  if (!rooms.length) return null;
  return (
    <section className="recent b-recent paper" aria-labelledby="recent">
      <h2 id="recent" tabIndex={-1}>Your rooms</h2>
      <ul>
        {rooms.map((r) => (
          <li key={r.code}>
            <a href={`/room/${r.code}`}>{r.label ? `With ${r.label}` : r.code}</a>
            <span className="quiet">{day.format(r.at)}</span>
            <button className="link" onClick={() => forget(r.code)}>Forget</button>
          </li>
        ))}
      </ul>
    </section>
  );
}
