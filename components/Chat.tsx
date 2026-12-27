"use client";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { gist, heartKinds, type Line, type Message } from "@/lib/chat";
import { MAX_TEXT, type Coming, type Room } from "@/lib/room";
import { STICKERS } from "@/lib/stickers";
import Cup from "./Cup";
import EmojiPicker from "./EmojiPicker";
import Icon from "./Icon";
import ChatIcon from "./chat/ChatIcon";
import Composer, { type Tool } from "./chat/Composer";
import { DoodlePad } from "./chat/Doodle";
import Note, { clock, type Act, type Open } from "./chat/Note";
import Panel from "./chat/Panel";
import { EMPTY_POLL, PollForm } from "./chat/Poll";
import Sticker from "./chat/Sticker";
import { keepSound, play, soundOn } from "./chat/sound";

const PAUSE = 5 * 60_000;
const date = new Intl.DateTimeFormat(undefined, { weekday: "long", day: "numeric", month: "long" });
const dayOf = (at: number) => new Date(at).toDateString();
function dayName(at: number) {
  const day = dayOf(at), yesterday = new Date();
  if (day === yesterday.toDateString()) return "Today";
  yesterday.setDate(yesterday.getDate() - 1);
  return day === yesterday.toDateString() ? "Yesterday" : date.format(at);
}

type Row = { day: string | null; notes: Message[]; coming?: undefined } | { day: string | null; coming: Coming };

/** Notes one person wrote in a row share a slip of paper. Someone coming or going gets a line between slips. */
function slips(chat: Message[], comings: Coming[]) {
  const out: Row[] = [];
  let prev: Message | undefined;
  let before: number | undefined;
  let next = 0;
  const dayAt = (at: number) => {
    const day = before === undefined || dayOf(before) !== dayOf(at) ? dayName(at) : null;
    before = at;
    return day;
  };
  const comeBefore = (at: number) => {
    for (; next < comings.length && comings[next].at < at; next++) {
      out.push({ day: dayAt(comings[next].at), coming: comings[next] });
      prev = undefined;
    }
  };
  for (const m of chat) {
    comeBefore(m.at);
    const day = dayAt(m.at);
    const row = out.at(-1);
    const same = row && !row.coming && prev && !day && prev.uid === m.uid && prev.name === m.name && m.at - prev.at < PAUSE;
    if (same) row.notes.push(m);
    else out.push({ day, notes: [m] });
    prev = m;
  }
  comeBefore(Infinity);
  return out;
}

export default function Chat({ room }: { room: Room }) {
  const [text, setText] = useState("");
  const [re, setRe] = useState<string | null>(null);
  const [edit, setEdit] = useState<{ id: string; draft: string } | null>(null);
  const [open, setOpen] = useState<Open>(null);
  const [tool, setTool] = useState<Tool | null>(null);
  const [pickFor, setPickFor] = useState<string | null>(null);
  const [lines, setLines] = useState<Line[]>([]);
  const [poll, setPoll] = useState(EMPTY_POLL);
  const [missed, setMissed] = useState(false);
  const [sound, setSound] = useState(false);
  const [heard, setHeard] = useState("");
  const root = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLOListElement>(null);
  const field = useRef<HTMLTextAreaElement>(null);
  const atEnd = useRef(true);
  const noisy = useRef(false);
  const seen = useRef(new Set<string>());

  const { chat, comings, pinned } = room;
  const last = chat.at(-1);
  for (const p of room.peers) if (p.uid !== room.me.uid) seen.current.add(p.uid);
  // Coming back later gives you a new id. Notes with your name, from nobody else here, are still yours to look at.
  const isMine = (m: Message) => m.uid === room.me.uid || (m.name === room.me.name && !seen.current.has(m.uid));
  const hueOf = (m: Message, mine: boolean) => (mine ? room.hue(room.me.uid) : room.get<number>(`hue:${m.uid}`) ?? (room.hue(room.me.uid) === 1 ? 0 : 1));

  useEffect(() => {
    setSound(soundOn());
    noisy.current = soundOn();
  }, []);
  useEffect(() => room.on("chat", (p) => {
    const m = room.chat.at(-1);
    if (!m || m.id !== p?.id || m.uid === room.me.uid) return;
    setHeard(`${m.name}: ${gist(m)}`);
    if (noisy.current) play("note");
  }), [room]);
  const coming = room.comings.at(-1);
  const rung = useRef(coming?.id);
  useEffect(() => {
    if (!coming || coming.id === rung.current) return;
    rung.current = coming.id;
    if (noisy.current) play(coming.what);
  }, [coming]);

  const toEnd = () => {
    if (list.current) list.current.scrollTop = list.current.scrollHeight;
    atEnd.current = true;
    setMissed(false);
  };
  useLayoutEffect(() => {
    if (!last) return;
    if (atEnd.current || last.uid === room.me.uid) toEnd();
    else setMissed(true);
  }, [last?.id]);
  // Reactions, votes and a growing field must not push the newest note out of view.
  useLayoutEffect(() => { if (atEnd.current && !open) toEnd(); }, [chat, comings]);
  useEffect(() => {
    const watch = new ResizeObserver(() => { if (atEnd.current) toEnd(); });
    watch.observe(list.current!);
    return () => watch.disconnect();
  }, []);
  useEffect(() => {
    if (!open) return;
    const outside = (e: PointerEvent) => {
      if (!(e.target as Element).closest(`[id="note-${open.id}"]`)) setOpen(null);
    };
    addEventListener("pointerdown", outside);
    return () => removeEventListener("pointerdown", outside);
  }, [open]);

  const act = useMemo<Act>(() => ({
    show(el, middle) {
      const box = list.current!, a = box.getBoundingClientRect(), b = el.getBoundingClientRect();
      const by = middle ? (b.top + b.bottom - a.top - a.bottom) / 2 : b.bottom > a.bottom - 8 ? b.bottom - a.bottom + 12 : 0;
      box.scrollBy({ top: by, behavior: middle && !matchMedia("(prefers-reduced-motion: reduce)").matches ? "smooth" : "auto" });
    },
    open: setOpen,
    reply(id) {
      setRe(id);
      setOpen(null);
      field.current?.focus();
    },
    edit(id) {
      const m = room.note(id);
      if (!m) return;
      setText((draft) => {
        setEdit((old) => ({ id, draft: old?.draft ?? draft }));
        return m.text;
      });
      setRe(null);
      setOpen(null);
      field.current?.focus();
    },
    pickFor(id) {
      setOpen(null);
      setTool(null);
      setPickFor(id);
    },
    jump(id) {
      const el = document.getElementById(`note-${id}`);
      if (!el) return;
      act.show(el, true);
      el.focus({ preventScroll: true });
      el.removeAttribute("data-lit");
      void el.offsetWidth;
      el.setAttribute("data-lit", "");
    },
  }), [room]);

  const target = re ? room.note(re) : undefined;
  const quote = target && !target.gone ? { id: target.id, name: target.name, text: gist(target) } : undefined;
  const editing = edit ? room.note(edit.id) : undefined;
  const after = () => {
    setRe(null);
    setTool(null);
    toEnd();
  };
  const cancel = () => {
    if (edit) setText(edit.draft);
    setEdit(null);
    setRe(null);
    field.current?.focus();
  };
  const send = () => {
    if (!text.trim()) return;
    if (edit) {
      room.edit(edit.id, text);
      return cancel();
    }
    room.say(text, quote);
    setText("");
    after();
  };
  const put = (emoji: string) => {
    const el = field.current!;
    const [from, to] = [el.selectionStart, el.selectionEnd];
    if (text.length + emoji.length > MAX_TEXT) return;
    setText(text.slice(0, from) + emoji + text.slice(to));
    room.noteTyping();
    requestAnimationFrame(() => el.setSelectionRange(from + emoji.length, from + emoji.length));
  };
  const typing = [...room.typing].filter(([uid]) => uid !== room.me.uid).map(([, t]) => t.name);
  const names = room.peers.map((p) => p.uid + p.name).join();
  const groups = useMemo(() => slips(chat, comings), [chat, comings]);

  return (
    <div className="c-chat paper" ref={root}>
      {pinned && (
        <div className="c-pin">
          <ChatIcon name="pin" />
          <button className="c-pin-text" title="Show this note" onClick={() => act.jump(pinned.id)}><b>{pinned.name}</b> {gist(pinned)}</button>
          <button className="c-icon" aria-label="Unpin this note" title="Unpin" onClick={() => room.pin(null)}><Icon name="close" /></button>
        </div>
      )}
      <div className="c-scroll">
        <ol
          className="c-msgs msgs"
          ref={list}
          tabIndex={0}
          aria-label="Messages"
          onScroll={(e) => {
            const el = e.currentTarget;
            atEnd.current = el.scrollHeight - el.scrollTop - el.clientHeight < 48;
            if (atEnd.current) setMissed(false);
          }}
        >
          {!chat.length && (
            <li className="c-empty">
              <Sticker id="wave" />
              <p>No notes yet. Say hello.</p>
              <p className="c-hint">Write a time like 1:42 and it becomes a button that jumps the video there.</p>
            </li>
          )}
          {groups.map((row) => {
            const { day } = row;
            if (row.coming) {
              const { id, name, what, at } = row.coming;
              return (
                <li key={id} className="c-coming">
                  {day && chat.length > 0 && <h3 className="c-day">{day}</h3>}
                  <p><b dir="auto">{name}</b> {what} <time dateTime={new Date(at).toISOString()}>{clock.format(at)}</time></p>
                </li>
              );
            }
            const { notes } = row;
            const [first] = notes;
            const mine = isMine(first);
            const hue = hueOf(first, mine);
            return (
              <li key={first.id} className={`c-group hue-${hue % 6}`} data-mine={mine || undefined}>
                {day && <h3 className="c-day">{day}</h3>}
                <div className="c-head">
                  {!mine && <Cup hue={hue} size="1.7rem">{[...first.name][0]?.toUpperCase()}</Cup>}
                  <b>{mine ? "You" : first.name}</b>
                  <time dateTime={new Date(first.at).toISOString()}>{clock.format(first.at)}</time>
                </div>
                <div className="c-slip">
                  {notes.map((m) => (
                    <Note
                      key={m.id}
                      room={room}
                      m={m}
                      quoted={m.re?.id ? room.note(m.re.id) : undefined}
                      mine={mine}
                      jump={!!room.tv.id}
                      pinned={pinned?.id === m.id}
                      open={open?.id === m.id ? open.what : null}
                      act={act}
                      names={heartKinds(m.hearts).length || m.poll ? names : ""}
                    />
                  ))}
                </div>
              </li>
            );
          })}
        </ol>
        {missed && <button className="btn c-new" onClick={toEnd}>New messages<ChatIcon name="down" /></button>}
      </div>
      <p className="c-typing typing" aria-live="polite">{typing.length > 0 && `${typing.slice(0, 3).join(", ")} ${typing.length > 1 ? "are" : "is"} typing`}</p>
      <p className="sr" aria-live="polite">{heard}</p>

      <Composer
        field={field}
        text={text}
        setText={(t) => { setText(t); if (!edit) room.noteTyping(); }}
        bar={edit ? { say: "Editing your note", cancel: "Stop editing" } : quote ? { say: `Reply to ${quote.name}: ${quote.text}`, cancel: "Cancel reply" } : null}
        editing={!!editing}
        onSend={send}
        onCancel={cancel}
        onLast={() => {
          const mine = chat.findLast((m) => m.uid === room.me.uid && m.text);
          if (mine) act.edit(mine.id);
        }}
        tool={tool}
        setTool={(t) => { setPickFor(null); setTool(t); }}
        sound={sound}
        setSound={(on) => {
          setSound(on);
          noisy.current = on;
          keepSound(on);
          if (on) play("note");
        }}
      />

      {tool === "emoji" && <Panel key="emoji" label="Emoji" bare root={root} onClose={() => setTool(null)}><EmojiPicker onPick={put} onClose={() => setTool(null)} /></Panel>}
      {pickFor && (
        <Panel key="react" label="Pick a reaction" bare root={root} onClose={() => setPickFor(null)}>
          <EmojiPicker onPick={(e) => { room.react(pickFor, e); setPickFor(null); document.querySelector<HTMLElement>(`[id="note-${pickFor}"] .c-tools button`)?.focus(); }} onClose={() => setPickFor(null)} />
        </Panel>
      )}
      {tool === "sticker" && (
        <Panel key="sticker" label="Stickers" root={root} onClose={() => setTool(null)}>
          <div className="c-stickers">
            {STICKERS.map((s, i) => <button key={s.id} data-first={i ? undefined : ""} aria-label={`Send sticker: ${s.name}`} title={s.name} onClick={() => { room.stick(s.id, quote); after(); field.current?.focus(); }}><Sticker id={s.id} /></button>)}
          </div>
        </Panel>
      )}
      {tool === "doodle" && (
        <Panel key="doodle" label="Draw a note" root={root} onClose={() => setTool(null)}>
          <DoodlePad lines={lines} setLines={setLines} onSend={() => { room.draw(lines, quote); setLines([]); after(); field.current?.focus(); }} />
        </Panel>
      )}
      {tool === "poll" && (
        <Panel key="poll" label="Ask a poll" root={root} onClose={() => setTool(null)}>
          <PollForm draft={poll} setDraft={setPoll} onSend={() => { room.ask(poll.q, poll.options); setPoll(EMPTY_POLL); after(); field.current?.focus(); }} />
        </Panel>
      )}
    </div>
  );
}
