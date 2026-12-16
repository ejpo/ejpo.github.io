<script>
  import Knob from './Knob.svelte';
  import { WAVES } from './signal/dsp.js';
  import { startAudio, stopAudio } from './signal/audio.js';

  let { params } = $props();
  let audio = $state(false);

  function toggleAudio() {
    audio = !audio;
    if (audio) startAudio(() => params);
    else stopAudio();
  }
  const hz = (v) => (v >= 1000 ? `${(v / 1000).toFixed(2)}k` : Math.round(v));
  const pct = (v) => `${Math.round(v * 100)}%`;
</script>

<section class="panel" aria-label="Signal generator">
  <header>
    <span class="title"><b>●</b> SIG GEN</span>
    <button class="audio" class:on={audio} onclick={toggleAudio} aria-pressed={audio}>
      {audio ? '◉ AUDIO ON' : '○ AUDIO OFF'}
    </button>
  </header>
  <div class="knobs">
    <Knob label="WAVE" bind:value={params.wave} options={WAVES} />
    <Knob label="FREQ" bind:value={params.freq} min={40} max={2000} log format={hz} />
    <Knob label="FM" bind:value={params.fm} format={pct} />
    <Knob label="NOISE" bind:value={params.noise} format={pct} />
  </div>
</section>

<style>
  .panel {
    position: fixed;
    left: 20px;
    bottom: 20px;
    z-index: 2;
    padding: 10px 12px 8px;
    border-radius: 14px;
    background: rgba(12, 15, 19, 0.72);
    border: 1px solid rgba(125, 255, 176, 0.14);
    backdrop-filter: blur(8px);
    -webkit-backdrop-filter: blur(8px);
    box-shadow: 0 10px 30px rgba(0, 0, 0, 0.5);
    user-select: none;
    -webkit-user-select: none;
  }
  header { display: flex; justify-content: space-between; align-items: center; gap: 12px; margin-bottom: 6px; }
  .title { font-size: 10px; letter-spacing: 0.25em; color: #8a929d; }
  .title b { color: var(--accent); }
  .audio {
    font-size: 9px; letter-spacing: 0.15em; padding: 4px 8px; border-radius: 6px; cursor: pointer;
    color: #8a929d; background: rgba(255, 255, 255, 0.04); border: 1px solid rgba(255, 255, 255, 0.08);
  }
  .audio.on { color: var(--phosphor); border-color: rgba(125, 255, 176, 0.4); }
  .knobs { display: flex; gap: 4px; }

  @media (max-width: 560px) {
    .panel { left: 50%; transform: translateX(-50%); bottom: 12px; }
  }
</style>
