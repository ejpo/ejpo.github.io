<script>
  import * as THREE from 'three';
  import { buildAvatar } from './build.js';
  import { createBehaviour } from './behaviour.js';
  import { subscribe } from '../../signal/engine.js';

  /** traits: from generate(). onready(): first frame drawn. onfail(): WebGL unavailable/lost. */
  let { traits, onready, onfail } = $props();

  let canvas;
  let ctx = null; // { renderer, scene, camera }
  let avatar = null;
  let behaviour = null;

  $effect(() => {
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
    } catch {
      onfail?.();
      return;
    }
    renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
    camera.position.set(0, -0.25, 10);
    // ?cam=x,y,z moves the camera (for inspecting parts from other angles)
    const cam = new URLSearchParams(location.search).get('cam');
    if (cam) camera.position.fromArray(cam.split(',').map(Number));
    camera.lookAt(0, -0.55, 0);

    scene.add(new THREE.HemisphereLight('#ffffff', '#3a3550', 1.6));
    const key = new THREE.DirectionalLight('#ffffff', 2.2);
    key.position.set(-3, 4, 6);
    scene.add(key);
    const rim = new THREE.DirectionalLight(traits.ring, 2.5);
    rim.position.set(3, 2, -5);
    scene.add(rim);
    ctx = { renderer, scene, camera, rim };

    const resize = () => {
      const w = canvas.clientWidth, h = canvas.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    resize();

    const lost = (e) => { e.preventDefault(); onfail?.(); };
    canvas.addEventListener('webglcontextlost', lost);

    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    let first = true;
    const off = subscribe((fr) => {
      if (!avatar) return;
      const r = canvas.getBoundingClientRect();
      const rad = r.width / 2 || 1;
      const p = fr.pointer;
      const pose = behaviour.update({
        now: fr.now,
        dt: fr.dt,
        look: { x: (p.x - (r.left + rad)) / rad, y: (p.y - (r.top + rad * 0.8)) / rad },
        pointerIdle: p.idle,
        pointerSeen: p.seen,
        rms: fr.rms,
        low: fr.low,
        wave: fr.params.wave,
        fm: fr.params.fm,
        noise: fr.params.noise,
        lfo: fr.lfo,
        toneAmp: fr.tone.amp,
        toneFreq: fr.tone.freq,
        harmony: fr.harmony,
        pingAge: fr.pingAge,
        reduced: reduced.matches,
      });
      avatar.apply(pose);
      glitch(pose.glitch);
      renderer.render(scene, camera);
      if (first) { first = false; onready?.(); }
    });

    return () => {
      off();
      ro.disconnect();
      canvas.removeEventListener('webglcontextlost', lost);
      avatar?.dispose();
      avatar = null;
      renderer.dispose();
      ctx = null;
    };
  });

  // rebuild when the traits change
  $effect(() => {
    const t = traits;
    if (!ctx) return;
    avatar?.dispose();
    if (avatar) ctx.scene.remove(avatar.root);
    avatar = buildAvatar(t);
    ctx.scene.add(avatar.root);
    ctx.rim.color.set(t.ring);
    behaviour = createBehaviour(t);
    behaviour.pop();
  });

  function glitch(g) {
    if (g < 0.01 || Math.random() > g * 0.5) {
      canvas.style.transform = '';
      canvas.style.filter = '';
      return;
    }
    const dx = (Math.random() - 0.5) * 10 * g;
    canvas.style.transform = `translateX(${dx}px) skewX(${(Math.random() - 0.5) * 6 * g}deg)`;
    canvas.style.filter = `drop-shadow(${3 * g}px 0 rgba(255,0,180,.7)) drop-shadow(${-3 * g}px 0 rgba(0,230,255,.7))`;
  }
</script>

<canvas bind:this={canvas} aria-hidden="true"></canvas>

<style>
  canvas { position: absolute; inset: 0; width: 100%; height: 100%; display: block; }
</style>
