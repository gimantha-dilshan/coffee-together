import type { Room } from "@/lib/room";
import Icon from "../Icon";

/** What plays next. Shown on the pad and beside the record player. */
export default function Queue({ room }: { room: Room }) {
  const { queue } = room.tv;
  const drop = (key: string) => queue.filter((q) => q.key !== key);
  if (!queue.length) return <p className="quiet">Nothing lined up. The next {room.thing} you add waits here.</p>;
  return (
    <ol>
      {queue.map((q) => (
        <li key={q.key}>
          <button className="next-play" onClick={() => room.playNow(q.id, q.title, drop(q.key), q.by)}>
            <img src={`https://i.ytimg.com/vi/${q.id}/mqdefault.jpg`} alt="" width={96} height={54} />
            <span>{q.title}<small>Added by {q.by}</small></span>
          </button>
          <button className="icon-btn" aria-label={`Remove ${q.title}`} onClick={() => room.setTv({ queue: drop(q.key) })}><Icon name="close" /></button>
        </li>
      ))}
    </ol>
  );
}
