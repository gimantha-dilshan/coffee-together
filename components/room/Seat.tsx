"use client";
import { useEffect, useRef, useState } from "react";
import Icon from "../Icon";

/** The free seat. It is large while you are alone and small after that. */
export default function Seat({ alone, code, onBlocked }: { alone: boolean; code: string; onBlocked: (url: string) => void }) {
  const [copied, setCopied] = useState(false);
  const [phone, setPhone] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => {
    setPhone(!!navigator.share && matchMedia("(pointer: coarse)").matches);
    return () => clearTimeout(timer.current);
  }, []);

  const invite = async () => {
    const url = `${location.origin}/room/${code}`;
    if (phone) {
      try {
        return await navigator.share({ title: "Coffee Together", text: "Join me at the table", url });
      } catch (error) {
        // Closing the share sheet is a choice. Anything else falls back to copy.
        if ((error as Error)?.name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopied(false), 2000);
    } catch {
      onBlocked(url);
    }
  };
  const label = copied ? "Link copied" : phone ? "Share room link" : "Copy room link";

  if (!alone) {
    return (
      <button className="r-invite" onClick={invite}>
        <i><Icon name="link" /></i>
        <span aria-live="polite">{label}</span>
      </button>
    );
  }
  return (
    <div className="r-seat">
      <i className="r-place" aria-hidden="true" />
      <div>
        <p>This seat is free.</p>
        <button className="btn" onClick={invite}><Icon name="link" /><span aria-live="polite">{label}</span></button>
      </div>
    </div>
  );
}
