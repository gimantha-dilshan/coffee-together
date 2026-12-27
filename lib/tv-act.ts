import { isId, isText } from "./chat.ts";
import { clockLabel } from "./youtube.ts";

/** What a person just did to the video. It is only told, never stored, so late joiners see nothing old. */
export type TvAct =
  | { kind: "play" | "pause" }
  | { kind: "seek"; from: number; pos: number }
  | { kind: "rate"; rate: number }
  | { kind: "start" | "next"; title: string };
export type TvNote = { by: string; name: string; act: TvAct };

const isTime = (v: unknown): v is number => Number.isFinite(v) && (v as number) >= 0 && (v as number) < 1e6;

/** Two steps close together are often one move: dragging the bar pauses, jumps and plays. */
export function mergeAct(old: TvAct | null, next: TvAct): TvAct | null {
  if (!old) return next;
  if (next.kind === "seek") return old.kind === "seek" ? { ...next, from: old.from } : next;
  if (next.kind === "play" || next.kind === "pause") {
    if (old.kind === "seek" || old.kind === "start" || old.kind === "next") return old;
    if (old.kind !== next.kind && (old.kind === "play" || old.kind === "pause")) return null;
  }
  return next;
}

/** How long to wait for the rest of a move. While dragging, jumps come about 800 ms apart. */
export const settleTime = (act: TvAct | null) => (act?.kind === "seek" ? 1000 : 450);

/** The player started while the room was paused at `was`: plain play, or play from another place? */
export function playAct(was: number, cur: number, rate: number): TvAct {
  const moved = cur - was;
  // We may notice up to two seconds late, and the video ran on meanwhile.
  return moved < -1 || moved > 1 + 2 * rate ? { kind: "seek", from: was, pos: cur } : { kind: "play" };
}

/** A jump that lands where the room already is was this device catching up, not a person. */
export function seekAct(from: number, cur: number, room: number): TvAct | undefined {
  return Math.abs(cur - room) < 1.5 ? undefined : { kind: "seek", from, pos: cur };
}

function cleanAct(a: any): TvAct | null {
  switch (a?.kind) {
    case "play":
    case "pause":
      return { kind: a.kind };
    case "seek":
      return isTime(a.from) && isTime(a.pos) ? { kind: "seek", from: a.from, pos: a.pos } : null;
    case "rate":
      return Number.isFinite(a.rate) && a.rate > 0 && a.rate <= 4 ? { kind: "rate", rate: a.rate } : null;
    case "start":
    case "next":
      return isText(a.title, 200) ? { kind: a.kind, title: a.title } : null;
  }
  return null;
}

export function cleanNote(raw: any): TvNote | null {
  const act = cleanAct(raw?.act);
  if (!act || !isId(raw.by)) return null;
  return { by: raw.by, name: isText(raw.name, 40) ? raw.name.trim() : "", act };
}

export function shorten(text: string, max: number): string {
  const chars = [...text.trim()];
  return chars.length > max ? `${chars.slice(0, max - 1).join("").trimEnd()}…` : chars.join("");
}

/** The words after the name. */
export function actWords(act: TvAct, thing: "video" | "song" = "video"): string {
  switch (act.kind) {
    case "play": return "pressed play";
    case "pause": return "paused";
    case "seek": return `${act.pos < act.from ? "went back" : "skipped"} to ${clockLabel(act.pos)}`;
    case "rate": return `set the speed to ${Number(act.rate.toFixed(2))}x`;
    case "start": return `started ${shorten(act.title, 40) || `a ${thing}`}`;
    case "next": return `went to the next ${thing}${act.title.trim() ? `: ${shorten(act.title, 40)}` : ""}`;
  }
}
