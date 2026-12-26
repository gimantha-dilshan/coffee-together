import type { Message, Tv } from "./room.ts";
import { randomId } from "./code.ts";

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

export const readName = () => String(read<string>(local, "st:name") ?? "");
export const writeName = (name: string) => write(local, "st:name", name);

/** Stays the same through a reload, so you keep your seat in a game. */
export function myUid(): string {
  const old = read<string>(session, "st:uid");
  if (typeof old === "string") return old;
  const uid = randomId(10);
  write(session, "st:uid", uid);
  return uid;
}

type Saved = { chat: Message[]; tv: Tv | null };
export const readRoom = (code: string) => read<Saved>(local, `st:room:${code}`);
export const writeRoom = (code: string, data: Saved) => write(local, `st:room:${code}`, data);

export type Recent = { code: string; label: string; at: number };
export const readRecent = () => read<Recent[]>(local, "st:recent") ?? [];
export function writeRecent(code: string, label: string) {
  const list = readRecent();
  const old = list.find((r) => r.code === code);
  const next = [{ code, label: label || old?.label || "", at: Date.now() }, ...list.filter((r) => r.code !== code)];
  for (const gone of next.slice(12)) dropStored(gone.code);
  write(local, "st:recent", next.slice(0, 12));
  void fetch("/api/rooms", { method: "POST", body: JSON.stringify(next[0]) }).catch(() => {});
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
