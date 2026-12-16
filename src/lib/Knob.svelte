<script>
  /**
   * Small synth-style knob. Drag up/down (or sideways), scroll, or use the arrow keys.
   * Continuous: min/max (log for frequency). Stepped: pass `options`.
   */
  let { value = $bindable(), min = 0, max = 1, log = false, options = null, label, format = (v) => v } = $props();

  const SWEEP = 270;
  let norm = $derived.by(() => {
    if (options) return options.indexOf(value) / (options.length - 1);
    return log ? Math.log(value / min) / Math.log(max / min) : (value - min) / (max - min);
  });

  function setNorm(n) {
    n = Math.max(0, Math.min(1, n));
    if (options) value = options[Math.round(n * (options.length - 1))];
    else value = log ? min * (max / min) ** n : min + (max - min) * n;
  }

  let drag = null;
  function down(e) {
    e.currentTarget.setPointerCapture(e.pointerId);
    drag = { x: e.clientX, y: e.clientY, n: norm };
    e.preventDefault();
  }
  function move(e) {
    if (!drag) return;
    const d = (drag.y - e.clientY + (e.clientX - drag.x)) / 160;
    setNorm(drag.n + d);
  }
  const up = () => (drag = null);

  const stepSize = () => (options ? 1 / (options.length - 1) : 0.02);
  function wheel(e) {
    e.preventDefault();
    setNorm(norm + (e.deltaY < 0 ? 1 : -1) * stepSize());
  }
  function key(e) {
    const dir = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[e.key];
    if (dir) {
      e.preventDefault();
      setNorm(norm + dir * stepSize() * (e.shiftKey ? 5 : 1));
    }
  }

  let angle = $derived(-SWEEP / 2 + norm * SWEEP);
  const arc = (n) => {
    const a = ((-SWEEP / 2 + n * SWEEP - 90) * Math.PI) / 180;
    return [Math.cos(a) * 26, Math.sin(a) * 26];
  };
  let arcPath = $derived.by(() => {
    const [x0, y0] = arc(0);
    const [x1, y1] = arc(Math.max(0.001, norm));
    return `M${x0} ${y0} A26 26 0 ${norm * SWEEP > 180 ? 1 : 0} 1 ${x1} ${y1}`;
  });
</script>

<div class="wrap">
  <div
    class="knob"
    role="slider"
    tabindex="0"
    aria-label={label}
    aria-valuemin={options ? 0 : min}
    aria-valuemax={options ? options.length - 1 : max}
    aria-valuenow={options ? options.indexOf(value) : value}
    aria-valuetext={String(format(value))}
    onpointerdown={down}
    onpointermove={move}
    onpointerup={up}
    onpointercancel={up}
    onwheel={wheel}
    onkeydown={key}
  >
    <svg viewBox="-32 -32 64 64">
      <path d={(() => { const [a, b] = arc(0); const [c, d] = arc(1); return `M${a} ${b} A26 26 0 1 1 ${c} ${d}`; })()} class="track" />
      <path d={arcPath} class="fill" />
      <g transform="rotate({angle})">
        <circle r="19" class="face" />
        <line x1="0" y1="-8" x2="0" y2="-16" class="ptr" />
      </g>
    </svg>
  </div>
  <span class="label">{label}</span>
  <span class="val">{format(value)}</span>
</div>

<style>
  .wrap { display: flex; flex-direction: column; align-items: center; gap: 2px; width: 64px; }
  .knob { width: 56px; height: 56px; cursor: ns-resize; touch-action: none; border-radius: 50%; }
  svg { width: 100%; height: 100%; overflow: visible; }
  .track { fill: none; stroke: rgba(255, 255, 255, 0.08); stroke-width: 3; stroke-linecap: round; }
  .fill { fill: none; stroke: var(--phosphor); stroke-width: 3; stroke-linecap: round; filter: drop-shadow(0 0 3px var(--phosphor)); }
  .face { fill: #1b1f25; stroke: #3a404a; stroke-width: 1.5; }
  .ptr { stroke: var(--accent); stroke-width: 3; stroke-linecap: round; }
  .label { font-size: 9px; letter-spacing: 0.2em; color: #6b727d; margin-top: 2px; }
  .val { font-size: 11px; color: var(--phosphor); min-height: 1.2em; }
</style>
