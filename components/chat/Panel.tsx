"use client";
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import Icon from "../Icon";

/** A sheet above the composer. It sits in the top layer, so no parent can cut it off. On phones it is a bottom sheet. */
export default function Panel({ label, root, onClose, bare, children }: {
  label: string;
  root: RefObject<HTMLElement | null>;
  onClose: () => void;
  bare?: boolean;
  children: ReactNode;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [opener] = useState(() => document.activeElement as HTMLElement | null);
  const close = useRef(onClose);
  useEffect(() => { close.current = onClose; });

  useLayoutEffect(() => {
    const el = box.current!;
    if (!el.matches(":popover-open")) el.showPopover?.();
    const place = () => {
      const chat = root.current?.getBoundingClientRect();
      const composer = root.current?.querySelector(".c-composer")?.getBoundingClientRect();
      if (!chat || !composer) return;
      el.style.setProperty("--x", `${chat.left}px`);
      el.style.setProperty("--w", `${chat.width}px`);
      el.style.setProperty("--y", `${innerHeight - composer.top}px`);
      el.style.setProperty("--h", `${composer.top - 8}px`);
    };
    place();
    const watch = new ResizeObserver(place);
    watch.observe(root.current!);
    watch.observe(root.current!.querySelector(".c-composer")!);
    addEventListener("resize", place);
    return () => {
      watch.disconnect();
      removeEventListener("resize", place);
    };
  }, [root]);

  useEffect(() => {
    if (!box.current!.contains(document.activeElement)) (box.current!.querySelector<HTMLElement>("[data-first]") ?? box.current!).focus({ preventScroll: true });
    const outside = (e: PointerEvent) => {
      if (!(e.target as Element).closest(".c-panel, [data-tool]")) close.current();
    };
    addEventListener("pointerdown", outside);
    return () => removeEventListener("pointerdown", outside);
  }, []);

  const leave = () => {
    onClose();
    (opener?.isConnected ? opener : root.current?.querySelector<HTMLElement>(".c-field"))?.focus();
  };
  return (
    <div
      ref={box}
      popover="manual"
      role="dialog"
      aria-label={label}
      tabIndex={-1}
      className="c-panel paper"
      onKeyDown={(e) => {
        if (e.key !== "Escape") return;
        e.stopPropagation();
        leave();
      }}
    >
      {!bare && (
        <div className="c-panel-head">
          <h2>{label}</h2>
          <button className="c-icon" aria-label="Close" onClick={leave}><Icon name="close" /></button>
        </div>
      )}
      {children}
    </div>
  );
}
