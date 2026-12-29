import { clerkMiddleware } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { hasClerk } from "./lib/config";

// Routes check auth() themselves for saved rooms and the owner dashboard.
export default hasClerk ? clerkMiddleware() : () => NextResponse.next();

export const config = {
  matcher: ["/((?!_next|api/time|[^?]*\\.(?:css|js|svg|png|ico|woff2|txt)).*)", "/__clerk/:path*"],
};
