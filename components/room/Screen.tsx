import type { ReactNode } from "react";

/** The pull-down screen on the wall while nothing plays on it. */
export default function Screen({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="empty paper">
      <h2>{title}</h2>
      {children}
    </div>
  );
}
