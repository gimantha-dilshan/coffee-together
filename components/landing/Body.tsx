import { ChatDemo, FourDemo, SyncDemo } from "@/components/Demo";
import { JoinForm, RecentRooms, StartButton } from "@/components/Start";
import { ChessDemo, GuessDemo } from "./BodyGames";
import BodyPath from "./BodyPath";
import BodyPick from "./BodyPick";
import BodyRoom from "./BodyRoom";
import BodySeat from "./BodySeat";

export default function Body() {
  return (
    <div className="b-body">
      <RecentRooms />

      <section className="b-room" id="room" aria-labelledby="b-room">
        <h2 id="b-room">The film goes on the wall. You sit at the table.</h2>
        <p>Play a YouTube video, with a list of what comes next, or share your screen when there are two of you. Talk by voice while it plays. A phone can watch a shared screen, but it can&rsquo;t share one.</p>
        <BodyRoom />
      </section>

      <section className="b-sync" aria-labelledby="b-sync">
        <h2 id="b-sync">Pause it in one place and it pauses in the other</h2>
        <SyncDemo />
      </section>

      <section className="b-talk" aria-labelledby="b-talk">
        <div className="b-talk-say">
          <h2 id="b-talk">Times in chat are buttons</h2>
          <p>Press one and the film goes there for everyone. You can also reply, react, vote in a poll, or send emoji, stickers and small drawings.</p>
        </div>
        <ChatDemo />
      </section>

      <section className="b-same" aria-labelledby="b-same">
        <h2 id="b-same">Same pick: do you two think alike?</h2>
        <BodyPick />
      </section>

      <section className="b-games" aria-labelledby="b-games">
        <div className="b-games-four">
          <h2 id="b-games">Then try to beat each other at something</h2>
          <p>When one of you starts a game, it opens for everyone. The video can keep playing beside it.</p>
          <h3>Four in a row</h3>
          <FourDemo />
        </div>
        <GuessDemo />
        <ChessDemo />
      </section>

      <section className="b-seat" aria-labelledby="b-seat">
        <h2 id="b-seat">Send one link. They type a name and they&rsquo;re in.</h2>
        <div className="b-seat-say">
          <p>Nobody needs an account, and there is nothing to install. The room keeps its link, so you can meet there again tomorrow. Signing in only keeps your list of rooms.</p>
          <p>A room holds up to six people.</p>
        </div>
        <BodySeat />
      </section>

      <section className="b-private paper" aria-labelledby="b-private">
        <h2 id="b-private">Who can hear you?</h2>
        <p className="b-private-key">Anyone with the link can join, so share it like a house key. This is how everything travels once you are inside.</p>
        <BodyPath />
      </section>

      <section className="b-join" id="join" aria-labelledby="b-join">
        <div className="b-join-slip paper">
          <h2 id="b-join">Got a link from someone?</h2>
          <JoinForm />
        </div>
        <div className="b-join-new"><h2>No room yet?</h2><StartButton /></div>
      </section>

      <footer className="b-foot"><p>Coffee Together</p><p>Videos play through YouTube. Font: Public Sans, <a href="/fonts/OFL.txt">Open Font License</a>.</p></footer>
    </div>
  );
}
