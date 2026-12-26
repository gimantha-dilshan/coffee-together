import type { SupabaseClient } from "@supabase/supabase-js";
import { hasSupabase, supabaseKey, supabaseUrl } from "./config.ts";

export type Peer = { peerId: string; uid: string; name: string; joined: number };
export type Status = "connecting" | "open" | "lost";

export type BusHandlers = {
  event: (name: string, payload: any) => void;
  peers: (peers: Peer[]) => void;
  status: (status: Status) => void;
};

export interface Bus {
  send(name: string, payload: unknown): void;
  close(): void;
}

export type OpenBus = (code: string, me: Peer, on: BusHandlers) => Bus;

let client: SupabaseClient | null = null;

/** Real rooms: Supabase Realtime broadcast + presence. */
const openSupabase: OpenBus = (code, me, on) => {
  let closed = false;
  let live = false;
  let waiting: { event: string; payload: unknown }[] = [];
  let stop = () => {};
  let push: (event: string, payload: unknown) => void = (event, payload) => {
    waiting.push({ event, payload });
  };

  void import("@supabase/supabase-js").then(({ createClient }) => {
    if (closed) return;
    client ??= createClient(supabaseUrl, supabaseKey, {
      auth: { persistSession: false, autoRefreshToken: false },
      realtime: { params: { eventsPerSecond: 20 } },
    });
    const db = client;
    const channel = db.channel(`room:${code}`, {
      config: { broadcast: { self: false }, presence: { key: me.peerId } },
    });
    const send = (event: string, payload: unknown) =>
      void channel.send({ type: "broadcast", event: "m", payload: { event, payload } });
    push = (event, payload) => {
      if (live) send(event, payload);
      else if (waiting.length < 200) waiting.push({ event, payload });
    };
    channel
      .on("broadcast", { event: "m" }, ({ payload }) => {
        if (payload && typeof payload.event === "string") on.event(payload.event, payload.payload);
      })
      .on("presence", { event: "sync" }, () => {
        const state = channel.presenceState<Peer>();
        on.peers(Object.values(state).map((list) => list[0]).filter(Boolean));
      })
      .subscribe(async (status) => {
        if (closed) return;
        if (status === "SUBSCRIBED") {
          await channel.track(me);
          live = true;
          on.status("open");
          const queued = waiting;
          waiting = [];
          for (const item of queued) send(item.event, item.payload);
        } else {
          live = false;
          on.status("lost");
        }
      });
    stop = () => void db.removeChannel(channel);
  });

  return {
    send: (event, payload) => push(event, payload),
    close() {
      closed = true;
      stop();
    },
  };
};

/** No keys yet: tabs of one browser talk to each other. */
const openLocal: OpenBus = (code, me, on) => {
  const channel = new BroadcastChannel(`room:${code}`);
  const peers = new Map<string, Peer>([[me.peerId, me]]);
  const tell = () => on.peers([...peers.values()]);
  const post = (kind: string, data: unknown) => channel.postMessage({ kind, data });

  channel.onmessage = ({ data: { kind, data } }) => {
    if (kind === "m") on.event(data.event, data.payload);
    if (kind === "bye" && peers.delete(data)) tell();
    if (kind === "here" || kind === "join") {
      if (kind === "join") post("here", me);
      if (!peers.has(data.peerId)) {
        peers.set(data.peerId, data);
        tell();
      }
    }
  };
  const bye = () => post("bye", me.peerId);
  addEventListener("pagehide", bye);
  queueMicrotask(() => {
    post("join", me);
    tell();
    on.status("open");
  });

  return {
    send: (event, payload) => post("m", { event, payload }),
    close() {
      removeEventListener("pagehide", bye);
      bye();
      channel.close();
    },
  };
};

export const openBus: OpenBus = (...args) => (hasSupabase ? openSupabase : openLocal)(...args);
