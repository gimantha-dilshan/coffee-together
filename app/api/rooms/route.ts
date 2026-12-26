import { auth } from "@clerk/nextjs/server";
import { createClient } from "@supabase/supabase-js";
import { hasClerk, supabaseUrl } from "@/lib/config";
import { isRoomCode } from "@/lib/code";

async function open() {
  const secret = process.env.SUPABASE_SECRET_KEY;
  if (!hasClerk || !supabaseUrl || !secret) return null;
  const { userId } = await auth();
  if (!userId) return null;
  const db = createClient(supabaseUrl, secret, { auth: { persistSession: false } });
  return { userId, rooms: db.from("saved_rooms") };
}

const fail = (error: unknown) => {
  console.error("saved_rooms:", error);
  return Response.json({ error: "Could not reach saved rooms" }, { status: 500 });
};

export async function GET() {
  const db = await open();
  if (!db) return Response.json({ rooms: [] });
  const { data, error } = await db.rooms
    .select("code,label,visited_at")
    .eq("user_id", db.userId)
    .order("visited_at", { ascending: false })
    .limit(20);
  if (error) return fail(error);
  return Response.json({ rooms: data.map((r) => ({ code: r.code, label: r.label, at: Date.parse(r.visited_at) })) });
}

export async function POST(request: Request) {
  const db = await open();
  if (!db) return new Response(null, { status: 204 });
  const body = await request.json().catch(() => null);
  if (!isRoomCode(String(body?.code))) return Response.json({ error: "Bad room code" }, { status: 400 });
  const { error } = await db.rooms.upsert({
    user_id: db.userId,
    code: body.code,
    label: String(body.label ?? "").slice(0, 120),
    visited_at: new Date().toISOString(),
  });
  return error ? fail(error) : new Response(null, { status: 204 });
}

export async function DELETE(request: Request) {
  const db = await open();
  if (!db) return new Response(null, { status: 204 });
  const code = new URL(request.url).searchParams.get("code") ?? "";
  const { error } = await db.rooms.delete().eq("user_id", db.userId).eq("code", code);
  return error ? fail(error) : new Response(null, { status: 204 });
}
