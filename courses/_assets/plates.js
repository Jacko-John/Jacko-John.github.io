/* Original procedural prints. All coordinates are in the illustration's own
   space so a plate can be reused at thumbnail and frontispiece sizes. */
const Plates = (() => {
  "use strict";
  const { sin, cos, PI, exp } = Math;
  const tau = PI * 2;
  const titles = {
    "ai-sys": "AI Systems",
    "advanced-machine-learning": "Advanced Machine Learning",
    "numerical-pde": "Numerical PDEs",
    "convex-optimization": "Convex Optimization",
    "information-theory": "Information Theory",
    "numerical-analysis": "Numerical Analysis",
  };

  function random(seed) {
    return () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
  }
  function setup(canvas) {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    const width = Math.round(w * ratio), height = Math.round(h * ratio);
    if (width !== canvas.width || height !== canvas.height) {
      canvas.width = width;
      canvas.height = height;
    }
    const pen = canvas.getContext("2d");
    pen.setTransform(ratio, 0, 0, ratio, 0, 0);
    pen.clearRect(0, 0, w, h);
    return pen;
  }
  function gradient(ctx, x, y, u, v, colors) {
    const g = ctx.createLinearGradient(x, y, u, v);
    colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color));
    return g;
  }
  function disc(ctx, x, y, r, fill) {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, tau);
    ctx.fill();
  }
  function line(ctx, points, ink, width = 1, fill) {
    ctx.beginPath();
    for (const p of points) ctx.lineTo(...p);
    if (fill) {
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
    }
    ctx.strokeStyle = ink;
    ctx.lineWidth = width;
    ctx.stroke();
  }

  // Parallel projection. Paint from the horizon forward to hide back faces.
  function sea(canvas, distance) {
    const angle = 56 * PI / 180;
    const ctx = setup(canvas);
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    const night = document.documentElement.dataset.theme === "dark";
    const rng = random(145);
    const ink = night ? "#eac180" : "#b98844";
    const sky = night ? "#081722" : "#faf8f1";
    const sun = night ? ["#ffe7ae", "#bf8d53"] : ["#ce4224", "#ec8153"];
    const x0 = w * 0.663, y0 = h * 0.275, radius = h * 0.14;
    disc(ctx, x0, y0, radius, gradient(ctx, x0, y0 - radius, x0, y0 + radius, sun));
    ctx.lineWidth = 0.6;
    ctx.strokeStyle = ink + "70";
    ctx.beginPath();
    ctx.arc(x0, y0, radius * 1.19, 0, tau);
    ctx.stroke();
    // Fine horizontal cloud banks and scattered mica.
    for (let i = 0; i < 65; i++) {
      const x = w * rng(), y = h * (0.12 + rng() * 0.4);
      ctx.fillStyle = i % 4 ? ink + "2e" : sky + "94";
      ctx.fillRect(x, y, rng() ** 2 * 0.14 * w, rng() * 1.1);
    }
    for (let i = 0; i < 220; i++) {
      disc(ctx, rng() * w, h * (0.06 + rng() * 0.43), rng() * 1.25, ink + "72");
    }
    const rows = 128;
    const cols = Math.max(120, Math.round(w / 3));
    const colors = night ? ["#183850", "#20617e", "#4994ac", "#85c7c0", "#408592"] :
      ["#e4eae0", "#86bec1", "#338fa4", "#11567e", "#0b3055"];
    const fill = gradient(ctx, 0, h * 0.22, 0, h * 0.96, colors);
    const near = sky;
    const heights = new Float32Array(cols + 1);
    const dx = w / cols;
    for (let j = 0; j <= rows; j++) {
      const z = j / rows;
      const depth = 0.32 + z * 0.68;
      const base = h * (0.36 + z * 0.61);
      ctx.beginPath();
      for (let i = 0; i <= cols; i++) {
        const x = i / cols;
        const u = Models.wave((x - 0.48) * 2.88, (z - 0.47) * 1.96, distance, angle);
        const y = base - u * h * 0.247 * depth;
        heights[i] = y;
        ctx.lineTo(i * dx, y);
      }
      ctx.lineTo(w, h * 1.25);
      ctx.lineTo(0, h * 1.25);
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.strokeStyle = near + (j % 9 === 0 ? "f4" : "bc");
      ctx.lineWidth = j % 9 === 0 ? 1.25 : 0.68;
      ctx.stroke();
      if (j % 4 === 1) {
        ctx.fillStyle = near + "a6";
        for (let p = 0; p < 90; p++) {
          const index = Math.floor(rng() * cols);
          ctx.fillRect(index * dx, heights[index] + rng() * 4, rng() * 2, 0.85);
        }
      }
    }
  }

  function beacon(ctx, [x, y], color, r = 5) {
    disc(ctx, x, y, r * 2.4, color + "37");
    disc(ctx, x, y, r, color);
    disc(ctx, x, y, r * .48, "#fff6db");
  }
  function silicon(ctx, rng, night) {
    const traces = [];
    const [navy, blue, pale, gold] = night ? ["#69acc5", "#39829e", "#102c43", "#f3c976"] :
      ["#123a55", "#357694", "#eaf0e8", "#ce8136"];
    const pos = (x, y, h) => [320 + x - y, 198 + (x + y) * 0.41 - h];
    // Fan-out traces, paired vias and interconnects.
    for (let i = -11; i <= 11; i++) {
      for (const side of [-1, 1]) {
        for (const dir of [-1, 1]) {
          const depth = i * 7.5;
          const wire = (d, r) => pos(side * d + depth, -side * d + depth + r, 20);
          const end = 150 + rng() * 62, rise = dir * (12 + rng() * 36);
          const target = wire(end, rise);
          const color = i % 5 ? blue : gold;
          const trace = [wire(24, 0), wire(end - 60, 0), wire(end - 40, rise), target];
          if (!(i % 2)) traces.push(trace);
          line(ctx, trace, color + "95", .9);
          disc(ctx, ...target, 2.1, color);
        }
      }
    }
    for (let j = 0; j < 3; j++) {
      const r = 104 - 12 * j, h = j * 39 + 23;
      const quad = (x, y, d, level) => [pos(x, y, level), pos(x + d, y, level),
        pos(x + d, y + d, level), pos(x, y + d, level)];
      for (const k of [-r, r]) {
        line(ctx, [pos(k, -r, h), pos(k, r, h), pos(k, r, h - 10), pos(-k, r, h - 10), pos(-k, r, h)],
          navy, 1.6, navy);
      }
      for (let i = -r; i < r; i += 4) {
        for (const v of [[i, r], [r, i]]) line(ctx, [pos(...v, h), pos(...v, h - 9)], gold, 1.25);
      }
      line(ctx, quad(-r, -r, r * 2, h), navy, 2, pale);
      const count = j === 2 ? 8 : 14;
      const step = (2 * r - 10) / count;
      for (let x = 0; x < count; x++) {
        for (let y = 0; y < count; y++) {
          const color = rng() < 0.075 ? gold : (rng() > 0.6 ? blue : navy);
          const a = x * step - r + 5, b = y * step - r + 5;
          line(ctx, quad(a, b, step - 1, h), pale, 0.75, color);
          for (let k = 3; k < step - 1; k += 2.6)
            line(ctx, [pos(a + k, b + 1, h), pos(a + k, b + step - 2, h)], pale + "75", 0.6);
        }
      }
    }
    const signal = night ? "#ffd079" : "#e66521";
    return (g, phase) => {
      traces.forEach((trace, i) => {
        const f = (phase * 3 + i * .318) % 1;
        const k = 1 + Math.floor(f * 2);
        const p = trace[k], q = trace[k + 1];
        const u = f * 2 % 1;
        const x = p[0] + u * (q[0] - p[0]);
        const y = p[1] + u * (q[1] - p[1]);
        if (Math.abs(x - 320) < 180) return;
        beacon(g, [x, y], signal, 2.6);
      });
      const x = Math.floor(phase * 16 % 8) * 18.75 - 75;
      for (let y = -75; y < 75; y += 18.75) {
        const d = 16;
        line(g, [pos(x,y,102),pos(x+d,y,102),pos(x+d,y+d,102),pos(x,y+d,102)], pale, 1, signal + "ba");
      }
    };
  }

  function diffusion(ctx, rng, night) {
    const shade = night ? ["#ffc071", "#f68059", "#ffdc91", "#f29689", "#ec7956"] : ["#8f291c", "#c34b28", "#e48a3b", "#87332e", "#de5332"];
    for (let i = 0; i < 12000; i++) {
      const arm = i % shade.length;
      const u = rng(), r = 8 + 108 * u;
      const a = 4.4 * u + arm * tau / shade.length + rng() ** 3 * 0.69;
      const scatter = 0.025 + u ** 3 * 0.43;
      const x = 320 + r * 1.59 * (cos(a) + scatter * (rng() - rng()));
      const y = 145 + r * (sin(a) + scatter * (rng() - rng()));
      disc(ctx, x, y, 0.3 + rng() ** 3 * 1.5, shade[arm] + (i % 3 ? "bd" : "7a"));
    }
    for (let j = 0; j < 5; j++) {
      const pts = [];
      for (let i = 0; i < 200; i++) {
        const u = i / 167, r = 8 + 108 * u, a = 4.4 * u + j * tau / 5;
        pts.push([320 + r * 1.59 * cos(a), 145 + r * sin(a)]);
      }
      line(ctx, pts, shade[j], 1);
      disc(ctx, ...pts[174], 5, shade[j]);
    }
    const dust = Array.from({ length: 1400 }, () => [rng(), rng() - .5, rng() - .5]);
    return (g, phase) => {
      g.fillStyle = night ? "#ffe0a8" : "#b72d10";
      dust.forEach(([start, dx, dy], i) => {
        const u = (start + phase) % 1;
        const r = 8 + 108 * u, a = 4.4 * u + (i % 5) * tau / 5;
        const size = sin(u * PI) * (i % 7 === 0 ? 4 : 2.4);
        const spread = 6 + u ** 2 * 54;
        g.fillRect(320 + r * 1.59 * cos(a) + dx * spread, 145 + r * sin(a) + dy * spread, size, size);
      });
      for (let j = 0; j < 5; j++) {
        const u = (phase + j / 5) % 1, a = 4.4*u + j*tau/5, r = 8 + 108*u;
        beacon(g, [320 + r*1.59*cos(a), 145 + r*sin(a)], night ? "#fff6bd" : "#8d2616", 6);
      }
    };
  }

  function oscillations(ctx, rng, night) {
    const ink = night ? "#76d0c1" : "#125850";
    const gold = night ? "#f2cf92" : "#b46529";
    for (let j = 0; j < 49; j++) {
      const pts = [];
      for (let i = 0; i <= 400; i++) {
        const time = i / 400 * 7.1;
        const p = Models.oscillator(time, 3.06 + 0.006 * j, 0.022 + j / 590).position;
        pts.push([i * 1.6, 125 + j * 1.25 - 101 * p]);
      }
      line(ctx, pts, j % 12 ? ink : gold, j % 12 ? 1 : 2.2);
    }
    return (g, phase) => {
      const x = phase * 640;
      line(g, [[x, 19], [x, 271]], gold, 1.7);
      for (let j = 0; j < 49; j += 6) {
        const p = Models.oscillator(phase * 7.1, 3.06 + .006 * j, .022 + j / 590).position;
        beacon(g, [x, 125 + j * 1.25 - 101 * p], gold);
      }
    };
  }

  function contours(ctx, rng, night) {
    const accent = night ? "#ffc380" : "#c54825";
    ctx.save();
    ctx.translate(332, 145);
    ctx.rotate(-0.35);
    for (let i = 1; i <= 54; i++) {
      ctx.beginPath();
      ctx.ellipse(0, 0, i * 9, i * 3, 0, 0, tau);
      ctx.strokeStyle = night ? "#bea6d2" : "#68476f";
      ctx.lineWidth = i % 5 === 0 ? 2.2 : 0.87;
      ctx.stroke();
    }
    const path = Models.descent(0.2, 9, 18).map(p => [-160 * p.x, -160 * p.y]);
    line(ctx, path, accent + "86", 2);
    path.slice(0, 11).forEach(p => disc(ctx, ...p, 4.5, accent));
    ctx.restore();
    return (g, phase) => {
      const k = Math.floor(phase * 15);
      g.translate(332, 145);
      g.rotate(-.35);
      line(g, path.slice(0, k + 1), accent, 4);
      beacon(g, path[k], accent, 8);
    };
  }

  function sampling(ctx, rng, night) {
    const ink = night ? "#fac478" : "#7c481c";
    const dot = night ? "#fff3cd" : "#723922";
    for (let j = 40; j >= 0; j--) {
      const pts = [];
      for (let x = 0; x <= 640; x++) {
        const t = (x - 320) / 145;
        const signal = cos((1.42 + j / 128) * t * tau) * exp(-0.54 * t * t);
        pts.push([x, 186 - j * 2 - signal * 88]);
      }
      line(ctx, pts, ink, j % 10 ? 1.15 : 2.1);
      if (j === 0) {
        for (let k = 14; k < pts.length; k += 18) {
          line(ctx, [[k, 186], pts[k]], dot, 1.4);
          disc(ctx, ...pts[k], 3.6, dot);
        }
      }
    }
    return (g, phase) => {
      const x = 14 + 18 * Math.round(phase * 34), t = (x - 320) / 145;
      const signal = cos(1.42 * t * tau) * exp(-.54 * t * t);
      const point = [x, 186 - signal * 88];
      line(g, [[x, 19], [x, 271]], dot + "88", 1.8);
      line(g, [[x, 186], point], dot, 4);
      beacon(g, point, night ? "#fff6ce" : "#d74720", 7);
    };
  }

  // Cardinal Lagrange polynomials: each curve is one at its own node,
  // zero at every other node. Cosine spacing keeps the peaks bounded.
  function polynomials(ctx, rng, night) {
    const n = 12;
    const nodes = Array.from({ length: n + 1 }, (_, i) => -cos(PI * i / n));
    const ink = night ? "#a3c4ff" : "#2e4989";
    const dot = night ? "#ffba8e" : "#cc502d";
    const x = t => 320 + 286 * t;
    const curves = [];
    for (let j = 0; j <= n; j++) {
      const pts = [];
      for (let i = 0; i <= 860; i++) {
        const t = i / 430 - 1;
        let p = 1;
        for (const [k, node] of nodes.entries()) {
          if (k !== j) p *= (t - node) / (nodes[j] - node);
        }
        pts.push([x(t), 197 - 152 * p]);
      }
      curves.push(pts);
      line(ctx, pts, ink, 1.6);
      ctx.setLineDash([3, 5]);
      line(ctx, [[x(nodes[j]), 45], [x(nodes[j]), 197]], ink + "8a", 1.3);
      ctx.setLineDash([]);
      disc(ctx, x(nodes[j]), 45, 4, dot);
      disc(ctx, x(nodes[j]), 197, 3, ink);
    }
    return (g, phase) => {
      const i = Math.floor(phase * 860);
      const px = curves[0][i][0];
      line(g, [[px, 19], [px, 271]], dot + "a0", 1.6);
      for (const curve of curves) beacon(g, curve[i], dot, 4.2);
    };
  }
  const drawings = {
    "ai-sys": ["#e1edef", "#c1d5dc", "#10293c", "#21455b", silicon],
    "advanced-machine-learning": ["#faecd7", "#eed4bb", "#3b2430", "#5f332d", diffusion],
    "numerical-pde": ["#e1ece0", "#b8d5c8", "#113433", "#1a4947", oscillations],
    "convex-optimization": ["#f0e9ed", "#d9c9db", "#2e2640", "#493555", contours],
    "information-theory": ["#fff1c9", "#edd39b", "#372720", "#57391e", sampling],
    "numerical-analysis": ["#e7eaf4", "#c5cee4", "#1d294d", "#253566", polynomials],
  };
  const plates = new WeakMap();
  let player;
  function cover(canvas) {
    const { clientWidth: w, clientHeight: h } = canvas;
    if (!w || !h) return;
    const ctx = setup(canvas);
    const night = document.documentElement.dataset.theme === "dark";
    const [paper, shadow, dusk, midnight, draw] = drawings[canvas.dataset.plate] || drawings["numerical-analysis"];
    ctx.save();
    ctx.translate(w / 2, h / 2);
    const scale = Math.max(w / 640, h / 290);
    ctx.scale(scale, scale);
    ctx.translate(-320, -145);
    ctx.fillStyle = gradient(ctx, 0, 0, 380, 330, night ? [dusk, midnight] : [paper, shadow]);
    ctx.fillRect(0, 0, 640, 290);
    const rng = random(812);
    for (let x = 0; x <= 640; x += 16) {
      for (let y = 0; y <= 290; y += 16) disc(ctx, x, y, 0.9, night ? "#ecdab439" : "#24374339");
    }
    const plate = plates.get(canvas);
    plate.render = draw(ctx, rng, night);
    const pen = setup(plate.surface);
    pen.setTransform(ctx.getTransform());
    ctx.restore();
  }
  const observer = new ResizeObserver(entries => entries.forEach(e => cover(e.target)));
  window.addEventListener("themechange", () => document.querySelectorAll("canvas[data-plate]").forEach(cover));
  function animate(canvas, time) {
    const plate = plates.get(canvas);
    if (!plate?.render) return;
    const pen = plate.surface.getContext("2d");
    pen.save();
    pen.clearRect(0, 0, 640, 290);
    plate.render(pen, plate.pointer ?? (time / 9) % 1);
    pen.restore();
  }
  function mount(root) {
    if (!player) {
      let control = document.getElementById("prints-motion");
      if (!control) {
        control = document.createElement("button");
        control.className = "art-play";
        root.querySelector(".print").append(control);
      }
      player = Site.player(control, "课程插图", animate, 24);
    }
    root.querySelectorAll("canvas[data-plate]").forEach(canvas => {
      const surface = document.createElement("canvas");
      surface.className = "tracer";
      surface.setAttribute("aria-hidden", "true");
      canvas.after(surface);
      const plate = { surface };
      plates.set(canvas, plate);
      canvas.onpointermove = e => {
        plate.pointer = Math.max(0, Math.min(.999, e.offsetX / canvas.clientWidth));
        if (!player.playing) animate(canvas, 0);
      };
      canvas.onpointerleave = () => { plate.pointer = null; };
      observer.observe(canvas);
      player.observe(canvas);
    });
  }
  function unmount(root) {
    root.querySelectorAll("canvas[data-plate]").forEach(canvas => {
      observer.unobserve(canvas);
      player.unobserve(canvas);
      plates.delete(canvas);
    });
  }
  return { titles, sea, setup, mount, unmount, random, disc, line, gradient };
})();
