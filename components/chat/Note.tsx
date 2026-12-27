"use client";
import { memo, useEffect, useRef, useState, type ReactNode } from "react";
import { gist, heartKinds, type Message } from "@/lib/chat";
import { isEmojiOnly } from "@/lib/emoji";
import { REACTIONS, type Room } from "@/lib/room";
import { readClock, readVideoId } from "@/lib/youtube";
import { addVideo } from "@/lib/add";
import Icon from "../Icon";
import ChatIcon from "./ChatIcon";
import { DoodleView } from "./Doodle";
import { PollView } from "./Poll";
import Sticker from "./Sticker";

const PARTS = /(https?:\/\/[^\s<>"]*[^\s<>".,!?;:']|\b(?:\d{1,2}:)?\d{1,2}:[0-5]\d\b)/g;

/** Links open, times jump the video. */
function rich(text: string, room: Room, jump: boolean): ReactNode[] {
  return text.split(PARTS).map((part, i) => {
    if (i % 2 === 0) return part;
    if (part.startsWith("http")) {
      const id = readVideoId(part);
      return (
        <span key={i}>
          <a href={part} target="_blank" rel="noopener noreferrer">{part}</a>
          {id && <button className="c-chip" onClick={() => void addVideo(room, id)}>Add to up next</button>}
        </span>
      );
    }
    if (!jump) return part;
    return (
      <button key={i} className="c-chip" title="Jump the video here for everyone" onClick={() => room.setTv({ pos: readClock(part) })}>{part}</button>
    );
  });
}

const list = (names: string[]) => (names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`);
export const clock = new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" });

export type Open = { id: string; what: "tools" | "react" | "more" } | null;
export type Act = {
  open: (o: Open) => void;
  reply: (id: string) => void;
  edit: (id: string) => void;
  pickFor: (id: string) => void;
  jump: (id: string) => void;
  /** Scrolls only the list, never the page around it. */
  show: (el: HTMLElement, middle?: boolean) => void;
};

type Props = {
  room: Room;
  m: Message;
  quoted?: Message;
  mine: boolean;
  jump: boolean;
  pinned: boolean;
  open: "tools" | "react" | "more" | null;
  act: Act;
  /** Changes when anyone's name does, so the names here are drawn again. */
  names: string;
};

function Note({ room, m, quoted, mine, jump, pinned, open, act }: Props) {
  const [who, setWho] = useState(false);
  const [sure, setSure] = useState(false);
  const strip = useRef<HTMLDivElement>(null);
  const reactBtn = useRef<HTMLButtonElement>(null);
  const moreBtn = useRef<HTMLButtonElement>(null);
  const own = m.uid === room.me.uid;
  const hearts = heartKinds(m.hearts);
  const nameOf = (uid: string) => (uid === room.me.uid ? "You" : room.nameOf(uid));
  // With few people the names fit right on the reaction. Otherwise a count, and a button for the names.
  const short = hearts.length <= 3 && hearts.every(([, people]) => people.length <= 2);

  useEffect(() => {
    setSure(false);
    if (open === "react" || open === "more") {
      strip.current?.querySelector("button")?.focus({ preventScroll: true });
      if (strip.current) act.show(strip.current);
    }
  }, [open]);
  // The longer question can wrap onto a new line.
  useEffect(() => { if (sure && strip.current) act.show(strip.current); }, [sure]);

  if (m.gone) return <div className="c-note" id={`note-${m.id}`} tabIndex={-1}><p className="c-hint">{own ? "You" : m.name} deleted this note</p></div>;

  const big = !m.sticker && !m.doodle && !m.poll && isEmojiOnly(m.text);
  const close = (back: HTMLButtonElement | null) => {
    act.open(null);
    back?.focus();
  };
  const react = (emoji: string) => {
    room.react(m.id, emoji);
    close(reactBtn.current);
  };
  return (
    <div
      className="c-note"
      id={`note-${m.id}`}
      tabIndex={-1}
      data-open={open || undefined}
      onClick={(e) => {
        // On touch there is no hover: a tap on the note shows its tools.
        if (matchMedia("(hover: none)").matches && !(e.target as Element).closest("button, a")) act.open(open ? null : { id: m.id, what: "tools" });
      }}
      onKeyDown={(e) => {
        if (e.key !== "Escape" || !open) return;
        e.stopPropagation();
        close(open === "more" ? moreBtn.current : reactBtn.current);
      }}
    >
      {m.re && (
        <button className="c-re msg-re" disabled={!quoted} title={quoted && "Show this note"} onClick={() => act.jump(m.re!.id!)}>
          {m.re.name}: {quoted ? gist(quoted) : m.re.text}
        </button>
      )}
      {m.sticker && <Sticker id={m.sticker} label />}
      {m.doodle && <DoodleView lines={m.doodle} by={m.name} />}
      {m.poll && <PollView room={room} id={m.id} poll={m.poll} />}
      {m.text && <p className={big ? "c-big" : "c-text"}>{big ? m.text : rich(m.text, room, jump)}{m.ed && <small> edited</small>}</p>}

      <div className="c-tools">
        <button ref={reactBtn} aria-label="React" title="React" aria-expanded={open === "react"} onClick={() => act.open(open === "react" ? null : { id: m.id, what: "react" })}><Icon name="smile" /></button>
        <button aria-label={`Reply to ${m.name}`} title="Reply" onClick={() => act.reply(m.id)}><Icon name="reply" /></button>
        <button ref={moreBtn} aria-label="More" title="More" aria-expanded={open === "more"} onClick={() => act.open(open === "more" ? null : { id: m.id, what: "more" })}><ChatIcon name="more" /></button>
      </div>

      {open === "react" && (
        <div className="c-strip" ref={strip} role="group" aria-label="Pick a reaction">
          {REACTIONS.map((e) => <button key={e} aria-label={`React with ${e}`} aria-pressed={m.hearts[e]?.includes(room.me.uid) ?? false} onClick={() => react(e)}>{e}</button>)}
          <button aria-label="More emoji" title="More emoji" onClick={() => { reactBtn.current?.focus(); act.pickFor(m.id); }}><ChatIcon name="plus" /></button>
        </div>
      )}
      {open === "more" && (
        <div className="c-strip c-strip-words" ref={strip} role="group" aria-label="More for this note">
          <button onClick={() => { room.pin(pinned ? null : m.id); close(moreBtn.current); }}><ChatIcon name="pin" />{pinned ? "Unpin" : "Pin"}</button>
          {own && !m.sticker && !m.doodle && !m.poll && <button onClick={() => act.edit(m.id)}><ChatIcon name="edit" />Edit</button>}
          {own && <button data-bad onClick={() => { if (!sure) return setSure(true); room.remove(m.id); act.open(null); }}><ChatIcon name="bin" />{sure ? "Delete for everyone?" : "Delete"}</button>}
        </div>
      )}

      {hearts.length > 0 && (
        <div className="c-hearts">
          <div className="msg-hearts">
            {hearts.map(([emoji, people]) => {
              const names = people.map(nameOf);
              return (
                <button
                  key={emoji}
                  aria-pressed={people.includes(room.me.uid)}
                  aria-label={`${emoji} from ${list(names)}. ${people.includes(room.me.uid) ? "Take yours back" : "Add yours"}`}
                  title={list(names)}
                  onClick={() => room.react(m.id, emoji)}
                >
                  <i>{emoji}</i>{short ? list(names) : people.length}
                </button>
              );
            })}
          </div>
          {!short && <button className="c-who" aria-expanded={who} onClick={() => setWho(!who)}>{who ? "Hide names" : "Who?"}</button>}
          {!short && who && <ul>{hearts.map(([emoji, people]) => <li key={emoji}>{emoji} {list(people.map(nameOf))}</li>)}</ul>}
        </div>
      )}
    </div>
  );
}

export default memo(Note);
