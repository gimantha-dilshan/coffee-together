import { STUN, type IceServer } from "./ice.ts";
import { randomId } from "./code.ts";
import { headCount, MAX_SHARE } from "./limits.ts";
import { choppy, orderCodecs, tooMuchWork, wantStereo, type Work } from "./share.ts";
import type { Room, View } from "./room.ts";

type Signal = {
  to: string;
  from: string;
  /** The sender's end of the connection, and the end of ours it is talking to. */
  end: string;
  re?: string;
  description?: RTCSessionDescriptionInit;
  candidates?: (RTCIceCandidateInit | null)[];
};
type Link = {
  end: string;
  theirs?: string;
  queue: Promise<void>;
  pc: RTCPeerConnection;
  polite: boolean;
  making: boolean;
  ignoring: boolean;
  streams: Map<string, MediaStream>;
  outbox: (RTCIceCandidateInit | null)[];
  timer?: ReturnType<typeof setTimeout>;
};
/** Outlives a link, because a stuck link is replaced by a new one. */
type Health = { tries: number; trouble: boolean; timer?: ReturnType<typeof setTimeout> };

/** How long a link may take before we try another way. */
const PATIENCE = 12_000;
/** Six people, and room for tabs they left a moment ago. */
const MAX_LINKS = 15;
/** Early signals we keep, per person and for how many people. */
const EARLY = { each: 40, people: 10 };

export const TOO_MANY = "Screen sharing works with two people in the room.";
export const CUT_SHORT = "Sharing stopped. It works only with two people in the room.";

/**
 * Voice and screens go straight from browser to browser. Each
 * pair of people holds one connection, using "perfect negotiation" so
 * both sides can add or drop tracks at any time.
 */
export class Mesh {
  voice: MediaStream;
  screen: MediaStream | null = null;
  /** Why sharing was refused or cut short. Goes away once there is room for it again. */
  limit = "";
  /** Where the room goes when the sharing ends. */
  private before: View = "watch";
  private room: Room;
  private ice: IceServer[];
  private loadIce: () => Promise<IceServer[]>;
  private links = new Map<string, Link>();
  private health = new Map<string, Health>();
  private seen = new Set<string>();
  /** Signals from people who are not at the table yet, or never will be. */
  private early = new Map<string, Signal[]>();
  private off: (() => void)[] = [];
  private closed = false;
  /** This computer is too slow for AV1. */
  private slow = false;
  /** This share moves too much for the connection as it is now. */
  private rush = false;
  private strain?: ReturnType<typeof setInterval>;

  constructor(room: Room, ice: IceServer[], loadIce: () => Promise<IceServer[]>) {
    this.room = room;
    this.ice = ice;
    this.loadIce = loadIce;
    this.voice = new MediaStream();
    this.off.push(room.on("sig", (s) => this.receive(s)));
    this.off.push(room.subscribe(() => this.matchPeers()));
  }

  close() {
    this.closed = true;
    clearInterval(this.strain);
    this.off.forEach((fn) => fn());
    for (const id of [...this.links.keys()]) this.forget(id);
    for (const t of [...this.voice.getTracks(), ...(this.screen?.getTracks() ?? [])]) t.stop();
  }

  streamOf(peerId: string, streamId: string | null | undefined) {
    return streamId ? this.links.get(peerId)?.streams.get(streamId) : undefined;
  }
  stateOf(peerId: string) {
    return this.links.get(peerId)?.pc.connectionState;
  }

  /** Something should be playing between us, and we could not get it across. */
  blocked(peerId: string) {
    const live = [peerId, this.room.me.peerId].some((id) => {
      const m = this.room.media(id);
      return m && (m.mic || m.screen);
    });
    return !!live && !!this.health.get(peerId)?.trouble;
  }

  get micOn() {
    return this.voice.getAudioTracks().some((t) => t.enabled);
  }

  async setMic(on: boolean) {
    let [track] = this.voice.getAudioTracks();
    if (on && !track) {
      const got = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      });
      [track] = got.getAudioTracks();
      if (this.closed || this.voice.getAudioTracks().length) return track.stop();
      track.onended = () => {
        this.remove(this.voice, track);
        this.publish();
      };
      this.add(this.voice, track);
    }
    if (track) track.enabled = on;
    this.publish();
  }

  /** Too many people here for a shared screen. */
  get crowded() {
    return headCount(this.room.peers) > MAX_SHARE;
  }

  async startScreen() {
    this.limit = this.crowded ? TOO_MANY : "";
    if (this.limit) return this.room.changed();
    const stream = await navigator.mediaDevices.getDisplayMedia({
      // 720p at film speed: clear enough, and light enough for slow connections.
      video: { width: { max: 1280 }, height: { max: 720 }, frameRate: { ideal: 24, max: 24 } },
      audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
    });
    // Someone may have come in while the picker was open.
    if (!this.closed && this.crowded) this.limit = TOO_MANY;
    if (this.closed || this.screen || this.crowded) {
      stream.getTracks().forEach((t) => t.stop());
      return this.room.changed();
    }
    const [video] = stream.getVideoTracks();
    // Clean edges and text. Films come out as good or better this way too.
    video.contentHint = "detail";
    this.rush = false;
    video.onended = () => this.stopScreen();
    this.screen = stream;
    for (const track of stream.getTracks()) this.addToLinks(stream, track);
    this.watchStrain();
    if (this.room.tv.playing) this.room.setTv({ playing: false });
    this.publish();
    if (this.room.view !== "screen") this.before = this.room.view;
    this.room.set("view", "screen");
  }

  stopScreen() {
    const stream = this.screen;
    if (!stream) return;
    this.screen = null;
    clearInterval(this.strain);
    for (const track of stream.getTracks()) this.remove(stream, track);
    this.publish();
    // When the room got too full, any other share is stopping too.
    const others = !this.crowded && this.room.peers.some((p) => p.peerId !== this.room.me.peerId && this.room.media(p.peerId)?.screen);
    if (!others && this.room.view === "screen") this.room.set("view", this.before);
  }

  private publish() {
    if (this.closed) return;
    this.room.set(`media:${this.room.me.peerId}`, {
      mic: this.micOn,
      stream: this.voice.id,
      screen: this.screen?.id ?? null,
    });
  }

  private add(stream: MediaStream, track: MediaStreamTrack) {
    stream.addTrack(track);
    this.addToLinks(stream, track);
  }
  private addToLinks(stream: MediaStream, track: MediaStreamTrack) {
    for (const { pc } of this.links.values()) this.send(pc, track, stream);
  }
  private send(pc: RTCPeerConnection, track: MediaStreamTrack, stream: MediaStream) {
    const sender = pc.addTrack(track, stream);
    if (track.kind !== "video") return;
    try {
      const codecs = RTCRtpReceiver.getCapabilities("video")?.codecs ?? [];
      const line = pc.getTransceivers().find((t) => t.sender === sender);
      if (codecs.length) line?.setCodecPreferences(orderCodecs(codecs));
    } catch {} // The browser's own choice works too.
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
    if (!this.crowded) this.limit = "";
    else if (this.screen) {
      this.limit = CUT_SHORT;
      this.stopScreen();
    }
    const here = new Set<string>();
    for (const peerId of this.present()) {
      here.add(peerId);
      this.seen.add(peerId);
      this.link(peerId);
    }
    for (const id of [...this.links.keys()]) if (this.seen.has(id) && !here.has(id)) this.forget(id);
    for (const [id, signals] of this.early) {
      if (!here.has(id)) continue;
      this.early.delete(id);
      signals.forEach((s) => this.receive(s));
    }
  }

  private present() {
    return this.room.peers.map((p) => p.peerId).filter((id) => id !== this.room.me.peerId).slice(0, MAX_LINKS);
  }

  private forget(id: string) {
    clearTimeout(this.health.get(id)?.timer);
    this.health.delete(id);
    this.drop(id);
  }

  private drop(id: string) {
    const link = this.links.get(id);
    if (!link) return;
    clearTimeout(link.timer);
    this.links.delete(id);
    link.pc.close();
  }

  private healthOf(id: string): Health {
    const h = this.health.get(id) ?? { tries: 0, trouble: false };
    this.health.set(id, h);
    return h;
  }

  /** Looks again later. Whoever is still cut off by then tries another way. */
  private watch(id: string, wait: number) {
    const h = this.healthOf(id);
    clearTimeout(h.timer);
    h.timer = setTimeout(() => {
      h.timer = undefined;
      void this.retry(id);
    }, wait);
  }

  /** Connected, and no change of tracks is waiting for an answer that got lost. */
  private settled({ pc }: Link) {
    return pc.connectionState === "connected" && pc.signalingState === "stable";
  }

  private async retry(id: string) {
    const old = this.links.get(id);
    if (this.closed || !old) return;
    if (this.settled(old)) return void this.health.delete(id);
    const h = this.healthOf(id);
    h.tries++;
    h.trouble = old.pc.connectionState !== "connected";
    // Both ends retry. Different waits keep them from doing it in step.
    this.watch(id, Math.min(30_000, PATIENCE * 2 ** (h.tries - 1)) + (old.polite ? 5000 : 0));
    this.room.changed();
    if (h.tries === 1 && old.pc.signalingState === "stable" && old.pc.remoteDescription) return old.pc.restartIce();
    // Relay logins run out, so a fresh start also gets fresh servers.
    const ice = await this.loadIce();
    if (this.closed || this.links.get(id) !== old || this.settled(old)) return;
    this.ice = ice;
    this.drop(id);
    this.link(id);
  }

  private connect(): RTCPeerConnection {
    try {
      return new RTCPeerConnection({ iceServers: this.ice });
    } catch (error) {
      console.warn("Call servers refused", error);
      this.ice = STUN;
      return new RTCPeerConnection({ iceServers: STUN });
    }
  }

  private link(id: string): Link {
    const existing = this.links.get(id);
    if (existing) return existing;
    const pc = this.connect();
    const link: Link = {
      end: randomId(8), queue: Promise.resolve(), pc, polite: this.room.me.peerId > id, making: false, ignoring: false, streams: new Map(), outbox: [],
    };
    this.links.set(id, link);

    pc.onnegotiationneeded = async () => {
      if (!this.healthOf(id).timer) this.watch(id, PATIENCE);
      try {
        link.making = true;
        const offer = await pc.createOffer();
        // Their offer came first. The browser asks again once that one is settled.
        if (pc.signalingState !== "stable") return;
        await pc.setLocalDescription({ type: "offer", sdp: wantStereo(offer.sdp) });
        this.sendDescription(id, link);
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
        this.signal(id, link, { candidates: link.outbox });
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
      if (this.links.get(id) !== link) return;
      const h = this.healthOf(id);
      if (pc.connectionState === "connected") {
        clearTimeout(h.timer);
        this.health.delete(id);
        this.tune();
      }
      // A short drop often heals by itself. A failed link never does.
      if (pc.connectionState === "disconnected") this.watch(id, 6000);
      if (pc.connectionState === "failed" && !h.tries) void this.retry(id);
      this.room.changed();
    };
    pc.onsignalingstatechange = () => {
      if (pc.signalingState === "stable") this.tune();
    };

    for (const stream of [this.voice, this.screen]) {
      if (stream) for (const track of stream.getTracks()) this.send(pc, track, stream);
    }
    return link;
  }

  /** Plain fields: the browser object itself cannot be copied to a channel. */
  private sendDescription(to: string, link: Link) {
    if (!link.pc.localDescription) return;
    const { type, sdp } = link.pc.localDescription;
    this.signal(to, link, { description: { type, sdp } });
  }
  private signal(to: string, link: Link, part: Pick<Signal, "description" | "candidates">) {
    this.room.send("sig", { to, from: this.room.me.peerId, end: link.end, re: link.theirs, ...part } satisfies Signal);
  }

  private receive(s: Signal) {
    if (this.closed || s?.to !== this.room.me.peerId || typeof s.from !== "string" || typeof s.end !== "string") return;
    // Nobody gets a voice or a screen without showing up at the table first.
    if (!this.present().includes(s.from)) return this.keep(s);
    let link = this.link(s.from);
    if (s.re && s.re !== link.end) return; // meant for a connection we have since replaced
    if (link.theirs && link.theirs !== s.end) {
      // They started over, so our end of the old connection is no use.
      this.drop(s.from);
      link = this.link(s.from);
    }
    link.theirs = s.end;
    if (!this.healthOf(s.from).timer && !this.settled(link)) this.watch(s.from, PATIENCE);
    // One at a time, so a route never overtakes the description it belongs to.
    link.queue = link.queue.then(() => this.take(link, s));
  }

  private keep(s: Signal) {
    if (s.from.length > 40) return;
    const list = this.early.get(s.from) ?? [];
    if (!this.early.has(s.from) && this.early.size >= EARLY.people) this.early.delete(this.early.keys().next().value!);
    this.early.set(s.from, [...list, s].slice(-EARLY.each));
  }

  private async take(link: Link, s: Signal) {
    const { pc } = link;
    if (this.links.get(s.from) !== link) return;
    try {
      if (s.description) {
        const clash = s.description.type === "offer" && (link.making || pc.signalingState !== "stable");
        link.ignoring = !link.polite && clash;
        if (link.ignoring) return;
        await pc.setRemoteDescription(s.description);
        if (s.description.type === "offer") {
          const answer = await pc.createAnswer();
          await pc.setLocalDescription({ type: "answer", sdp: wantStereo(answer.sdp) });
          this.sendDescription(s.from, link);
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
      if (this.links.get(s.from) === link) console.warn("Signal failed", error);
    }
  }

  /** Moves to H264 when AV1 is too much for this computer, or drops frames on this connection. */
  private watchStrain() {
    clearInterval(this.strain);
    const seen = new Map<string, Work>();
    let [bad, drops] = [0, 0];
    this.strain = setInterval(async () => {
      const [track] = this.screen?.getVideoTracks() ?? [];
      let [hard, jerky] = [false, false];
      for (const { pc } of this.links.values()) {
        const sender = pc.getSenders().find((s) => s.track && s.track === track);
        if (!sender) continue;
        const stats = await sender.getStats().catch(() => null);
        let source = 0;
        stats?.forEach((r) => { if (r.type === "media-source") source = r.frames ?? 0; });
        stats?.forEach((r) => {
          if (r.type !== "outbound-rtp") return;
          const work: Work = { frames: r.framesEncoded ?? 0, seconds: r.totalEncodeTime ?? 0, source, limit: r.qualityLimitationReason };
          const key = String(r.ssrc);
          if (tooMuchWork(seen.get(key), work)) hard = true;
          if (choppy(seen.get(key), work)) jerky = true;
          seen.set(key, work);
        });
      }
      bad = hard ? bad + 1 : 0;
      drops = jerky ? drops + 1 : 0;
      if (!track || this.screen?.getVideoTracks()[0] !== track || (bad < 2 && drops < 2)) return;
      if (bad >= 2) this.slow = true;
      if (drops >= 2) {
        this.rush = true;
        track.contentHint = "motion";
      }
      clearInterval(this.strain);
      this.tune();
    }, 3000);
  }

  /** Each extra viewer costs another upload, so share the budget. */
  private tune() {
    const viewers = Math.max(1, this.links.size);
    const rate = viewers <= 2 ? 2_000_000 : viewers <= 4 ? 1_200_000 : 800_000;
    // On a slow connection, show fewer frames rather than a blurry picture.
    const keep = "maintain-resolution";
    for (const { pc } of this.links.values()) {
      for (const sender of pc.getSenders()) {
        if (!sender.track) continue;
        const params = sender.getParameters();
        const way: (RTCRtpEncodingParameters & { codec?: RTCRtpCodec }) | undefined = params.encodings?.[0];
        if (!way) continue;
        if (sender.track.kind === "audio") {
          // A film's sound needs more than a voice does.
          const sound = this.voice.getTracks().includes(sender.track) ? 32_000 : 96_000;
          if (way.maxBitrate === sound) continue;
          way.maxBitrate = sound;
        } else {
          const h264 = this.slow || this.rush || viewers > 2 ? params.codecs.find((c) => c.mimeType.toLowerCase() === "video/h264") : undefined;
          if (way.maxBitrate === rate && params.degradationPreference === keep && way.codec?.mimeType === h264?.mimeType) continue;
          way.maxBitrate = rate;
          params.degradationPreference = keep;
          if (h264) way.codec = { mimeType: h264.mimeType, clockRate: h264.clockRate, sdpFmtpLine: h264.sdpFmtpLine };
          else delete way.codec;
        }
        sender.setParameters(params).catch(() => {});
      }
    }
  }
}
