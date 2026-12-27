import Link from "next/link";
import type { ReactNode } from "react";
import { hasClerk } from "@/lib/config";
import Logo from "../Logo";
import Scene from "./Scene";
import "../../app/auth.css";

/** The sign-in and sign-up screens: a sheet of paper standing on the café table. */
export default function Door({ door, words, children }: { door: "in" | "up"; words: string; children: ReactNode }) {
  return (
    <main className="a-door" data-door={door}>
      <Scene door={door} />
      <Link href="/" className="a-home"><Logo /></Link>
      <div className="a-sheet">
        <div className="a-paper paper">
          {hasClerk ? children : (
            <div className="a-off">
              <h1>{door === "in" ? "Sign in" : "Sign up"} is not ready</h1>
              <p>Accounts are not set up on this site yet. You can still use a room.</p>
              <Link href="/" className="btn">Go to the start page</Link>
            </div>
          )}
        </div>
      </div>
      <div className="a-words">
        <p>{words}</p>
        <p className="a-free">You do not need an account to use a room. <Link href="/" className="a-skip">Go on without an account</Link></p>
      </div>
    </main>
  );
}

/** Holds the place of Clerk's form while it loads, so nothing jumps. */
export function Waiting({ door }: { door: "in" | "up" }) {
  return (
    <div className="a-wait" role="status">
      <h1>{door === "in" ? "Sign in" : "Make an account"}</h1>
      <p>Getting the form…</p>
      <i /><i />{door === "up" && <i />}<i />
    </div>
  );
}
