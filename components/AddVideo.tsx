"use client";
import { useState, type FormEvent } from "react";
import type { Room } from "@/lib/room";
import { addVideo } from "@/lib/add";
import { readVideoId } from "@/lib/youtube";

type Found = { id: string; title: string; by: string };

export default function AddVideo({ room, search, song }: { room: Room; search: boolean; song?: boolean }) {
  const [text, setText] = useState("");
  const [say, setSay] = useState("");
  const [busy, setBusy] = useState(false);
  const [found, setFound] = useState<Found[]>([]);
  const waits = room.tv.id && !room.tv.done;
  const label = song ? (waits ? "Add song" : "Play song") : waits ? "Add to up next" : "Play video";
  const hint = song ? "Search a song or paste a YouTube link" : "Search or paste a YouTube link";

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const q = text.trim();
    if (!q || busy) return;
    setSay("");
    setBusy(true);
    const id = readVideoId(q);
    if (id) {
      await addVideo(room, id);
      setText("");
      setFound([]);
    } else if (!search) setSay("That is not a YouTube link. Copy one from the address bar or the Share button.");
    else {
      const res = await fetch(`/api/youtube?q=${encodeURIComponent(q)}${song ? "&music=1" : ""}`).catch(() => null);
      const items: Found[] = res?.ok ? (await res.json()).items : [];
      setFound(items);
      if (!res?.ok) setSay("Search failed. Paste a YouTube link instead.");
      else if (!items.length) setSay("Nothing found. Try other words.");
    }
    setBusy(false);
  };

  return (
    <div className="add">
      <form className="line-form" onSubmit={submit}>
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder={search ? hint : "Paste a YouTube link"} aria-label={search ? "Search YouTube or paste a link" : "YouTube link"} autoComplete="off" />
        <button className="btn" disabled={busy}>{search && text && !readVideoId(text) ? "Search" : label}</button>
      </form>
      {say && <p className="error" role="alert">{say}</p>}
      {found.length > 0 && (
        <ul className="found">
          {found.map((v) => (
            <li key={v.id}>
              <button onClick={() => { void addVideo(room, v.id, v.title); setFound([]); setText(""); }}>
                <img src={`https://i.ytimg.com/vi/${v.id}/mqdefault.jpg`} alt="" width={96} height={54} />
                <span>{v.title}<small>{v.by}</small></span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
