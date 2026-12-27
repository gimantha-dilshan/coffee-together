"use client";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import type { Mesh } from "@/lib/mesh";
import type { Peer } from "@/lib/bus";
import type { Room } from "@/lib/room";
import Cup from "./Cup";
import Icon from "./Icon";

/** Plays a stream. Remote sound comes out of this element too. */
export function StreamVideo({ stream, muted, className }: { stream: MediaStream | null | undefined; muted?: boolean; className?: string }) {
  const el = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    if (!el.current || !stream) return;
    el.current.srcObject = stream;
    el.current.play().catch(() => {});
  }, [stream]);
  return <video ref={el} className={className} autoPlay playsInline muted={muted} />;
}

let audio: AudioContext | null = null;
function useSpeaking(stream: MediaStream | null | undefined, on: boolean) {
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
  }, [stream, on]);
  return speaking;
}

function Face({ room, mesh, peer }: { room: Room; mesh: Mesh; peer: Peer }) {
  const self = peer.peerId === room.me.peerId;
  const media = room.media(peer.peerId);
  const stream = self ? mesh.face : mesh.streamOf(peer.peerId, media?.stream);
  const speaking = useSpeaking(stream, !!media?.mic);
  const trouble = !self && ["failed", "disconnected"].includes(mesh.stateOf(peer.peerId) ?? "");
  return (
    <li className="face" data-speaking={speaking || undefined} data-self={self || undefined}>
      <Cup hue={room.hue(peer.uid)} size="var(--seat)" handle={self ? "right" : "left"} speaking={speaking}>
        <StreamVideo stream={stream} muted={self} className={media?.cam ? "" : "off"} />
        {!media?.cam && <span className="r-letter" aria-hidden="true">{[...peer.name][0]?.toUpperCase()}</span>}
      </Cup>
      {trouble && <span className="r-trouble">Reconnecting</span>}
      <span className="face-name">
        {!media?.mic && <Icon name="micOff" />}
        <span>{self ? `${peer.name} (you)` : peer.name}</span>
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
  return (
    <div className="r-far" style={{ "--n": Math.max(1, others.length) } as CSSProperties}>
      {others.length > 0 && (
        <ul className="r-others" aria-label="Others at the table">
          {others.map((p) => <Face key={p.peerId} room={room} mesh={mesh} peer={p} />)}
        </ul>
      )}
      {children}
    </div>
  );
}
