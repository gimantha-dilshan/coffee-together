"use client";
import { Show, SignInButton, UserButton, useUser } from "@clerk/nextjs";
import { useEffect } from "react";
import { hasClerk } from "@/lib/config";

export function Account() {
  if (!hasClerk) return null;
  return (
    <>
      <Show when="signed-out">
        <SignInButton mode="modal"><button className="link">Sign in</button></SignInButton>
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
