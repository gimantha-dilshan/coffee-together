"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { openBus } from "@/lib/bus";
import { now, syncClock } from "@/lib/clock";
import { randomId } from "@/lib/code";
import { hasSupabase } from "@/lib/config";
import { Mesh } from "@/lib/mesh";
import { myUid, readName, readRoom, writeName, writeRecent, writeRoom } from "@/lib/me";
import { REACTIONS, Room, type View } from "@/lib/room";
import { AccountName } from "./Account";
import AddVideo from "./AddVideo";
import Chat from "./Chat";
import Faces, { StreamVideo } from "./Faces";
import Games from "./games/Games";
import Icon, { type IconName } from "./Icon";
import Player from "./Player";

type Session = { room: Room; mesh: Mesh; warn: string };

function mediaError(what: string, error: unknown): string {
  const name = (error as Error)?.name;
  if (name === "NotAllowedError") return `${what} is blocked. Allow it from the icon next to the web address, then try again.`;
  if (name === "NotFoundError") return `No ${what.toLowerCase()} found on this device.`;
  if (name === "NotReadableError") return `${what} is in use by another app. Close it there, then try again.`;
  return `${what} did not start. Try again.`;
}

export default function RoomPage({ code, search }: { code: string; search: boolean }) {
  const [session, setSession] = useState<Session | null>(null);
  const [busy, setBusy] = useState(false);
  const live = useRef<Session | null>(null);

  useEffect(() => {
    const leave = () => {
      live.current?.mesh.close();
      live.current?.room.stop();
      live.current = null;
    };
    const save = () => live.current?.room.persist();
    addEventListener("pagehide", save);
    return () => {
      removeEventListener("pagehide", save);
      leave();
    };
  }, []);

  const join = async (name: string, mic: boolean, cam: boolean) => {
    setBusy(true);
    writeName(name);
    const [ice] = await Promise.all([
      fetch("/api/ice", { signal: AbortSignal.timeout(4000) }).then((r) => r.json()).then((d) => d.iceServers as RTCIceServer[]).catch(() => []),
      syncClock(),
    ]);
    const room = new Room(code, { peerId: randomId(12), uid: myUid(), name, joined: now() }, {
      open: openBus,
      now,
      load: () => readRoom(code),
      save: (data) => writeRoom(code, data),
    });
    const mesh = new Mesh(room, ice);
    room.start();
    const next: Session = { room, mesh, warn: "" };
    live.current = next;
    if (mic) await mesh.setMic(true).catch((e) => (next.warn = mediaError("Microphone", e)));
    if (cam) await mesh.setCam(true).catch((e) => (next.warn = mediaError("Camera", e)));
    if (live.current === next) setSession(next);
  };

  return session ? <Live {...session} search={search} /> : <Join code={code} busy={busy} onJoin={join} />;
}

function Join({ code, busy, onJoin }: { code: string; busy: boolean; onJoin: (name: string, mic: boolean, cam: boolean) => void }) {
  const [name, setName] = useState("");
  const [mic, setMic] = useState(false);
  const [cam, setCam] = useState(false);
  useEffect(() => setName(readName()), []);
  const fill = useCallback((n: string) => setName((old) => old || n), []);
  return (
    <main className="join">
      <AccountName onName={fill} />
      <Link href="/" className="wordmark">Coffee Together</Link>
      <form onSubmit={(e) => { e.preventDefault(); if (name.trim() && !busy) onJoin(name.trim(), mic, cam); }}>
        <h1>Join the room</h1>
        <p className="quiet">Room code {code}</p>
        <label className="field">Your name
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={24} required autoComplete="nickname" autoFocus />
        </label>
        <label className="check"><input type="checkbox" checked={mic} onChange={(e) => setMic(e.target.checked)} /> Turn on my microphone</label>
        <label className="check"><input type="checkbox" checked={cam} onChange={(e) => setCam(e.target.checked)} /> Turn on my camera</label>
        <button className="btn cut" disabled={busy}>{busy ? "Joining" : "Join room"}</button>
      </form>
    </main>
  );
}

function useRoom(room: Room) {
  return useSyncExternalStore(room.subscribe, room.getVersion, room.getVersion);
}

const VIEWS: { view: View; label: string }[] = [
  { view: "watch", label: "Watch" },
  { view: "screen", label: "Screen" },
  { view: "games", label: "Games" },
];

function Live({ room, mesh, warn, search }: Session & { search: boolean }) {
  useRoom(room);
  const [tab, setTab] = useState<"chat" | "next">("chat");
  const [note, setNote] = useState(warn);
  const [copied, setCopied] = useState(false);
  const [canShare, setCanShare] = useState(false);
  const [cheering, setCheering] = useState(false);
  const [seen, setSeen] = useState<string | undefined>(undefined);
  const lastMsg = room.chat.at(-1);
  const unread = tab !== "chat" && !!lastMsg && lastMsg.id !== seen;

  useEffect(() => setCanShare(!!navigator.mediaDevices?.getDisplayMedia), []);
  useEffect(() => { if (tab === "chat") setSeen(lastMsg?.id); }, [tab, lastMsg?.id]);

  useEffect(() => {
    if (!cheering) return;
    const close = (e: PointerEvent) => {
      if (!(e.target as Element).closest(".cheer")) setCheering(false);
    };
    addEventListener("pointerdown", close);
    return () => removeEventListener("pointerdown", close);
  }, [cheering]);

  // Remember the room by who was in it.
  const others = [...new Set(room.peers.filter((p) => p.uid !== room.me.uid).map((p) => p.name))].join(", ");
  useEffect(() => {
    const t = setTimeout(() => writeRecent(room.code, others), 1500);
    return () => clearTimeout(t);
  }, [room, others]);

  const attempt = async (what: string, work: () => Promise<void>) => {
    setNote("");
    try {
      await work();
    } catch (error) {
      // Closing the browser's screen picker is a choice, not a fault.
      if (what === "Screen sharing" && (error as Error)?.name === "NotAllowedError") return;
      setNote(mediaError(what, error));
    }
    room.changed();
  };
  const copy = async () => {
    const url = `${location.origin}/room/${room.code}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setNote(`Copy this link: ${url}`);
    }
  };

  const view = room.view;
  const tv = room.tv;
  const sharing = !!mesh.screen;

  return (
    <main className="room" data-view={view}>
      <header className="top">
        <Link href="/" className="wordmark">Coffee Together</Link>
        <nav className="views" aria-label="What the room is doing">
          {VIEWS.map((v) => (
            <button key={v.view} aria-pressed={view === v.view} onClick={() => room.set("view", v.view)}>{v.label}</button>
          ))}
        </nav>
        <button className="btn" onClick={copy}>{copied ? "Link copied" : "Copy room link"}</button>
      </header>

      <section className="stage" aria-label="Stage">
        {room.status !== "open" && <p className="bar" role="status">{room.status === "lost" ? "Connection lost. Trying again." : "Connecting to the room."}</p>}
        {!hasSupabase && <p className="bar">Test mode: this room only reaches other tabs in this browser. Add Supabase keys to invite people.</p>}
        {note && <p className="bar" role="alert">{note} <button className="link" onClick={() => setNote("")}>Dismiss</button></p>}

        <div className="stage-body">
          {view === "games" && <Games room={room} />}
          {view === "screen" && <Screens room={room} mesh={mesh} canShare={canShare} onShare={() => attempt("Screen sharing", () => mesh.startScreen())} />}
          <div className="watch" data-empty={!tv.id || undefined}>
            {tv.id && <Player room={room} />}
            {view === "watch" && !tv.id && (
              <div className="empty">
                <h2>What are we watching?</h2>
                <AddVideo room={room} search={search} />
              </div>
            )}
          </div>
          <div className="cheers" aria-hidden="true">
            {room.cheers.map((c) => <span key={c.id} style={{ left: `${8 + c.x * 84}%` }}>{c.emoji}</span>)}
          </div>
        </div>
        <Faces room={room} mesh={mesh} />
      </section>

      <aside className="side">
        <div className="tabs" role="tablist" aria-label="Side panel">
          <button role="tab" aria-selected={tab === "chat"} onClick={() => setTab("chat")}>Chat{unread && <i className="dot"><span className="sr">, new messages</span></i>}</button>
          <button role="tab" aria-selected={tab === "next"} onClick={() => setTab("next")}>Up next{tv.queue.length > 0 && ` (${tv.queue.length})`}</button>
        </div>
        {tab === "chat" ? <Chat room={room} /> : <UpNext room={room} search={search} />}
      </aside>

      <footer className="dock">
        <DockButton icon={mesh.micOn ? "mic" : "micOff"} on={mesh.micOn} label={mesh.micOn ? "Mute" : "Unmute"} onClick={() => attempt("Microphone", () => mesh.setMic(!mesh.micOn))} />
        <DockButton icon={mesh.camOn ? "cam" : "camOff"} on={mesh.camOn} label={mesh.camOn ? "Stop camera" : "Start camera"} onClick={() => attempt("Camera", () => mesh.setCam(!mesh.camOn))} />
        {canShare && <DockButton icon="screen" on={sharing} label={sharing ? "Stop sharing" : "Share screen"} onClick={() => (sharing ? mesh.stopScreen() : attempt("Screen sharing", () => mesh.startScreen()))} />}
        <div className="cheer">
          <DockButton icon="smile" on={cheering} label="React" onClick={() => setCheering(!cheering)} />
          {cheering && (
            <div className="cheer-pick" onKeyDown={(e) => e.key === "Escape" && setCheering(false)}>
              {REACTIONS.map((e) => <button key={e} aria-label={`Send ${e}`} onClick={() => room.cheer(e)}>{e}</button>)}
            </div>
          )}
        </div>
        <a className="dock-btn leave" href="/"><Icon name="close" /><span>Leave</span></a>
      </footer>
    </main>
  );
}

function DockButton({ icon, label, on, onClick }: { icon: IconName; label: string; on: boolean; onClick: () => void }) {
  return <button className="dock-btn" data-on={on || undefined} onClick={onClick}><Icon name={icon} /><span>{label}</span></button>;
}

function Screens({ room, mesh, canShare, onShare }: { room: Room; mesh: Mesh; canShare: boolean; onShare: () => void }) {
  const shares = room.peers.filter((p) => room.media(p.peerId)?.screen);
  if (!shares.length) {
    return (
      <div className="empty">
        <h2>No one is sharing a screen</h2>
        {canShare
          ? <><p>To share sound too, choose a browser tab and switch on its audio.</p><button className="btn" onClick={onShare}>Share my screen</button></>
          : <p>This browser cannot share a screen. Use a computer for that.</p>}
      </div>
    );
  }
  return (
    <div className="screens" data-many={shares.length > 1 || undefined}>
      {shares.map((p) => {
        const self = p.peerId === room.me.peerId;
        const stream = self ? mesh.screen : mesh.streamOf(p.peerId, room.media(p.peerId)?.screen);
        return (
          <figure key={p.peerId}>
            {stream ? <StreamVideo stream={stream} muted={self} /> : <p className="quiet">Loading the screen</p>}
            <figcaption>
              {self ? "You are sharing your screen" : `${p.name} is sharing`}
              <button className="link" onClick={(e) => void e.currentTarget.closest("figure")?.querySelector("video")?.requestFullscreen?.()}>Full screen</button>
            </figcaption>
          </figure>
        );
      })}
    </div>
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
                <button className="next-play" onClick={() => room.setTv({ id: q.id, title: q.title, playing: true, pos: 0, rate: 1, queue: drop(q.key) })}>
                  <img src={`https://i.ytimg.com/vi/${q.id}/mqdefault.jpg`} alt="" width={96} height={54} />
                  <span>{q.title}<small>Added by {q.by}</small></span>
                </button>
                <button className="icon-btn" aria-label={`Remove ${q.title}`} onClick={() => room.setTv({ queue: drop(q.key) })}><Icon name="close" /></button>
              </li>
            ))}
          </ol>
        )}
      {id && queue.length > 0 && <button className="btn" onClick={() => room.next(id)}>Skip to next</button>}
    </div>
  );
}
