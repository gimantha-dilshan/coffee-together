import { clerkMiddleware } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { hasClerk } from "./lib/config";

// Nothing is blocked here: guests can use every page. This only lets
// auth() work inside /api/rooms.
export default hasClerk ? clerkMiddleware() : () => NextResponse.next();

export const config = {
  matcher: ["/((?!_next|api/time|[^?]*\\.(?:css|js|svg|png|ico|woff2|txt)).*)", "/__clerk/:path*"],
};
