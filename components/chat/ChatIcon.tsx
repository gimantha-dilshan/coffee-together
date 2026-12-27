const PATHS = {
  sticker: "M4 4h16v9l-7 7H4zM13 20v-7h7M8 9v1M15 9v1",
  doodle: "M4 20l1-4L16 5l3 3L8 19zM13 20h7M14 7l3 3",
  poll: "M5 20V10M12 20V4M19 20v-7",
  bell: "M6 17V11a6 6 0 0 1 12 0v6l2 1H4zM10 21h4M12 3v2",
  bellOff: "M6 17V11c0-1 .3-2 .7-2.900M10 5.300a6 6 0 0 1 8 5.700v3M4 18h12M10 21h4M4 4l16 16",
  more: "M5 12h.01M12 12h.01M19 12h.01",
  pin: "M8 4h8M9 4v7l-3 4h12l-3-4V4M12 15v6",
  edit: "M4 20l1-4L16 5l3 3L8 19z",
  bin: "M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13",
  plus: "M12 5v14M5 12h14",
  down: "M12 5v14M6 13l6 6 6-6",
  undo: "M8 5 4 9l4 4M4 9h10a5 5 0 0 1 0 10H9",
} as const;

export default function ChatIcon({ name }: { name: keyof typeof PATHS }) {
  return (
    <svg className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={name === "more" ? 3 : 1.9} strokeLinecap="square" aria-hidden="true">
      <path d={PATHS[name]} />
    </svg>
  );
}
