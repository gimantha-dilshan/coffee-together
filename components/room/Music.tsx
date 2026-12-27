"use client";
import { useEffect, useState, useSyncExternalStore, type CSSProperties } from "react";
import { now } from "@/lib/clock";
import { fixedVolume, heard, QUIET, volume, type Volume as Level } from "@/lib/my-player";
import { tvPosition, type Room } from "@/lib/room";
import { clockLabel } from "@/lib/youtube";
import AddVideo from "../AddVideo";
import Icon from "../Icon";
import PlayerNote from "../PlayerNote";
import Queue from "./Queue";
import "@/app/music.css";

const useHeard = () => useSyncExternalStore(heard.subscribe, heard.get, () => QUIET) ?? QUIET;

/** Seconds into the song and its length, worked out here from the shared clock. */
function useSong(room: Room) {
  const { tv } = room;
  const { id, length, sounding } = useHeard();
  const [at, setAt] = useState(now);
  useEffect(() => {
    setAt(now());
    if (!tv.playing) return;
    const t = setInterval(() => setAt(now()), 500);
    return () => clearInterval(t);
  }, [tv]);
  const known = id === tv.id ? length : 0;
  const pos = Math.max(0, tvPosition(tv, at));
  return { pos: known ? Math.min(pos, known) : pos, length: known, sounding: tv.playing && id === tv.id && sounding };
}

/**
 * The song itself plays in the YouTube player, which must stay in view and
 * uncovered. RoomPage keeps that player in place; this draws what is around it.
 */
export default function Music({ room, search }: { room: Room; search: boolean }) {
  if (!room.tv.id) {
    return (
      <div className="mu-empty">
        <Deck turning={false} on={false} along={0} />
        <section className="paper" aria-labelledby="mu-first">
          <h2 id="mu-first">Put on the first song</h2>
          <AddVideo room={room} search={search} song />
          <p className="quiet">It plays for everyone at the same moment.</p>
        </section>
      </div>
    );
  }
  return (
    <div className="mu">
      <Playing room={room} />
      <section className="mu-list next paper" aria-label="Songs">
        <AddVideo room={room} search={search} song />
        <Queue room={room} />
      </section>
    </div>
  );
}

function Playing({ room }: { room: Room }) {
  const { tv } = room;
  const { pos, length, sounding } = useSong(room);
  const along = length ? pos / length : 0;
  const toggle = () => {
    if (tv.playing) return room.setTv({ playing: false }, { kind: "pause" });
    const ended = tv.done || (length > 0 && pos >= length - 1);
    room.setTv(ended ? { playing: true, pos: 0 } : { playing: true }, { kind: "play" });
  };
  return (
    <>
      <Deck turning={sounding} on={tv.playing} along={along} />
      <section className="mu-now" aria-label="Now playing">
        <PlayerNote room={room} />
        <h2>{tv.title}</h2>
        {tv.by && <p className="quiet">Added by {tv.by}</p>}
        <div className="mu-time">
          <span className="mu-line" aria-hidden="true"><i style={{ "--along": along } as CSSProperties} /></span>
          <span>{clockLabel(pos)}{length > 0 && <><span aria-hidden="true"> / </span><span className="sr">of</span> {clockLabel(length)}</>}</span>
        </div>
        <div className="mu-keys">
          <button className="btn" onClick={toggle}><Icon name={tv.playing ? "pause" : "play"} />{tv.playing ? "Pause" : "Play"}</button>
          <button className="btn quiet-btn" disabled={!tv.queue.length} onClick={() => room.next(tv.id, 0, "next")}><Icon name="next" />Next</button>
          <Volume />
        </div>
      </section>
    </>
  );
}

const FULL: Level = { level: 100, muted: false };

function Volume() {
  const { level, muted } = useSyncExternalStore(volume.subscribe, volume.get, () => null) ?? FULL;
  const [fixed, setFixed] = useState(false);
  useEffect(() => setFixed(fixedVolume()), []);
  const silent = muted || (!fixed && level === 0);
  return (
    <div className="mu-volume" role="group" aria-label="Music volume, only for you">
      <button
        className="mu-mute"
        aria-label={silent ? "Turn the music on for me" : "Mute the music for me"}
        title={silent ? "Turn the music on for me" : "Mute the music for me"}
        onClick={() => volume.set({ level: silent && level === 0 ? 50 : level, muted: !silent })}
      ><Icon name={silent ? "soundOff" : "sound"} /></button>
      {fixed
        ? <span className="quiet">Use the volume buttons on your device.</span>
        : <input type="range" min={0} max={100} step={5} value={muted ? 0 : level} aria-label="Music volume" onChange={(e) => volume.set({ level: Number(e.target.value), muted: false })} />}
      {!fixed && <span className="quiet">Only for you</span>}
    </div>
  );
}

/** A record player from above. The arm wanders inwards as the song goes on. */
function Deck({ turning, on, along }: { turning: boolean; on: boolean; along: number }) {
  return (
    <svg className="mu-deck" viewBox="0 0 320 250" aria-hidden="true" data-turning={turning || undefined}>
      <path fill="#8a4d2a" d="M6 14h308v230H6z" />
      <path fill="#c98350" d="M6 6h308v226H6z" />
      <path fill="#d79764" d="M6 6h308v6H6z" />
      <circle cx="130" cy="119" r="104" fill="#8a4d2a" />
      <g className="mu-record">
        <circle cx="130" cy="119" r="98" fill="#2a150c" />
        <g fill="none" stroke="#5b3322" strokeWidth="2">
          <circle cx="130" cy="119" r="86" /><circle cx="130" cy="119" r="72" /><circle cx="130" cy="119" r="58" />
        </g>
        {/* Light on the grooves, so that you can see it turn. */}
        <g fill="none" stroke="#8a5a40" strokeWidth="3" strokeLinecap="round">
          <path d="M69 58a86 86 0 0 1 40-22M79 68a72 72 0 0 1 32-18M191 180a86 86 0 0 1-40 22M181 170a72 72 0 0 1-32 18" />
        </g>
        <circle cx="130" cy="119" r="38" fill="#ffc93c" />
        <path fill="#a3391a" d="M130 108c-10-8-17-13-14-20 2-6 10-6 14 0 4-6 12-6 14 0 3 7-4 12-14 20z" />
        <path fill="none" stroke="#4a2617" strokeWidth="3.5" strokeLinecap="round" d="M112 136q18 12 36 0" />
        <circle cx="130" cy="119" r="4.500" fill="#fbf6ea" />
      </g>
      <circle cx="270" cy="48" r="20" fill="#4a2617" />
      <g className="mu-arm" style={{ "--arm": `${on ? 27 + 13 * along : 0}deg` } as CSSProperties}>
        <path fill="none" stroke="#fbf6ea" strokeWidth="8" strokeLinecap="round" d="M270 30v136" />
        <path fill="#fbf6ea" d="M262 24h16v14h-16z" /><path fill="#ff8f70" d="M261 160h18v26h-18z" />
      </g>
      <circle cx="270" cy="48" r="7" fill="#c98350" />
      <circle cx="288" cy="208" r="12" fill="#4a2617" /><path stroke="#fbf6ea" strokeWidth="3" strokeLinecap="round" d="M288 208v-8" />
    </svg>
  );
}
