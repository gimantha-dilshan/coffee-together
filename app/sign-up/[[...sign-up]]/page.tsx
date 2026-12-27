import type { Metadata } from "next";
import { SignUp } from "@clerk/nextjs";
import Door, { Waiting } from "@/components/auth/Door";

export const metadata: Metadata = { title: "Make an account", description: "Make a Coffee Together account to keep your list of rooms on every device." };

export default function Page() {
  return (
    <Door door="up" words="An account keeps your list of rooms on every device.">
      <SignUp fallbackRedirectUrl="/" signInFallbackRedirectUrl="/" fallback={<Waiting door="up" />} />
    </Door>
  );
}
