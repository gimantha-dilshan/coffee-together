import { auth } from "@clerk/nextjs/server";
import { createClient } from "@supabase/supabase-js";
import { notFound } from "next/navigation";
import { activityEnabled, isOwner } from "@/lib/activity";
import { supabaseUrl } from "@/lib/config";
import styles from "./admin.module.css";

export const metadata = { title: "Room activity", robots: { index: false, follow: false } };

type Room = {
  room_id: string;
  first_seen: string;
  latest: string;
  names: string[];
  sessions: number;
  joins: number;
};

const date = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" });

export default async function Admin({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const page = Number((await searchParams).page ?? 1);
  if (!activityEnabled()) notFound();
  const { userId } = await auth();
  if (!isOwner(userId, process.env.ADMIN_CLERK_USER_ID)) notFound();

  if (!Number.isInteger(page) || page < 1 || page > 2147483647) notFound();
  const db = createClient(supabaseUrl, process.env.SUPABASE_SECRET_KEY!, { auth: { persistSession: false } });
  const { data, error } = await db.rpc("room_activity", { page_number: page });

  return (
    <main className={styles.dashboard}>
      <header><a href="/" className="wordmark">Coffee Together</a><a href={`/admin?page=${page}`}>Refresh</a></header>
      <h1>Room activity</h1>
      {error || !data ? <p role="alert">Could not load activity. Check the Supabase connection and run supabase/activity.sql.</p> : <>
        <dl>
          <div><dt>Rooms</dt><dd>{data.rooms}</dd></div>
          <div><dt>Room sessions</dt><dd>{data.sessions}</dd></div>
          <div><dt>Total joins</dt><dd>{data.joins}</dd></div>
        </dl>
        <p className="quiet">Each room counts from its first recorded join. Rejoining in the same tab adds a join to that room session. One person can have several sessions.</p>
        <h2>Recently joined rooms</h2>
        <p className="quiet">All times in UTC. Names are the nicknames people entered.</p>
        {data.items.length === 0 && <p>{page === 1 ? "No joins recorded yet." : "No rooms on this page."}</p>}
        {data.items.map((room: Room) => (
          <article key={room.room_id}>
            <div>
              <h3>Room {room.room_id.slice(0, 8)}</h3>
              <small>First join {date.format(new Date(room.first_seen))}<br />Last join {date.format(new Date(room.latest))}</small>
            </div>
            <div>
              <strong>{room.sessions} {room.sessions === 1 ? "session" : "sessions"} &middot; {room.joins} {room.joins === 1 ? "join" : "joins"}</strong>
              <ul>{room.names.map(name => <li key={name}><bdi>{name}</bdi></li>)}</ul>
            </div>
          </article>
        ))}
        <nav aria-label="Room pages">
          {page > 1 && <a href={`?page=${page - 1}`}>Newer rooms</a>}
          {page * 20 < data.rooms && <a href={`?page=${page + 1}`}>Older rooms</a>}
        </nav>
      </>}
    </main>
  );
}
