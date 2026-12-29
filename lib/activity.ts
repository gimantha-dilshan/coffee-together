import { createHash } from "node:crypto";
import { isRoomCode } from "./code.ts";
import { cleanLabel } from "./guard.ts";
import { hasClerk, hasSupabase } from "./config.ts";

export function activityEnabled() {
  return Boolean(hasClerk && hasSupabase && process.env.CLERK_SECRET_KEY &&
    process.env.SUPABASE_SECRET_KEY && process.env.ADMIN_CLERK_USER_ID?.startsWith("user_"));
}

export function isOwner(userId: string | null, owner: string | undefined) {
  return !!userId && userId === owner;
}

const digest = (value: string) => createHash("sha256").update(value).digest("hex");

export function joinRecord(body: unknown) {
  if (!body || typeof body !== "object") return null;
  const { code, uid, peerId, name } = body as Record<string, unknown>;
  const label = cleanLabel(name, 24).trim();
  if (!label || typeof code !== "string" || !isRoomCode(code) ||
      typeof uid !== "string" || !/^[a-z2-9]{10}$/.test(uid) ||
      typeof peerId !== "string" || !/^[a-z2-9]{12}$/.test(peerId)) return null;
  return {
    room_id: digest(code),
    session_id: digest(code + uid),
    join_id: digest(code + uid + peerId),
    display_name: label,
  };
}
