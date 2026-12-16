<script>
  /**
   * Phosphor-style avatar. Headphones with an antenna, messy hair, hoodie.
   * look: {x, y} in -1..1 — where the eyes point.
   * mood: idle | music | talk | wow | sensor | leet
   */
  let { look = { x: 0, y: 0 }, mood = 'idle' } = $props();

  let blinking = $state(false);
  $effect(() => {
    let t;
    const schedule = () => {
      t = setTimeout(() => {
        blinking = true;
        setTimeout(() => (blinking = false), 130);
        schedule();
      }, 2200 + Math.random() * 3500);
    };
    schedule();
    return () => clearTimeout(t);
  });

  const clamp = (v) => Math.max(-1, Math.min(1, v));
  let lx = $derived(clamp(look.x));
  let ly = $derived(clamp(look.y));
  let eyeRy = $derived(blinking ? 0.8 : mood === 'wow' ? 8.5 : 7);
</script>

<svg viewBox="0 0 200 220" class="avatar mood-{mood}" role="img" aria-label="Avatar of Ethan">
  <!-- hoodie -->
  <g class="body">
    <path class="fill-2" d="M26 222 C28 178 58 160 100 160 C142 160 172 178 174 222 Z" />
    <path class="line" d="M70 166 C78 182 122 182 130 166" fill="none" />
    <path class="line" d="M90 176 L88 200 M110 176 L112 200" />
    <circle class="fill-3" cx="88" cy="202" r="2.5" />
    <circle class="fill-3" cx="112" cy="202" r="2.5" />
  </g>

  <g class="head" style="transform: rotate({lx * 3}deg)">
    <rect class="fill-1" x="88" y="136" width="24" height="30" rx="6" />
    <ellipse class="fill-1" cx="100" cy="100" rx="44" ry="50" />

    <!-- hair -->
    <path
      class="fill-3"
      d="M55 100 C48 58 76 38 104 40 C134 42 154 62 146 102 C142 86 134 76 122 72 L124 84 L110 72 L104 86 L96 71 L88 84 L84 72 C72 76 62 86 55 100 Z"
    />

    <!-- eyes -->
    <g class="eyes" style="transform: translate({lx * 1.5}px, {ly * 1.5}px)">
      {#each [82, 118] as cx}
        <ellipse class="eye-white" {cx} cy="104" rx="9" ry={eyeRy} />
        {#if !blinking}
          <circle class="pupil" cx={cx + lx * 4} cy={104 + ly * 3.5} r="4" />
          <circle class="glint" cx={cx + lx * 4 + 1.5} cy={104 + ly * 3.5 - 1.5} r="1.2" />
        {/if}
      {/each}
    </g>

    <!-- brows -->
    {#if mood === 'wow'}
      <path class="line" d="M72 86 Q82 80 92 86 M108 86 Q118 80 128 86" />
    {:else if mood === 'leet'}
      <path class="line" d="M72 90 L92 92 M108 92 L128 88" />
    {:else}
      <path class="line" d="M73 90 Q82 86 91 89 M109 89 Q118 86 127 90" />
    {/if}

    <path class="line" d="M100 108 Q96 118 101 120" fill="none" />

    <!-- mouth -->
    {#if mood === 'talk'}
      <ellipse class="mouth talking" cx="100" cy="131" rx="7" ry="5" />
    {:else if mood === 'wow'}
      <ellipse class="mouth" cx="100" cy="132" rx="4.5" ry="5.5" />
    {:else if mood === 'leet'}
      <path class="line" d="M88 131 Q102 134 114 126" fill="none" />
    {:else if mood === 'sensor'}
      <path class="line" d="M90 131 L110 131" fill="none" />
    {:else}
      <path class="line" d="M86 127 Q100 140 114 127" fill="none" />
    {/if}

    {#if mood === 'leet'}
      <g class="shades">
        <path d="M66 96 L134 96 L132 104 Q130 116 116 116 Q104 116 102 104 L98 104 Q96 116 84 116 Q70 116 68 104 Z" />
        <path class="shine" d="M74 100 L82 100 M110 100 L118 100" />
      </g>
    {/if}

    <!-- headphones -->
    <path class="band" d="M50 104 C44 36 156 36 150 104" fill="none" />
    <rect class="fill-2 cup" x="40" y="88" width="18" height="36" rx="7" />
    <rect class="fill-2 cup" x="142" y="88" width="18" height="36" rx="7" />
    <line class="line" x1="156" y1="92" x2="172" y2="46" />
    <circle class="tip" cx="172" cy="44" r="4" />
  </g>
</svg>

<style>
  .avatar {
    width: 100%;
    height: 100%;
    overflow: visible;
    --s: var(--phosphor);
    filter: drop-shadow(0 0 4px rgba(125, 255, 176, 0.45));
  }
  .avatar :global(*) { stroke-linecap: round; stroke-linejoin: round; }

  .fill-1 { fill: #0c3220; stroke: var(--s); stroke-width: 2.5; }
  .fill-2 { fill: #0a2618; stroke: var(--s); stroke-width: 2.5; }
  .fill-3 { fill: #2b9a62; stroke: var(--s); stroke-width: 2.5; }
  .line { stroke: var(--s); stroke-width: 2.5; fill: none; }
  .band { stroke: var(--s); stroke-width: 6; }
  .eye-white { fill: #c8ffe0; transition: ry 60ms; }
  .pupil { fill: #03140b; }
  .glint { fill: #c8ffe0; }
  .mouth { fill: #03140b; stroke: var(--s); stroke-width: 2.5; }
  .shades path:first-child { fill: #021008; stroke: var(--s); stroke-width: 2.5; }
  .shine { stroke: var(--s); stroke-width: 2; opacity: 0.8; }
  .tip { fill: var(--accent); animation: blip 1.4s steps(1) infinite; }

  .head, .eyes { transform-box: view-box; transform-origin: 100px 150px; transition: transform 120ms ease-out; }

  .mood-music .head { animation: bob 0.5s ease-in-out infinite alternate; }
  .talking { animation: talk 0.22s steps(2) infinite; transform-box: fill-box; transform-origin: center; }
  .mood-leet { --s: #b5ffd6; }

  @keyframes blip { 50% { fill: #3a1a08; } }
  @keyframes bob {
    from { transform: rotate(-4deg) translateY(0); }
    to { transform: rotate(4deg) translateY(-4px); }
  }
  @keyframes talk { 50% { transform: scaleY(0.3); } }

  @media (prefers-reduced-motion: reduce) {
    .mood-music .head, .talking, .tip { animation: none; }
  }
</style>
