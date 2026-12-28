"use client";
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import type { Room } from "@/lib/room";
import { THEMES, type Theme } from "@/lib/themes";

const NAMES: Record<Theme, string> = { cafe: "Cafe", rain: "Rain", night: "Night", beach: "Beach", birthday: "Birthday", date: "Date night" };

const VIEWS: Record<Theme, { wall: string; table: string; art: ReactNode }> = {
  cafe: { wall: "#12332b", table: "#c98350", art: <path fill="#1b443a" d="M12 8h56v26H12z" /> },
  rain: {
    wall: "#587382", table: "#a8937e",
    art: <><path fill="#3c5463" d="M0 40V30l12-9 12 9v10zM30 40V27l14-10 14 10v13zM62 40V31l10-8 8 7v10z" /><path stroke="#dbe8ed" strokeWidth="2" d="m12 6-2 9M28 10l-2 9M44 4l-2 9M62 8l-2 9M74 5l-2 8M20 24l-2 8M59 23l-2 8" /></>,
  },
  night: {
    wall: "#0b1530", table: "#5e4234",
    art: <><path fill="#f6e7b4" d="M22 5a9 9 0 1 0 6 13A8 8 0 0 1 22 5zM46 8h2v2h-2zM66 6h2v2h-2zM56 15h2v2h-2z" /><path fill="#2a3d72" d="M0 40V30h14v-6h14v10h10V22h14v8h12v-9h16v19z" /><path fill="#ffc93c" d="M18 28h3v3h-3zM42 26h3v3h-3zM68 25h3v3h-3zM5 34h3v3H5zM55 34h3v3h-3z" /></>,
  },
  beach: {
    wall: "#a5d9d8", table: "#dcbc84",
    art: <><circle cx="18" cy="13" r="8" fill="#ffc93c" /><path fill="#1f8496" d="M0 26h80v14H0z" /><path fill="#fbf6ea" d="M54 9v17H42zM0 37q5-4 10 0t10 0 10 0 10 0 10 0 10 0 10 0 10 0v4H0z" /><path fill="#ff8f70" d="M56 13v13h10z" /></>,
  },
  birthday: {
    wall: "#652735", table: "#eebf97",
    art: <><path fill="#ffc93c" d="M4 3h12l-6 11zM52 5h12l-6 11z" /><path fill="#ff8f70" d="M20 5h12l-6 11z" /><path fill="#fbf6ea" d="M36 6h12l-6 11zM68 3h12l-6 11zM28 30h24v11H28z" /><path fill="#8cc8d8" d="M34 23h2v7h-2zM44 23h2v7h-2z" /><path fill="#ff8f70" d="M28 30h24v4H28z" /></>,
  },
  date: {
    wall: "#53304f", table: "#f0dccb",
    art: <><path fill="#a84d5a" d="M0 18h80v22H0z" /><path fill="#ee9a68" d="M0 27h80v13H0z" /><path fill="#3a2140" d="M0 40v-5q14-8 28-2t24-1 28 0v8z" /><path fill="none" stroke="#2b172e" strokeWidth="1.500" d="M0 3q20 11 40 0 20 11 40 0" /><path fill="#ffd97a" d="M7 7h5v6H7zM18 9h5v6h-5zM29 7h5v6h-5zM47 7h5v6h-5zM58 9h5v6h-5zM69 7h5v6h-5z" /></>,
  },
};

/** The same small table with two cups in every one, so only the room differs. */
const Small = ({ theme }: { theme: Theme }) => (
  <svg viewBox="0 0 80 56" aria-hidden="true">
    <path fill={VIEWS[theme].wall} d="M0 0h80v41H0z" />
    {VIEWS[theme].art}
    <path fill={VIEWS[theme].table} d="M0 40h80v16H0z" />
    <circle cx="16" cy="44" r="6" fill="#4a2617" stroke="#ffc93c" strokeWidth="3" />
    <circle cx="64" cy="44" r="6" fill="#4a2617" stroke="#ff8f70" strokeWidth="3" />
  </svg>
);

export default function ThemePick({ room }: { room: Room }) {
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const pop = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const outside = (e: PointerEvent) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false);
    };
    // A click into the video never reaches this page, but it takes the focus away.
    const away = () => setOpen(false);
    addEventListener("pointerdown", outside);
    addEventListener("blur", away);
    return () => {
      removeEventListener("pointerdown", outside);
      removeEventListener("blur", away);
    };
  }, [open]);

  // The pad lies over the table, so the box goes to the top layer and is placed by hand.
  useLayoutEffect(() => {
    const el = pop.current;
    if (!open || !el) return;
    el.showPopover?.();
    const place = () => {
      const menu = button.current!.closest("nav")!.getBoundingClientRect();
      const wide = document.documentElement.clientWidth;
      el.style.right = `${Math.max(8, Math.min(wide - menu.right, wide - el.offsetWidth - 8))}px`;
      el.style.bottom = `${innerHeight - menu.top + 10}px`;
      el.style.maxHeight = `${menu.top - 18}px`;
    };
    place();
    addEventListener("resize", place);
    return () => removeEventListener("resize", place);
  }, [open]);

  return (
    <div className="look" ref={box} onKeyDown={(e) => {
      if (!open || e.key !== "Escape") return;
      setOpen(false);
      button.current?.focus();
    }}>
      <button ref={button} aria-label="Room theme" title="Room theme" aria-expanded={open} onClick={() => setOpen(!open)}><Small theme={room.theme} /></button>
      {open && (
        <div className="look-box paper" ref={pop} popover="manual" role="group" aria-labelledby="look-title">
          <h2 id="look-title">Room theme</h2>
          <p className="quiet">It changes the room for everyone.</p>
          <div>
            {THEMES.map((t) => <button key={t} aria-pressed={room.theme === t} onClick={() => room.set("theme", t)}><Small theme={t} />{NAMES[t]}</button>)}
          </div>
        </div>
      )}
    </div>
  );
}
