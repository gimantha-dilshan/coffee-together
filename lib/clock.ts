// Phones and laptops disagree about the time, sometimes by seconds.
// Everyone measures their offset from our server and uses that clock.
let offset = 0;

export const now = () => Date.now() + offset;

export async function syncClock(): Promise<void> {
  let bestTrip = Infinity;
  for (let i = 0; i < 4; i++) {
    const sent = Date.now();
    try {
      const res = await fetch("/api/time", { cache: "no-store", signal: AbortSignal.timeout(3000) });
      const { t } = (await res.json()) as { t: number };
      const trip = Date.now() - sent;
      if (Number.isFinite(t) && trip < bestTrip) {
        bestTrip = trip;
        offset = t + trip / 2 - Date.now();
      }
    } catch {
      return;
    }
  }
}
