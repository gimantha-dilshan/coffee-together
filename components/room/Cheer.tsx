"use client";
import { useEffect, useRef, useState } from "react";
import { REACTIONS, type Room } from "@/lib/room";
import EmojiPicker from "../EmojiPicker";
import Icon from "../Icon";

export default function Cheer({ room }: { room: Room }) {
  const [open, setOpen] = useState<"" | "quick" | "all">("");
  const button = useRef<HTMLButtonElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const close = () => {
    setOpen("");
    button.current?.focus();
  };

  useEffect(() => {
    if (!open) return;
    const outside = (e: PointerEvent) => {
      if (!box.current?.contains(e.target as Node)) setOpen("");
    };
    addEventListener("pointerdown", outside);
    return () => removeEventListener("pointerdown", outside);
  }, [open]);

  return (
    <div className="cheer" ref={box} onKeyDown={(e) => { if (open && e.key === "Escape") close(); }}>
      <button ref={button} className="dock-btn" data-on={open || undefined} aria-expanded={!!open} onClick={() => setOpen(open ? "" : "quick")}>
        <i><Icon name="smile" /></i><span>React</span>
      </button>
      {open === "quick" && (
        <div className="cheer-pick paper" role="group" aria-label="Quick reactions">
          {REACTIONS.map((e) => <button key={e} aria-label={`Send ${e}`} onClick={() => room.cheer(e)}>{e}</button>)}
          <button aria-label="More emoji" onClick={() => setOpen("all")}><Icon name="plus" /></button>
        </div>
      )}
      {open === "all" && <div className="r-more paper"><EmojiPicker onPick={(e) => room.cheer(e)} onClose={close} /></div>}
    </div>
  );
}
