"use client";

export default function RoomError() {
  return (
    <main className="join">
      <h1>The room hit a problem</h1>
      <p>Reload to rejoin. The others keep watching.</p>
      <button className="btn" onClick={() => location.reload()}>Reload the room</button>
    </main>
  );
}
