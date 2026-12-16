<script>
  import Avatar from './Avatar.svelte';
  import Waterfall from './Waterfall.svelte';

  let { freq, on, booting, station, locked, strength } = $props();

  let fx = $derived(on && !booting && locked ? station.fx : null);

  // Animation clock for flying objects
  let t = $state(0);
  $effect(() => {
    if (!fx) return;
    const start = performance.now();
    let raf;
    const tick = (now) => {
      t = (now - start) / 1000;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  });

  // Pointer tracking for the avatar's eyes
  let avatarEl = $state();
  let pointer = $state({ x: 0, y: 0.2 });
  function onpointermove(e) {
    if (!avatarEl) return;
    const r = avatarEl.getBoundingClientRect();
    pointer = {
      x: (e.clientX - (r.left + r.width / 2)) / 260,
      y: (e.clientY - (r.top + r.height * 0.45)) / 260,
    };
  }

  let planePhase = $derived((t / 5) % 1);
  let satPhase = $derived((t / 7) % 1);
  let plane = $derived({ x: -30 + planePhase * 380, y: 52 - planePhase * 22 });
  let sat = $derived({ x: -20 + satPhase * 360, y: 70 - Math.sin(satPhase * Math.PI) * 52 });

  let look = $derived(
    fx === 'plane' ? { x: (plane.x - 160) / 120, y: -0.9 }
    : fx === 'sat' ? { x: (sat.x - 160) / 120, y: -1 }
    : fx === 'cq' || fx === 'sensor' ? { x: 0.15, y: 0.1 }
    : pointer,
  );
  let mood = $derived(
    { music: 'music', cq: 'talk', plane: 'wow', sat: 'wow', sensor: 'sensor', leet: 'leet' }[fx] ?? 'idle',
  );

  const bootLines = ['EJPO-SDR v2.6', 'RTL2832U ......... OK', 'R820T2 TUNER ..... OK', 'CAL PPM .......... +1', 'READY_'];
  const cq = 'CQ CQ DE EJPO';
  let cqShown = $derived(cq.slice(0, Math.floor((t * 10) % (cq.length + 12))));
  let noise = $derived(on && !booting ? (1 - Math.max(0, strength)) * 0.28 : 0);
</script>

<svelte:window {onpointermove} />

<div class="screen" class:on class:leet={fx === 'leet'}>
  <div class="tube">
    <div class="wf"><Waterfall center={freq} {on} /></div>
    <div class="tuned-line"></div>

    {#if on && !booting}
      <div class="avatar" bind:this={avatarEl}>
        <Avatar {look} {mood} />
      </div>
    {/if}

    {#if fx}
      <svg class="fx" viewBox="0 0 320 240" aria-hidden="true">
        {#if fx === 'music'}
          {#each [0, 1, 2, 3] as i}
            {@const p = (t * 0.45 + i / 4) % 1}
            <text x={i % 2 ? 250 + Math.sin(p * 6 + i) * 10 : 58 + Math.sin(p * 6 + i) * 10} y={190 - p * 170} opacity={1 - p} class="note">{i % 2 ? '♫' : '♪'}</text>
          {/each}
        {:else if fx === 'plane'}
          <g transform="translate({plane.x} {plane.y}) rotate(-8)">
            <path class="obj" d="M-18 0 L14 -2 Q22 0 14 2 Z M-4 -1 L-10 -14 L-4 -14 L6 -1 Z M-4 1 L-10 14 L-4 14 L6 1 Z M-16 -1 L-20 -7 L-16 -7 L-12 -1 Z" />
            <text class="tag" x="-18" y="-18">4CA2F1 FL350</text>
          </g>
        {:else if fx === 'sat'}
          <g transform="translate({sat.x} {sat.y}) rotate({t * 20})">
            <rect class="obj" x="-5" y="-5" width="10" height="10" />
            <rect class="panel" x="-24" y="-4" width="15" height="8" />
            <rect class="panel" x="9" y="-4" width="15" height="8" />
          </g>
          <text class="tag" x="12" y="228">APT 2400Hz · LINE {Math.floor(t * 2) % 1000}</text>
        {:else if fx === 'cq'}
          <g transform="translate(184 26)">
            <path class="bubble" d="M0 0 H124 V34 H28 L14 48 L16 34 H0 Z" />
            <text class="say" x="8" y="22">{cqShown}<tspan class="cursor">▌</tspan></text>
          </g>
        {:else if fx === 'sensor'}
          <g transform="translate(206 22)">
            <path class="bubble" d="M0 0 H104 V52 H24 L12 66 L14 52 H0 Z" />
            <text class="say" x="8" y="20">TEMP 21.4°C</text>
            <text class="say" x="8" y="40">HUM  48%</text>
          </g>
        {:else if fx === 'leet'}
          <text class="say big" x="160" y="30" text-anchor="middle">ACCESS GRANTED</text>
        {/if}
      </svg>
    {/if}

    {#if on && booting}
      <div class="boot">
        {#each bootLines as line, i}
          <div style="animation-delay: {i * 220}ms">{line}</div>
        {/each}
      </div>
    {/if}

    <div class="noise" style="opacity: {noise}"></div>
    <div class="scanlines"></div>
    <div class="glass"></div>
  </div>
</div>

<style>
  .screen {
    position: relative;
    border-radius: 18px;
    padding: 10px;
    background: #0a0b0d;
    box-shadow: inset 0 2px 6px rgba(0, 0, 0, 0.9), 0 1px 0 rgba(255, 255, 255, 0.06);
  }
  .tube {
    position: relative;
    aspect-ratio: 4 / 3;
    border-radius: 12px;
    overflow: hidden;
    background: #010402;
    transform: scale(1, 0.004);
    filter: brightness(3);
    opacity: 0;
    transition: transform 380ms cubic-bezier(0.2, 0.9, 0.2, 1), filter 600ms, opacity 120ms;
  }
  .on .tube { transform: none; filter: none; opacity: 1; }

  .wf { position: absolute; inset: 0; opacity: 0.38; }
  .tuned-line {
    position: absolute; top: 0; bottom: 0; left: 50%; width: 1px;
    background: linear-gradient(transparent, rgba(255, 122, 47, 0.6) 20%, rgba(255, 122, 47, 0.6) 80%, transparent);
  }
  .avatar {
    position: absolute;
    left: 50%;
    bottom: 0;
    width: 62%;
    aspect-ratio: 200 / 220;
    transform: translateX(-50%);
    animation: appear 500ms ease-out;
  }
  .fx { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; }
  .note { fill: var(--phosphor); font-size: 26px; filter: drop-shadow(0 0 4px var(--phosphor)); }
  .obj { fill: var(--phosphor); filter: drop-shadow(0 0 4px var(--phosphor)); }
  .panel { fill: #0a2618; stroke: var(--phosphor); stroke-width: 1.5; }
  .tag { fill: var(--accent); font: 9px var(--mono); }
  .bubble { fill: rgba(2, 16, 8, 0.85); stroke: var(--phosphor); stroke-width: 2; }
  .say { fill: var(--phosphor); font: bold 13px var(--mono); letter-spacing: 0.04em; }
  .say.big { font-size: 20px; filter: drop-shadow(0 0 6px var(--phosphor)); animation: flicker 1.2s steps(2) infinite; }
  .cursor { animation: flicker 0.6s steps(1) infinite; }

  .boot {
    position: absolute; inset: 0; padding: 16px 18px;
    color: var(--phosphor); font-size: clamp(10px, 3vw, 13px); line-height: 1.6;
    text-shadow: 0 0 6px var(--phosphor);
  }
  .boot div { opacity: 0; animation: line 1ms forwards; }

  .leet .wf { filter: hue-rotate(-30deg) saturate(1.6); opacity: 0.6; }
  .leet .tube { animation: glitch 2.4s infinite; }

  .noise {
    position: absolute; inset: -20px;
    background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='1.2' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 0.5 0 0 0 0 1 0 0 0 0 0.7 0 0 0 1.4 -0.2'/%3E%3C/filter%3E%3Crect width='160' height='160' filter='url(%23n)'/%3E%3C/svg%3E");
    animation: static 0.25s steps(4) infinite;
    pointer-events: none;
    transition: opacity 150ms;
    mix-blend-mode: screen;
  }
  .scanlines {
    position: absolute; inset: 0; pointer-events: none;
    background: repeating-linear-gradient(to bottom, rgba(0, 0, 0, 0.28) 0 1px, transparent 1px 3px);
  }
  .glass {
    position: absolute; inset: 0; pointer-events: none; border-radius: 12px;
    background: radial-gradient(ellipse at 30% 15%, rgba(255, 255, 255, 0.09), transparent 45%);
    box-shadow: inset 0 0 40px rgba(0, 0, 0, 0.85), inset 0 0 8px rgba(125, 255, 176, 0.15);
  }

  @keyframes appear { from { opacity: 0; transform: translateX(-50%) translateY(12px); } }
  @keyframes line { to { opacity: 1; } }
  @keyframes flicker { 50% { opacity: 0.4; } }
  @keyframes static {
    0% { transform: translate(0, 0); } 25% { transform: translate(-10px, 6px); }
    50% { transform: translate(7px, -9px); } 75% { transform: translate(-4px, -3px); }
  }
  @keyframes glitch {
    0%, 92%, 100% { transform: none; }
    93% { transform: translateX(3px) skewX(2deg); }
    95% { transform: translateX(-4px); }
    97% { transform: translateX(2px) skewX(-1deg); }
  }
  @media (prefers-reduced-motion: reduce) {
    .noise, .leet .tube, .say.big, .avatar { animation: none; }
  }
</style>
