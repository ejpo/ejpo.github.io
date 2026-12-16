<script>
  import Radio from './lib/Radio.svelte';
</script>

<main>
  <h1 class="sr-only">Ethan O'Donnell</h1>
  <Radio />
  <p class="hint">drag the knob · try the presets · something's hiding up high</p>
</main>

<style>
  main {
    min-height: 100vh;
    min-height: 100dvh;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 28px;
    padding: 140px 16px 40px;
  }
  .hint { margin: 0; font-size: 11px; letter-spacing: 0.15em; color: #4a505a; text-align: center; }
  .sr-only {
    position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px;
    overflow: hidden; clip: rect(0, 0, 0, 0); white-space: nowrap; border: 0;
  }
</style>
