"use client";
import { useEffect, useRef, useState } from "react";
import type { Mesh } from "@/lib/mesh";
import type { Peer } from "@/lib/bus";
import type { Room } from "@/lib/room";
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
    <li className={`face hue-${room.hue(peer.uid) % 6}`} data-speaking={speaking || undefined} data-self={self || undefined}>
      <StreamVideo stream={stream} muted={self} className={media?.cam ? "" : "off"} />
      {!media?.cam && <span className="face-letter" aria-hidden="true">{[...peer.name][0]?.toUpperCase()}</span>}
      <span className="face-name">
        {!media?.mic && <Icon name="micOff" />}
        {self ? `${peer.name} (you)` : peer.name}
        {!media?.mic && <span className="sr">, mic off</span>}
      </span>
      {trouble && <span className="face-trouble">Reconnecting</span>}
    </li>
  );
}

export default function Faces({ room, mesh }: { room: Room; mesh: Mesh }) {
  return (
    <ul className="faces" aria-label="People here">
      {room.peers.map((p) => <Face key={p.peerId} room={room} mesh={mesh} peer={p} />)}
    </ul>
  );
}
