// How a shared screen is packed for the trip. Measured at 720p and 24 frames:
// AV1 with the "detail" hint looks as good at 2 Mbps as H264 does at 4, and
// keeps small text clean at a fifth of the data. It costs more work, so a
// computer that cannot keep up, or has many viewers, uses H264. So does a fast
// film on a very slow connection (under about 0.6 Mbps), where AV1 drops frames.

type Codec = { mimeType: string };
const rank = (c: Codec) => {
  const at = ["video/av1", "video/h264"].indexOf(c.mimeType.toLowerCase());
  return at < 0 ? 2 : at;
};
/** Best first. The two browsers settle on the first one both know. */
export const orderCodecs = <T extends Codec>(codecs: T[]): T[] => [...codecs].sort((a, b) => rank(a) - rank(b));

/** Asks for stereo sound. Without this a browser mixes a shared film down to one channel. */
export function wantStereo(sdp = ""): string {
  const opus = [...sdp.matchAll(/^a=rtpmap:(\d+) opus\//gim)].map((m) => m[1]);
  return sdp.replace(/^a=fmtp:(\d+) (.*?)(\r?)$/gm, (line, id, rest, end) =>
    opus.includes(id) && !/(^|;)\s*stereo=/.test(rest) ? `a=fmtp:${id} ${rest};stereo=1${end}` : line);
}

export type Work = { frames: number; seconds: number; source: number; limit?: string };
/** At 24 frames a second there are 41 ms for each one, and the computer has other things to do. */
export function tooMuchWork(before: Work | undefined, after: Work): boolean {
  if (after.limit === "cpu") return true;
  const frames = after.frames - (before?.frames ?? 0);
  return !!before && frames > 10 && ((after.seconds - before.seconds) / frames) * 1000 > 32;
}
/** The connection lets through far fewer frames than the screen gives. A still screen gives few, and that is fine. */
export function choppy(before: Work | undefined, after: Work): boolean {
  if (!before || after.limit !== "bandwidth") return false;
  const given = after.source - before.source;
  return given > 20 && after.frames - before.frames < given * 0.6;
}
