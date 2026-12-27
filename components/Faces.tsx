"use client";
import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from "react";
import type { Mesh } from "@/lib/mesh";
import type { Peer } from "@/lib/bus";
import type { Room } from "@/lib/room";
import Cup from "./Cup";
import Icon from "./Icon";

// Players the browser refused to start with sound until someone taps the page.
const held = new Set<HTMLMediaElement>();
const heldWatchers = new Set<() => void>();
const hold = (el: HTMLMediaElement, on: boolean) => {
  if (on === held.has(el)) return;
  if (on) held.add(el);
  else held.delete(el);
  heldWatchers.forEach((fn) => fn());
};
const watchHeld = (fn: () => void) => {
  heldWatchers.add(fn);
  return () => void heldWatchers.delete(fn);
};
const start = (el: HTMLMediaElement) =>
  el.play().then(() => hold(el, false), (error) => { if (error?.name === "NotAllowedError") hold(el, true); });

function usePlay<T extends HTMLMediaElement>(stream: MediaStream | null | undefined) {
  const el = useRef<T>(null);
  useEffect(() => {
    const player = el.current;
    if (!player || !stream) return;
    const play = () => void start(player);
    player.srcObject = stream;
    play();
    // A track that joins this stream later can be held back too.
    stream.addEventListener("addtrack", play);
    return () => {
      stream.removeEventListener("addtrack", play);
      hold(player, false);
    };
  }, [stream]);
  return el;
}

/** A shared screen, with its sound. */
export function StreamVideo({ stream, muted }: { stream: MediaStream | null | undefined; muted?: boolean }) {
  return <video ref={usePlay<HTMLVideoElement>(stream)} autoPlay playsInline muted={muted} />;
}

function Voice({ stream }: { stream: MediaStream | null | undefined }) {
  return <audio ref={usePlay<HTMLAudioElement>(stream)} autoPlay />;
}

let audio: AudioContext | null = null;
function useSpeaking(stream: MediaStream | null | undefined, on: boolean) {
  const voice = stream?.getAudioTracks()[0]?.id;
  const [speaking, setSpeaking] = useState(false);
  useEffect(() => {
    if (!on || !stream?.getAudioTracks().length) return setSpeaking(false);
    audio ??= new AudioContext();
    void audio.resume();
    const source = audio.createMediaStreamSource(new MediaStream(stream.getAudioTracks()));
    const meter = audio.createAnalyser();
    meter.fftSize = 512;
    source.connect(meter);
    const data = new Float32Array(meter.fftSize);
    let hold = 0;
    const t = setInterval(() => {
      meter.getFloatTimeDomainData(data);
      const level = Math.sqrt(data.reduce((sum, x) => sum + x * x, 0) / data.length);
      hold = level > 0.015 ? 4 : hold - 1;
      setSpeaking(hold > 0);
    }, 120);
    return () => {
      clearInterval(t);
      source.disconnect();
    };
  }, [stream, voice, on]);
  return speaking;
}

function Face({ room, mesh, peer }: { room: Room; mesh: Mesh; peer: Peer }) {
  const self = peer.peerId === room.me.peerId;
  const media = room.media(peer.peerId);
  const stream = self ? mesh.voice : mesh.streamOf(peer.peerId, media?.stream);
  const speaking = useSpeaking(stream, !!media?.mic);
  const blocked = !self && mesh.blocked(peer.peerId);
  const trouble = !self && !blocked && ["failed", "disconnected"].includes(mesh.stateOf(peer.peerId) ?? "");
  return (
    <li className="face" data-speaking={speaking || undefined} data-self={self || undefined}>
      <Cup hue={room.hue(peer.uid)} size="var(--seat)" handle={self ? "right" : "left"} speaking={speaking}>
        <span className="r-letter" aria-hidden="true">{[...peer.name][0]?.toUpperCase()}</span>
      </Cup>
      {!self && <Voice stream={stream} />}
      {(trouble || blocked) && <span className="r-trouble">{blocked ? "No call" : "Reconnecting"}</span>}
      <span className="face-name">
        {!media?.mic && <Icon name="micOff" />}
        <span>{self ? `${peer.name} (you)` : peer.name.trim() || "Someone"}</span>
        {!media?.mic && <span className="sr">, mic off</span>}
      </span>
    </li>
  );
}

/** Your own cup, close to you and your controls. */
export function MyFace({ room, mesh }: { room: Room; mesh: Mesh }) {
  const me = room.peers.find((p) => p.peerId === room.me.peerId) ?? room.me;
  return <ul className="r-me" aria-label="You"><Face room={room} mesh={mesh} peer={me} /></ul>;
}

/** Everyone else, along the far edge of the table. `children` is the free seat. */
export default function Faces({ room, mesh, children }: { room: Room; mesh: Mesh; children: ReactNode }) {
  const others = room.peers.filter((p) => p.peerId !== room.me.peerId);
  const silent = useSyncExternalStore(watchHeld, () => held.size > 0, () => false);
  const cut = others.filter((p) => mesh.blocked(p.peerId)).map((p) => p.name.trim() || "Someone");
  const [hidden, setHidden] = useState("");
  const warn = cut.length > 0 && hidden !== cut.join();
  return (
    <div className="r-far" style={{ "--n": Math.max(1, others.length) } as CSSProperties}>
      {others.length > 0 && (
        <ul className="r-others" aria-label="Others at the table">
          {others.map((p) => <Face key={p.peerId} room={room} mesh={mesh} peer={p} />)}
        </ul>
      )}
      {children}
      {(silent || warn) && (
        <div className="r-call paper">
          {silent && <button className="btn" onClick={() => { for (const el of held) void start(el); void audio?.resume(); }}>Turn on sound</button>}
          {warn && <p role="status">Cannot reach {new Intl.ListFormat("en").format(cut)}. One of your networks is blocking the call. Still trying. Chat and video still work. <button className="link" onClick={() => setHidden(cut.join())}>Hide</button></p>}
        </div>
      )}
    </div>
  );
}
