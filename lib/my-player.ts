// What this one browser hears. None of it is ever sent to the others.

export type Volume = { level: number; muted: boolean };
/** What the YouTube player here is doing right now. */
export type Heard = { id: string; length: number; sounding: boolean };

function store<T extends object>(first: T | null, saved?: { read: () => T | null; write: (v: T) => void }) {
  let value = first;
  let read = !saved;
  const watchers = new Set<() => void>();
  const get = () => {
    if (!read) {
      read = true;
      value = saved!.read();
    }
    return value;
  };
  return {
    get,
    set(next: T) {
      const old = get();
      if (old && (Object.keys(next) as (keyof T)[]).every((k) => old[k] === next[k])) return;
      value = next;
      saved?.write(next);
      watchers.forEach((fn) => fn());
    },
    subscribe(fn: () => void) {
      watchers.add(fn);
      return () => void watchers.delete(fn);
    },
  };
}

export function cleanVolume(v: any): Volume | null {
  if (!Number.isFinite(v?.level) || typeof v.muted !== "boolean") return null;
  return { level: Math.min(100, Math.max(0, Math.round(v.level))), muted: v.muted };
}

const KEY = "st:volume";
/** Null until this person, or YouTube's own control, has set one. */
export const volume = store<Volume>(null, {
  read() {
    try {
      return cleanVolume(JSON.parse(localStorage.getItem(KEY) ?? "null"));
    } catch {
      return null;
    }
  },
  write(v) {
    try {
      localStorage.setItem(KEY, JSON.stringify(v));
    } catch {}
  },
});

export const QUIET: Heard = { id: "", length: 0, sounding: false };
export const heard = store<Heard>(QUIET);

/** iPhones and iPads let only their own buttons change the volume. A page can still mute. */
export const fixedVolume = () =>
  typeof navigator !== "undefined" && (/iP(hone|ad|od)/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1));
