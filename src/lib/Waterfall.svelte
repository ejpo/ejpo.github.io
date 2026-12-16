<script>
  import { stations } from './stations.js';

  /** Scrolling spectrum waterfall centred on `center` MHz. */
  let { center = 100, on = true, span = 2 } = $props();

  let canvas;
  const W = 160;
  const H = 120;

  $effect(() => {
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, W, H);
    const row = ctx.createImageData(W, 1);
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const frameMs = reduced ? 160 : 40;
    let raf;
    let lastT = 0;

    const draw = (t) => {
      raf = requestAnimationFrame(draw);
      if (t - lastT < frameMs) return;
      lastT = t;
      ctx.drawImage(canvas, 0, 0, W, H - 1, 0, 1, W, H - 1);
      for (let x = 0; x < W; x++) {
        const f = center + (x / W - 0.5) * span;
        let p = on ? Math.random() * 0.22 : 0;
        if (on) {
          for (const s of stations) {
            const sigma = s.bw * 0.45;
            const d = (f - s.f) / sigma;
            if (Math.abs(d) < 4) p += Math.exp(-d * d * 0.5) * (0.65 + Math.random() * 0.35);
          }
        }
        p = Math.min(1, p);
        const i = x * 4;
        row.data[i] = p * p * 190;
        row.data[i + 1] = 20 + p * 235;
        row.data[i + 2] = 10 + p * p * 150;
        row.data[i + 3] = 255;
      }
      ctx.putImageData(row, 0, 0);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  });
</script>

<canvas bind:this={canvas} width={W} height={H} aria-hidden="true"></canvas>

<style>
  canvas {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    image-rendering: pixelated;
  }
</style>
