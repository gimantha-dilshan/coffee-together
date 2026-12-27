"use client";
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { isEmoji, TONES, withTone } from "@/lib/emoji";
import type { EmojiEntry } from "@/lib/emoji-data";

const RECENT = "st:emoji", TONE = "st:tone";
const TONE_NAMES = ["Yellow", "Light", "Medium light", "Medium", "Medium dark", "Dark"];

function readStore(key: string): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(key) ?? "[]");
    return Array.isArray(v) ? v.filter((x) => typeof x === "string") : [];
  } catch {
    return [];
  }
}
function keep(key: string, v: string[]) {
  try {
    localStorage.setItem(key, JSON.stringify(v));
  } catch {}
}

/** Fits its parent (about 320px wide). The parent decides where it goes. */
export default function EmojiPicker({ onPick, onClose }: { onPick: (emoji: string) => void; onClose: () => void }) {
  const [data, setData] = useState<typeof import("@/lib/emoji-data") | null>(null);
  const [failed, setFailed] = useState(false);
  const [query, setQuery] = useState("");
  const [recent, setRecent] = useState(() => readStore(RECENT).filter(isEmoji).slice(0, 14));
  const [tone, setTone] = useState(() => readStore(TONE).find((t) => TONES.includes(t)) ?? "");
  const [toning, setToning] = useState(false);
  const [opener] = useState(() => (typeof document === "undefined" ? null : (document.activeElement as HTMLElement | null)));
  const box = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const search = useRef<HTMLInputElement>(null);

  const load = () => {
    setFailed(false);
    import("@/lib/emoji-data").then(setData, () => setFailed(true));
  };
  useEffect(load, []);
  useEffect(() => {
    // No keyboard jumping up on phones.
    if (matchMedia("(pointer: fine)").matches) search.current?.focus({ preventScroll: true });
    else box.current?.focus({ preventScroll: true });
  }, []);

  const found = useMemo(() => data?.findEmoji(query) ?? [], [data, query]);
  const names = useMemo(() => new Map(data?.EMOJI.flatMap((g) => g.list).map((e) => [e.emoji, e.name])), [data]);
  const bare = (e: string) => e.replace(/\p{Emoji_Modifier}/gu, "");
  const nameOf = (e: string) => names.get(e) ?? names.get(bare(e)) ?? names.get(`${bare(e)}\uFE0F`) ?? "emoji";
  // Shown as it was when the picker opened, so nothing moves under the finger.
  const [shownRecent] = useState(recent);

  // One emoji in the grid takes part in Tab; arrows move from there.
  useLayoutEffect(() => {
    const all = list.current?.querySelectorAll<HTMLElement>("[data-e]");
    all?.forEach((b, i) => (b.tabIndex = i ? -1 : 0));
  }, [data, query, tone]);

  const pick = (emoji: string) => {
    const next = [emoji, ...recent.filter((r) => r !== emoji)].slice(0, 14);
    setRecent(next);
    keep(RECENT, next);
    onPick(emoji);
  };
  const go = (to: HTMLElement | undefined) => {
    if (!to) return;
    list.current!.querySelectorAll<HTMLElement>("[data-e][tabindex='0']").forEach((b) => (b.tabIndex = -1));
    to.tabIndex = 0;
    to.focus();
  };
  const move = (e: KeyboardEvent) => {
    const all = [...list.current!.querySelectorAll<HTMLElement>("[data-e]")];
    const at = all.indexOf(document.activeElement as HTMLElement);
    if (at < 0) return;
    const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (step) {
      e.preventDefault();
      return go(all[at + step]);
    }
    if (e.key === "Home" || e.key === "End") {
      e.preventDefault();
      return go(all.at(e.key === "Home" ? 0 : -1));
    }
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    e.preventDefault();
    const here = all[at].getBoundingClientRect();
    const down = e.key === "ArrowDown";
    const others = (down ? all.slice(at + 1) : all.slice(0, at).reverse()).slice(0, 30).map((b) => ({ b, r: b.getBoundingClientRect() }));
    const row = others.find(({ r }) => (down ? r.top > here.top + 4 : r.top < here.top - 4))?.r.top;
    if (row === undefined) return down ? undefined : search.current?.focus();
    const near = others.filter(({ r }) => Math.abs(r.top - row) < 4).sort((a, b) => Math.abs(a.r.left - here.left) - Math.abs(b.r.left - here.left));
    go(near[0].b);
  };
  const close = () => {
    onClose();
    if (opener?.isConnected && opener !== document.body) opener.focus();
  };

  const grid = (items: EmojiEntry[]) => (
    <div className="c-grid">
      {items.map(({ emoji, name }) => {
        const shown = withTone(emoji, tone);
        return <button type="button" key={emoji} data-e tabIndex={-1} aria-label={name} title={name} onClick={() => pick(shown)}>{shown}</button>;
      })}
    </div>
  );

  return (
    <div
      ref={box}
      className="c-picker"
      role="group"
      aria-label="Emoji"
      tabIndex={-1}
      onKeyDown={(e) => {
        if (e.key !== "Escape") return;
        e.stopPropagation();
        if (toning) setToning(false);
        else close();
      }}
    >
      <div className="c-picker-top">
        <input
          ref={search}
          className="c-search"
          value={query}
          placeholder="Search emoji"
          aria-label="Search emoji"
          autoComplete="off"
          maxLength={40}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") {
              e.preventDefault();
              go(list.current?.querySelector<HTMLElement>("[data-e]") ?? undefined);
            }
            if (e.key === "Enter") {
              e.preventDefault();
              if (found[0]) pick(withTone(found[0].emoji, tone));
            }
          }}
        />
        <button type="button" className="c-tone" aria-expanded={toning} aria-label={`Skin tone: ${TONE_NAMES[TONES.indexOf(tone)]}`} onClick={() => setToning(!toning)}>{withTone("✋", tone)}</button>
      </div>
      {toning ? (
        <div className="c-tabs" role="group" aria-label="Skin tone">
          {TONES.map((t, i) => (
            <button type="button" key={t} aria-label={TONE_NAMES[i]} aria-pressed={t === tone} onClick={() => { setTone(t); keep(TONE, [t]); setToning(false); }}>{withTone("✋", t)}</button>
          ))}
        </div>
      ) : !query.trim() && (
        <div className="c-tabs" role="group" aria-label="Jump to">
          {data?.EMOJI.map((g, i) => (
            <button type="button" key={g.name} aria-label={g.name} title={g.name} onClick={() => {
              const el = list.current!, section = el.querySelector<HTMLElement>(`[data-g="${i}"]`)!;
              el.scrollTop += section.getBoundingClientRect().top - el.getBoundingClientRect().top;
            }}>{g.icon}</button>
          ))}
        </div>
      )}
      <div className="c-list" ref={list} onKeyDown={move}>
        {failed && <p className="c-hint" role="alert">The emoji did not load. <button type="button" className="link" onClick={load}>Try again</button></p>}
        {!data && !failed && <p className="c-hint">Loading emoji</p>}
        {data && query.trim() !== "" && (found.length
          ? <section aria-label="Results">{grid(found)}</section>
          : <p className="c-hint" role="status">No emoji found for “{query.trim()}”.</p>)}
        {data && !query.trim() && (
          <>
            {shownRecent.length > 0 && (
              <section aria-label="Used lately">
                <h3>Used lately</h3>
                <div className="c-grid">
                  {shownRecent.map((e) => <button type="button" key={e} data-e tabIndex={-1} aria-label={nameOf(e)} title={nameOf(e)} onClick={() => pick(e)}>{e}</button>)}
                </div>
              </section>
            )}
            {data.EMOJI.map((g, i) => <section key={g.name} data-g={i} aria-label={g.name}><h3>{g.name}</h3>{grid(g.list)}</section>)}
          </>
        )}
      </div>
    </div>
  );
}
