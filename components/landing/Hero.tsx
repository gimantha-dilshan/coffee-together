import { Account } from "@/components/Account";
import Logo from "@/components/Logo";
import { StartButton } from "@/components/Start";
import HeroMugs from "./HeroMugs";

/** Night city. Same frame as Morning, so the two walls answer each other. */
const Night = () => (
  <svg className="h-window h-left" viewBox="0 0 300 330" aria-hidden="true">
    <path fill="#0a1a2c" d="M14 14h272v288H14z" />
    <circle cx="206" cy="78" r="30" fill="#f6e7b4" />
    <circle cx="193" cy="70" r="26" fill="#0a1a2c" />
    <path fill="#f6e7b4" d="M58 56h4v4h-4zM108 98h4v4h-4zM88 34h3v3h-3zM252 128h4v4h-4zM126 52h3v3h-3zM44 122h3v3h-3z" />
    <path fill="#17324a" d="M14 214h46v-32h40v32h30v-58h44v78h34v-40h50v26h28v82H14z" />
    <path fill="#0f2438" d="M14 250h30v-24h50v40h34v-22h52v30h30v-44h46v26h30v46H14z" />
    <path fill="#ffc93c" d="M70 194h9v11h-9zM142 170h9v11h-9zM156 192h9v11h-9zM222 208h9v11h-9zM56 238h9v11h-9zM74 256h9v11h-9zM140 256h9v11h-9zM158 274h9v11h-9zM222 244h9v11h-9zM240 262h9v11h-9zM24 266h9v11h-9z" />
    <path fill="none" stroke="#3f7264" strokeWidth="14" d="M14 14h272v288H14zM150 14v288" />
    <path fill="#4d8475" d="M0 302h300v18H0z" />
    <path fill="#0c241e" d="M10 320h280v8H10z" />
  </svg>
);

/** Low sun over hills and a few roofs. */
const Morning = () => (
  <svg className="h-window h-right" viewBox="0 0 300 330" aria-hidden="true">
    <path fill="#ffe0ac" d="M14 14h272v288H14z" />
    <path fill="#ffcf8b" d="M14 150h272v152H14z" />
    <circle cx="214" cy="172" r="36" fill="#fff6da" />
    <path fill="#8dbb8c" d="M14 196c50-34 96-30 140-4s92 24 132-6v116H14z" />
    <path fill="#5b9670" d="M14 236c60-22 130-14 180 4s70 8 92-2v64H14z" />
    <path fill="#fbf6ea" d="M52 236h40v36H52zM102 248h32v26h-32z" />
    <path fill="#c9573a" d="m44 238 28-24 28 24zM96 250l22-19 22 19z" />
    <path fill="#3d7758" d="M14 272c70-14 190-12 272 2v28H14z" />
    <path fill="none" stroke="#fbf6ea" strokeWidth="14" d="M14 14h272v288H14zM150 14v288" />
    <path fill="#fffdf6" d="M0 302h300v18H0z" />
    <path fill="#6fa6b6" d="M10 320h280v8H10z" />
  </svg>
);

const Lamp = () => (
  <svg className="h-lamp" viewBox="0 0 200 330" aria-hidden="true">
    <ellipse cx="118" cy="322" rx="74" ry="9" fill="#54301c" />
    <path fill="#d9b27c" d="M94 120h12v186H94z" />
    <path fill="#d9b27c" d="M52 320a48 20 0 0 1 96 0z" />
    <path fill="#ffe08a" d="M62 24h76l42 104H20z" />
    <path fill="#ffc93c" d="M20 128h160l-5-12H25z" />
  </svg>
);

const Plant = () => (
  <svg className="h-plant" viewBox="0 0 220 330" aria-hidden="true">
    <ellipse cx="88" cy="322" rx="78" ry="9" fill="#a9673a" />
    <g fill="none" stroke="#28614a" strokeWidth="6">
      <path d="M110 232C108 170 112 110 118 44M110 220C96 180 74 150 44 128M112 220c12-40 34-66 66-84M110 200c-10-50-22-80-40-108" />
    </g>
    <g fill="#2f7355">
      <path d="M118 6c26 30 24 62 0 86-22-26-22-58 0-86zM18 108c40-6 62 8 70 38-34 4-58-8-70-38z" />
      <path d="M204 114c-12 38-36 54-70 46 6-34 30-50 70-46z" />
    </g>
    <g fill="#4a9670">
      <path d="M50 44c36 14 48 40 38 72-32-12-44-38-38-72zM168 52c4 38-12 62-44 70-4-34 10-58 44-70z" />
      <path d="M38 176c32-14 54-6 68 22-30 14-54 6-68-22zM190 184c-18 26-42 32-70 14 18-26 42-30 70-14z" />
    </g>
    <path fill="#fbf6ea" d="M62 226h96l-12 94H74z" />
    <path fill="#e4d6ba" d="M62 226h20l10 94H74z" />
    <path fill="#fffdf6" d="M54 216h112v20H54z" />
  </svg>
);

export default function Hero() {
  return (
    <section className="h-hero">
      <div className="h-scene" aria-hidden="true">
        <i className="h-glow" />
        <Night /><Morning />
        <div className="h-table"><i /></div>
        <Lamp /><Plant />
      </div>
      <header className="h-top">
        <Logo />
        <nav aria-label="Main"><a href="#room">What&rsquo;s in a room</a><Account /></nav>
      </header>
      <div className="h-words">
        <h1><span>Far apart, </span><span>same table</span></h1>
        <p>Watch YouTube, talk, chat and play small games in one shared room.</p>
        <div className="h-act"><StartButton /><a href="#join">Join with a link</a></div>
      </div>
      <HeroMugs />
    </section>
  );
}
