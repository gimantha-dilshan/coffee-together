/* Everything here is drawn at about 15 units to a centimetre. The table's back edge is y = 330. */

/** A mug from the side, its foot at 0,0. 8 cm wide, 9.5 cm high. */
function Mug({ x, y, fill, shade, inside, handle }: { x: number; y: number; fill: string; shade: string; inside: string; handle: 1 | -1 }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${handle} 1)`}>
      <path d="M56-112h16a30 30 0 0 1 0 74H50" fill="none" stroke={fill} strokeWidth="17" />
      <path d="M-60-140V-26C-60-6-36 6 0 6s60-12 60-32v-114z" fill={fill} />
      <ellipse cy="-140" rx="60" ry="13" fill={shade} />
      <ellipse cy="-138" rx="51" ry="9" fill={inside} />
    </g>
  );
}

/** The back of a wooden café chair. It stands behind the table, so it stops at the table's back edge. */
function Chair({ x }: { x: number }) {
  return (
    <g transform={`translate(${x} 0)`} fill="#a5633b">
      <path d="M-162 60h26l10 270h-25zM162 60h-26l-10 270h25z" />
      <path d="M-172 34C-90 4 90 4 172 34l-5 66C88 74-88 74-167 100z" />
      <path d="M-150 160c80-20 220-20 300 0l-3 34c-80-18-214-18-294 0zM-145 246c80-18 210-18 290 0l-3 34c-80-16-204-16-284 0z" fill="#8a4d2a" />
    </g>
  );
}

const shadow = "#a96a3b";

/** Your mug is already there and the seat is kept. */
function Kept() {
  return (
    <>
      <Chair x={330} />
      <path d="M250 408h110l74 26H262z" fill={shadow} />
      <Mug x={300} y={410} fill="#ffc93c" shade="#e0a91f" inside="#4a2617" handle={-1} />
      <path d="M300 246c-20-24 20-38 0-64s16-40 2-62" fill="none" stroke="#edf5ee" strokeWidth="9" strokeLinecap="round" />
      {/* A folded card with a heart: this seat is taken, by you. */}
      <path d="M400 420h118l40 18H424z" fill={shadow} />
      <path d="M418 334h92l16 90H400z" fill="#fbf6ea" />
      <path d="M418 334h92l3 14H415z" fill="#efe5d0" />
      <path d="M463 402c-17-13-27-21-27-33a14 14 0 0 1 27-6 14 14 0 0 1 27 6c0 12-10 20-27 33z" fill="#a3391a" />
    </>
  );
}

/** An empty place, a clean cup, and the pot next to it. */
function Fresh() {
  return (
    <>
      <Chair x={330} />
      <path d="M96 404h150l90 30H120z" fill={shadow} />
      <g transform="translate(170 412)">
        <path d="M-70-206c-56-4-74 30-70 70s28 62 62 62" fill="none" stroke="#8cc8ff" strokeWidth="17" />
        <path d="M64-120c40 0 34-60 62-86l14 8c-20 34-18 124-70 128z" fill="#8cc8ff" />
        <path d="M-58-234h116l26 214C84-2 50 6 0 6s-84-8-84-26z" fill="#8cc8ff" />
        <path d="M-60-234c0-26 26-38 60-38s60 12 60 38c0 6-120 6-120 0z" fill="#6aaae6" />
        <circle cy="-282" r="13" fill="#4a2617" />
      </g>
      <path d="M352 418h136l70 24H384z" fill={shadow} />
      <ellipse cx="420" cy="420" rx="98" ry="17" fill="#efe5d0" />
      <ellipse cx="420" cy="415" rx="98" ry="17" fill="#fbf6ea" />
      <Mug x={420} y={408} fill="#ff8f70" shade="#dd6c4d" inside="#8f3b22" handle={1} />
    </>
  );
}

export default function Scene({ door }: { door: "in" | "up" }) {
  return (
    <>
      <div className="a-table" aria-hidden="true" />
      <svg className="a-scene" viewBox="0 0 640 460" aria-hidden="true">{door === "in" ? <Kept /> : <Fresh />}</svg>
    </>
  );
}
