<script>
  import { FS } from '../signal/dsp.js';
  import { BINS } from '../signal/synth.js';
  import { subscribe, onPing } from '../signal/engine.js';

  let canvas;
  const WF_ROWS = 240;

  $effect(() => {
    const ctx = canvas.getContext('2d');
    const wf = document.createElement('canvas');
    wf.width = BINS;
    wf.height = WF_ROWS;
    const wctx = wf.getContext('2d');
    wctx.fillStyle = '#000';
    wctx.fillRect(0, 0, BINS, WF_ROWS);
    const row = wctx.createImageData(BINS, 1);
    const spec = new Float64Array(BINS);
    const ripples = [];
    let W = 0, H = 0, dpr = 1;

    const resize = () => {
      dpr = Math.min(2, devicePixelRatio || 1);
      W = innerWidth;
      H = innerHeight;
      canvas.width = W * dpr;
      canvas.height = H * dpr;
    };
    resize();
    addEventListener('resize', resize);
    const offPing = onPing((x, y) => ripples.push({ x, y, t: 0 }));

    const color = (v) => [v ** 4 * 255, 6 + v ** 1.8 * 249, 8 + v ** 3 * 170];
    const fmt = (f) => (f >= 1000 ? `${(f / 1000).toFixed(2)} kHz` : `${Math.round(f)} Hz`);

    const draw = (fr) => {
      const { buf, level } = fr.synth;
      const N = buf.length;
      for (let b = 0; b < BINS; b++) {
        const v = level[b];
        spec[b] = v > spec[b] ? v : spec[b] * 0.88 + v * 0.12;
        const [r, g, bl] = color(v);
        row.data[b * 4] = r;
        row.data[b * 4 + 1] = g;
        row.data[b * 4 + 2] = bl;
        row.data[b * 4 + 3] = 255;
      }
      wctx.drawImage(wf, 0, 0, BINS, WF_ROWS - 1, 0, 1, BINS, WF_ROWS - 1);
      wctx.putImageData(row, 0, 0);

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = '#06080b';
      ctx.fillRect(0, 0, W, H);
      ctx.globalAlpha = 0.5;
      ctx.drawImage(wf, 0, 0, W, H);
      ctx.globalAlpha = 1;

      // grid + axis labels
      ctx.strokeStyle = 'rgba(125,255,176,0.06)';
      ctx.fillStyle = 'rgba(125,255,176,0.35)';
      ctx.font = '10px ui-monospace, monospace';
      ctx.lineWidth = 1;
      for (let f = 500; f < FS / 2; f += 500) {
        const x = Math.round((f / (FS / 2)) * W) + 0.5;
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
        if (W > 600 || f % 1000 === 0) ctx.fillText(`${f / 1000}k`, x + 4, H - 8);
      }
      for (let y = 0; y < H; y += H / 8) {
        ctx.beginPath(); ctx.moveTo(0, y + 0.5); ctx.lineTo(W, y + 0.5); ctx.stroke();
      }

      // spectrum
      const sh = H * 0.38;
      ctx.beginPath();
      ctx.moveTo(0, H);
      for (let b = 0; b < BINS; b++) ctx.lineTo((b / BINS) * W, H - spec[b] * sh);
      ctx.lineTo(W, H);
      const grad = ctx.createLinearGradient(0, H - sh, 0, H);
      grad.addColorStop(0, 'rgba(125,255,176,0.28)');
      grad.addColorStop(1, 'rgba(125,255,176,0)');
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = 'rgba(125,255,176,0.18)';
      ctx.stroke();
      ctx.lineWidth = 1.2;
      ctx.strokeStyle = '#7dffb0';
      ctx.stroke();

      // oscilloscope (triggered on a rising zero crossing)
      let trig = 1;
      while (trig < N / 2 && !(buf[trig - 1] < 0 && buf[trig] >= 0)) trig++;
      if (trig >= N / 2) trig = 0;
      const cy = H * 0.5;
      const amp = H * 0.08;
      ctx.beginPath();
      for (let i = 0; i < N / 2; i++) {
        const x = (i / (N / 2 - 1)) * W;
        const y = cy - Math.max(-2.5, Math.min(2.5, buf[trig + i])) * amp;
        i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
      }
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(255,122,47,0.15)';
      ctx.stroke();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = 'rgba(255,140,70,0.7)';
      ctx.stroke();

      // click ripples
      for (let i = ripples.length - 1; i >= 0; i--) {
        const rp = ripples[i];
        rp.t += fr.dt;
        if (rp.t > 1) { ripples.splice(i, 1); continue; }
        for (let k = 0; k < 3; k++) {
          const r = rp.t * 260 - k * 26;
          if (r <= 0) continue;
          ctx.beginPath();
          ctx.arc(rp.x, rp.y, r, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(125,255,176,${(1 - rp.t) * 0.5})`;
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }
      }

      // cursor marker
      const { tone, pointer } = fr;
      if (tone.amp > 0.02) {
        const x = Math.round(pointer.x) + 0.5;
        ctx.setLineDash([3, 4]);
        ctx.strokeStyle = `rgba(255,122,47,${Math.min(1, tone.amp) * 0.7})`;
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = `rgba(255,150,90,${Math.min(1, tone.amp * 1.5)})`;
        ctx.font = '11px ui-monospace, monospace';
        let label = `${fmt(tone.freq)} · ${(20 * Math.log10(tone.amp * 0.7 + 1e-6)).toFixed(1)} dBFS`;
        if (fr.harmony > 0.5) label += ` · harmonic ×${Math.round(tone.freq / fr.f0)}`;
        const w = ctx.measureText(label).width;
        const tx = pointer.x + 10 + w > W ? pointer.x - 10 - w : pointer.x + 10;
        ctx.fillText(label, tx, Math.max(16, pointer.y - 12));
      }
    };

    const off = subscribe(draw);
    return () => {
      off();
      offPing();
      removeEventListener('resize', resize);
    };
  });
</script>

<canvas bind:this={canvas} aria-hidden="true"></canvas>

<style>
  canvas { position: fixed; inset: 0; width: 100vw; height: 100vh; display: block; z-index: 0; }
</style>
