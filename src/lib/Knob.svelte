<script>
  /** Rotary tuning knob. Calls onturn(degrees) as it's dragged, scrolled or keyed. */
  let { onturn, disabled = false, label = 'Tuning', valuetext = '', valuenow = 0, min = 0, max = 100 } = $props();

  let angle = $state(0);
  let el;
  let last = null;

  function turn(deg) {
    if (disabled || !deg) return;
    angle += deg;
    onturn?.(deg);
  }

  function pointerAngle(e) {
    const r = el.getBoundingClientRect();
    return (Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2)) * 180) / Math.PI;
  }

  function down(e) {
    if (disabled) return;
    el.setPointerCapture(e.pointerId);
    last = pointerAngle(e);
    e.preventDefault();
  }
  function move(e) {
    if (last === null) return;
    const a = pointerAngle(e);
    let d = a - last;
    if (d > 180) d -= 360;
    if (d < -180) d += 360;
    last = a;
    turn(d);
  }
  function up() { last = null; }

  function wheel(e) {
    if (disabled) return;
    e.preventDefault();
    turn((e.deltaY > 0 ? -1 : 1) * (e.shiftKey ? 90 : 12));
  }

  function key(e) {
    const steps = { ArrowUp: 12, ArrowRight: 12, ArrowDown: -12, ArrowLeft: -12, PageUp: 180, PageDown: -180 };
    if (e.key in steps) {
      e.preventDefault();
      turn(steps[e.key] * (e.shiftKey ? 8 : 1));
    }
  }

  const ridges = Array.from({ length: 32 }, (_, i) => i * (360 / 32));
</script>

<div
  class="knob"
  class:disabled
  bind:this={el}
  role="slider"
  tabindex={disabled ? -1 : 0}
  aria-label={label}
  aria-valuetext={valuetext}
  aria-valuenow={valuenow}
  aria-valuemin={min}
  aria-valuemax={max}
  aria-disabled={disabled}
  onpointerdown={down}
  onpointermove={move}
  onpointerup={up}
  onpointercancel={up}
  onwheel={wheel}
  onkeydown={key}
>
  <svg viewBox="-60 -60 120 120">
    <defs>
      <radialGradient id="knob-face" cx="35%" cy="30%" r="80%">
        <stop offset="0" stop-color="#4a4f59" />
        <stop offset="0.6" stop-color="#2a2d33" />
        <stop offset="1" stop-color="#17191d" />
      </radialGradient>
    </defs>
    {#each Array.from({ length: 21 }, (_, i) => -135 + i * 13.5) as t}
      <line x1="0" y1="-57" x2="0" y2={t % 27 === 0 ? -52 : -54} transform="rotate({t})" class="tick" />
    {/each}
    <g transform="rotate({angle})">
      <circle r="48" fill="#111317" />
      {#each ridges as r}
        <rect x="-1.5" y="-49" width="3" height="7" rx="1" transform="rotate({r})" fill="#3a3e46" />
      {/each}
      <circle r="42" fill="url(#knob-face)" stroke="#0c0d10" stroke-width="1" />
      <circle cx="0" cy="-32" r="4.5" class="dot" />
    </g>
    <circle r="12" fill="#1a1c20" stroke="#3a3e46" />
    <circle r="7" fill="var(--accent)" opacity="0.85" />
  </svg>
</div>

<style>
  .knob {
    width: 100%;
    aspect-ratio: 1;
    border-radius: 50%;
    cursor: grab;
    touch-action: none;
    filter: drop-shadow(0 6px 8px rgba(0, 0, 0, 0.6));
  }
  .knob:active { cursor: grabbing; }
  .knob.disabled { cursor: default; opacity: 0.85; }
  svg { width: 100%; height: 100%; display: block; }
  .tick { stroke: #5a606b; stroke-width: 1.5; }
  .dot { fill: var(--accent); filter: drop-shadow(0 0 3px var(--accent)); }
  .disabled .dot { fill: #553420; filter: none; }
</style>
