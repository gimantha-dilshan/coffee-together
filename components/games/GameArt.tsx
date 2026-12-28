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
  know: (
    <>
      <path d="M10 12h58v44H40L24 72V56H10z" fill="#fbf6ea" />
      <path d="M30 28c1-9 17-9 17 1 0 6-8 6-8 12M39 47v1" fill="none" stroke="#a3391a" strokeWidth="6" strokeLinecap="round" />
      <path d="M82 58h4a8 8 0 0 1 0 16h-4" fill="none" stroke="#ffc93c" strokeWidth="5" />
      <path d="M52 50h32v22a12 12 0 0 1-12 12h-8a12 12 0 0 1-12-12z" fill="#ffc93c" />
      <path d="M61 62v2M75 62v2M63 71c3 4 7 4 10 0" fill="none" stroke="#4a2617" strokeWidth="3.5" strokeLinecap="round" />
    </>
  ),
  dare: (
    <>
      <path d="m10 24 36-8 12 56-36 8z" fill="#fbf6ea" />
      <path d="M36 57c-10-6-15-11-14-17 2-6 9-7 12-2 4-5 11-3 11 3 0 6-4 10-9 16z" fill="#a3391a" />
      <path d="m50 18 36 8-12 56-36-8z" fill="#ff8f70" />
      <path d="M67 34 54 54h9l-4 14 14-20h-9z" fill="#4a2617" />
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
  words: (
    <>
      <path d="M10 10h62v76H10z" fill="#fbf6ea" />
      <path d="M18 18h28v28H18z" fill="#ffc93c" />
      <path d="m24 41 8-19 8 19M27 35h10" fill="none" stroke="#4a2617" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M20 58h22M20 72h32" fill="none" stroke="#4a2617" strokeWidth="4.5" strokeLinecap="round" />
      <path d="M70 60c1 10 0 18-4 28" fill="none" stroke="#5f9a4a" strokeWidth="5" strokeLinecap="round" />
      {[0, 72, 144, 216, 288].map((a) => <circle key={a} cx="70" cy="33" r="9" fill="#ff8f70" transform={`rotate(${a} 70 45)`} />)}
      <circle cx="70" cy="45" r="7" fill="#a3391a" />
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
  memory: (
    <>
      <path d="M6 12h38v38H6zM52 46h38v38H52z" fill="#fbf6ea" />
      <path d="M52 6h38v34H52zM6 56h38v34H6z" fill="#c98350" />
      <path d="M25 43C15 35 11 31 11 25c0-8 11-10 14-2 3-8 14-6 14 2 0 6-4 10-14 18zM71 77c-10-8-14-12-14-18 0-8 11-10 14-2 3-8 14-6 14 2 0 6-4 10-14 18z" fill="#a3391a" />
    </>
  ),
  dots: (
    <>
      <path d="M8 8h80v80H8z" fill="#fbf6ea" />
      <path d="M20 20h28v28H20z" fill="#ffc93c" />
      <path d="M48 48h28v28H48z" fill="#ff8f70" />
      <path d="M20 20h28v56h28V48H20z" fill="none" stroke="#4a2617" strokeWidth="4" />
      {[20, 48, 76].flatMap((x) => [20, 48, 76].map((y) => <circle key={`${x}-${y}`} cx={x} cy={y} r="6" fill="#4a2617" />))}
    </>
  ),
  tic: (
    <>
      <path d="M8 8h80v80H8z" fill="#c98350" />
      {[12, 37, 62].flatMap((x) => [12, 37, 62].map((y) => <path key={`${x}-${y}`} d={`M${x} ${y}h22v22h-22z`} fill="#4a2617" />))}
      <path d="m17 17 12 12M29 17 17 29M42 42l12 12M54 42 42 54M67 67l12 12M79 67 67 79" stroke="#ffc93c" strokeWidth="4.5" />
      <g fill="none" stroke="#ff8f70" strokeWidth="4.5"><circle cx="73" cy="23" r="6.5" /><circle cx="23" cy="48" r="6.5" /></g>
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
