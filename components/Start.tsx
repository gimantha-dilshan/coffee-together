"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { newRoomCode, readRoomCode } from "@/lib/code";
import { forgetRoom, readRecent, type Recent } from "@/lib/me";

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

export function RecentRooms() {
  const [rooms, setRooms] = useState<Recent[]>([]);
  useEffect(() => {
    const mine = readRecent();
    setRooms(mine);
    fetch("/api/rooms").then((r) => r.json()).then((d: { rooms?: Recent[] }) => {
      if (!d.rooms?.length) return;
      const all = new Map([...d.rooms, ...mine].map((r) => [r.code, r]));
      setRooms([...all.values()].sort((a, b) => b.at - a.at).slice(0, 12));
    }).catch(() => {});
  }, []);
  if (!rooms.length) return null;
  return (
    <section className="recent b-recent paper" aria-labelledby="recent">
      <h2 id="recent">Your rooms</h2>
      <ul>
        {rooms.map((r) => (
          <li key={r.code}>
            <a href={`/room/${r.code}`}>{r.label ? `With ${r.label}` : r.code}</a>
            <span className="quiet">{day.format(r.at)}</span>
            <button className="link" onClick={() => { void forgetRoom(r.code); setRooms(rooms.filter((x) => x !== r)); }}>Forget</button>
          </li>
        ))}
      </ul>
    </section>
  );
}
