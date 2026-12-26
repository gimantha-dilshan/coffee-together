import Link from "next/link";

export default function NotFound() {
  return (
    <main className="join">
      <h1>No room at this link</h1>
      <p>Check the link with the person who sent it, or start your own room.</p>
      <Link className="btn" href="/">Go to the start page</Link>
    </main>
  );
}
