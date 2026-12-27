const TONE = "(?:\\uFE0F|\\p{Emoji_Modifier})?";
const SHAPE = `(?:\\p{Regional_Indicator}{2}|[#*0-9]\\uFE0F?\\u20E3|\\p{Extended_Pictographic}${TONE}(?:\\u200D\\p{Extended_Pictographic}${TONE})*)`;
const ONE = new RegExp(`^${SHAPE}$`, "u");
const FEW = new RegExp(`^${SHAPE}(?:\\s?${SHAPE}){0,2}$`, "u");

/** One single emoji, including flags, skin tones and joined ones. */
export const isEmoji = (s: unknown): s is string => typeof s === "string" && s.length <= 28 && ONE.test(s);

/** One to three emoji and nothing else. */
export const isEmojiOnly = (s: string) => s.length <= 90 && FEW.test(s);

export const TONES = ["", "🏻", "🏼", "🏽", "🏾", "🏿"];

/** Puts a skin tone on an emoji that shows one person or hand. Others stay as they are. */
export function withTone(emoji: string, tone: string): string {
  if (!tone) return emoji;
  const chars = [...emoji];
  const spots = chars.flatMap((c, i) => (/\p{Emoji_Modifier_Base}/u.test(c) ? [i] : []));
  if (spots.length !== 1) return emoji;
  const [at] = spots;
  chars.splice(at + 1, chars[at + 1] === "\uFE0F" ? 1 : 0, tone);
  return chars.join("");
}
