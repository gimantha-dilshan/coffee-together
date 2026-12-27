import type { ReactNode } from "react";
import { stickerName, type StickerId } from "@/lib/stickers";

const YELLOW = "#ffc93c", CORAL = "#ff8f70", DARK = "#4a2617", RED = "#c2371f", WATER = "#4f9cc4", CREAM = "#fff8e8", GREEN = "#2f7a5f";

/** Eyes and mouths, drawn around 0,0 in the middle of a mug. */
const FACE = {
  calm: <path d="M-17-3q5 6 10 0M7-3q5 6 10 0M-5 9q5 5 10 0" />,
  happy: <><path d="M-12-7v3M12-7v3" strokeWidth="6" /><path d="M-9 7h18q-1 11-9 11t-9-11z" fill={DARK} /></>,
  laugh: <><path d="M-19-9l9 5-9 5M19-9l-9 5 9 5" /><path d="M-12 7h24q-1 16-12 16T-12 7z" fill={DARK} /></>,
  sad: <><path d="M-18-4q5-5 10 0M8-4q5-5 10 0M-8 16q8-11 16 0" /></>,
  cross: <><path d="M-20-11l11 6M20-11l-11 6M-9 14h18" /><path d="M-12-1v2M12-1v2" strokeWidth="6" /></>,
  sleep: <><path d="M-19-2h11M8-2h11" /><ellipse cy="11" rx="4" ry="5" fill={DARK} /></>,
};
const HEART = "M0 14C-9 7-15 2-15-5A8 8 0 0 1 0-9 8 8 0 0 1 15-5C15 2 9 7 0 14z";
const Heart = ({ x, y, s = 1, turn = 0, fill = RED }: { x: number; y: number; s?: number; turn?: number; fill?: string }) => (
  <path d={HEART} fill={fill} transform={`translate(${x} ${y}) rotate(${turn}) scale(${s})`} />
);

/** One mug from the front. x, y is the middle of the body, 72 wide and 76 high. */
function Mug({ x, y, fill, left, turn = 0, face, children }: { x: number; y: number; fill: string; left?: boolean; turn?: number; face?: ReactNode; children?: ReactNode }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${turn})`}>
      <path d={left ? "M-34-18h-8a16 16 0 0 0 0 34h10" : "M34-18h8a16 16 0 0 1 0 34H32"} fill="none" stroke={fill} strokeWidth="11" />
      <path d="M-36-38h72V8a30 30 0 0 1-30 30H-6A30 30 0 0 1-36 8z" fill={fill} />
      <path d="M-36-38h72v8h-72z" fill={DARK} />
      <g fill="none" stroke={DARK} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">{face}</g>
      {children}
    </g>
  );
}
const arm = (d: string, stroke: string) => <path d={d} fill="none" stroke={stroke} strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" />;
const ink = (d: string, stroke = DARK, w = 4) => <path d={d} fill="none" stroke={stroke} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" />;

const ART: Record<StickerId, ReactNode> = {
  hug: (
    <g transform="translate(6 6) scale(.935)">
      <Mug x={62} y={86} fill={YELLOW} left turn={8} face={FACE.calm} />
      <Mug x={122} y={86} fill={CORAL} turn={-8} face={FACE.calm} />
      {arm("M66 112q26 14 54 0", "#e8ab13")}
      {arm("M124 122q-18 6-34 2", "#e06b4a")}
      <Heart x={92} y={24} s={1.05} />
    </g>
  ),
  cheers: (
    <g transform="translate(12 12) scale(.87)">
      <Mug x={48} y={92} fill={YELLOW} left turn={14} face={FACE.happy} />
      <Mug x={136} y={92} fill={CORAL} turn={-14} face={FACE.happy} />
      {ink("M92 40V22M74 42 64 28M110 42l10-14", DARK, 5)}
      <circle cx="80" cy="16" r="4" fill={DARK} /><circle cx="106" cy="12" r="5" fill={DARK} />
    </g>
  ),
  love: (
    <>
      <Mug x={86} y={88} fill={CORAL} face={<path d="M-8 13q8 9 16 0" />}>
        <Heart x={-15} y={-6} s={0.68} /><Heart x={15} y={-6} s={0.68} />
      </Mug>
      <Heart x={74} y={26} s={0.75} turn={-12} /><Heart x={106} y={18} s={0.95} turn={12} /><Heart x={156} y={40} s={0.6} turn={16} />
    </>
  ),
  laugh: (
    <>
      <Mug x={90} y={84} fill={YELLOW} turn={-12} face={FACE.laugh} />
      <path d="M40 86c-10 2-15 8-14 14s9 7 13 1 3-10 1-15zM136 66c10-1 16 4 16 10s-8 8-13 3-4-9-3-13z" fill={WATER} />
      {ink("M40 28l-8-9M58 20l-2-12M148 118l10 6M140 128l4 9")}
    </>
  ),
  wave: (
    <>
      <Mug x={80} y={90} fill={YELLOW} left face={FACE.happy} />
      {arm("M112 98q22-6 26-42", "#e8ab13")}
      <circle cx="139" cy="48" r="10" fill="#e8ab13" />
      {ink("M156 34q8 12 2 26M122 34q-6 10-2 22")}
    </>
  ),
  party: (
    <>
      <Mug x={92} y={94} fill={CORAL} face={FACE.happy} />
      <path d="M66 58 84 8l30 40z" fill={GREEN} /><path d="M72 41l29-9M79 22l12-4" stroke={CREAM} strokeWidth="6" /><circle cx="84" cy="9" r="8" fill={YELLOW} />
      <path d="M28 34l9 5-5 9zM150 28h9v9h-9zM162 74l8 6-9 5zM22 84h8v8h-8zM42 122l9-3 1 9z" fill={GREEN} />
      <path d="M46 14h8v8h-8zM134 52l9 2-5 8zM16 60l9-3 1 9zM154 114h8v8h-8z" fill={YELLOW} /><path d="M126 8l9 4-7 7zM34 104l8-4 2 9z" fill={RED} />
    </>
  ),
  sleepy: (
    <>
      <ellipse cx="86" cy="126" rx="66" ry="9" fill={GREEN} />
      <Mug x={86} y={86} fill={YELLOW} turn={-9} face={FACE.sleep} />
      {ink("M118 42h14l-14 16h14M142 18h18l-18 20h18", DARK, 5)}
    </>
  ),
  cry: (
    <>
      <path d="M30 128q0-10 22-10h72q24 0 24 10t-24 9H54q-24 0-24-9z" fill={WATER} />
      <Mug x={88} y={82} fill={CORAL} face={FACE.sad}>
        <path d="M-18 1h9v42h-9zM9 1h9v42H9z" fill={WATER} />
      </Mug>
    </>
  ),
  angry: (
    <>
      <Mug x={88} y={92} fill={CORAL} face={FACE.cross} />
      {ink("M66 42q-9-9 0-17t0-17M88 42q-9-9 0-17t0-17M110 42q-9-9 0-17t0-17", RED, 6)}
    </>
  ),
  brb: (
    <>
      <Mug x={66} y={80} fill={YELLOW} left />
      <path d="M150 128 134 46M100 128l12-82" stroke={DARK} strokeWidth="6" strokeLinecap="round" />
      <path d="M72 46h98v52H72z" fill={CREAM} stroke={DARK} strokeWidth="4" />
      <text x="121" y="67" textAnchor="middle" fill={DARK} fontSize="18" fontWeight="680">Be right</text>
      <text x="121" y="88" textAnchor="middle" fill={DARK} fontSize="18" fontWeight="680">back</text>
    </>
  ),
};

export default function Sticker({ id, label }: { id: StickerId; label?: boolean }) {
  return (
    <svg className="c-sticker" viewBox="0 0 184 142" {...(label ? { role: "img", "aria-label": `Sticker: ${stickerName(id)}` } : { "aria-hidden": true })}>
      {ART[id]}
    </svg>
  );
}
