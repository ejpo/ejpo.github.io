<script>
  import { ME, shade } from '../traits.js';

  /** t: traits from generate(); look: {x, y} in -1..1 for the eyes */
  let { t, look = { x: 0, y: 0 } } = $props();

  let blink = $state(false);
  $effect(() => {
    let id;
    const loop = () => {
      id = setTimeout(() => {
        blink = true;
        setTimeout(() => (blink = false), 120);
        loop();
      }, 2000 + Math.random() * 4000);
    };
    loop();
    return () => clearTimeout(id);
  });

  const clamp = (v) => Math.max(-1, Math.min(1, v));
  let lx = $derived(clamp(look.x) * 2.6);
  let ly = $derived(clamp(look.y) * 2.2);

  const OL = '#1a1410';
  let hairC = $derived(t.hairColor);
  let hairD = $derived(shade(t.hairColor, -0.3));
  let skinD = $derived(shade(ME.skin, -0.15));
  let c1d = $derived(shade(t.c1, -0.25));
  let c1l = $derived(shade(t.c1, 0.2));
  let id = $derived(`av${t.seed}`);

  const curls = Array.from({ length: 13 }, (_, i) => {
    const a = Math.PI * (1.02 + (i / 12) * 0.96);
    return [100 + Math.cos(a) * 34, 84 + Math.sin(a) * 36];
  });
</script>

<svg viewBox="0 0 200 200" class="avatar" role="img" aria-label="Randomly dressed avatar of Ethan">
  <defs>
    <clipPath id="{id}-clip"><circle cx="100" cy="100" r="100" /></clipPath>
    <pattern id="{id}-check" width="14" height="14" patternUnits="userSpaceOnUse">
      <rect width="14" height="14" fill={t.c1} />
      <rect width="14" height="5" y="4.5" fill={t.c2} opacity="0.55" />
      <rect width="5" height="14" x="4.5" fill={t.c2} opacity="0.55" />
      <rect width="14" height="1" y="7" fill={OL} opacity="0.25" />
    </pattern>
    <pattern id="{id}-stripe" width="10" height="12" patternUnits="userSpaceOnUse">
      <rect width="10" height="12" fill={t.c1} />
      <rect width="10" height="5" fill={t.c2} />
    </pattern>
    <linearGradient id="{id}-lens" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#2a3a4a" />
      <stop offset="1" stop-color="#05080c" />
    </linearGradient>
    <linearGradient id="{id}-visor" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#29e6ff" />
      <stop offset="1" stop-color="#ff4fd8" />
    </linearGradient>
  </defs>

  <g clip-path="url(#{id}-clip)" stroke={OL} stroke-width="2" stroke-linejoin="round" stroke-linecap="round">
    <!-- back hair -->
    {#if t.hair === 'long'}
      <path fill={hairC} d="M63 92 C56 38 144 38 137 92 L142 152 Q124 160 118 142 L118 112 H82 L82 142 Q76 160 58 152 Z" />
    {:else if t.hair === 'mullet'}
      <path fill={hairC} d="M66 96 L60 136 Q72 142 82 132 L82 112 H118 L118 132 Q128 142 140 136 L134 96 Z" />
    {:else if t.hair === 'afro'}
      <circle fill={hairC} cx="100" cy="74" r="47" />
    {:else if t.hair === 'bun'}
      <circle fill={hairC} cx="100" cy="40" r="13" />
    {/if}

    <!-- hood behind the neck -->
    {#if t.top === 'hoodie' || t.top === 'ziphoodie'}
      <path fill={c1d} d="M62 160 C58 128 142 128 138 160 Z" />
    {/if}

    <!-- body -->
    <path
      fill={t.top === 'flannel' ? `url(#${id}-check)` : t.top === 'stripes' ? `url(#${id}-stripe)` : t.c1}
      d="M22 204 C24 166 58 146 100 146 C142 146 176 166 178 204 Z"
    />

    <!-- neck -->
    <path fill={ME.skin} d="M89 112 H111 V150 Q100 158 89 150 Z" />
    <path fill={skinD} stroke="none" d="M89 118 Q100 130 111 118 V128 Q100 136 89 128 Z" />

    <!-- top details -->
    {#if t.top === 'tee' || t.top === 'graphic' || t.top === 'stripes'}
      <path fill="none" stroke={c1d} stroke-width="5" d="M86 148 Q100 160 114 148" />
      <path fill="none" d="M86 148 Q100 161 114 148" />
      {#if t.top === 'graphic'}
        <circle cx="100" cy="180" r="11" fill={t.c2} />
        <path fill="none" stroke={OL} stroke-width="2.2" d="M92 180 Q96 172 100 180 T108 180" />
      {/if}
    {:else if t.top === 'vneck'}
      <path fill={ME.skin} d="M87 147 L100 168 L113 147 Z" />
      <path fill="none" stroke={c1d} stroke-width="4" d="M86 147 L100 170 L114 147" />
    {:else if t.top === 'hoodie' || t.top === 'ziphoodie'}
      {#if t.top === 'ziphoodie'}
        <path fill={t.c2} d="M86 150 L100 178 L114 150 Z" />
        <path fill="none" stroke={c1d} stroke-width="2.5" stroke-dasharray="2 2" d="M100 178 V204" />
      {/if}
      <path fill="none" d="M84 150 Q100 166 116 150" />
      <path fill="none" stroke={t.c2} stroke-width="2.5" d="M92 158 L90 182 M108 158 L110 182" />
      <circle cx="90" cy="184" r="2.6" fill={t.c2} stroke-width="1.5" />
      <circle cx="110" cy="184" r="2.6" fill={t.c2} stroke-width="1.5" />
    {:else if t.top === 'shirt' || t.top === 'flannel'}
      <path fill="none" d="M100 160 V204" />
      <circle cx="100" cy="174" r="1.8" fill={OL} />
      <circle cx="100" cy="188" r="1.8" fill={OL} />
      <path fill={t.top === 'flannel' ? c1l : shade(t.c1, 0.35)} d="M88 143 L100 160 L83 164 Z" />
      <path fill={t.top === 'flannel' ? c1l : shade(t.c1, 0.35)} d="M112 143 L100 160 L117 164 Z" />
    {:else if t.top === 'turtleneck'}
      <rect x="85" y="128" width="30" height="26" rx="9" fill={t.c1} />
      <path fill="none" stroke={c1d} d="M92 132 V150 M100 132 V152 M108 132 V150" />
    {:else if t.top === 'jacket'}
      <path fill={t.c2} d="M86 146 L100 204 L114 146 Q100 156 86 146 Z" />
      <path fill={c1l} d="M86 146 L80 168 L93 174 Z" />
      <path fill={c1l} d="M114 146 L120 168 L107 174 Z" />
      <path fill="none" d="M93 174 L97 204 M107 174 L103 204" />
    {/if}

    <!-- head -->
    <ellipse cx="67" cy="92" rx="6" ry="9" fill={ME.skin} />
    <ellipse cx="133" cy="92" rx="6" ry="9" fill={ME.skin} />
    <ellipse cx="100" cy="88" rx="33" ry="39" fill={ME.skin} />
    {#if t.earring}<circle cx="66" cy="102" r="2.4" fill="#ffd36b" stroke-width="1.2" />{/if}

    {#if t.facial === 'stubble'}
      <path fill={hairC} stroke="none" opacity="0.28" d="M69 98 Q71 126 100 128 Q129 126 131 98 Q124 116 100 117 Q76 116 69 98 Z" />
    {:else if t.facial === 'beard'}
      <path fill={hairC} d="M67 92 Q68 132 100 135 Q132 132 133 92 Q128 112 114 109 Q100 104 86 109 Q72 112 67 92 Z" />
    {:else if t.facial === 'goatee'}
      <path fill={hairC} d="M93 117 Q100 129 107 117 Q100 120 93 117 Z" />
    {/if}

    {#if t.freckles}
      <g fill={skinD} stroke="none">
        {#each [[80, 101], [84, 104], [78, 105], [120, 101], [116, 104], [122, 105]] as [x, y]}
          <circle cx={x} cy={y} r="1.2" />
        {/each}
      </g>
    {/if}

    <!-- mouth -->
    {#if t.mouth === 'smile'}
      <path fill="none" stroke-width="2.4" d="M90 110 Q100 119 110 110" />
    {:else if t.mouth === 'grin'}
      <path fill="#fff" d="M89 108 Q100 123 111 108 Z" />
    {:else if t.mouth === 'smirk'}
      <path fill="none" stroke-width="2.4" d="M91 113 Q102 116 110 108" />
    {:else if t.mouth === 'open'}
      <ellipse cx="100" cy="113" rx="4.5" ry="5.5" fill="#5a1f1f" />
    {:else}
      <path fill="none" stroke-width="2.4" d="M92 112 H108" />
    {/if}

    {#if t.facial === 'mustache' || t.facial === 'goatee' || t.facial === 'beard'}
      <path fill={hairC} stroke-width="1.5" d="M87 106 Q94 100 100 104 Q106 100 113 106 Q107 109 100 107 Q93 109 87 106 Z" />
    {/if}

    <!-- nose -->
    <path fill="none" stroke={skinD} stroke-width="2.4" d="M101 92 Q97 100 102 102" />

    <!-- eyes -->
    <g stroke="none">
      {#each [88, 112] as ex}
        <g transform="translate({ex + lx} {91 + ly}) scale(1 {blink ? 0.12 : 1})">
          <ellipse rx="3.6" ry="4.6" fill={ME.eyes} />
          <circle cx="1.2" cy="-1.6" r="1.3" fill="#fff" />
        </g>
      {/each}
    </g>

    <!-- brows -->
    <path
      fill="none"
      stroke={hairD}
      stroke-width="3"
      d={t.mouth === 'smirk' ? 'M81 82 Q87 77 94 80 M106 81 Q113 80 119 83' : t.mouth === 'open' ? 'M81 79 Q87 74 94 78 M106 78 Q113 74 119 79' : 'M81 81 Q87 78 94 80 M106 80 Q113 78 119 81'}
    />

    <!-- front hair -->
    <g fill={hairC}>
      {#if t.hair === 'messy'}
        <path d="M65 94 C60 58 78 42 100 42 C124 42 141 58 135 94 C132 80 126 72 118 68 L119 78 L108 68 L103 80 L95 67 L89 78 L86 69 C76 73 69 82 65 94 Z" />
      {:else if t.hair === 'buzz'}
        <path opacity="0.9" d="M67 86 C66 58 82 48 100 48 C118 48 134 58 133 86 C129 72 116 64 100 64 C84 64 71 72 67 86 Z" />
      {:else if t.hair === 'sidepart'}
        <path d="M65 96 C60 56 84 42 104 44 C126 46 141 60 135 96 C133 82 128 72 121 66 C106 74 84 72 76 62 C70 72 67 84 65 96 Z" />
        <path fill="none" stroke={hairD} d="M78 54 Q90 62 110 60" />
      {:else if t.hair === 'curly'}
        <path d="M66 88 C66 58 82 48 100 48 C118 48 134 58 134 88 C128 74 116 66 100 66 C84 66 72 74 66 88 Z" />
        {#each curls as [cx, cy]}<circle {cx} {cy} r="9" />{/each}
      {:else if t.hair === 'long'}
        <path d="M65 98 C60 50 140 50 135 98 C130 76 118 64 101 62 C84 64 70 76 65 98 Z" />
      {:else if t.hair === 'spiky'}
        <path d="M66 90 L61 62 L74 69 L75 44 L88 58 L96 34 L104 56 L117 40 L120 61 L136 52 L132 72 L139 76 L134 90 C128 76 116 68 100 68 C84 68 72 76 66 90 Z" />
      {:else if t.hair === 'bun'}
        <path d="M65 94 C62 56 80 46 100 46 C120 46 138 56 135 94 C130 74 118 64 100 64 C82 64 70 74 65 94 Z" />
      {:else if t.hair === 'quiff'}
        <path d="M65 92 C60 60 70 42 92 36 C110 31 132 33 141 46 C130 44 120 48 114 54 C126 58 136 70 135 92 C130 76 114 66 98 66 C82 66 70 76 65 92 Z" />
      {:else if t.hair === 'mullet'}
        <path d="M65 94 C61 58 80 44 100 44 C122 44 140 58 135 94 C130 78 120 70 110 68 L104 76 L98 68 L90 76 L86 68 C76 72 69 82 65 94 Z" />
      {:else if t.hair === 'afro'}
        <path d="M66 92 C64 66 80 58 100 58 C120 58 136 66 134 92 C126 74 114 68 100 68 C86 68 74 74 66 92 Z" />
      {/if}
    </g>

    <!-- hats -->
    {#if t.hat}
      {@const hc = t.hatColor}
      {@const hd = shade(t.hatColor, -0.25)}
      {#if t.hat === 'beanie'}
        <path fill={hc} d="M63 70 C61 28 139 28 137 70 Z" />
        <path fill="none" stroke={hd} d="M80 40 V68 M100 34 V68 M120 40 V68" />
        <rect x="60" y="62" width="80" height="17" rx="7" fill={hd} />
        {#if t.seed % 2}<circle cx="100" cy="30" r="8" fill={shade(hc, 0.4)} />{/if}
      {:else if t.hat === 'cap'}
        <path fill={hc} d="M64 72 C62 34 138 34 136 72 Z" />
        <path fill="none" stroke={hd} d="M100 38 V70" />
        <circle cx="100" cy="37" r="3" fill={hd} />
        <path fill={hd} d="M58 72 Q100 62 142 72 Q150 80 142 83 Q100 73 58 83 Q50 80 58 72 Z" />
      {:else if t.hat === 'backcap'}
        <path fill={hd} d="M112 52 Q134 44 150 54 Q140 60 124 60 Z" />
        <path fill={hc} d="M64 74 C62 34 138 34 136 74 Z" />
        <path fill={hd} d="M64 70 Q100 62 136 70 L136 76 Q100 68 64 76 Z" />
        <rect x="90" y="58" width="20" height="10" rx="4" fill={hairC} />
      {:else if t.hat === 'bucket'}
        <path fill={hc} d="M70 70 C68 36 132 36 130 70 Z" />
        <path fill={hd} d="M52 80 Q100 58 148 80 L142 88 Q100 70 58 88 Z" />
      {:else if t.hat === 'headphones'}
        <path fill="none" stroke={OL} stroke-width="9" d="M62 92 C56 28 144 28 138 92" />
        <path fill="none" stroke={hc} stroke-width="5" d="M62 92 C56 28 144 28 138 92" />
        <rect x="54" y="78" width="15" height="30" rx="6" fill={hc} />
        <rect x="131" y="78" width="15" height="30" rx="6" fill={hc} />
        <path fill="none" stroke={hd} d="M138 104 Q132 118 112 116" />
        <circle cx="110" cy="116" r="3" fill={hd} />
      {:else if t.hat === 'headband'}
        <path fill={hc} d="M65 72 Q100 58 135 72 L136 81 Q100 67 64 81 Z" />
        <path fill="none" stroke="#fff" stroke-width="2" d="M66 76 Q100 63 134 76" />
      {:else if t.hat === 'beret'}
        <path fill={hc} d="M60 70 C56 44 110 30 142 50 C150 58 144 68 132 68 Q96 62 60 70 Z" />
        <path fill="none" stroke={hc} stroke-width="4" d="M108 38 L112 30" />
      {/if}
    {/if}

    <!-- glasses -->
    {#if t.glasses === 'round'}
      <g fill="rgba(200,230,255,0.18)" stroke-width="2.4">
        <circle cx="88" cy="91" r="9" /><circle cx="112" cy="91" r="9" />
        <path fill="none" d="M97 90 Q100 87 103 90 M79 89 L67 87 M121 89 L133 87" />
      </g>
    {:else if t.glasses === 'square'}
      <g fill="rgba(200,230,255,0.18)" stroke-width="2.6">
        <rect x="78" y="84" width="20" height="15" rx="3" /><rect x="102" y="84" width="20" height="15" rx="3" />
        <path fill="none" d="M98 89 H102 M78 88 L67 87 M122 88 L133 87" />
      </g>
    {:else if t.glasses === 'aviator'}
      <g fill="url(#{id}-lens)" stroke="#c9a24a" stroke-width="1.8">
        <path d="M77 84 H97 Q98 97 91 101 Q82 104 79 97 Q76 91 77 84 Z" />
        <path d="M123 84 H103 Q102 97 109 101 Q118 104 121 97 Q124 91 123 84 Z" />
        <path fill="none" d="M97 85 H103 M77 85 L67 87 M123 85 L133 87" />
        <path fill="none" stroke="#fff" stroke-width="1.5" opacity="0.5" d="M81 88 L86 88 M107 88 L112 88" />
      </g>
    {:else if t.glasses === 'wayfarer'}
      <g fill="#0b0d10" stroke-width="2">
        <path d="M75 82 H98 L96 97 Q87 101 80 98 Z" /><path d="M125 82 H102 L104 97 Q113 101 120 98 Z" />
        <path fill="none" stroke-width="3" d="M98 84 H102 M75 84 L67 87 M125 84 L133 87" />
        <path fill="none" stroke="#fff" stroke-width="1.5" opacity="0.45" d="M80 86 L84 86 M106 86 L110 86" />
      </g>
    {:else if t.glasses === 'visor'}
      <path fill="url(#{id}-visor)" opacity="0.92" d="M68 83 Q100 77 132 83 L130 97 Q100 103 70 97 Z" />
      <path fill="none" stroke="#fff" stroke-width="1.5" opacity="0.6" d="M74 87 Q100 82 126 87" />
    {:else if t.glasses === '3d'}
      <g stroke-width="2.4">
        <rect x="76" y="83" width="48" height="17" rx="2" fill="#fff" />
        <rect x="79" y="86" width="18" height="11" fill="#ff3b4a" opacity="0.85" stroke="none" />
        <rect x="103" y="86" width="18" height="11" fill="#29c7ff" opacity="0.85" stroke="none" />
        <path fill="none" d="M76 88 L67 87 M124 88 L133 87" />
      </g>
    {:else if t.glasses === 'pixel'}
      <g fill="#000" stroke="none">
        <rect x="70" y="84" width="60" height="4" />
        <rect x="76" y="88" width="20" height="4" /><rect x="104" y="88" width="20" height="4" />
        <rect x="80" y="92" width="12" height="4" /><rect x="108" y="92" width="12" height="4" />
        <rect x="80" y="88" width="4" height="4" fill="#fff" /><rect x="108" y="88" width="4" height="4" fill="#fff" />
      </g>
    {:else if t.glasses === 'heart'}
      <g fill="#ff4f8b" stroke-width="2">
        {#each [88, 112] as hx}
          <path d="M{hx} 100 L{hx - 10} 89 Q{hx - 11} 81 {hx - 5} 81 Q{hx - 1} 81 {hx} 85 Q{hx + 1} 81 {hx + 5} 81 Q{hx + 11} 81 {hx + 10} 89 Z" />
        {/each}
        <path fill="none" d="M98 87 H102 M78 86 L67 87 M122 86 L133 87" />
      </g>
    {:else if t.glasses === 'monocle'}
      <circle cx="112" cy="91" r="9" fill="rgba(200,230,255,0.2)" stroke="#c9a24a" stroke-width="2.4" />
      <path fill="none" stroke="#c9a24a" stroke-width="1.2" d="M121 93 Q128 120 118 148" />
    {/if}
  </g>
</svg>

<style>
  .avatar { width: 100%; height: 100%; display: block; }
</style>
