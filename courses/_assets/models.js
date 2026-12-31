/* Dimensionless analytic examples except where the UI specifies units.
   No animation clock or drawing state enters these calculations. */
const Models = (() => {
  "use strict";
  const { cos, sin, exp, sqrt, PI } = Math;
  const tau = 2 * PI;

  // On an unbounded sheet F(n·r − ct) solves u_tt = c² Δu for ANY smooth
  // profile F and unit direction n. All three wave trains repeat after 1 m of travel.
  function wave(x, y, distance, angle) {
    const a = tau * (x * 0.72 + y * sqrt(1 - 0.72 ** 2) - distance);
    const b = tau * (x * cos(angle) - y * sin(angle) - distance + 0.14);
    const c = tau * (x * 0.28 - y * 0.96 + distance);
    return 0.63 * cos(a) + 0.18 * cos(2 * a + 0.6) + 0.42 * cos(b) +
      0.16 * cos(2 * b - 1.2) + 0.22 * sin(c);
  }

  // Unit mass, initial displacement 1 and zero velocity. Avoid overflow for
  // large positive damping by evaluating the two decaying modes separately.
  function oscillator(time, omega, ratio) {
    const u = omega * time;
    let position, velocity;
    if (ratio === 1) {
      position = (1 + u) * exp(-u);
      velocity = -omega * u * exp(-u);
    } else if (ratio < 1) {
      const q = sqrt(1 - ratio * ratio);
      const s = sin(q * u) / q;
      position = exp(-ratio * u) * (cos(q * u) + ratio * s);
      velocity = -omega * exp(-ratio * u) * s;
    } else {
      const q = sqrt(ratio * ratio - 1);
      const slow = exp((-ratio + q) * u);
      const fast = exp((-ratio - q) * u);
      position = ((ratio + q) * slow - (ratio - q) * fast) / (2 * q);
      velocity = -omega * (slow - fast) / (2 * q);
    }
    return { position, velocity, energy: position ** 2 + (velocity / omega) ** 2 };
  }

  // Output-stationary systolic grid. Inputs meet at (i,j) on tick i+j+k+1.
  function systolic(n, tick) {
    const left = (i, k) => (i + 2 * k) % 5 + 1;
    const right = (k, j) => (2 * k + 3 * j) % 7 + 1;
    let operations = 0;
    const cells = Array.from({ length: n * n }, (_, index) => {
      const i = Math.floor(index / n), j = index % n;
      const count = Math.min(n, Math.max(0, tick - i - j));
      let sum = 0;
      for (let k = 0; k < count; k++) sum += left(i, k) * right(k, j);
      operations += count;
      const active = tick > i + j && tick <= i + j + n;
      return { i, j, sum, active, count };
    });
    return { cells, operations, left, right };
  }

  // A paired marginal sample at noise fraction 1−ᾱ, not a Markov trajectory.
  function diffuse(sample, noise) {
    const signal = sqrt(1 - noise), sigma = sqrt(noise);
    return [signal * sample[0] + sigma * sample[2], signal * sample[1] + sigma * sample[3]];
  }

  function descent(rate, condition, count) {
    let x = 1, y = 0.65;
    const path = [];
    for (let i = 0; i <= count; i++) {
      path.push({ x, y, loss: (x * x + condition * y * y) / 2 });
      x -= rate * x;
      y -= rate * condition * y;
    }
    return path;
  }

  function alias(frequency, rate) {
    return Math.abs(frequency - rate * Math.round(frequency / rate));
  }

  const runge = x => 1 / (1 + 25 * x * x);
  function interpolate(degree, chebyshev) {
    const nodes = Array.from({ length: degree + 1 }, (_, i) =>
      chebyshev ? -cos(PI * i / degree) : 2 * i / degree - 1);
    const weights = nodes.map((x, i) =>
      nodes.reduce((w, y, j) => i === j ? w : w / (x - y), 1));
    const values = nodes.map(runge);
    function value(x) {
      let top = 0, bottom = 0;
      for (let i = 0; i <= degree; i++) {
        if (Math.abs(x - nodes[i]) < 1e-14) return values[i];
        const term = weights[i] / (x - nodes[i]);
        top += term * values[i];
        bottom += term;
      }
      return top / bottom;
    }
    return { nodes, value };
  }
  return { wave, oscillator, systolic, diffuse, descent, alias, runge, interpolate };
})();
