import type { CSSProperties } from "react";
import Link from "next/link";
import Logo from "@/components/Logo";

// This file belongs to every page, so its few styles stay inline and
// do not load the room's stylesheet everywhere.
const page: CSSProperties = {
  minHeight: "100dvh", display: "grid", gridTemplateRows: "auto 1fr", padding: "1.25rem clamp(1rem, 4vw, 3rem) 6rem",
  background: "linear-gradient(var(--table-edge), var(--table-edge)) bottom / 100% 1rem no-repeat, linear-gradient(var(--table), var(--table)) bottom / 100% 16rem no-repeat, var(--wall)",
};
const note: CSSProperties = {
  alignSelf: "end", justifySelf: "center", display: "grid", gap: "1rem", justifyItems: "start",
  width: "min(100%, 28rem)", padding: "2rem", boxShadow: ".4rem .45rem 0 var(--table-edge)",
};

export default function NotFound() {
  return (
    <main style={page}>
      <Link href="/" style={{ justifySelf: "start", textDecoration: "none" }}><Logo /></Link>
      <div className="paper" style={note}>
        <h1 style={{ fontSize: "2rem" }}>No room at this link</h1>
        <p>Check the link with the person who sent it, or start your own room.</p>
        <Link className="btn" href="/">Go to the start page</Link>
      </div>
    </main>
  );
}
