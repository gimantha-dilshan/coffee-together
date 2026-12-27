"use client";
import { Show, UserButton, useUser } from "@clerk/nextjs";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { hasClerk } from "@/lib/config";

export function Account() {
  // From a room, come back to that room. It is always a path on this site.
  const path = usePathname();
  const back = path.startsWith("/room/") ? `?redirect_url=${encodeURIComponent(path)}` : "";
  if (!hasClerk) return null;
  return (
    <>
      <Show when="signed-out">
        <Link href={`/sign-in${back}`} className="link">Sign in</Link>
      </Show>
      <Show when="signed-in"><UserButton /></Show>
    </>
  );
}

function Filler({ onName }: { onName: (name: string) => void }) {
  const { user } = useUser();
  const name = user?.firstName || user?.username || "";
  useEffect(() => {
    if (name) onName(name);
  }, [name, onName]);
  return null;
}
/** Fills in the name field for signed-in people. */
export const AccountName = (props: { onName: (name: string) => void }) => (hasClerk ? <Filler {...props} /> : null);
