import type { Game } from "@/lib/games";

/** One flat drawing per game, in the colours of its own pieces. */
const ART: Record<Game["kind"], React.ReactNode> = {
  match: (
    <>
      <path d="M8 22 42 14l13 54-34 8z" fill="#fbf6ea" />
      <path d="m54 16 34 8-13 54-34-8z" fill="#ffc93c" />
      <path d="M63 54c-9-7-15-12-13-19 2-6 9-7 13-1 6-4 12-1 11 5-1 7-5 10-11 15z" fill="#a3391a" />
    </>
  ),
  sketch: (
    <>
      <path d="M12 14h66v66H12z" fill="#fbf6ea" />
      <path d="M22 64c4-22 14-30 18-22s-6 18 2 18 6-18 14-18" fill="none" stroke="#a3391a" strokeWidth="5" strokeLinecap="round" />
      <path d="m56 42 4-12 24-24 9 9-24 24z" fill="#ffc93c" />
      <path d="m56 42 4-12 9 9z" fill="#4a2617" />
    </>
  ),
  four: (
    <>
      <path d="M8 14h80v68H8z" fill="#c98350" />
      {[[24, 32, 0], [48, 32, 0], [72, 32, 2], [24, 64, 1], [48, 64, 2], [72, 64, 1]].map(([x, y, c]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r="10" fill={["#0c241e", "#ffc93c", "#ff8f70"][c]} />
      ))}
    </>
  ),
  chess: (
    <>
      <path d="M8 60h20v22H8zM48 60h20v22H48z" fill="#c98350" />
      <path d="M28 60h20v22H28zM68 60h20v22H68z" fill="#efe5d0" />
      <circle cx="48" cy="22" r="12" fill="#ffc93c" />
      <path d="M36 34h24v6h-6c0 12 4 18 12 24v8H30v-8c8-6 12-12 12-24h-6z" fill="#ffc93c" />
    </>
  ),
};

export default function GameArt({ kind }: { kind: Game["kind"] }) {
  return <svg className="r-art" viewBox="0 0 96 96" aria-hidden="true">{ART[kind]}</svg>;
}
