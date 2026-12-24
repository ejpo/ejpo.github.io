// Tiny signal generator + FFT for the background.
export const FS = 8192; // simulated sample rate (Hz)
export const N = 1024; // FFT size
export const WAVES = ['SIN', 'SQR', 'SAW', 'TRI'];

/** In-place iterative radix-2 FFT. */
export function fft(re, im) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      [re[i], re[j]] = [re[j], re[i]];
      [im[i], im[j]] = [im[j], im[i]];
    }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = (-2 * Math.PI) / len;
    const wr = Math.cos(ang);
    const wi = Math.sin(ang);
    for (let i = 0; i < n; i += len) {
      let cr = 1;
      let ci = 0;
      for (let k = 0; k < len / 2; k++) {
        const a = i + k;
        const b = a + len / 2;
        const tr = re[b] * cr - im[b] * ci;
        const ti = re[b] * ci + im[b] * cr;
        re[b] = re[a] - tr;
        im[b] = im[a] - ti;
        re[a] += tr;
        im[a] += ti;
        const t = cr * wr - ci * wi;
        ci = cr * wi + ci * wr;
        cr = t;
      }
    }
  }
}

export const hann = Float64Array.from({ length: N }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (N - 1)));

/** Band-limited harmonic recipe for a waveform: [[harmonic, amplitude], ...] */
export function harmonics(wave, f0) {
  const max = Math.min(64, Math.floor(FS / 2 / f0));
  const out = [];
  for (let k = 1; k <= max; k++) {
    if (wave === 'SIN') { if (k === 1) out.push([1, 1]); break; }
    if (wave === 'SQR' && k % 2) out.push([k, 4 / (Math.PI * k)]);
    if (wave === 'SAW') out.push([k, ((k % 2 ? 1 : -1) * 2) / (Math.PI * k)]);
    if (wave === 'TRI' && k % 2) out.push([k, ((((k - 1) / 2) % 2 ? -1 : 1) * 8) / (Math.PI * Math.PI * k * k)]);
  }
  return out;
}
