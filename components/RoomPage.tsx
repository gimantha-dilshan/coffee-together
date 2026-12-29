"use client";
import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties } from "react";
import { openBus } from "@/lib/bus";
import { now, syncClock } from "@/lib/clock";
import { randomId } from "@/lib/code";
import { hasSupabase } from "@/lib/config";
import { loadIce } from "@/lib/ice";
import { Mesh, TOO_MANY } from "@/lib/mesh";
import { cutName, myUid, readRoom, writeName, writeRecent, writeRoom } from "@/lib/me";
import { Room, type View } from "@/lib/room";
import AddVideo from "./AddVideo";
import Faces, { MyFace, StreamVideo } from "./Faces";
import Games from "./games/Games";
import Icon, { type IconName } from "./Icon";
import { Mugs } from "./Logo";
import Player from "./Player";
import Cheer from "./room/Cheer";
import Guard from "./room/Guard";
import Join from "./room/Join";
import Pad, { usePad } from "./room/Pad";
import Scene, { OnTable } from "./room/Scene";
import Screen from "./room/Screen";
import Seat from "./room/Seat";
import ThemePick from "./room/Theme";
import "../app/themes.css";

type Session = { room: Room; mesh: Mesh; warn: string };

function mediaError(what: string, error: unknown): string {
  const name = (error as Error)?.name;
  if (name === "NotAllowedError") return `${what} is blocked. Allow it from the icon next to the web address, then try again.`;
  if (name === "NotFoundError") return `No ${what.toLowerCase()} found on this device.`;
  if (name === "NotReadableError") return `${what} is in use by another app. Close it there, then try again.`;
  return `${what} did not start. Try again.`;
}

export default function RoomPage({ code, search, activity }: { code: string; search: boolean; activity: boolean }) {
  const [session, setSession] = useState<Session | null>(null);
  const [busy, setBusy] = useState(false);
  const [full, setFull] = useState(false);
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

  const join = async (typed: string, mic: boolean) => {
    const name = cutName(typed);
    setBusy(true);
    setFull(false);
    writeName(name);
    const [ice] = await Promise.all([
      loadIce(),
      syncClock(),
    ]);
    const room = new Room(code, { peerId: randomId(12), uid: myUid(), name, joined: now() }, {
      open: openBus,
      now,
      load: () => readRoom(code),
      save: (data) => writeRoom(code, data),
    });
    const mesh = new Mesh(room, ice, loadIce);
    const next: Session = { room, mesh, warn: "" };
    live.current = next;
    let reported = false;
    room.subscribe(() => {
      if (live.current !== next) return;
      if (!room.full) {
        if (activity && !reported && room.status === "open" && room.synced) {
          reported = true;
          const { uid, peerId } = room.me;
          void fetch("/api/activity", {
            method: "POST", headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ code, uid, peerId, name }), keepalive: true,
          }).catch(() => {});
        }
        return;
      }
      mesh.close();
      live.current = null;
      setSession(null);
      setBusy(false);
      setFull(true);
    });
    room.start();
    await room.answer(4000);
    if (live.current !== next) return;
    if (mic && room.status === "open") await mesh.setMic(true).catch((e) => (next.warn = mediaError("Microphone", e)));
    else if (mic) {
      // A slow connection: show the room, and keep the microphone off until we are in.
      const off = room.subscribe(() => {
        if (room.status !== "open") return;
        off();
        void mesh.setMic(true).catch(() => {});
      });
    }
    if (live.current === next) setSession(next);
  };

  return session ? <Live {...session} search={search} /> : <Join code={code} activity={activity} busy={busy} full={full} onJoin={join} />;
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
  const pad = usePad(room);
  const [note, setNote] = useState(warn);
  const [canShare, setCanShare] = useState(false);

  useEffect(() => setCanShare(!!navigator.mediaDevices?.getDisplayMedia), []);
  // Remember the room by who was in it.
  const others = [...new Set(room.peers.filter((p) => p.uid !== room.me.uid).map((p) => p.name))].join(", ");
  useEffect(() => {
    const t = setTimeout(() => writeRecent(room.code, others), 1500);
    return () => clearTimeout(t);
  }, [room, others]);

  const clearNote = () => {
    mesh.limit = "";
    setNote("");
    room.changed();
  };
  const attempt = async (what: string, work: () => Promise<void>) => {
    clearNote();
    try {
      await work();
    } catch (error) {
      // Closing the browser's screen picker is a choice, not a fault.
      if (what === "Screen sharing" && (error as Error)?.name === "NotAllowedError") return;
      setNote(mediaError(what, error));
    }
    room.changed();
  };
  const view = room.view;
  const tv = room.tv;
  const sharing = !!mesh.screen;
  const said = mesh.limit || note;

  const alone = room.peers.length < 2;

  return (
    <main className="room" data-theme={room.theme} data-view={view} data-pad={pad.open ? "open" : "away"} data-few={room.peers.length < 4 || undefined}>
      <h1 className="sr">Coffee Together room</h1>
      <Scene theme={room.theme} />
      <section className="stage" aria-label="Stage">
        {room.status !== "open" && <p className="bar" role="status">{room.status === "lost" ? "Connection lost. Trying again." : "Connecting to the room."}</p>}
        {!hasSupabase && <p className="bar">Test mode: this room only reaches other tabs in this browser. Add Supabase keys to invite people.</p>}
        {said && <p className="bar" role="alert">{said} <button className="link" onClick={clearNote}>Dismiss</button></p>}

        <div className="stage-body">
          {view === "games" && <Guard room={room} game={room.game}><Games room={room} /></Guard>}
          {view === "screen" && <Screens room={room} mesh={mesh} canShare={canShare} onShare={() => attempt("Screen sharing", () => mesh.startScreen())} />}
          <div className="watch" data-empty={!tv.id || undefined}>
            {tv.id && <Player room={room} />}
            {view === "watch" && !tv.id && (
              <Screen title="What are we watching?">
                <AddVideo room={room} search={search} />
                <p className="quiet">It starts for everyone at the same moment.</p>
              </Screen>
            )}
          </div>
        </div>
      </section>

      <section className="r-table" aria-label="Table">
        <OnTable theme={room.theme} />
        <MyFace room={room} mesh={mesh} />
        <Faces room={room} mesh={mesh}>
          <Seat alone={alone} code={room.code} onBlocked={(url) => setNote(`Copy this link: ${url}`)} />
        </Faces>
        <div className="dock" role="group" aria-label="Your controls">
          <DockButton icon={mesh.micOn ? "mic" : "micOff"} on={mesh.micOn} label={mesh.micOn ? "Mute" : "Unmute"} onClick={() => attempt("Microphone", () => mesh.setMic(!mesh.micOn))} />
          {canShare && <DockButton icon="screen" on={sharing} off={!sharing && mesh.crowded} label={sharing ? "Stop sharing" : "Share screen"} onClick={() => (sharing ? mesh.stopScreen() : attempt("Screen sharing", () => mesh.startScreen()))} />}
          <Cheer room={room} />
          <a className="dock-btn leave" href="/"><i><Icon name="leave" /></i><span>Leave</span></a>
        </div>
        <nav className="r-menu paper" aria-label="What the table is doing">
          <Mugs />
          <ThemePick room={room} />
          {VIEWS.map((v) => (
            <button key={v.view} aria-pressed={view === v.view} onClick={() => room.set("view", v.view)}>{v.label}</button>
          ))}
        </nav>
        {!pad.open && (
          <button ref={pad.corner} className="r-corner paper" aria-expanded={false} onClick={pad.show}>
            <Icon name="chat" />Chat{pad.unread && <i className="r-dot"><span className="sr">, new messages</span></i>}
          </button>
        )}
        <div className="cheers" aria-hidden="true">
          {room.cheers.map((c) => <span key={c.id} style={{ "--x": c.x } as CSSProperties}>{c.emoji}<b dir="auto">{c.name}</b></span>)}
        </div>
      </section>

      <Pad room={room} search={search} pad={pad} />
    </main>
  );
}

/** `off` looks unavailable but can still be pressed, to hear why. */
function DockButton({ icon, label, on, off, onClick }: { icon: IconName; label: string; on: boolean; off?: boolean; onClick: () => void }) {
  return <button className="dock-btn" data-on={on || undefined} aria-disabled={off || undefined} onClick={onClick}><i><Icon name={icon} /></i><span>{label}</span></button>;
}

function Screens({ room, mesh, canShare, onShare }: { room: Room; mesh: Mesh; canShare: boolean; onShare: () => void }) {
  const shares = room.peers.filter((p) => room.media(p.peerId)?.screen);
  if (!shares.length) {
    return (
      <Screen title="No one is sharing a screen">
        {!canShare
          ? <p>This browser cannot share a screen. Use a computer for that.</p>
          : mesh.crowded
            ? <p>{TOO_MANY}</p>
            : <><button className="btn" onClick={onShare}>Share my screen</button><p className="quiet">To share sound too, choose a browser tab and switch on its audio.</p></>}
      </Screen>
    );
  }
  return (
    <div className="screens" data-many={shares.length > 1 || undefined}>
      {shares.map((p) => {
        const self = p.peerId === room.me.peerId;
        const stream = self ? mesh.screen : mesh.streamOf(p.peerId, room.media(p.peerId)?.screen);
        return (
          <figure key={p.peerId}>
            {!self && mesh.blocked(p.peerId)
              ? <p className="r-unseen" role="status">Cannot reach {p.name}. One of your networks is blocking the call. Still trying.</p>
              : stream ? <StreamVideo stream={stream} muted={self} /> : <p className="quiet">Loading the screen</p>}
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
