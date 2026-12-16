// Things you can tune the receiver to. `bw` is how close (MHz) you need to be to hear it.
export const MIN_FREQ = 24;
export const MAX_FREQ = 1766;

export const stations = [
  { f: 100.0, bw: 0.15, label: 'FM', name: 'FM BROADCAST', mode: 'WFM', fx: 'music' },
  { f: 137.1, bw: 0.05, label: 'NOAA', name: 'NOAA-19 APT', mode: 'FM', fx: 'sat' },
  { f: 145.5, bw: 0.05, label: '2M', name: '2M CALLING', mode: 'NFM', fx: 'cq' },
  { f: 433.92, bw: 0.05, label: '433', name: 'ISM SENSOR', mode: 'OOK', fx: 'sensor' },
  { f: 1090.0, bw: 0.08, label: 'ADS-B', name: 'ADS-B 1090ES', mode: 'PPM', fx: 'plane' },
  { f: 1337.0, bw: 0.05, label: null, name: 'ACCESS GRANTED', mode: '1337', fx: 'leet' },
];

/** Nearest station and how strongly it is received (0..1). */
export function receive(freq) {
  let best = null;
  let strength = 0;
  for (const s of stations) {
    const v = 1 - Math.abs(freq - s.f) / s.bw;
    if (v > strength) {
      strength = v;
      best = s;
    }
  }
  return { station: best, strength, locked: strength > 0.6 };
}

export function nextStation(freq, dir = 1) {
  const sorted = [...stations].sort((a, b) => a.f - b.f);
  if (dir > 0) return sorted.find((s) => s.f > freq + 0.001) ?? sorted[0];
  return [...sorted].reverse().find((s) => s.f < freq - 0.001) ?? sorted[sorted.length - 1];
}
