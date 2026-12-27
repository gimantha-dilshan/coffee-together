"use client";
import { MAX_OPTION, MAX_QUESTION, type Poll } from "@/lib/chat";
import type { Room } from "@/lib/room";

export function PollView({ room, id, poll }: { room: Room; id: string; poll: Poll }) {
  const votes = Object.entries(poll.votes).filter(([, v]) => v.pick >= 0);
  const mine = poll.votes[room.me.uid]?.pick;
  return (
    <div className="c-poll" role="group" aria-label={`Poll: ${poll.q}`}>
      <p className="c-poll-q">{poll.q}</p>
      {poll.options.map((option, i) => {
        const who = votes.filter(([, v]) => v.pick === i).map(([uid]) => (uid === room.me.uid ? "You" : room.nameOf(uid)));
        return (
          <button
            key={i}
            aria-pressed={mine === i}
            aria-label={`${option}, ${who.length} ${who.length === 1 ? "vote" : "votes"}${who.length ? `: ${who.join(", ")}` : ""}`}
            onClick={() => room.vote(id, i)}
          >
            <i style={{ width: `${votes.length ? (who.length / votes.length) * 100 : 0}%` }} />
            <span>{option}{who.length > 0 && <small>{who.join(", ")}</small>}</span>
            <b>{who.length}</b>
          </button>
        );
      })}
      <p className="c-hint">{mine !== undefined && mine >= 0 ? "Pick another answer to change your vote." : "Pick an answer to vote."}</p>
    </div>
  );
}

export type PollDraft = { q: string; options: string[] };
export const EMPTY_POLL: PollDraft = { q: "", options: ["", ""] };

export function PollForm({ draft, setDraft, onSend }: { draft: PollDraft; setDraft: (d: PollDraft) => void; onSend: () => void }) {
  const { q, options } = draft;
  const ready = q.trim() && options.filter((o) => o.trim()).length > 1;
  return (
    <form className="c-poll-form" onSubmit={(e) => { e.preventDefault(); if (ready) onSend(); }}>
      <label className="field">Question
        <input value={q} maxLength={MAX_QUESTION} data-first onChange={(e) => setDraft({ ...draft, q: e.target.value })} />
      </label>
      {options.map((o, i) => (
        <input key={i} value={o} maxLength={MAX_OPTION} aria-label={`Answer ${i + 1}`} placeholder={`Answer ${i + 1}`} onChange={(e) => setDraft({ ...draft, options: options.map((x, j) => (j === i ? e.target.value : x)) })} />
      ))}
      <div className="c-poll-foot">
        {options.length < 4 ? <button type="button" className="link" onClick={() => setDraft({ ...draft, options: [...options, ""] })}>Add an answer</button> : <span className="c-hint">Four answers at most</span>}
        <button className="btn" disabled={!ready}>Send poll</button>
      </div>
    </form>
  );
}
