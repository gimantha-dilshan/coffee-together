import type { SupabaseClient } from "@supabase/supabase-js";
import { isId, isText } from "./chat.ts";
import { hasSupabase, supabaseKey, supabaseUrl } from "./config.ts";

export type Peer = { peerId: string; uid: string; name: string; joined: number };
export type Status = "connecting" | "open" | "lost";

export type BusHandlers = {
  /** Asked once, with everyone inside, before they can see us. No means: close, and leave no trace. */
  enter: (inside: Peer[]) => boolean;
  event: (name: string, payload: any) => void;
  peers: (peers: Peer[]) => void;
  status: (status: Status) => void;
};

export interface Bus {
  send(name: string, payload: unknown): void;
  close(): void;
}

export type OpenBus = (code: string, me: Peer, on: BusHandlers) => Bus;

/** Far more than a room holds, so old tabs still count. */
const MOST_PEERS = 60;

/** Anyone with the link can say anything about who they are. Keeps what we can show, each connection once. */
export function cleanPeers(raw: any[], mine: string): Peer[] {
  const good = new Map<string, Peer>();
  for (const p of raw) {
    if (!p || !isId(p.peerId) || !isId(p.uid) || !Number.isFinite(p.joined) || good.has(p.peerId)) continue;
    if (good.size >= MOST_PEERS && p.peerId !== mine) continue;
    good.set(p.peerId, { peerId: p.peerId, uid: p.uid, name: isText(p.name, 40) ? p.name : "", joined: p.joined });
  }
  return [...good.values()];
}

type Db = Pick<SupabaseClient, "channel" | "removeChannel">;
let client: SupabaseClient | null = null;
/** A room we just left must be gone before we can open it again. */
let leaving: Promise<unknown> = Promise.resolve();

/** Real rooms: Supabase Realtime broadcast + presence. */
export function openDb(ready: Promise<Db>, code: string, me: Peer, on: BusHandlers, patience = 3000): Bus {
  let closed = false;
  let inside = false;
  let live = false;
  let waiting: { event: string; payload: unknown }[] = [];
  let timer: ReturnType<typeof setTimeout> | undefined;
  let stop = () => {};
  let push: (event: string, payload: unknown) => void = (event, payload) => {
    waiting.push({ event, payload });
  };

  void ready.then(async (db) => {
    await leaving;
    if (closed) return;
    const channel = db.channel(`room:${code}`, {
      config: { broadcast: { self: false }, presence: { key: me.peerId } },
    });
    const send = (event: string, payload: unknown) =>
      void channel.send({ type: "broadcast", event: "m", payload: { event, payload } });
    push = (event, payload) => {
      if (live) send(event, payload);
      else if (waiting.length < 200) waiting.push({ event, payload });
    };
    const people = () => Object.values(channel.presenceState<Peer>()).map((list) => list[0]).filter(Boolean);
    const appear = async () => {
      await channel.track(me);
      if (closed) return;
      live = true;
      on.status("open");
      const queued = waiting;
      waiting = [];
      for (const item of queued) send(item.event, item.payload);
    };
    const decide = (seen: Peer[]) => {
      clearTimeout(timer);
      if (closed || inside || !on.enter(seen)) return;
      inside = true;
      void appear();
    };
    channel
      .on("broadcast", { event: "m" }, ({ payload }) => {
        if (inside && !closed && payload && typeof payload.event === "string") on.event(payload.event, payload.payload);
      })
      .on("presence", { event: "sync" }, () => {
        if (closed) return;
        if (inside) on.peers(people());
        else decide(people());
      })
      .subscribe((status) => {
        if (closed) return;
        clearTimeout(timer);
        if (status === "SUBSCRIBED") {
          if (inside) void appear(); // a reconnect: the seat is still ours
          else timer = setTimeout(() => decide([]), patience); // no answer: better in than locked out
        } else {
          live = false;
          on.status("lost");
        }
      });
    stop = () => {
      leaving = Promise.resolve(db.removeChannel(channel)).catch(() => {});
    };
  });

  return {
    send: (event, payload) => push(event, payload),
    close() {
      closed = true;
      clearTimeout(timer);
      stop();
    },
  };
}

const openSupabase: OpenBus = (code, me, on) =>
  openDb(import("@supabase/supabase-js").then(({ createClient }) => (client ??= createClient(supabaseUrl, supabaseKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    realtime: { params: { eventsPerSecond: 20 } },
  }))), code, me, on);

/** How long tabs get to say they are here. */
const LOOK = 150;

/** No keys yet: tabs of one browser talk to each other. */
export const openLocal: OpenBus = (code, me, on) => {
  const channel = new BroadcastChannel(`room:${code}`);
  const peers = new Map<string, Peer>();
  let inside = false;
  const tell = () => inside && on.peers([...peers.values()]);
  const post = (kind: string, data: unknown) => channel.postMessage({ kind, data });

  channel.onmessage = ({ data: { kind, data } }) => {
    if (kind === "m" && inside) on.event(data.event, data.payload);
    if (kind === "bye" && peers.delete(data)) tell();
    if (inside && (kind === "ask" || kind === "join")) post("here", me);
    if ((kind === "here" || kind === "join") && !peers.has(data.peerId)) {
      peers.set(data.peerId, data);
      tell();
    }
  };
  const bye = () => inside && post("bye", me.peerId);
  addEventListener("pagehide", bye);
  post("ask", null);
  const timer = setTimeout(() => {
    if (!on.enter([...peers.values()])) return;
    inside = true;
    peers.set(me.peerId, me);
    post("join", me);
    tell();
    on.status("open");
  }, LOOK);

  return {
    send: (event, payload) => post("m", { event, payload }),
    close() {
      clearTimeout(timer);
      removeEventListener("pagehide", bye);
      bye();
      inside = false;
      channel.close();
    },
  };
};

export const openBus: OpenBus = (...args) => (hasSupabase ? openSupabase : openLocal)(...args);
