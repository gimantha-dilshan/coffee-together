let audio: AudioContext | null = null;

// Each tone: pitch, start in seconds, loudness.
const SOUNDS = {
  /** Two cups touch. */
  note: [[1180, 0, 0.12], [1770, 0.05, 0.06]],
  /** Up for hello, down for goodbye. */
  joined: [[523, 0, 0.13], [784, 0.14, 0.13]],
  left: [[587, 0, 0.09], [392, 0.14, 0.09]],
} as const;
let last = 0;

/** Browsers may refuse before the first click; then it stays silent. */
export function play(sound: keyof typeof SOUNDS) {
  // Ten notes at once should not sound like a dropped tray.
  if (Date.now() - last < 200) return;
  last = Date.now();
  try {
    audio ??= new AudioContext();
    void audio.resume();
    const start = audio.currentTime;
    for (const [hz, wait, loud] of SOUNDS[sound]) {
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

/** On, unless this person switched it off. */
const KEY = "st:sound";
export function soundOn() {
  try {
    return localStorage.getItem(KEY) !== "off";
  } catch {
    return true;
  }
}
export function keepSound(on: boolean) {
  try {
    localStorage.setItem(KEY, on ? "on" : "off");
  } catch {}
}
