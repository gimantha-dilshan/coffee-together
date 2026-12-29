import { createClient } from "@supabase/supabase-js";
import { activityEnabled, joinRecord } from "@/lib/activity";
import { supabaseUrl } from "@/lib/config";
import { fromHere, no, readSmall, tooMany } from "@/lib/guard";

export async function POST(request: Request) {
  if (!activityEnabled()) return no(404, "Unavailable");
  if (!fromHere(request)) return no(403, "Not from this site");
  if (tooMany(request, "activity", 60)) return no(429, "Too many requests");
  const record = joinRecord(await readSmall(request));
  if (!record) return no(400, "Invalid join");
  const db = createClient(supabaseUrl, process.env.SUPABASE_SECRET_KEY!, { auth: { persistSession: false } });
  const { error } = await db.from("room_joins").upsert(record, { ignoreDuplicates: true });
  if (error) return no(503, "Could not record join");
  return new Response(null, { status: 204 });
}
