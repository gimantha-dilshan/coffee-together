const PATHS = {
  mic: "M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3ZM5 11v1a7 7 0 0 0 14 0v-1M12 19v3",
  micOff: "M9 9V6a3 3 0 0 1 6 0v6M12 15a3 3 0 0 1-3-3M5 11v1a7 7 0 0 0 11 5.7M19 11v1a7 7 0 0 1-.4 2.3M12 19v3M3 3l18 18",
  screen: "M3 4h18v12H3zM8 20h8M12 16v4",
  smile: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM8 14c1 1.700 2.400 2.500 4 2.500s3-.8 4-2.500M9 9v1M15 9v1",
  reply: "M9 6 4 11l5 5M4 11h10a6 6 0 0 1 6 6v2",
  close: "M5 5l14 14M19 5 5 19",
  play: "M7 4v16l13-8z",
  pause: "M8 5v14M16 5v14",
  next: "M5 5v14l10-7zM19 5v14",
  sound: "M4 9v6h4l5 4V5L8 9zM16.500 9a4.200 4.200 0 0 1 0 6",
  soundOff: "M4 9v6h4l5 4V5L8 9zM17 9.500l4 5M21 9.500l-4 5",
  plus: "M12 4v16M4 12h16",
  link: "M10 14l4-4M8.5 11 5 14.5A3.2 3.2 0 0 0 9.5 19L13 15.5M11 8.5 14.5 5A3.2 3.2 0 0 1 19 9.5L15.5 13",
  chat: "M4 5h16v11h-9l-4 4v-4H4z",
  aside: "M20 4v16M4 12h11M10.5 7l5 5-5 5",
  leave: "M14 4H5v16h9M10 12h11M17 8l4 4-4 4",
} as const;

export type IconName = keyof typeof PATHS;

export default function Icon({ name }: { name: IconName }) {
  return (
    <svg className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="square" strokeLinejoin="miter" aria-hidden="true">
      <path d={PATHS[name]} />
    </svg>
  );
}
