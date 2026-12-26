"use client";
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { MAX_TEXT, REACTIONS, type Message, type Room } from "@/lib/room";
import { readClock, readVideoId } from "@/lib/youtube";
import { addVideo } from "@/lib/add";
import Icon from "./Icon";

const PARTS = /(https?:\/\/[^\s<>"]+|\b(?:\d{1,2}:)?\d{1,2}:[0-5]\d\b)/g;

/** Links open, times jump the video. */
function rich(text: string, room: Room): ReactNode[] {
  return text.split(PARTS).map((part, i) => {
    if (i % 2 === 0) return part;
    if (part.startsWith("http")) {
      const id = readVideoId(part);
      return (
        <span key={i}>
          <a href={part} target="_blank" rel="noopener noreferrer">{part}</a>
          {id && <button className="chip" onClick={() => void addVideo(room, id)}>Add to up next</button>}
        </span>
      );
    }
    if (!room.tv.id) return part;
    return (
      <button key={i} className="chip" title="Jump the video here for everyone" onClick={() => room.setTv({ pos: readClock(part) })}>
        {part}
      </button>
    );
  });
}

const time = new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" });

export default function Chat({ room }: { room: Room }) {
  const [text, setText] = useState("");
  const [re, setRe] = useState<Message["re"]>();
  const [picking, setPicking] = useState<string | null>(null);
  const list = useRef<HTMLOListElement>(null);
  const field = useRef<HTMLTextAreaElement>(null);
  const atEnd = useRef(true);
  const last = room.chat.at(-1)?.id;

  useLayoutEffect(() => {
    if (atEnd.current && list.current) list.current.scrollTop = list.current.scrollHeight;
  }, [last]);
  useEffect(() => {
    if (!picking) return;
    const close = (e: Event) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !(e.target as Element).closest(".msg-tools")) setPicking(null);
    };
    addEventListener("keydown", close);
    addEventListener("pointerdown", close);
    return () => {
      removeEventListener("keydown", close);
      removeEventListener("pointerdown", close);
    };
  }, [picking]);

  const send = () => {
    if (!text.trim()) return;
    atEnd.current = true;
    room.say(text, re);
    setText("");
    setRe(undefined);
  };
  const typing = [...room.typing].filter(([uid]) => uid !== room.me.uid).map(([, t]) => t.name);

  return (
    <div className="chat">
      <ol
        className="msgs"
        ref={list}
        tabIndex={0}
        aria-label="Messages"
        aria-live="polite"
        onScroll={(e) => {
          const el = e.currentTarget;
          atEnd.current = el.scrollHeight - el.scrollTop - el.clientHeight < 60;
        }}
      >
        {room.chat.length === 0 && <li className="quiet msgs-empty">Say hello. Type a time like 1:42 and it becomes a button that jumps the video there.</li>}
        {room.chat.map((m, i) => {
          const prev = room.chat[i - 1];
          const joined = prev?.uid === m.uid && prev.name === m.name && m.at - prev.at < 180_000 && !m.re;
          return (
            <li key={m.id} className="msg" data-joined={joined || undefined}>
              {!joined && (
                <p className="msg-head">
                  <b className={`hue-${room.hue(m.uid) % 6}`}>{m.name}</b>
                  <time dateTime={new Date(m.at).toISOString()}>{time.format(m.at)}</time>
                </p>
              )}
              {m.re && <p className="msg-re">{m.re.name}: {m.re.text}</p>}
              <p className="msg-text">{rich(m.text, room)}</p>
              <div className="msg-hearts">
                {Object.entries(m.hearts).filter(([, who]) => who.length).map(([emoji, who]) => (
                  <button key={emoji} aria-pressed={who.includes(room.me.uid)} aria-label={`${emoji} ${who.length}`} onClick={() => room.react(m.id, emoji)}>
                    {emoji} {who.length > 1 && who.length}
                  </button>
                ))}
              </div>
              <div className="msg-tools" data-open={picking === m.id || undefined}>
                {picking === m.id
                  ? REACTIONS.map((emoji) => (
                      <button key={emoji} aria-label={`React with ${emoji}`} onClick={() => { room.react(m.id, emoji); setPicking(null); }}>{emoji}</button>
                    ))
                  : <>
                      <button aria-label="React" onClick={() => setPicking(m.id)}><Icon name="smile" /></button>
                      <button aria-label={`Reply to ${m.name}`} onClick={() => { setRe({ name: m.name, text: m.text.slice(0, 140) }); field.current?.focus(); }}><Icon name="reply" /></button>
                    </>}
              </div>
            </li>
          );
        })}
      </ol>
      <p className="typing" aria-live="polite">{typing.length > 0 && `${typing.slice(0, 3).join(", ")} ${typing.length > 1 ? "are" : "is"} typing`}</p>
      {re && (
        <p className="re-bar">
          <span>Reply to {re.name}: {re.text}</span>
          <button aria-label="Cancel reply" onClick={() => setRe(undefined)}><Icon name="close" /></button>
        </p>
      )}
      <form className="line-form" onSubmit={(e) => { e.preventDefault(); send(); }}>
        <textarea
          ref={field}
          rows={1}
          value={text}
          maxLength={MAX_TEXT}
          placeholder="Write a message"
          aria-label="Message"
          onChange={(e) => { setText(e.target.value); room.noteTyping(); }}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault();
              send();
            }
          }}
        />
        <button className="btn">Send</button>
      </form>
    </div>
  );
}
