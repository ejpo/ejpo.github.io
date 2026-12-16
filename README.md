# ejpo.io

Landing page: an interactive signal-processing background (signal generator, live FFT, spectrogram,
oscilloscope) with a randomly generated 3D avatar in the middle that follows the cursor and reacts to the signal.
Built with [Svelte 5](https://svelte.dev), [Vite](https://vite.dev) and [three.js](https://threejs.org),
deployed to GitHub Pages by `.github/workflows/deploy.yml`.

```sh
npm install
npm run dev      # local dev server
npm test         # unit tests (signal features, trait stability, every 3D part builds, behaviour)
npm run build    # static output in dist/
```

## Customising the avatar

Everything is in **`src/lib/avatar/traits.js`**:

| Block | Controls |
|---|---|
| `ME` | fixed features: skin/eye/hair colours and `shape` (head size, jaw, eye spacing and size, brow/nose/mouth position, ear size, neck, shoulders, arm lengths/thickness, hand size) |
| `HAIR_STYLES` | hairline (front/side/back elevation), volume, fringe teeth, parting, spikes, quiff, curls, back length, bun |
| `HATS` | where each hat sits, thickness, cuffs, brims, pompom chance, random tilt range |
| `GLASSES` | size, frame/lens colours, lens opacity |
| `TOPS` | neckline (crew, v, hood, zip, collar, turtle, jacket), pattern (check, stripes), logo, sleeves (short/long), hood size |
| `FACIAL` | stubble/beard coverage and thickness, mustache and goatee size |
| `MOUTHS` | resting expressions (smile, open, width, skew, teeth) |
| `PERSONALITY` | ranges for energy, curiosity, fidgeting and snappiness |

Angles on the head are degrees: elevation 0 is eye level, 90 the crown; azimuth 0 is the nose.

Each outfit has a seed shown under the avatar: `ejpo.io/#<seed>` reloads it. When changing `generate()`,
add new random draws at the end so existing seeds keep their look (the tests check this).

Preview helpers (URL query):

- `?hair=afro&hat=none&glasses=pixel&top=hoodie&facial=beard&mouth=grin` pins parts
- `?cam=6,2,7` moves the 3D camera to inspect parts from another angle
- `?svg` forces the 2D SVG avatar (also used automatically without WebGL)

## How it reacts

| Input | Reaction |
|---|---|
| cursor | eyes, then head, then torso turn to follow it; looks around / glances at the knobs / scratches its head when idle; waves hello on load and when you come back |
| loudness | bob, lip-sync and dancing arms; WAVE sets the style: SIN sway · SQR robotic steps · SAW ramping lean · TRI bounce |
| FM | sways with the vibrato |
| NOISE | shivers, squints, hugs itself and glitches |
| cursor tone pitch | high: raised brows and "ooh" · low: frown |
| cursor near the top (very loud) | covers its ears, winces, ducks and grits teeth |
| click (ping) | flinches with hands up, blinks, hair and hat jiggle |
| cursor tone on a harmonic of the generator | grins, nods and cheers |

## Layout

- `src/lib/signal/`: synth + FFT + per-frame features (`synth.js`, pure), the shared loop (`engine.js`), audio
- `src/lib/background/Background.svelte`: draws the background from the engine
- `src/lib/avatar/3d/`: `build.js` (rig + hand targets), `parts/` (face, hair, hats, glasses, tops, arms with two-bone IK), `behaviour.js` (signal → pose),
  `motion.js` (springs), `AvatarStage.svelte` (renderer, lazy-loaded)
- `src/lib/avatar/svg/Avatar.svelte`: 2D fallback
- `public/`: copied as-is (CNAME, favicons)

Pages must be set to deploy from **GitHub Actions** (Settings → Pages → Source).
