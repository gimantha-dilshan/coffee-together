/** Stickers travel as an id. The drawings live in components/chat/Sticker.tsx. */
export const STICKERS = [
  { id: "hug", name: "Hug" },
  { id: "cheers", name: "Cheers" },
  { id: "love", name: "Love you" },
  { id: "laugh", name: "Laughing" },
  { id: "wave", name: "Hello" },
  { id: "party", name: "Party" },
  { id: "sleepy", name: "Sleepy" },
  { id: "cry", name: "Crying" },
  { id: "angry", name: "Angry" },
  { id: "brb", name: "Be right back" },
] as const;
export type StickerId = (typeof STICKERS)[number]["id"];

export const isSticker = (v: unknown): v is StickerId => STICKERS.some((s) => s.id === v);
export const stickerName = (id: StickerId) => STICKERS.find((s) => s.id === id)!.name;
