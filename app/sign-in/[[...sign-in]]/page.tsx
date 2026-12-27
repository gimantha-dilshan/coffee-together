import type { Metadata } from "next";
import { SignIn } from "@clerk/nextjs";
import Door, { Waiting } from "@/components/auth/Door";

export const metadata: Metadata = { title: "Sign in", description: "Sign in to Coffee Together to see your list of rooms on every device." };

export default function Page() {
  return (
    <Door door="in" words="Sign in to see your list of rooms on every device.">
      <SignIn fallbackRedirectUrl="/" signUpFallbackRedirectUrl="/" fallback={<Waiting door="in" />} />
    </Door>
  );
}
