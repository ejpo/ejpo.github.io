# ejpo.io

Landing page: an interactive signal-processing background (a waveform generator, live FFT,
spectrogram and oscilloscope) with a randomly dressed SVG avatar in the middle.
Built with [Svelte 5](https://svelte.dev) + [Vite](https://vite.dev), deployed to GitHub Pages by
`.github/workflows/deploy.yml`.

```sh
npm install
npm run dev      # local dev server
npm run build    # static output in dist/
```

- `src/lib/avatar/traits.js`: the generator. `ME` holds the fixed features (skin, eyes, hair colours);
  the lists hold the randomised hairstyles, hats, glasses, tops and so on.
- `src/lib/avatar/Avatar.svelte`: the SVG drawing of each part
- `src/lib/Background.svelte` / `src/lib/dsp.js`: the signal generator, FFT and canvas rendering
- `src/lib/SigGen.svelte`: the knob panel (+ optional WebAudio in `src/lib/audio.js`)
- `public/`: copied as-is (CNAME, favicons)

Each outfit has a seed shown under the avatar; `ejpo.io/#<seed>` reloads that exact outfit.

Pages must be set to deploy from **GitHub Actions** (Settings → Pages → Source).
