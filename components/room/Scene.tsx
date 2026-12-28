import type { ReactNode } from "react";
import type { Theme } from "@/lib/themes";

type House = [x: number, w: number, h: number];
const BASE = 220;
const blocks = (list: House[]) => list.map(([x, w, h]) => `M${x} ${BASE}v${-h}h${w}v${h}z`).join("");
/** Some lit windows on each house, always the same ones. */
const lights = (list: House[], odd: number) => list.flatMap(([x, w, h], i) => {
  const out: string[] = [];
  for (let r = 0; r * 22 + 26 < h; r++) for (let c = 0; c * 20 + 22 < w; c++) {
    if ((i * 5 + r * 3 + c * 7) % 5 === odd) out.push(`M${x + 10 + c * 20} ${BASE - h + 12 + r * 22}h9v11h-9z`);
  }
  return out;
}).join("");

const FAR: House[] = [[0, 90, 96], [90, 60, 140], [170, 110, 104], [300, 70, 158], [380, 120, 112], [520, 80, 146], [610, 130, 98], [760, 60, 170], [830, 110, 118], [960, 90, 150], [1060, 130, 102], [1200, 70, 162], [1290, 110, 120], [1410, 80, 148], [1500, 100, 108]];
const NEAR: House[] = [[-10, 72, 66], [66, 92, 88], [162, 74, 58], [240, 102, 78], [346, 70, 98], [420, 96, 62], [520, 82, 86], [606, 104, 56], [714, 78, 92], [796, 98, 68], [898, 74, 84], [976, 106, 60], [1086, 80, 94], [1170, 94, 64], [1268, 84, 88], [1356, 102, 58], [1462, 74, 96], [1540, 70, 70]];

/** A strip along the foot of the wall, cut at the sides when the room is narrow. */
const Band = ({ from = "xMid", children }: { from?: "xMin" | "xMid"; children: ReactNode }) => (
  <svg className="sc-band" viewBox={`0 0 1600 ${BASE}`} preserveAspectRatio={`${from}YMax slice`}>{children}</svg>
);

const Person = ({ x, top, coat }: { x: number; top: string; coat: string }) => (
  <g transform={`translate(${x} 158)`}>
    <path fill="none" stroke="#1d2d38" strokeWidth="2.500" d="M0 2v30" />
    <path fill={coat} d="M-10 26a9 9 0 0 1 18 0l4 28h-26z" />
    <path fill="#1d2d38" d="M-7 54h5v8h-5zM2 54h5v8H2z" />
    <path fill={top} d="M-30 22C-26-8 26-8 30 22c-7-6-13-6-20 0-6-6-14-6-20 0-7-6-13-6-20 0z" />
  </g>
);

const Rain = () => (
  <>
    <div className="sc-pane">
      <Band>
        <path fill="#4c6675" d="M0 220v-92c150-60 280-46 430-10s260 40 420-6 300-56 440-8 220 22 310 0v116z" />
        <path fill="#3c5463" d="M30 220v-78l44-34 44 34v78zM150 220v-62l60-38 60 38v62zM330 220v-84l40-32 40 32v84zM470 220v-58l64-40 64 40v58zM690 220v-80l44-36 44 36v80zM840 220v-60l58-38 58 38v60zM1040 220v-82l42-34 42 34v82zM1180 220v-60l62-38 62 38v60zM1380 220v-80l44-34 44 34v80zM1510 220v-58l50-34 50 34v58z" />
        <path fill="#f0cf7a" d="M66 152h16v18H66zM184 168h14v16h-14zM222 168h14v16h-14zM362 146h16v18h-16zM506 170h14v16h-14zM726 150h16v18h-16zM874 168h14v16h-14zM910 168h14v16h-14zM1074 148h16v18h-16zM1216 168h14v16h-14zM1416 150h16v18h-16zM1546 170h14v14h-14z" />
        <path fill="#2b3f4c" d="M0 208h1600v12H0z" />
        <path fill="none" stroke="#1d2d38" strokeWidth="5" d="M290 210v-96h26M1000 210v-96h26M1340 210v-96h-26" />
        <path fill="#ffdc7a" d="M308 114h18l-4 18h-10zM1018 114h18l-4 18h-10zM1306 114h18l-4 18h-10z" />
        <Person x={440} top="#ffc93c" coat="#7d4a38" /><Person x={640} top="#ff8f70" coat="#28495a" /><Person x={688} top="#8fc1d4" coat="#8a5a3c" />
        <Person x={810} top="#ffc93c" coat="#28495a" /><Person x={1144} top="#ff8f70" coat="#7d4a38" /><Person x={130} top="#8fc1d4" coat="#7d4a38" />
      </Band>
      <div className="sc-rain"><i /></div>
      <i className="sc-drop" style={{ left: "5%" }} />
      <i className="sc-drop" style={{ left: "33%", animationDelay: "-6s" }} />
      <i className="sc-drop" style={{ left: "94%", animationDelay: "-3s" }} />
      <div className="sc-bars" />
    </div>
    <div className="sc-sill" />
  </>
);

const Night = () => (
  <>
    <div className="sc-pane">
      <svg className="sc-stars" viewBox="0 0 1600 700" preserveAspectRatio="xMidYMin slice" fill="#f6e7b4">
        <path d="M36 60h4v4h-4zM150 40h5v5h-5zM120 210h4v4h-4zM230 130h4v4h-4zM60 330h5v5h-5zM210 300h4v4h-4zM380 60h4v4h-4zM560 34h5v5h-5zM760 64h4v4h-4zM940 30h5v5h-5zM1120 70h4v4h-4zM1390 50h5v5h-5zM1470 150h4v4h-4zM1560 90h5v5h-5zM1420 260h5v5h-5zM1540 310h4v4h-4zM1370 380h4v4h-4zM170 420h4v4h-4z" />
        <path className="sc-blink" d="M90 130l3 8 8 3-8 3-3 8-3-8-8-3 8-3zM250 220l3 8 8 3-8 3-3 8-3-8-8-3 8-3zM1500 60l3 8 8 3-8 3-3 8-3-8-8-3 8-3zM1450 200l3 8 8 3-8 3-3 8-3-8-8-3 8-3zM1570 220l3 8 8 3-8 3-3 8-3-8-8-3 8-3z" />
      </svg>
      <svg className="sc-moon" viewBox="0 0 80 80"><path fill="#f6e7b4" d="M52 6a36 36 0 1 0 22 50A31 31 0 0 1 52 6z" /></svg>
      <Band>
        <path fill="#1b2c58" d={blocks(FAR)} />
        <path fill="#8f7f6a" d={lights(FAR, 2)} />
        <path fill="#111d3e" d={blocks(NEAR)} />
        <path fill="#ffc93c" d={lights(NEAR, 1)} />
        <path fill="#ffa877" d={lights(NEAR, 3)} />
        <path className="sc-blink" fill="#ffe6a0" d={lights(NEAR, 0)} />
      </Band>
      <div className="sc-bars" />
    </div>
    <div className="sc-sill" />
  </>
);

const Beach = () => (
  <>
    <svg className="sc-sun" viewBox="0 0 100 100"><circle cx="50" cy="50" r="48" fill="#ffe08a" /><circle cx="50" cy="50" r="35" fill="#ffc93c" /></svg>
    <svg className="sc-boat" viewBox="0 0 90 80">
      <path fill="#fbf6ea" d="M42 4v50H10z" /><path fill="#ff8f70" d="M48 14v40h28z" /><path fill="#7a4326" d="M6 60h78L72 76H18z" />
    </svg>
    <Band>
      <path className="sc-wave" fill="none" stroke="#6fc0c6" strokeWidth="5" strokeLinecap="round" d="M60 52h70M300 72h90M520 44h60M760 78h80M980 50h90M1240 74h70M1450 48h80" />
      <path fill="#2c9aa8" d="M-40 118q50-22 100 0t100 0 100 0 100 0 100 0 100 0 100 0 100 0 100 0 100 0 100 0 100 0 100 0 100 0 100 0 100 0 100 0V220H-40z" />
      <path className="sc-wave" fill="#fbf6ea" d="M-40 160q40-20 80 0t80 0 80 0 80 0 80 0 80 0 80 0 80 0 80 0 80 0 80 0 80 0 80 0 80 0 80 0 80 0 80 0 80 0 80 0 80 0 80 0V220H-40z" />
      <path fill="#ecd4a6" d="M0 220v-36c200-16 420 8 640-2s420-14 600 0 260 4 360-4v42z" />
      <path fill="#c79a5a" d="M210 196h12v5h-12zM520 200h10v5h-10zM700 194h12v5h-12zM905 202h10v5h-10zM1180 198h12v5h-12zM1400 196h10v5h-10z" />
      <g transform="translate(244 85) scale(.6)"><path fill="none" stroke="#7a4326" strokeWidth="5" d="M610 212l-14-92" /><path fill="#ff8f70" d="M536 142c4-40 90-54 118-18z" /><path fill="#fbf6ea" d="M566 137c0-20 14-30 28-32 14 2 28 10 32 23z" /></g>
      <g transform="translate(402 85) scale(.6)"><path fill="none" stroke="#7a4326" strokeWidth="5" d="M1004 212l12-90" /><path fill="#ffc93c" d="M962 128c26-38 112-24 118 18z" /><path fill="#fbf6ea" d="M992 132c4-14 16-24 30-26 14 4 28 12 30 34z" /></g>
    </Band>
    <svg className="sc-tree" viewBox="0 0 260 460">
      <path fill="#8a5a34" d="M176 460C186 330 176 220 138 116l16-6c46 104 62 214 60 350z" />
      <path fill="#1f7a5a" d="M146 112C100 60 50 62 8 104c52-14 92-10 138 8zM146 112C170 50 214 40 256 70c-46 0-78 12-110 42z" />
      <path fill="#2f9a70" d="M146 112C128 44 90 14 44 14c44 24 70 54 102 98zM146 112C96 112 52 146 40 204c34-44 66-70 106-92zM146 112c50 0 86 34 94 90-30-42-56-68-94-90zM146 112C146 50 172 14 210 4c-26 34-46 62-64 108z" />
      <circle cx="140" cy="126" r="11" fill="#7a4326" /><circle cx="162" cy="128" r="11" fill="#633318" />
    </svg>
  </>
);

const FLAGS = ["#ffc93c", "#ff8f70", "#fbf6ea", "#8cc8d8"];
const flag = (i: number) => {
  const x = 10 + i * 50, at = (v: number) => 14 + 26 * Math.sin((Math.PI * (v % 400)) / 400);
  return `M${x} ${at(x).toFixed(1)}L${x + 38} ${at(x + 38).toFixed(1)}L${x + 19} ${(at(x + 19) + 42).toFixed(1)}z`;
};
const Balloons = ({ a, b, c }: { a: string; b: string; c: string }) => (
  <svg className="sc-balloons" viewBox="0 0 130 420">
    <path fill="none" stroke="#ecccc6" strokeWidth="2" d="M38 130c6 90 20 200 26 300M92 90c-4 120-22 240-28 340M66 210c4 80 0 140-2 220" />
    <path fill={a} d="M38 42c22 0 34 18 34 38 0 24-18 46-34 46S4 104 4 80c0-20 12-38 34-38zM33 134l5-10 5 10z" />
    <path fill={b} d="M92 2c22 0 34 18 34 38 0 24-18 46-34 46S58 64 58 40C58 20 70 2 92 2zM87 94l5-10 5 10z" />
    <path fill={c} d="M66 122c22 0 34 18 34 38 0 24-18 46-34 46s-34-22-34-46c0-20 12-38 34-38zM61 214l5-10 5 10z" />
    <path fill="none" stroke="#fffdf6" strokeWidth="4" strokeLinecap="round" d="M16 78c0-10 5-18 12-22M70 38c0-10 5-18 12-22M44 158c0-10 5-18 12-22" />
  </svg>
);
const Gift = ({ x, w, h, box, tie }: { x: number; w: number; h: number; box: string; tie: string }) => (
  <g transform={`translate(${x} ${BASE - h})`}>
    <path fill={box} d={`M4 14h${w - 8}v${h - 14}H4zM0 0h${w}v16H0z`} />
    <path fill={tie} d={`M${w / 2 - 5} 0h10v${h}h-10zM${w / 2} 0c-6-20-28-20-26-8 2 8 14 8 26 8zM${w / 2} 0c6-20 28-20 26-8-2 8-14 8-26 8z`} />
  </g>
);

const Birthday = () => (
  <>
    <svg className="sc-flags" viewBox="0 0 1600 90" preserveAspectRatio="xMidYMin slice">
      <path fill="none" stroke="#ecccc6" strokeWidth="3" d={[0, 400, 800, 1200].map((x) => `M${x} 13q200 54 400 0`).join("")} />
      {FLAGS.map((fill, n) => <path key={fill} fill={fill} d={Array.from({ length: 8 }, (_, i) => flag(i * 4 + n)).join("")} />)}
    </svg>
    <Balloons a="#ffc93c" b="#ff8f70" c="#8cc8d8" />
    <Balloons a="#ff8f70" b="#fbf6ea" c="#ffc93c" />
    <Band from="xMin">
      <Gift x={330} w={84} h={58} box="#8cc8d8" tie="#fbf6ea" />
      <g className="sc-more"><Gift x={422} w={60} h={42} box="#ffc93c" tie="#a3391a" /><Gift x={520} w={70} h={60} box="#ff8f70" tie="#fbf6ea" /></g>
      <g className="sc-most"><Gift x={760} w={92} h={46} box="#fbf6ea" tie="#c94f3a" /><Gift x={862} w={76} h={60} box="#ffc93c" tie="#fbf6ea" /><Gift x={946} w={60} h={40} box="#8cc8d8" tie="#a3391a" /></g>
    </Band>
  </>
);

/** Two people at dinner, drawn around the middle of their table. */
const Dinner = ({ x }: { x: number }) => (
  <g className="sc-two" transform={`translate(${x} 0)`}>
    <path fill="none" stroke="#1f1022" strokeWidth="5" strokeLinecap="round" d="M-86 146v72M-86 192h32v26M86 146v72M86 192h-32v26" />
    <path fill="#c94f3a" d="M-80 192c-4-24-2-44 10-44 14 0 18 16 18 44zM-80 184h40l6 22h-46z" />
    <path fill="#e9c9a8" d="M80 192c4-24 2-44-10-44-14 0-18 16-18 44z" /><path fill="#33203a" d="M80 184H42v32h9v-22h29z" />
    <path fill="none" stroke="#c98a6a" strokeWidth="6" strokeLinecap="round" d="M-64 162l14 14 18-8M-38 206v10" />
    <path fill="none" stroke="#e9c9a8" strokeWidth="7" strokeLinecap="round" d="M64 162l-14 14-16-8" />
    <circle cx="-64" cy="135" r="10" fill="#c98a6a" /><path fill="#2b172e" d="M-56 126c-10-10-26-2-24 14 0 8-2 12-4 16h14c2-12 2-18 0-22 6 0 12-2 14-8z" />
    <circle cx="64" cy="135" r="10" fill="#8f573f" /><path fill="#1f1022" d="M54 131c2-12 22-12 22 4 0 6-2 8-5 10 0-8-3-13-17-14z" />
    <path fill="#1f1022" d="M-3 180h6v36h14v4h-34v-4h14z" /><path fill="#fbf1e4" d="M-36 172h72l4 22-10-5-10 6-10-6-10 6-10-6-10 6-10-6-10 5z" />
    <path fill="#fbf6ea" d="M-3 158h6v14h-6z" /><path className="sc-flame" fill="#ffc93c" d="M0 142c6 6 6 14 0 15-6-1-6-9 0-15z" />
    <path fill="#c94f3a" d="M-22 158h9l-1 6h-7zM13 158h9l-1 6h-7z" /><path fill="none" stroke="#fbf6ea" strokeWidth="2" d="M-17.500 164v8M17.500 164v8" />
  </g>
);

/** Bulbs hang from the wire in four long loops. */
const sag = (x: number) => 8 + 40 * Math.sin((Math.PI * (x % 400)) / 400);
const bulbs = (odd: number) => Array.from({ length: 32 }, (_, i) => 25 + i * 50).filter((_, i) => i % 3 === odd);

const Terrace = () => (
  <>
    <svg className="sc-flags" viewBox="0 0 1600 90" preserveAspectRatio="xMidYMin slice">
      <path fill="none" stroke="#24122a" strokeWidth="3" d={[0, 400, 800, 1200].map((x) => `M${x} 8${Array.from({ length: 16 }, (_, i) => `L${x + (i + 1) * 25} ${i === 15 ? 8 : sag((i + 1) * 25).toFixed(1)}`).join("")}`).join("")} />
      {[0, 1, 2].map((n) => (
        <g key={n} className={n === 1 ? "sc-blink" : undefined}>
          {bulbs(n).map((x) => <g key={x} transform={`translate(${x} ${sag(x).toFixed(1)})`}><circle cy="17" r="16" fill="#ffc97a" opacity=".22" /><path fill="#24122a" d="M-4 0h8v8h-8z" /><path fill="#ffdf8c" d="M-4 8h8c6 6 5 18-4 19-9-1-10-13-4-19z" /></g>)}
        </g>
      ))}
    </svg>
    <Band>
      <path fill="#7c3c58" d="M0 220v-78c120-34 220-40 340-12s200 14 320-14 260-20 380 10 260 8 360-18 160-6 200 4v108z" />
      <path fill="#52294c" d="M0 220v-52h60v-18h34v-14l18-16 18 16v24h50v-14h44v18h70v-12l26-18 26 18v14h84v-20h40v16h60v-34h8l6-26 6 26h8v36h70v-14h50v14h80v-20l24-16 24 16v18h90v-12h46v-8a26 26 0 0 1 52 0v8h34v14h80v-18h48v16h70v-12l22-16 22 16v16h76v-20h44v14h64v52z" />
      <path className="sc-blink" fill="#ffcf7a" d="M70 158h6v8h-6zM108 142h8v10h-8zM300 146h8v9h-8zM420 156h7v8h-7zM664 158h7v8h-7zM826 148h8v9h-8zM1096 158h7v8h-7zM1300 152h8v9h-8zM1420 156h7v8h-7z" />
      <path fill="#ffb866" d="M190 154h7v8h-7zM332 158h7v8h-7zM440 156h7v8h-7zM516 146h7v9h-7zM806 162h7v8h-7zM966 158h7v8h-7zM1118 158h7v8h-7zM1210 158h7v8h-7zM1500 156h7v8h-7z" />
      <path fill="#3a2140" d="M0 176h1600v44H0z" />
      <path className="sc-wave" fill="none" stroke="#e58a63" strokeWidth="4" strokeLinecap="round" d="M90 188h40M210 200h60M440 186h46M880 190h60M1010 202h40M1130 186h54M1290 198h60M1470 188h44" />
      <path fill="none" stroke="#1f1022" strokeWidth="3" d={Array.from({ length: 81 }, (_, i) => `M${i * 20} 184v36`).join("")} />
      <path fill="#1f1022" d="M0 180h1600v6H0zM0 212h1600v8H0z" />
      <Dinner x={880} />
    </Band>
  </>
);

const SCENES = { rain: Rain, night: Night, beach: Beach, birthday: Birthday, date: Terrace };

/** What is on the wall behind the stage. The cafe keeps its plain wall. */
export default function Scene({ theme }: { theme: Theme }) {
  if (theme === "cafe") return null;
  const Drawn = SCENES[theme];
  return <div className="sc" aria-hidden="true"><Drawn /></div>;
}

const flame = (x: number, y: number) => <path key={x} className="sc-flame" fill="#ffc93c" d={`M${x} ${y}c7 7 7 15 0 16-7-1-7-9 0-16z`} />;
const THINGS = {
  // A pot of tea
  rain: <><ellipse cx="62" cy="92" rx="52" ry="6" fill="#8b7763" /><path fill="none" stroke="#3f6b7d" strokeWidth="8" d="M88 46c26-6 26 32-2 30" /><path fill="#3f6b7d" d="M32 60 8 36l10-4 22 14zM30 40h64c8 22 4 40-8 52H38C26 80 22 62 30 40z" /><path fill="#a9cbd6" d="M34 32h56v9H34zM56 22h12v10H56z" /></>,
  // A lantern
  night: <><ellipse cx="62" cy="93" rx="34" ry="5" fill="#402b21" /><path fill="none" stroke="#c9d3ec" strokeWidth="4" d="M50 18a12 13 0 0 1 24 0" /><path fill="#33477c" d="M38 26h48v58H38z" /><path fill="#fbe3b0" d="M52 58h20v26H52z" />{flame(62, 38)}<path fill="none" stroke="#c9d3ec" strokeWidth="4" d="M38 26h48v58H38z" /><path fill="#c9d3ec" d="M46 14h32l8 14H38zM34 84h56v8H34z" /></>,
  // A starfish and a shell
  beach: <><path fill="#c3a068" d="M8 90h108v5H8z" /><path fill="#e8694a" d="m38 40 8 18 20 0-15 13 7 20-20-11-20 11 7-20-15-13h20z" /><path fill="#fffaf0" d="M74 90c-8-26 6-42 20-42s28 16 20 42z" /><path fill="none" stroke="#d99a7c" strokeWidth="3" d="M94 50v38M84 54l4 34M104 54l-4 34" /></>,
  // The cake
  birthday: <><ellipse cx="62" cy="91" rx="58" ry="6" fill="#fffdf6" /><path fill="#7a3b26" d="M16 62h92v28H16z" /><path fill="#ff8f70" d="M16 58h92v10c-8 10-15 10-23 0-8 10-15 10-23 0-8 10-15 10-23 0-8 10-15 10-23 0z" /><path fill="#8a4a30" d="M32 40h60v18H32z" /><path fill="#fbf6ea" d="M32 36h60v8c-6 7-9 7-15 0-6 7-9 7-15 0-6 7-9 7-15 0-6 7-9 7-15 0z" /><path fill="#3f8fa8" d="M43 20h5v16h-5zM59.500 20h5v16h-5zM76 20h5v16h-5z" />{[45.5, 62, 78.5].map((x) => flame(x, 3))}</>,
  // A rose and a candle
  date: <><ellipse cx="62" cy="93" rx="54" ry="4" fill="#d9bfae" /><path fill="none" stroke="#3f7a52" strokeWidth="4" d="M36 62V28" /><path fill="#3f7a52" d="M36 50c2-12 12-16 20-14-2 10-10 16-20 14zM36 56c-2-10-10-14-18-12 2 8 8 14 18 12z" /><path fill="#c8323f" d="M20 12c4-2 8-2 11 0 2-6 8-6 10 0 3-2 7-2 11 0 0 14-6 22-16 22S20 26 20 12z" /><path fill="none" stroke="#8a1d2c" strokeWidth="2.500" strokeLinecap="round" d="M29 13c0 9 14 9 14 0M36 20v8" /><path fill="#7f5a86" d="M30 56h12v8c10 6 12 28 2 30H28c-10-2-8-24 2-30z" /><path fill="#b9893a" d="M76 84h32v4c0 4-4 6-8 6H84c-4 0-8-2-8-6zM86 74h12v10H86z" /><path fill="#fffaf0" d="M87 30h10v46H87z" />{flame(92, 10)}</>,
};

/** One thing that belongs to the theme, on the table. */
export function OnTable({ theme }: { theme: Theme }) {
  if (theme === "cafe") return null;
  return <div className="sc-on" aria-hidden="true"><svg viewBox="0 0 124 98">{THINGS[theme]}</svg></div>;
}
