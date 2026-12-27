import type { Peer } from "./bus.ts";

/** Voice and screen go from person to person, so every extra guest costs everyone upload. */
export const MAX_PEOPLE = 6;
/** A shared screen is far heavier than voice: only for one other person. */
export const MAX_SHARE = 2;

/** People, not connections: after a reload the old connection may linger for a while. */
export const headCount = (peers: Pick<Peer, "uid">[]) => new Set(peers.map((p) => p.uid)).size;
