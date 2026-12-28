/** How the room looks. One for everybody in it. The first is the usual one. */
export const THEMES = ["cafe", "rain", "night", "beach", "birthday", "date"] as const;
export type Theme = (typeof THEMES)[number];
export const isTheme = (v: unknown): v is Theme => THEMES.includes(v as Theme);
