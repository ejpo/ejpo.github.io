<script>
  import { onMount } from 'svelte';
  import Background from './lib/background/Background.svelte';
  import SigGen from './lib/SigGen.svelte';
  import SvgAvatar from './lib/avatar/svg/Avatar.svelte';
  import { generate, randomSeed } from './lib/avatar/traits.js';
  import { start, subscribe } from './lib/signal/engine.js';

  const params = $state({ wave: 'SQR', freq: 220, fm: 0.15, noise: 0.08 });

  // ?hair=afro&hat=none&glasses=pixel&top=hoodie&facial=beard&mouth=grin pins parts (handy for previewing)
  const query = new URLSearchParams(location.search);
  const PINNED = ['hair', 'hat', 'glasses', 'top', 'facial', 'mouth'];
  const make = (seed) => {
    const t = generate(seed);
    for (const k of PINNED) if (query.has(k)) t[k] = query.get(k) === 'none' ? null : query.get(k);
    return t;
  };
  const fromHash = parseInt(location.hash.slice(1), 16);
  let traits = $state(make(Number.isFinite(fromHash) ? fromHash : randomSeed()));
  let seedHex = $derived(traits.seed.toString(16).padStart(6, '0').toUpperCase());

  function reroll() {
    traits = make(randomSeed());
    history.replaceState(null, '', `#${seedHex.toLowerCase()}`);
  }

  // 3D avatar is loaded after first paint; the SVG one shows until it's ready (and stays if WebGL fails)
  const want3d = !new URLSearchParams(location.search).has('svg');
  let Stage = $state(null);
  let ready3d = $state(false);

  let level = $state(0);
  let look = $state({ x: 0, y: 0 });
  let circle = $state();

  onMount(() => {
    const stop = start(params);
    const off = subscribe((fr) => {
      level = fr.rms;
      if (ready3d || !circle) return;
      const r = circle.getBoundingClientRect();
      look = {
        x: (fr.pointer.x - (r.left + r.width / 2)) / (r.width * 0.9),
        y: (fr.pointer.y - (r.top + r.height * 0.45)) / (r.height * 0.9),
      };
    });
    if (want3d && hasWebGL()) {
      import('./lib/avatar/3d/AvatarStage.svelte').then((m) => (Stage = m.default)).catch(() => {});
    }
    return () => { off(); stop(); };
  });

  function hasWebGL() {
    try {
      return !!document.createElement('canvas').getContext('webgl2');
    } catch {
      return false;
    }
  }

  function onkeydown(e) {
    if (e.key.toLowerCase() === 'r' && !e.metaKey && !e.ctrlKey && e.target === document.body) reroll();
  }
</script>

<svelte:window {onkeydown} />

<Background />

<main>
  <h1 class="sr-only">Ethan O'Donnell</h1>
  <div class="stage" style="--lvl: {Math.min(1, level / 1.2)}; --ring: {traits.ring}">
    <div class="ring" aria-hidden="true"></div>
    <button class="circle" bind:this={circle} onclick={reroll} aria-label="Randomise outfit">
      {#if !ready3d}
        {#key traits.seed}
          <div class="pop"><SvgAvatar t={traits} {look} /></div>
        {/key}
      {/if}
      {#if Stage}
        <div class="three" class:show={ready3d}>
          <Stage {traits} onready={() => (ready3d = true)} onfail={() => { Stage = null; ready3d = false; }} />
        </div>
      {/if}
    </button>
    <span class="seed" aria-live="polite">ID #{seedHex}</span>
  </div>
</main>

<SigGen {params} />
<p class="hint">move to add a tone · find a harmonic · click to ping · click me (or R) for a new outfit</p>

<style>
  main {
    position: relative;
    z-index: 1;
    min-height: 100vh;
    min-height: 100dvh;
    display: grid;
    place-items: center;
    pointer-events: none;
  }
  .stage {
    position: relative;
    width: min(340px, 64vw, 52vh);
    aspect-ratio: 1;
    pointer-events: none;
  }
  .ring {
    position: absolute;
    inset: -14px;
    border-radius: 50%;
    background: repeating-conic-gradient(from 0deg, var(--ring) 0 0.6deg, transparent 0.6deg 6deg);
    mask: radial-gradient(circle, transparent 66%, #000 67%, #000 70%, transparent 71%);
    -webkit-mask: radial-gradient(circle, transparent 66%, #000 67%, #000 70%, transparent 71%);
    opacity: calc(0.35 + var(--lvl) * 0.65);
    transform: scale(calc(1 + var(--lvl) * 0.04));
    animation: spin 40s linear infinite;
  }
  .circle {
    position: absolute;
    inset: 0;
    padding: 0;
    border: 3px solid var(--ring);
    border-radius: 50%;
    overflow: hidden;
    cursor: pointer;
    pointer-events: auto;
    background: radial-gradient(circle at 50% 38%, #1d2630, #0c1015 70%);
    box-shadow:
      0 0 calc(18px + var(--lvl) * 40px) color-mix(in srgb, var(--ring) 55%, transparent),
      0 20px 50px rgba(0, 0, 0, 0.6),
      inset 0 0 30px rgba(0, 0, 0, 0.6);
    transition: border-color 300ms;
  }
  .pop { width: 100%; height: 100%; animation: pop 380ms cubic-bezier(0.3, 1.5, 0.5, 1); }
  .three { position: absolute; inset: 0; opacity: 0; transition: opacity 300ms; }
  .three.show { opacity: 1; }
  .seed {
    position: absolute;
    left: 50%;
    top: calc(100% + 26px);
    transform: translateX(-50%);
    font-size: 11px;
    letter-spacing: 0.25em;
    color: var(--ring);
    white-space: nowrap;
    text-shadow: 0 0 8px var(--ring);
  }
  .hint {
    position: fixed;
    z-index: 1;
    top: 14px;
    left: 0;
    right: 0;
    margin: 0;
    text-align: center;
    font-size: 10px;
    letter-spacing: 0.15em;
    color: rgba(201, 206, 214, 0.45);
    pointer-events: none;
    padding: 0 12px;
  }
  .sr-only {
    position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px;
    overflow: hidden; clip: rect(0, 0, 0, 0); white-space: nowrap; border: 0;
  }
  @keyframes spin { to { rotate: 360deg; } }
  @keyframes pop { from { transform: scale(0.85); opacity: 0; filter: brightness(2.5); } }
  @media (prefers-reduced-motion: reduce) {
    .ring, .pop { animation: none; }
  }
</style>
