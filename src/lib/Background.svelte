<script>
  import { FS, N, fft, hann, harmonics } from './dsp.js';
  import { live } from './audio.js';

  /** params: { wave, freq, fm, noise }. onlevel(rms) is called every frame. */
  let { params, onlevel } = $props();

  let canvas;
  const BINS = N / 2;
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

    const buf = new Float64Array(N);
    const re = new Float64Array(N);
    const im = new Float64Array(N);
    const spec = new Float64Array(BINS);
    let phase = 0;
    let mphase = 0;
    let burst = 0;
    const mouse = { x: 0, y: 0, active: false, amp: 0 };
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

    const onMove = (e) => {
      mouse.x = e.clientX;
      mouse.y = e.clientY;
      mouse.active = e.pointerType !== 'touch' || e.buttons > 0 || e.type === 'pointerdown';
    };
    const onDown = (e) => {
      if (e.target.closest?.('.panel, button, a, [role=slider]')) return;
      onMove(e);
      burst = 1;
      ripples.push({ x: e.clientX, y: e.clientY, t: 0 });
    };
    const onUp = (e) => { if (e.pointerType === 'touch') mouse.active = false; };
    const onLeave = () => (mouse.active = false);

    addEventListener('resize', resize);
    addEventListener('pointermove', onMove);
    addEventListener('pointerdown', onDown);
    addEventListener('pointerup', onUp);
    document.documentElement.addEventListener('pointerleave', onLeave);

    const color = (v) => [v ** 4 * 255, 6 + v ** 1.8 * 249, 8 + v ** 3 * 170];
    const fmt = (f) => (f >= 1000 ? `${(f / 1000).toFixed(2)} kHz` : `${Math.round(f)} Hz`);

    let raf;
    const frame = (ms) => {
      raf = requestAnimationFrame(frame);
      const now = ms / 1000;
      const { wave, freq, fm, noise } = params;

      // --- synthesise one block ---
      const f0 = freq * (1 + fm * 0.3 * Math.sin(2 * Math.PI * 0.35 * now));
      const hs = harmonics(wave, f0);
      mouse.amp += ((mouse.active ? 0.25 + 0.75 * (1 - mouse.y / H) : 0) - mouse.amp) * 0.15;
      const mf = (mouse.x / W) * (FS / 2);
      let energy = 0;
      for (let i = 0; i < N; i++) {
        phase = (phase + f0 / FS) % 1;
        mphase = (mphase + mf / FS) % 1;
        let s = 0;
        for (const [k, a] of hs) s += a * Math.sin(2 * Math.PI * k * phase);
        s = s * 0.5 + mouse.amp * 0.7 * Math.sin(2 * Math.PI * mphase);
        s += (noise * 0.6 + burst) * (Math.random() * 2 - 1);
        buf[i] = s;
        energy += s * s;
      }
      burst *= 0.82;
      Object.assign(live, { f0, mouseFreq: mf, mouseAmp: mouse.amp, burst });
      onlevel?.(Math.sqrt(energy / N));

      // --- FFT ---
      for (let i = 0; i < N; i++) { re[i] = buf[i] * hann[i]; im[i] = 0; }
      fft(re, im);
      for (let b = 0; b < BINS; b++) {
        const mag = (Math.hypot(re[b], im[b]) * 4) / N;
        const v = Math.max(0, Math.min(1, (20 * Math.log10(mag + 1e-9) + 66) / 66));
        spec[b] = v > spec[b] ? v : spec[b] * 0.88 + v * 0.12;
        const [r, g, bl] = color(v);
        row.data.set([r, g, bl, 255], b * 4);
      }
      wctx.drawImage(wf, 0, 0, BINS, WF_ROWS - 1, 0, 1, BINS, WF_ROWS - 1);
      wctx.putImageData(row, 0, 0);

      // --- draw ---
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
        rp.t += 1 / 60;
        if (rp.t > 1) { ripples.splice(i, 1); continue; }
        for (let k = 0; k < 3; k++) {
          const r = (rp.t * 260 - k * 26);
          if (r <= 0) continue;
          ctx.beginPath();
          ctx.arc(rp.x, rp.y, r, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(125,255,176,${(1 - rp.t) * 0.5})`;
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }
      }

      // cursor marker
      if (mouse.amp > 0.02) {
        const x = Math.round(mouse.x) + 0.5;
        ctx.setLineDash([3, 4]);
        ctx.strokeStyle = `rgba(255,122,47,${Math.min(1, mouse.amp) * 0.7})`;
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = `rgba(255,150,90,${Math.min(1, mouse.amp * 1.5)})`;
        ctx.font = '11px ui-monospace, monospace';
        const label = `${fmt(mf)} · ${(20 * Math.log10(mouse.amp * 0.7 + 1e-6)).toFixed(1)} dBFS`;
        const tx = mouse.x + 10 + ctx.measureText(label).width > W ? mouse.x - 10 - ctx.measureText(label).width : mouse.x + 10;
        ctx.fillText(label, tx, Math.max(16, mouse.y - 12));
      }
    };
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      removeEventListener('resize', resize);
      removeEventListener('pointermove', onMove);
      removeEventListener('pointerdown', onDown);
      removeEventListener('pointerup', onUp);
      document.documentElement.removeEventListener('pointerleave', onLeave);
    };
  });
</script>

<canvas bind:this={canvas} aria-hidden="true"></canvas>

<style>
  canvas { position: fixed; inset: 0; width: 100vw; height: 100vh; display: block; z-index: 0; }
</style>
