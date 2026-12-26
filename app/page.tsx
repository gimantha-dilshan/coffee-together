import { Account } from "@/components/Account";
import { ChatDemo, FourDemo, SyncDemo } from "@/components/Demo";
import { JoinForm, RecentRooms, StartButton } from "@/components/Start";
import "./landing.css";

export default function Home() {
  return (
    <main className="home">
      <section className="ts-specimen">
        <nav className="menu" aria-label="Main">
          <span><a href="#try">See it work</a></span>
          <a rel="home" href="/">Coffee Together</a>
          <span><a href="#join">Join a room</a><Account /></span>
        </nav>
        <h1 className="title">Watch, talk and play in one room, from two places</h1>
        <div className="action"><StartButton /></div>
        <div className="work" aria-label="Things people say in a room">
          <p>wait, go back to <span className="say-time">1:42</span></p>
          <p className="say-face"><svg viewBox="0 0 60 40" aria-hidden="true"><path d="M0 0h60v40H0z" /><circle cx="30" cy="17" r="8" /><path d="M14 40c1-9 8-13 16-13s15 4 16 13z" /></svg>you&rsquo;re on mute</p>
          <p className="say-turn">your turn <i /><i /><i /><i data-open="" /></p>
          <p className="say-draw">is that a cat? <svg viewBox="0 0 120 70" aria-hidden="true"><path d="M22 62C10 48 14 28 24 20L22 6l14 9c6-2 13-2 19 0l13-9-1 15c8 7 11 20 5 31M34 32v4M55 32v4M41 43c2 3 6 3 8 0M8 34l16 4M7 46l17-2M82 38l-16 2M83 49l-17-4M72 58c14 6 34 2 34-14 0-10-10-10-10-3" /></svg></p>
        </div>
      </section>

      <RecentRooms />

      <div className="ts-flow">
        <section className="piece-2">
          <h2 className="heading">Send one link. They type a name and they&rsquo;re in.</h2>
          <p className="context">Nothing to install and no account needed. The room stays at the same link, so you can use it again tomorrow.</p>
        </section>

        <section className="piece-3" id="try">
          <div className="work"><SyncDemo /></div>
          <h2 className="heading">Pause for one, pause for both</h2>
          <p className="action">Everyone holds the remote. In a real room this is any YouTube video, with a list of what plays next.</p>
        </section>

        <section className="piece-4" aria-label="What a room has">
          <dl className="records">
            <div><dt>YouTube</dt><dd>Paste a link. Play, pause, speed and position match on every screen.</dd></div>
            <div><dt>Screen share</dt><dd>Show a browser tab, a window or everything. Sharing starts from a computer, and phones can watch.</dd></div>
            <div><dt>Camera and voice</dt><dd>See and hear each other while the video plays. Best with up to six people.</dd></div>
            <div><dt>Chat</dt><dd>Reply, react and send links. A YouTube link goes to the list in one press.</dd></div>
            <div><dt>Games</dt><dd>Same pick, sketch and guess, four in a row, and chess.</dd></div>
          </dl>
        </section>

        <section className="piece-5">
          <div className="work"><ChatDemo /></div>
          <div className="context">
            <h2>Times in chat are buttons</h2>
            <p>Type 0:58 and anyone can press it to take the room there. Try the three above.</p>
          </div>
        </section>

        <section className="piece-6">
          <h2 className="heading">Bored of the film? Beat them at something.</h2>
          <div className="work"><FourDemo /></div>
          <p className="context">The room switches to the game for everyone. A video can keep playing beside it, so use it for music.</p>
        </section>

        <section className="piece-7">
          <div className="work private">
            <h2>Your call does not pass through our app</h2>
            <p>Voice, camera and screen go from browser to browser, encrypted. If a strict network blocks that, a relay passes the encrypted stream along.</p>
            <p>Chat history stays on the devices of the people in the room. Anyone with the link can join, so share it like a house key.</p>
          </div>
        </section>

        <section className="piece-8" id="join">
          <h2 className="heading">Got a link from someone?</h2>
          <div className="records"><JoinForm /></div>
          <div className="action"><p>No room yet?</p><StartButton /></div>
        </section>
      </div>
      <footer className="foot"><p>Coffee Together</p><p>Videos play through YouTube. Font: Public Sans, <a href="/fonts/OFL.txt">Open Font License</a>.</p></footer>
    </main>
  );
}
