"use client";
import { useEffect, useRef, useState, type KeyboardEvent, type RefObject } from "react";
import type { Room } from "@/lib/room";
import AddVideo from "../AddVideo";
import Chat from "../Chat";
import Icon from "../Icon";

const KEY = "st:pad";
const TABS = ["chat", "next"] as const;
type Tab = (typeof TABS)[number];

function wasOpen() {
  try {
    return localStorage.getItem(KEY) !== "away";
  } catch {
    return true;
  }
}

export type PadState = {
  open: boolean;
  tab: Tab;
  unread: boolean;
  setTab: (tab: Tab) => void;
  show: () => void;
  hide: () => void;
  corner: RefObject<HTMLButtonElement | null>;
  tabs: RefObject<HTMLDivElement | null>;
};

export function usePad(room: Room): PadState {
  const [open, setOpen] = useState(wasOpen);
  const [tab, setTab] = useState<Tab>("chat");
  const [seen, setSeen] = useState<string | undefined>(undefined);
  const corner = useRef<HTMLButtonElement>(null);
  const tabs = useRef<HTMLDivElement>(null);
  const moved = useRef(false);
  const compact = useRef(false);
  const games = room.view === "games";
  const last = (room.chat.at(-1)?.id ?? "") + (room.comings.at(-1)?.id ?? "");
  const reading = open && tab === "chat";

  useEffect(() => { if (reading) setSeen(last); }, [reading, last]);
  // A phone has no room for a board and the chat, so games start with the pad away.
  useEffect(() => {
    compact.current = games && matchMedia("(max-width: 860px) and (orientation: portrait)").matches;
    setOpen(!compact.current && wasOpen());
  }, [games]);
  // The button that was pressed is gone now, so hand the focus on.
  useEffect(() => {
    if (!moved.current) return;
    moved.current = false;
    if (open) tabs.current?.querySelector<HTMLElement>("[aria-selected=true]")?.focus();
    else corner.current?.focus();
  }, [open]);

  const move = (to: boolean) => {
    moved.current = true;
    setOpen(to);
    if (compact.current) return;
    try {
      localStorage.setItem(KEY, to ? "open" : "away");
    } catch {}
  };
  return { open, tab, unread: !reading && !!last && last !== seen, setTab, show: () => move(true), hide: () => move(false), corner, tabs };
}

/** Two sheets of one pad: chat and what plays next. */
export default function Pad({ room, search, pad }: { room: Room; search: boolean; pad: PadState }) {
  const { open, tab, setTab, tabs } = pad;
  const waiting = room.tv.queue.length;
  const keys = (e: KeyboardEvent) => {
    const at = TABS.indexOf(tab);
    const to = { ArrowRight: at + 1, ArrowLeft: at - 1, Home: 0, End: TABS.length - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    const next = TABS[(to + TABS.length) % TABS.length];
    setTab(next);
    document.getElementById(`tab-${next}`)?.focus();
  };
  const props = (t: Tab) => ({
    id: `tab-${t}`, role: "tab", "aria-selected": tab === t, "aria-controls": `sheet-${t}`, tabIndex: tab === t ? 0 : -1, onClick: () => setTab(t),
  });
  return (
    <>
      {/* Outside the pad, because a closed pad is silent to screen readers. */}
      <div className="sr" role="log" aria-label="Who came and went">
        {room.comings.slice(-5).map((c) => <p key={c.id}>{c.name} {c.what}</p>)}
      </div>
      <aside className="r-pad" aria-label="Chat and up next" inert={!open}>
        <div className="r-pad-head">
          <div className="r-tabs" role="tablist" aria-label="Sheets" ref={tabs} onKeyDown={keys}>
            <button {...props("chat")}>Chat{open && pad.unread && <i className="r-dot"><span className="sr">, new messages</span></i>}</button>
            <button {...props("next")}>Up next{waiting > 0 && ` (${waiting})`}</button>
          </div>
          <button className="r-away" aria-label="Put the chat away" title="Put the chat away" onClick={pad.hide}><Icon name="aside" /></button>
        </div>
        {/* Chat stays mounted, so a half-written message and your place in the list survive. */}
        <div className="r-sheet paper" id="sheet-chat" role="tabpanel" aria-labelledby="tab-chat" data-under={tab !== "chat" || undefined}>
          <Chat room={room} />
        </div>
        <div className="r-sheet paper" id="sheet-next" role="tabpanel" aria-labelledby="tab-next" data-under={tab !== "next" || undefined}>
          {tab === "next" && <UpNext room={room} search={search} />}
        </div>
      </aside>
    </>
  );
}

function UpNext({ room, search }: { room: Room; search: boolean }) {
  const { queue, title, id } = room.tv;
  const drop = (key: string) => queue.filter((q) => q.key !== key);
  return (
    <div className="next">
      <AddVideo room={room} search={search} />
      {id && <p className="next-now"><span className="quiet">Now playing</span>{title}</p>}
      {queue.length === 0
        ? <p className="quiet">Nothing lined up. The next video you add waits here.</p>
        : (
          <ol>
            {queue.map((q) => (
              <li key={q.key}>
                <button className="next-play" onClick={() => room.playNow(q.id, q.title, drop(q.key))}>
                  <img src={`https://i.ytimg.com/vi/${q.id}/mqdefault.jpg`} alt="" width={96} height={54} />
                  <span>{q.title}<small>Added by {q.by}</small></span>
                </button>
                <button className="icon-btn" aria-label={`Remove ${q.title}`} onClick={() => room.setTv({ queue: drop(q.key) })}><Icon name="close" /></button>
              </li>
            ))}
          </ol>
        )}
      {id && queue.length > 0 && <button className="btn" onClick={() => room.next(id, 0, "next")}>Skip to next</button>}
    </div>
  );
}
