"use client";
import Link from "next/link";
import Logo from "@/components/Logo";

export default function RoomError() {
  return (
    <main className="r-door">
      <Link href="/" className="r-home"><Logo /></Link>
      <div className="r-lost paper" style={{ alignSelf: "end", justifySelf: "center" }}>
        <h1>The room hit a problem</h1>
        <p>Reload to rejoin. The others keep watching.</p>
        <button className="btn" onClick={() => location.reload()}>Reload the room</button>
      </div>
    </main>
  );
}
