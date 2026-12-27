"use client";
import { useLayoutEffect, useState, type ReactNode, type RefObject } from "react";
import { MAX_TEXT } from "@/lib/room";
import Icon from "../Icon";
import ChatIcon from "./ChatIcon";

export type Tool = "emoji" | "sticker" | "doodle" | "poll";
const TOOLS: { tool: Tool; label: string; icon: ReactNode }[] = [
  { tool: "emoji", label: "Emoji", icon: <Icon name="smile" /> },
  { tool: "sticker", label: "Stickers", icon: <ChatIcon name="sticker" /> },
  { tool: "doodle", label: "Draw a note", icon: <ChatIcon name="doodle" /> },
  { tool: "poll", label: "Ask a poll", icon: <ChatIcon name="poll" /> },
];

/** The empty slip at the bottom, ready to write on. */
export default function Composer({ field, text, setText, bar, editing, onSend, onCancel, onLast, tool, setTool, sound, setSound }: {
  field: RefObject<HTMLTextAreaElement | null>;
  text: string;
  setText: (t: string) => void;
  bar: { say: string; cancel: string } | null;
  editing: boolean;
  onSend: () => void;
  onCancel: () => void;
  onLast: () => void;
  tool: Tool | null;
  setTool: (t: Tool | null) => void;
  sound: boolean;
  setSound: (on: boolean) => void;
}) {
  const [all, setAll] = useState(false);
  // Browsers without `field-sizing` need help to grow the field.
  useLayoutEffect(() => {
    const el = field.current;
    if (!el || CSS.supports("field-sizing", "content")) return;
    el.style.height = "auto";
    if (el.scrollHeight) el.style.height = `${el.scrollHeight}px`;
  }, [text, field]);

  return (
    <form className="c-composer" data-all={all || undefined} onSubmit={(e) => { e.preventDefault(); onSend(); }}>
      {bar && (
        <p className="c-bar">
          <span>{bar.say}</span>
          <button type="button" className="c-icon" aria-label={bar.cancel} onClick={onCancel}><Icon name="close" /></button>
        </p>
      )}
      <textarea
        ref={field}
        className="c-field"
        rows={1}
        value={text}
        maxLength={MAX_TEXT}
        placeholder="Write a note"
        aria-label="Message"
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.nativeEvent.isComposing) return;
          if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            onSend();
          } else if (e.key === "Escape" && bar) {
            e.stopPropagation();
            onCancel();
          } else if (e.key === "ArrowUp" && !text) {
            e.preventDefault();
            onLast();
          }
        }}
      />
      <div className="c-row">
        {TOOLS.map((t) => (
          <button key={t.tool} type="button" className="c-icon" data-tool aria-label={t.label} title={t.label} aria-expanded={tool === t.tool} disabled={editing && t.tool !== "emoji"} onClick={() => setTool(tool === t.tool ? null : t.tool)}>{t.icon}</button>
        ))}
        <button type="button" className="c-icon c-less" aria-label="More to add" title="More to add" aria-expanded={all} onClick={() => setAll(!all)}><ChatIcon name="plus" /></button>
        <button type="button" className="c-icon c-bell" aria-label="Sound for new notes" title={sound ? "Sound for new notes is on" : "Sound for new notes is off"} aria-pressed={sound} onClick={() => setSound(!sound)}><ChatIcon name={sound ? "bell" : "bellOff"} /></button>
        <button className="btn">{editing ? "Save" : "Send"}</button>
      </div>
    </form>
  );
}
