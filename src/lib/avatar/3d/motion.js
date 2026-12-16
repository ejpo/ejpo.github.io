/** Damped spring. stiffness ~ how fast, damping 1 = critically damped, < 1 = bouncy. */
export class Spring {
  constructor(value = 0, stiffness = 100, damping = 1) {
    this.value = value;
    this.vel = 0;
    this.k = stiffness;
    this.z = damping;
  }
  step(target, dt) {
    const n = Math.max(1, Math.ceil(dt / (1 / 120)));
    const h = dt / n;
    for (let i = 0; i < n; i++) {
      const acc = this.k * (target - this.value) - 2 * this.z * Math.sqrt(this.k) * this.vel;
      this.vel += acc * h;
      this.value += this.vel * h;
    }
    return this.value;
  }
  kick(v) {
    this.vel += v;
  }
}
