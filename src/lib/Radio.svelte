<script>
  import { onMount } from 'svelte';
  import { Tween } from 'svelte/motion';
  import { cubicInOut } from 'svelte/easing';
  import Screen from './Screen.svelte';
  import SevenSeg from './SevenSeg.svelte';
  import Knob from './Knob.svelte';
  import { stations, receive, nextStation, MIN_FREQ, MAX_FREQ } from './stations.js';

  let on = $state(false);
  let booting = $state(false);
  const freq = new Tween(145.5, { duration: 900, easing: cubicInOut });

  let rx = $derived(receive(freq.current));
  let display = $derived(freq.current.toFixed(3).padStart(8, ' '));
  let bars = $derived(on && !booting ? Math.round(Math.max(0, rx.strength) * 10) : 0);
  let hud = $derived(!on ? '' : booting ? 'BOOT' : rx.locked ? rx.station.name : 'NO SIGNAL');

  let bootTimer;
  function power() {
    on = !on;
    clearTimeout(bootTimer);
    if (on) {
      const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
      booting = !reduced;
      bootTimer = setTimeout(() => (booting = false), 1500);
    }
  }

  const clampF = (f) => Math.min(MAX_FREQ, Math.max(MIN_FREQ, f));

  function onturn(deg) {
    // one full turn = 1 MHz, faster spins accelerate
    const fast = Math.max(0, Math.abs(deg) - 12);
    const accel = 1 + Math.min(fast / 6, 6) ** 2;
    freq.set(clampF(freq.target + (deg / 360) * accel), { duration: 0 });
  }

  function tune(f) {
    const dist = Math.abs(f - freq.current);
    freq.set(f, { duration: Math.min(1400, 300 + Math.log10(1 + dist) * 400) });
  }

  onMount(() => {
    const t = setTimeout(power, 450);
    return () => clearTimeout(t);
  });

  const presets = stations.filter((s) => s.label);
</script>

<div class="radio" class:on>
  <div class="antenna" aria-hidden="true"><span></span></div>

  <header class="top">
    <span class="brand">EJPO<b>·</b>SDR-1</span>
    <span class="led" class:lit={on} class:rx={rx.locked && on && !booting} aria-hidden="true"></span>
  </header>

  <Screen freq={freq.current} {on} {booting} station={rx.station} locked={rx.locked} strength={rx.strength} />

  <div class="readout" aria-live="polite">
    <div class="row1">
      <span class="mode">{on && !booting ? (rx.locked ? rx.station.mode : 'AUTO') : ''}</span>
      <span class="hud">{hud}</span>
    </div>
    <div class="row2">
      <div class="digits"><SevenSeg value={display} {on} /></div>
      <span class="unit" class:dim={!on}>MHz</span>
    </div>
    <div class="smeter" aria-hidden="true">
      <span class="s">S</span>
      {#each Array.from({ length: 10 }) as _, i}
        <i class:lit={i < bars} class:hot={i >= 7}></i>
      {/each}
    </div>
  </div>

  <div class="controls">
    <div class="left">
      <div class="presets">
        {#each presets as s}
          <button disabled={!on} class:active={on && rx.locked && rx.station === s} onclick={() => tune(s.f)}>{s.label}</button>
        {/each}
        <button disabled={!on} class="scan" onclick={() => tune(nextStation(freq.target, 1).f)} aria-label="Scan to next station">SCAN ▸</button>
      </div>
      <button class="power" class:on onclick={power} aria-pressed={on} aria-label="Power">
        <span class="sw"></span><span class="lbl">PWR</span>
      </button>
    </div>
    <div class="knob-wrap">
      <Knob {onturn} disabled={!on} valuenow={+freq.current.toFixed(3)} min={MIN_FREQ} max={MAX_FREQ} valuetext="{freq.current.toFixed(3)} megahertz" />
      <span class="knob-lbl">TUNE</span>
    </div>
  </div>

  <div class="grille" aria-hidden="true"></div>
  <footer class="range">24 – 1766 MHz · RX ONLY</footer>
</div>

<style>
  .radio {
    position: relative;
    width: min(400px, 92vw);
    padding: 18px 18px 14px;
    border-radius: 34px;
    background: linear-gradient(160deg, var(--body-hi), var(--body) 40%, var(--body-lo));
    box-shadow:
      0 30px 60px -20px rgba(0, 0, 0, 0.9),
      0 0 0 1px rgba(0, 0, 0, 0.6),
      inset 0 1px 0 rgba(255, 255, 255, 0.12),
      inset 0 -3px 0 rgba(0, 0, 0, 0.4);
    display: flex;
    flex-direction: column;
    gap: 14px;
    user-select: none;
    -webkit-user-select: none;
  }

  .antenna {
    position: absolute;
    right: 46px;
    bottom: 100%;
    width: 14px;
    height: 120px;
    overflow: hidden;
    pointer-events: none;
  }
  .antenna span {
    position: absolute; left: 4px; bottom: 0; width: 6px; height: 120px;
    border-radius: 3px 3px 0 0;
    background: linear-gradient(90deg, #555b66, #c9ced6 40%, #3a3e46);
    transform: translateY(108px);
    transition: transform 700ms cubic-bezier(0.3, 1.4, 0.5, 1);
  }
  .antenna span::before {
    content: ''; position: absolute; top: -1px; left: -1px; width: 8px; height: 8px; border-radius: 50%;
    background: var(--accent);
  }
  .on .antenna span { transform: translateY(0); }
  .antenna::after {
    content: ''; position: absolute; left: 1px; bottom: 0; width: 12px; height: 6px;
    border-radius: 3px 3px 0 0; background: #3a3e46;
  }

  .top { display: flex; justify-content: space-between; align-items: center; padding: 0 6px; }
  .brand { font-weight: 700; letter-spacing: 0.25em; font-size: 12px; color: #8a909b; }
  .brand b { color: var(--accent); }
  .led { width: 9px; height: 9px; border-radius: 50%; background: #2a1408; box-shadow: inset 0 1px 1px rgba(0,0,0,.8); transition: 150ms; }
  .led.lit { background: #ff9a5a; box-shadow: 0 0 8px var(--accent); }
  .led.rx { background: #9dffc4; box-shadow: 0 0 10px var(--phosphor); }

  .readout {
    background: #070a08;
    border-radius: 12px;
    padding: 8px 12px 10px;
    box-shadow: inset 0 2px 6px rgba(0, 0, 0, 0.9), 0 1px 0 rgba(255, 255, 255, 0.06);
    color: var(--phosphor);
  }
  .row1 { display: flex; justify-content: space-between; font-size: 11px; letter-spacing: 0.12em; min-height: 1.3em; text-shadow: 0 0 5px rgba(125,255,176,.6); }
  .mode { color: var(--accent); text-shadow: none; }
  .row2 { display: flex; align-items: flex-end; justify-content: flex-end; gap: 8px; height: 46px; margin: 4px 0 6px; }
  .digits { height: 100%; }
  .unit { font-size: 12px; padding-bottom: 2px; }
  .unit.dim { opacity: 0.1; }
  .smeter { display: flex; align-items: center; gap: 3px; }
  .s { font-size: 10px; opacity: 0.6; margin-right: 4px; }
  .smeter i { flex: 1; height: 6px; border-radius: 1px; background: var(--phosphor); opacity: 0.08; transition: opacity 120ms; }
  .smeter i.hot { background: var(--accent); }
  .smeter i.lit { opacity: 1; box-shadow: 0 0 4px currentColor; }

  .controls { display: grid; grid-template-columns: 1fr 42%; gap: 14px; align-items: center; }
  .left { display: flex; flex-direction: column; gap: 12px; }
  .presets { display: grid; grid-template-columns: repeat(3, 1fr); gap: 7px; }
  .presets button {
    padding: 9px 0;
    border: none;
    border-radius: 8px;
    font-size: 11px;
    font-weight: 700;
    letter-spacing: 0.05em;
    color: #b5bac3;
    background: linear-gradient(#3a3e46, #2a2d33);
    box-shadow: 0 3px 0 #131518, 0 4px 6px rgba(0, 0, 0, 0.5), inset 0 1px 0 rgba(255, 255, 255, 0.1);
    cursor: pointer;
    transition: transform 60ms, box-shadow 60ms, color 120ms;
  }
  .presets button:active:not(:disabled) { transform: translateY(2px); box-shadow: 0 1px 0 #131518, inset 0 1px 0 rgba(255, 255, 255, 0.1); }
  .presets button.active { color: var(--phosphor); text-shadow: 0 0 6px var(--phosphor); }
  .presets button:disabled { cursor: default; color: #5c616b; }
  .presets .scan { color: var(--accent); }
  .presets .scan:disabled { color: #6b4128; }

  .power {
    display: flex; align-items: center; gap: 10px;
    background: none; border: none; padding: 0; cursor: pointer; color: #8a909b;
    font-size: 11px; letter-spacing: 0.15em; align-self: flex-start;
  }
  .sw {
    position: relative; width: 42px; height: 22px; border-radius: 11px;
    background: #121418; box-shadow: inset 0 2px 4px rgba(0, 0, 0, 0.9);
  }
  .sw::after {
    content: ''; position: absolute; top: 3px; left: 3px; width: 16px; height: 16px; border-radius: 50%;
    background: linear-gradient(#6a707b, #3a3e46);
    transition: transform 160ms, background 160ms;
  }
  .power.on .sw::after { transform: translateX(20px); background: linear-gradient(#ffa068, var(--accent)); box-shadow: 0 0 8px var(--accent); }

  .knob-wrap { display: flex; flex-direction: column; align-items: center; gap: 4px; }
  .knob-lbl { font-size: 10px; letter-spacing: 0.3em; color: #6b717c; }

  .grille {
    height: 34px;
    margin: 0 10px;
    background: radial-gradient(circle, #0b0c0e 1.8px, transparent 2.3px) 0 0 / 9px 9px;
    opacity: 0.9;
  }
  .range { text-align: center; font-size: 9px; letter-spacing: 0.25em; color: #5c616b; }
</style>
