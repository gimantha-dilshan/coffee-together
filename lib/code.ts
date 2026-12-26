// No 0/o/1/l/i: codes get read out loud.
const ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789";

export function randomId(length: number): string {
  let out = "";
  while (out.length < length) {
    for (const byte of crypto.getRandomValues(new Uint8Array(length * 2))) {
      // Drop the uneven tail so every letter is equally likely.
      if (byte < 248 && out.length < length) out += ALPHABET[byte % 31];
    }
  }
  return out;
}

export function newRoomCode(): string {
  const id = randomId(12);
  return `${id.slice(0, 4)}-${id.slice(4, 8)}-${id.slice(8)}`;
}

export const isRoomCode = (s: string) => /^[a-z2-9]{4}-[a-z2-9]{4}-[a-z2-9]{4}$/.test(s);

/** Accepts a bare code or a full room link. */
export function readRoomCode(input: string): string | null {
  const found = input.trim().toLowerCase().match(/[a-z2-9]{4}-?[a-z2-9]{4}-?[a-z2-9]{4}\/?$/);
  if (!found) return null;
  const raw = found[0].replace(/[-/]/g, "");
  return `${raw.slice(0, 4)}-${raw.slice(4, 8)}-${raw.slice(8)}`;
}
