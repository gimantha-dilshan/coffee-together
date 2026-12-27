"use client";
import { useEffect, useRef, useState } from "react";
import { tvPosition, type Room, type Tv } from "@/lib/room";
import { now } from "@/lib/clock";
import { playAct, seekAct, type TvAct } from "@/lib/tv-act";
import PlayerNote from "./PlayerNote";

let api: Promise<void> | null = null;
function loadApi() {
  return (api ??= new Promise((done, fail) => {
    const w = window as any;
    if (w.YT?.Player) return done();
    w.onYouTubeIframeAPIReady = () => done();
    const s = document.createElement("script");
    s.src = "https://www.youtube.com/iframe_api";
    s.onerror = () => {
      api = null;
      fail(new Error("YouTube did not load"));
    };
    document.head.append(s);
  }));
}

const PLAYING = 1, PAUSED = 2, BUFFERING = 3;

/**
 * YouTube's own controls stay in charge. A few times a second we compare
 * the player with the shared state: a sudden change means this person
 * pressed something (tell the room); slow drift means the network lagged
 * (catch up quietly).
 */
export default function Player({ room }: { room: Room }) {
  const box = useRef<HTMLDivElement>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [stuck, setStuck] = useState(false);

  useEffect(() => {
    let player: YT.Player | null = null;
    let ready = false;
    let gone = false;
    let loaded = "";
    let applied: Tv | null = null;
    let quietUntil = 0;
    let nextFix = 0;
    let fixGap = 5000;
    let pausedSince = 0;
    let idleSince = 0;
    let mine = false;
    // Did the player do what the room last asked? Until then a change is not this person's doing.
    let settled = true;
    let last: { cur: number; at: number } | null = null;
    const quiet = (ms: number) => {
      quietUntil = Date.now() + ms;
      last = null;
      pausedSince = 0;
    };
    const publish = (change: Partial<Tv>, act?: TvAct) => {
      mine = true;
      room.setTv(change, act);
      mine = false;
      settled = true;
      applied = room.tv;
      last = null;
      pausedSince = 0;
    };

    /** Moved further than playing could explain: someone used the seek bar. */
    const jumped = (cur: number, rate: number) => {
      if (!last) return false;
      const moved = cur - last.cur;
      return moved < -0.7 || moved > ((Date.now() - last.at) / 1000) * rate + 1.5;
    };

    const tick = () => {
      if (!player || !ready) return;
      const tv = room.tv;
      if (!tv.id) return;
      const want = tvPosition(tv, now());
      if (loaded !== tv.id) {
        loaded = tv.id;
        applied = tv;
        idleSince = 0;
        setProblem(null);
        setStuck(false);
        settled = !tv.playing;
        const at = { videoId: tv.id, startSeconds: want };
        if (tv.playing) player.loadVideoById(at);
        else player.cueVideoById(at);
        player.setPlaybackRate(tv.rate);
        return quiet(2500);
      }
      const state = player.getPlayerState() as number;
      const cur = player.getCurrentTime();

      if (applied !== tv) {
        const before = applied;
        applied = tv;
        if (before && before.playing === tv.playing && before.pos === tv.pos && before.at === tv.at && before.rate === tv.rate) return;
        if (player.getPlaybackRate() !== tv.rate) player.setPlaybackRate(tv.rate);
        const started = state === PLAYING || state === PAUSED || state === BUFFERING;
        if (started && Math.abs(cur - want) > 0.8) player.seekTo(want, true);
        settled = tv.playing ? state === PLAYING : state !== PLAYING && state !== BUFFERING;
        if (tv.playing && state !== PLAYING) player.playVideo();
        if (!tv.playing && (state === PLAYING || state === BUFFERING)) player.pauseVideo();
        return quiet(1500);
      }
      if (Date.now() < quietUntil) return;

      if (state === PLAYING) {
        idleSince = 0;
        setStuck(false);
        setProblem(null); // YouTube got over it
        if (!tv.playing) return publish({ playing: true, pos: cur }, settled ? playAct(tv.pos, cur, tv.rate) : undefined);
        if (jumped(cur, tv.rate)) return publish({ pos: cur }, seekAct(last!.cur, cur, want));
        const drift = Math.abs(cur - want);
        if (drift < 0.6) fixGap = 5000;
        if (drift > 1 && Date.now() > nextFix) {
          // Every jump empties the buffer, so slow devices get longer to refill.
          nextFix = Date.now() + fixGap;
          fixGap = Math.min(fixGap * 2, 40_000);
          player.seekTo(want, true);
          return quiet(1500);
        }
        last = { cur, at: Date.now() };
      } else if (state === PAUSED) {
        if (tv.playing) {
          // Dragging the bar pauses for a moment, so wait to be sure.
          pausedSince ||= Date.now();
          if (Date.now() - pausedSince >= 350) {
            const act = (jumped(cur, tv.rate) && seekAct(last!.cur, cur, want)) || { kind: "pause" as const };
            publish({ playing: false, pos: cur }, settled ? act : undefined);
          }
        } else {
          if (last && Math.abs(cur - last.cur) > 0.5) return publish({ pos: cur }, seekAct(last.cur, cur, want));
          last = { cur, at: Date.now() };
        }
      } else if (state === BUFFERING) {
        // A seek lands here first. Keep `last`, so a plain stall is not one.
        idleSince = 0;
        if (tv.playing && jumped(cur, tv.rate)) publish({ pos: cur }, seekAct(last!.cur, cur, want));
      } else {
        last = null;
        pausedSince = 0;
        // Some browsers refuse to start sound without a click on the player.
        if (tv.playing && state !== 0) {
          idleSince ||= Date.now();
          if (Date.now() - idleSince > 3000) setStuck(true);
        }
      }
    };

    loadApi().then(() => {
      if (gone || !box.current) return;
      const slot = document.createElement("div");
      box.current.append(slot);
      player = new YT.Player(slot, {
        width: "100%",
        height: "100%",
        playerVars: { playsinline: 1, rel: 0, origin: location.origin },
        events: {
          onReady: () => {
            ready = true;
            tick();
          },
          onStateChange: ({ data }) => {
            if (data === (room.tv.playing ? PLAYING : PAUSED)) settled = true;
            if (data === 0 && loaded === room.tv.id && room.tv.playing && player) {
              room.next(loaded, player.getCurrentTime());
              if (room.tv.id === loaded) applied = room.tv;
            }
          },
          onPlaybackRateChange: ({ data }) => {
            if (loaded === room.tv.id && data !== room.tv.rate && Date.now() > quietUntil) publish({ rate: data }, { kind: "rate", rate: data });
          },
          onError: ({ data }) =>
            setProblem(
              data === 101 || data === 150
                ? "The owner of this video only lets it play on YouTube."
                : "YouTube could not play this video.",
            ),
        },
      });
    }, () => setProblem("YouTube did not load. Check your connection or ad blocker, then reload."));

    const timer = setInterval(tick, 400);
    const unsubscribe = room.subscribe(() => {
      if (!mine && room.tv !== applied) tick();
    });
    return () => {
      gone = true;
      clearInterval(timer);
      unsubscribe();
      player?.destroy();
      box.current?.replaceChildren();
    };
  }, [room]);

  return (
    <div className="player">
      <div className="player-box" ref={box} />
      {problem && (
        <div className="player-note" role="alert">
          <p>{problem}</p>
          {room.tv.queue.length > 0 && (
            <button className="btn" onClick={() => room.next(room.tv.id, 0, "next")}>Play next video</button>
          )}
        </div>
      )}
      <div className="player-top">
        {stuck && !problem && <p className="player-hint" role="status">Your browser held the video. Press play once to catch up.</p>}
        <PlayerNote room={room} />
      </div>
    </div>
  );
}
