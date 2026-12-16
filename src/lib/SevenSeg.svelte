<script>
  /** Seven-segment display. Accepts digits, '-', ' ' and '.' (attached to the previous digit). */
  let { value = '', color = 'var(--phosphor)', on = true } = $props();

  const h = (x, y, l) => `${x},${y + 2} ${x + 2},${y} ${x + l - 2},${y} ${x + l},${y + 2} ${x + l - 2},${y + 4} ${x + 2},${y + 4}`;
  const v = (x, y, l) => `${x + 2},${y} ${x + 4},${y + 2} ${x + 4},${y + l - 2} ${x + 2},${y + l} ${x},${y + l - 2} ${x},${y + 2}`;
  const SEG = {
    a: h(4, 0, 16), b: v(20, 3, 16), c: v(20, 21, 16), d: h(4, 36, 16),
    e: v(0, 21, 16), f: v(0, 3, 16), g: h(4, 18, 16),
  };
  const MAP = {
    0: 'abcdef', 1: 'bc', 2: 'abdeg', 3: 'abcdg', 4: 'bcfg', 5: 'acdfg',
    6: 'acdefg', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg', '-': 'g', ' ': '',
  };

  let cells = $derived.by(() => {
    const out = [];
    for (const ch of value) {
      if (ch === '.' && out.length) out[out.length - 1].dot = true;
      else out.push({ ch, dot: false });
    }
    return out;
  });
  const W = 30;
</script>

<svg viewBox="0 0 {cells.length * W} 40" class="seg" style="--c:{color}" aria-hidden="true">
  {#each cells as cell, i}
    <g transform="translate({i * W} 0) skewX(-6)">
      {#each Object.entries(SEG) as [k, pts]}
        <polygon points={pts} class:lit={on && (MAP[cell.ch] ?? '').includes(k)} />
      {/each}
      <rect x="25" y="36" width="4" height="4" class:lit={on && cell.dot} />
    </g>
  {/each}
</svg>

<style>
  .seg { height: 100%; width: auto; overflow: visible; display: block; }
  polygon, rect { fill: var(--c); opacity: 0.07; transition: opacity 80ms; }
  .lit { opacity: 1; filter: drop-shadow(0 0 3px var(--c)); }
</style>
