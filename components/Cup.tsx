import type { CSSProperties, ReactNode } from "react";

/** A person: a cup seen from above. Put a video or a letter inside. */
export default function Cup({ hue, size, handle = "right", speaking, children, className = "" }: {
  hue: number;
  size?: string;
  handle?: "left" | "right";
  speaking?: boolean;
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={`cup hue-${hue % 6} ${className}`}
      data-handle={handle}
      data-speaking={speaking || undefined}
      style={size ? ({ "--cup": size } as CSSProperties) : undefined}
    >
      <span className="cup-in">{children}</span>
    </span>
  );
}
