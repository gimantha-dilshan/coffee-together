let audio: AudioContext | null = null;

/** A short, soft clink. Browsers may refuse before the first click; then it stays silent. */
export function clink() {
  try {
    audio ??= new AudioContext();
    void audio.resume();
    const start = audio.currentTime;
    for (const [hz, wait, loud] of [[1180, 0, 0.05], [1770, 0.05, 0.025]]) {
      const tone = audio.createOscillator(), volume = audio.createGain();
      tone.frequency.value = hz;
      volume.gain.setValueAtTime(0, start + wait);
      volume.gain.linearRampToValueAtTime(loud, start + wait + 0.008);
      volume.gain.exponentialRampToValueAtTime(0.0001, start + wait + 0.4);
      tone.connect(volume).connect(audio.destination);
      tone.start(start + wait);
      tone.stop(start + wait + 0.45);
    }
  } catch {}
}

const KEY = "st:sound";
export function soundOn() {
  try {
    return localStorage.getItem(KEY) === "on";
  } catch {
    return false;
  }
}
export function keepSound(on: boolean) {
  try {
    localStorage.setItem(KEY, on ? "on" : "off");
  } catch {}
}
