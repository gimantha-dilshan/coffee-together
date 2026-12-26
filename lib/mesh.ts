import type { Room } from "./room.ts";

type Signal = {
  to: string;
  from: string;
  description?: RTCSessionDescriptionInit;
  candidates?: (RTCIceCandidateInit | null)[];
};
type Link = {
  pc: RTCPeerConnection;
  polite: boolean;
  making: boolean;
  ignoring: boolean;
  streams: Map<string, MediaStream>;
  outbox: (RTCIceCandidateInit | null)[];
  timer?: ReturnType<typeof setTimeout>;
};

/**
 * Voice, webcams and screens go straight from browser to browser. Each
 * pair of people holds one connection, using "perfect negotiation" so
 * both sides can add or drop tracks at any time.
 */
export class Mesh {
  face: MediaStream;
  screen: MediaStream | null = null;
  private room: Room;
  private ice: RTCIceServer[];
  private links = new Map<string, Link>();
  private seen = new Set<string>();
  private off: (() => void)[] = [];
  private closed = false;

  constructor(room: Room, ice: RTCIceServer[]) {
    this.room = room;
    this.ice = ice;
    this.face = new MediaStream();
    this.off.push(room.on("sig", (s) => void this.receive(s)));
    this.off.push(room.subscribe(() => this.matchPeers()));
  }

  close() {
    this.closed = true;
    this.off.forEach((fn) => fn());
    for (const id of [...this.links.keys()]) this.drop(id);
    for (const t of [...this.face.getTracks(), ...(this.screen?.getTracks() ?? [])]) t.stop();
  }

  streamOf(peerId: string, streamId: string | null | undefined) {
    return streamId ? this.links.get(peerId)?.streams.get(streamId) : undefined;
  }
  stateOf(peerId: string) {
    return this.links.get(peerId)?.pc.connectionState;
  }

  get micOn() {
    return this.face.getAudioTracks().some((t) => t.enabled);
  }
  get camOn() {
    return this.face.getVideoTracks().length > 0;
  }

  async setMic(on: boolean) {
    let [track] = this.face.getAudioTracks();
    if (on && !track) {
      const got = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      });
      [track] = got.getAudioTracks();
      if (this.closed || this.face.getAudioTracks().length) return track.stop();
      track.onended = () => {
        this.remove(this.face, track);
        this.publish();
      };
      this.add(this.face, track);
    }
    if (track) track.enabled = on;
    this.publish();
  }

  async setCam(on: boolean) {
    if (on && !this.camOn) {
      const got = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 640 }, height: { ideal: 360 }, frameRate: { ideal: 24 }, facingMode: "user" },
      });
      const [track] = got.getVideoTracks();
      if (this.closed || this.camOn) return track.stop();
      track.onended = () => void this.setCam(false);
      this.add(this.face, track);
    } else if (!on) {
      for (const track of this.face.getVideoTracks()) this.remove(this.face, track);
    }
    this.publish();
  }

  async startScreen() {
    const stream = await navigator.mediaDevices.getDisplayMedia({
      video: { frameRate: { ideal: 30 } },
      audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
    });
    if (this.closed || this.screen) return stream.getTracks().forEach((t) => t.stop());
    const [video] = stream.getVideoTracks();
    // With sound it is probably a film, so keep it smooth. Otherwise keep text sharp.
    video.contentHint = stream.getAudioTracks().length ? "motion" : "detail";
    video.onended = () => this.stopScreen();
    this.screen = stream;
    for (const track of stream.getTracks()) this.addToLinks(stream, track);
    if (this.room.tv.playing) this.room.setTv({ playing: false });
    this.publish();
    this.room.set("view", "screen");
  }

  stopScreen() {
    const stream = this.screen;
    if (!stream) return;
    this.screen = null;
    for (const track of stream.getTracks()) this.remove(stream, track);
    this.publish();
    const others = this.room.peers.some((p) => p.peerId !== this.room.me.peerId && this.room.media(p.peerId)?.screen);
    if (!others && this.room.view === "screen") this.room.set("view", "watch");
  }

  private publish() {
    if (this.closed) return;
    this.room.set(`media:${this.room.me.peerId}`, {
      mic: this.micOn,
      cam: this.camOn,
      stream: this.face.id,
      screen: this.screen?.id ?? null,
    });
  }

  private add(stream: MediaStream, track: MediaStreamTrack) {
    stream.addTrack(track);
    this.addToLinks(stream, track);
  }
  private addToLinks(stream: MediaStream, track: MediaStreamTrack) {
    for (const link of this.links.values()) link.pc.addTrack(track, stream);
  }
  private remove(stream: MediaStream, track: MediaStreamTrack) {
    track.onended = null;
    track.stop();
    stream.removeTrack(track);
    for (const { pc } of this.links.values()) {
      const sender = pc.getSenders().find((s) => s.track === track);
      if (sender) pc.removeTrack(sender);
    }
  }

  private matchPeers() {
    if (this.closed || !this.room.peers.length) return;
    const here = new Set<string>();
    for (const { peerId } of this.room.peers) {
      if (peerId === this.room.me.peerId) continue;
      here.add(peerId);
      this.seen.add(peerId);
      this.link(peerId);
    }
    for (const id of [...this.links.keys()]) if (this.seen.has(id) && !here.has(id)) this.drop(id);
  }

  private drop(id: string) {
    const link = this.links.get(id);
    if (!link) return;
    clearTimeout(link.timer);
    this.links.delete(id);
    link.pc.close();
  }

  private link(id: string): Link {
    const existing = this.links.get(id);
    if (existing) return existing;
    const pc = new RTCPeerConnection({ iceServers: this.ice });
    const link: Link = {
      pc, polite: this.room.me.peerId > id, making: false, ignoring: false, streams: new Map(), outbox: [],
    };
    this.links.set(id, link);
    const from = this.room.me.peerId;

    pc.onnegotiationneeded = async () => {
      try {
        link.making = true;
        await pc.setLocalDescription();
        this.sendDescription(id, pc);
      } catch (error) {
        console.warn("Offer failed", error);
      } finally {
        link.making = false;
      }
    };
    pc.onicecandidate = ({ candidate }) => {
      // Grouped, so one connection does not cost dozens of messages.
      link.outbox.push(candidate?.toJSON() ?? null);
      link.timer ??= setTimeout(() => {
        link.timer = undefined;
        this.room.send("sig", { to: id, from, candidates: link.outbox });
        link.outbox = [];
      }, 100);
    };
    pc.ontrack = ({ streams: [stream] }) => {
      if (!stream) return;
      link.streams.set(stream.id, stream);
      stream.onremovetrack = () => this.room.changed();
      this.room.changed();
    };
    pc.onconnectionstatechange = () => {
      if (pc.connectionState === "failed") pc.restartIce();
      if (pc.connectionState === "connected") this.tune();
      this.room.changed();
    };
    pc.onsignalingstatechange = () => {
      if (pc.signalingState === "stable") this.tune();
    };

    for (const stream of [this.face, this.screen]) {
      if (stream) for (const track of stream.getTracks()) pc.addTrack(track, stream);
    }
    return link;
  }

  /** Plain fields: the browser object itself cannot be copied to a channel. */
  private sendDescription(to: string, { localDescription }: RTCPeerConnection) {
    if (!localDescription) return;
    const { type, sdp } = localDescription;
    this.room.send("sig", { to, from: this.room.me.peerId, description: { type, sdp } });
  }

  private async receive(s: Signal) {
    if (this.closed || s?.to !== this.room.me.peerId || typeof s.from !== "string") return;
    const link = this.link(s.from);
    const { pc } = link;
    try {
      if (s.description) {
        const clash = s.description.type === "offer" && (link.making || pc.signalingState !== "stable");
        link.ignoring = !link.polite && clash;
        if (link.ignoring) return;
        await pc.setRemoteDescription(s.description);
        if (s.description.type === "offer") {
          await pc.setLocalDescription();
          this.sendDescription(s.from, pc);
        }
      }
      for (const candidate of s.candidates ?? []) {
        try {
          await pc.addIceCandidate(candidate ?? undefined);
        } catch (error) {
          if (!link.ignoring) throw error;
        }
      }
    } catch (error) {
      if (!this.closed) console.warn("Signal failed", error);
    }
  }

  /** Each extra viewer costs another upload, so share the budget. */
  private tune() {
    const viewers = Math.max(1, this.links.size);
    const faceRate = viewers <= 2 ? 700_000 : viewers <= 4 ? 350_000 : 200_000;
    const screenRate = viewers <= 2 ? 3_000_000 : viewers <= 4 ? 1_500_000 : 900_000;
    for (const { pc } of this.links.values()) {
      for (const sender of pc.getSenders()) {
        if (sender.track?.kind !== "video") continue;
        const params = sender.getParameters();
        if (!params.encodings?.length) continue;
        const rate = this.screen?.getTracks().includes(sender.track) ? screenRate : faceRate;
        if (params.encodings[0].maxBitrate === rate) continue;
        params.encodings[0].maxBitrate = rate;
        sender.setParameters(params).catch(() => {});
      }
    }
  }
}
