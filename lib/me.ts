import type { Message, Tv } from "./room.ts";
import { isRoomCode, randomId } from "./code.ts";

// Small things this device remembers. Storage can be blocked, so every
// call is allowed to fail.
function read<T>(store: () => Storage, key: string): T | null {
  try {
    return JSON.parse(store().getItem(key) ?? "null") as T | null;
  } catch {
    return null;
  }
}
function write(store: () => Storage, key: string, value: unknown) {
  try {
    store().setItem(key, JSON.stringify(value));
  } catch {}
}
const local = () => localStorage;
const session = () => sessionStorage;

/** As long as the name field allows, without half an emoji at the end. An account may bring a longer one. */
export const cutName = (name: string) => name.slice(0, 24).replace(/[\uD800-\uDBFF]$/, "");
export const readName = () => {
  const name = read<unknown>(local, "st:name");
  return typeof name === "string" ? cutName(name) : "";
};
export const writeName = (name: string) => write(local, "st:name", name);

/** Stays the same through a reload, so you keep your seat in a game. */
export function myUid(): string {
  const old = read<string>(session, "st:uid");
  if (typeof old === "string" && old && old.length <= 40) return old;
  const uid = randomId(10);
  write(session, "st:uid", uid);
  return uid;
}

type Saved = { chat: Message[]; tv: Tv | null };
export const readRoom = (code: string) => read<Saved>(local, `st:room:${code}`);
export const writeRoom = (code: string, data: Saved) => write(local, `st:room:${code}`, data);

export type Recent = { code: string; label: string; at: number };
/** Only entries the pages can show: a bad date or code would break them. */
export const cleanRecent = (raw: unknown): Recent[] =>
  Array.isArray(raw)
    ? raw.filter((r) => r && typeof r.code === "string" && isRoomCode(r.code) && typeof r.label === "string" && Math.abs(r.at) < 8e15)
    : [];
export const readRecent = () => cleanRecent(read(local, "st:recent"));
export function writeRecent(code: string, label: string) {
  const list = readRecent();
  const old = list.find((r) => r.code === code);
  const next = [{ code, label: label || old?.label || "", at: Date.now() }, ...list.filter((r) => r.code !== code)];
  for (const gone of next.slice(12)) dropStored(gone.code);
  write(local, "st:recent", next.slice(0, 12));
  void fetch("/api/rooms", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(next[0]) }).catch(() => {});
}
function dropStored(code: string) {
  try {
    localStorage.removeItem(`st:room:${code}`);
  } catch {}
}
export async function forgetRoom(code: string) {
  write(local, "st:recent", readRecent().filter((r) => r.code !== code));
  dropStored(code);
  await fetch(`/api/rooms?code=${code}`, { method: "DELETE" }).catch(() => {});
}
