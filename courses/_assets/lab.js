/* A single, offline laboratory. Time and all numeric controls can be scrubbed
   backwards: each view is computed from its initial conditions, not frame rate. */
const Labs = (() => {
  "use strict";
  const { sin, cos, sqrt, PI } = Math;
  const { disc, line } = Plates;
  const tau = 2 * PI;
  const degrees = value => value * PI / 180;
  const labs = {
    "wave": {
      title: "二维波场", formula: "uₜₜ = c² (uₓₓ + uᵧᵧ)",
      note: "无限平面上，三列不同方向的行波以相同波速传播。改变第二列波的方向，观察相遇处的波峰怎样相互加强或抵消。圆点标记平面原点处的波高，竖直方向放大 34 倍。",
      controls: [["波速 c", 0.05, 0.5, 0.01, 0.1, " m/s"], ["第二列波的方向", -85, 85, 1, -56, "°"], ["观察方位", -180, 180, 1, -28, "°"]],
      timeline: ["时间", 10, 0.01, " s"], draw: field
    },
    "ai-sys": {
      title: "脉动阵列", chapter: "03", formula: "Cᵢⱼ = Σₖ Aᵢₖ Bₖⱼ",
      note: "两个方阵相乘。A 从左边送入，B 从上方送入，每拍移动一格。每个单元就地累加，格内数字是当前部分和。假设每拍可完成一次乘加，不计外部访存等待。",
      controls: [["矩阵边长 n", 2, 8, 1, 5, ""]],
      timeline: ["时钟", 13, 1, " 拍"], duration: 8, initial: 6, draw: array
    },
    "advanced-machine-learning": {
      title: "扩散加噪", chapter: "05", formula: "xₜ = √ᾱₜ x₀ + √(1 − ᾱₜ) ε",
      note: "对螺旋点云加入标准高斯噪声。每个点复用同一份噪声，便于比较不同噪声方差下的边缘分布。倒拖只回看样本，不执行反向生成。",
      controls: [["样本数", 500, 6000, 500, 4000, ""]],
      timeline: ["噪声方差 1 − ᾱₜ", 1, 0.001, ""], duration: 9, initial: 0.08, draw: diffusion
    },
    "numerical-pde": {
      title: "阻尼振动", chapter: "03", formula: "u″ + 2ζω₀ u′ + ω₀² u = 0",
      note: "1 kg 滑块从平衡点右侧 1 m 处静止释放。弹簧与黏性阻尼器并联，阻尼比 ζ = δ / ω₀。把 ζ 调到 1，再与两侧的解析解对比。",
      controls: [["阻尼比 ζ", 0, 2, 0.01, 0.08, ""], ["固有角频率 ω₀", 1, 10, 0.1, 4, " rad/s"]],
      timeline: ["时间", 8, 0.01, " s"], initial: 1, draw: spring
    },
    "convex-optimization": {
      title: "梯度下降", chapter: "05", formula: "f(x, y) = (x² + κy²) / 2",
      note: "从 (1, 0.65) 出发，每一步沿负梯度方向移动。椭圆表示等高线，轨迹随视野自动缩放。试着让步长 η 越过 2 / κ，观察陡峭方向的振荡。",
      controls: [["步长 η", 0.01, 0.4, 0.01, 0.2, ""], ["条件数 κ", 1, 12, 1, 9, ""]],
      timeline: ["迭代", 32, 1, " 步"], duration: 10, initial: 10, draw: descent
    },
    "information-theory": {
      title: "采样与混叠", chapter: "09", formula: "x(t) = cos(2π f t)",
      note: "圆点是等间隔样本。低于两倍信号频率时，另一条更低频的余弦也能穿过全部样本。把采样率调高，观察两条曲线何时重合。",
      controls: [["信号频率 f", 1, 12, 0.5, 7, " Hz"], ["采样率 fₛ", 2, 40, 1, 10, " Hz"]],
      timeline: ["观测时长", 1, 0.001, " s"], duration: 7, initial: 1, draw: sampling
    },
    "numerical-analysis": {
      title: "龙格现象", chapter: "02", formula: "f(x) = 1 / (1 + 25x²)",
      note: "比较等距节点与切比雪夫极值点的重心插值。圆点标出等距节点。增加次数时留意两端的振荡，误差取区间内 2,001 个等距采样点的最大值。",
      controls: [], timeline: ["多项式次数", 20, 1, " 次", 2], duration: 14, initial: 10, draw: runge
    }
  };

  function label(g, text, x, y, color, align = "center", size = 12) {
    const ctx = g.ctx;
    ctx.fillStyle = color;
    ctx.font = '500 ' + size + 'px -apple-system, "PingFang SC", sans-serif';
    ctx.textAlign = align;
    ctx.textBaseline = "middle";
    ctx.fillText(text, x, y);
  }
  function chart(g, x0, x1, y0, y1, top = 28, legend = "") {
    const { ctx, w, h, faint, muted } = g;
    const left = 43, right = w - 19, bottom = h - 33;
    const x = t => left + (right - left) * (t - x0) / (x1 - x0);
    const y = u => bottom - (bottom - top) * (u - y0) / (y1 - y0);
    const ticks = w < 450 ? 4 : 8;
    for (let i = 0; i <= ticks; i++) {
      const t = x0 + (x1 - x0) * i / ticks;
      line(ctx, [[x(t), top], [x(t), bottom]], faint);
      label(g, +t.toFixed(3), x(t), bottom + 17, muted);
    }
    for (let i = 0; i <= 4; i++) {
      const u = y0 + (y1 - y0) * i / 4;
      const pos = y(u);
      line(ctx, [[left, pos], [right, pos]], Math.abs(u) < 1e-10 ? muted : faint);
      label(g, +u.toFixed(2), left - 8, pos, muted, "right", 11);
    }
    if (legend) label(g, legend, w / 2, top - 16, muted);
    function plot(f, color, width = 2, until = x1) {
      const pts = [];
      const count = Math.ceil(right - left) * 2;
      for (let i = 0; i <= count; i++) {
        const a = x0 + (until - x0) * i / count;
        pts.push([x(a), y(f(a))]);
      }
      line(ctx, pts, color, width);
    }
    return { x, y, plot };
  }

  // Interpolate the ink colours once, not once per surface cell per frame.
  function ramp(stops) {
    return Array.from({ length: 256 }, (_, i) => {
      const t = i / 255 * (stops.length - 1);
      const left = Math.min(stops.length - 2, Math.floor(t));
      const rgb = stops[left].map((v, k) => Math.round(v + (t - left) * (stops[left + 1][k] - v)));
      return "rgb(" + rgb.join(",") + ")";
    });
  }
  const nightSea = ramp([[12, 32, 66], [19, 74, 113], [35, 130, 158], [90, 185, 180], [179, 220, 210], [255, 217, 144]]);
  const daySea = ramp([[9, 37, 70], [12, 74, 113], [20, 124, 154], [93, 174, 186], [192, 221, 201], [247, 179, 111]]);

  // Orthographic projection of the same wave used on the bookplate.
  // Traversing both axes far-to-near keeps the mesh occlusion correct at
  // every azimuth without sorting triangles or requiring a WebGL context.
  function field(g, [speed, angle, azimuth], t) {
    const { ctx, w, h, muted, faint, red, paper } = g;
    const distance = t * speed, theta = degrees(-angle);
    const yaw = degrees(azimuth), tilt = degrees(29);
    const s = sin(yaw), c = cos(yaw);
    const scale = Math.min((w - 24) / 3.5, (h - 32) / 2.6);
    function project(x, y, z) {
      const depth = x * s + y * c;
      return [w / 2 + scale * (x * c - y * s), h * 0.49 + scale * (depth * sin(tilt) - z * cos(tilt))];
    }
    const a = 1.44, b = 0.98, floor = -0.55;
    for (let i = -6; i <= 6; i++) {
      const x = i * a / 6, y = i * b / 6;
      line(ctx, [project(x, -b, floor), project(x, b, floor)], faint);
      line(ctx, [project(-a, y, floor), project(a, y, floor)], faint);
    }
    const night = document.documentElement.dataset.theme === "dark";
    const nx = w > 480 ? 108 : 72, ny = nx * 2 / 3;
    const palette = night ? nightSea : daySea;
    const dx = s < 0 ? -a : a, dy = c < 0 ? -b : b;
    let previous;
    for (let j = 0; j <= ny; j++) {
      const y = (2 * j / ny - 1) * dy;
      const row = [];
      for (let i = 0; i <= nx; i++) {
        const x = (2 * i / nx - 1) * dx;
        const u = Models.wave(x, y, distance, theta);
        const p = project(x, y, 0.34 * u);
        row.push({ p, u });
        if (i === 0 || j === 0) continue;
        const mean = (u + previous[i].u + previous[i - 1].u + row[i - 1].u) / 4;
        const slopeX = 0.34 * (u - row[i - 1].u) * nx / (2 * dx);
        const slopeY = 0.34 * (u - previous[i].u) * ny / (2 * dy);
        const light = (0.6 + 0.65 * slopeX - 0.45 * slopeY) / Math.hypot(1, slopeX, slopeY);
        const band = Math.round(100 + 80 * mean + 52 * light);
        const fill = palette[Math.min(255, Math.max(0, band))];
        line(ctx, [previous[i - 1].p, previous[i].p, p, row[i - 1].p], fill, 0.9, fill);
        if (i % 3 === 0) line(ctx, [previous[i - 1].p, row[i - 1].p], "#f8f6e770", 0.74);
        if (j % 3 === 0) line(ctx, [previous[i - 1].p, previous[i].p], "#f8f6e792", 0.74);
      }
      previous = row;
    }
    const u = Models.wave(0, 0, distance, theta);
    const marker = project(0, 0, u * 0.34);
    disc(ctx, ...marker, 6, paper);
    disc(ctx, ...marker, 4, red);
    label(g, "2.88 × 1.96 m", 16, 22, muted, "left");
    label(g, "左右拖动旋转", w - 16, 22, muted, "right");
    return "原点位移 " + u.toFixed(3) + " cm　·　传播距离 " + distance.toFixed(3) + " m";
  }

  function array(g, [n], tick) {
    const { ctx, w, h, ink, accent, red, muted, faint, paper } = g;
    const { cells, operations, left, right } = Models.systolic(n, tick);
    const step = Math.min((h - 45) / (n + 1), (w - 26) / (n + 1));
    const x = (w - step * n) / 2 + step / 2, y = (h - step * n - 22) / 2 + step / 2;
    function input(value, a, b) {
      disc(ctx, a, b, Math.min(13, step * 0.38), red);
      label(g, value, a, b, paper);
    }
    for (let i = 0; i < n; i++) {
      const k = tick - i - 1;
      if (k >= 0 && k < n) {
        input(left(i, k), x - step / 2, y + (i + 0.5) * step);
        input(right(k, i), x + (i + 0.5) * step, y - step / 2);
      }
    }
    for (const cell of cells) {
      const a = x + cell.j * step, b = y + cell.i * step;
      let color = faint;
      if (cell.active) color = accent;
      else if (cell.count === n) color = ink;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.roundRect(a + 2, b + 2, step - 4, step - 4, 4);
      ctx.fill();
      label(g, cell.sum || "·", a + step / 2, b + step / 2, cell.count ? paper : muted, "center", Math.min(16, step * 0.4));
    }
    label(g, "A →", x - step / 2, y - step / 2 + 7, muted, "center", 11);
    label(g, "B ↓", x - step / 2, y - step / 2 - 7, muted, "center", 11);
    label(g, "第 " + tick + " 拍 · " + cells.filter(c => c.active).length + " 个单元正在乘加", w / 2, h - 18, muted);
    return "已做 " + operations + " / " + n ** 3 + " 次乘加　·　共 " + (3 * n - 2) + " 拍";
  }

  function makeSpirals() {
    const rng = Plates.random(345);
    return Array.from({ length: 6000 }, (_, i) => {
      const r = 2.2 * sqrt(rng()), a = 1.9 * r + i % 3 * tau / 3;
      const norm = sqrt(-2 * Math.log(1 - rng())), phi = tau * rng();
      return [r * cos(a), r * sin(a), norm * cos(phi), norm * sin(phi)];
    });
  }
  let spirals;
  function diffusion(g, [count], noise) {
    if (!spirals) spirals = makeSpirals();
    const { w, h, ctx, accent, red, green, faint } = g;
    const unit = Math.min(w, h) / 7.3;
    const grid = Math.ceil(Math.max(w, h) / (2 * unit));
    for (let i = -grid; i <= grid; i++) {
      line(ctx, [[0, h / 2 + i * unit], [w, h / 2 + i * unit]], faint);
      line(ctx, [[w / 2 + i * unit, 0], [w / 2 + i * unit, h]], faint);
    }
    const colors = [accent, red, green];
    ctx.globalAlpha = 0.65;
    for (let i = 0; i < count; i++) {
      const [x, y] = Models.diffuse(spirals[i], noise);
      disc(ctx, w / 2 + unit * x, h / 2 - unit * y, w > 440 ? 1.55 : 1.15, colors[i % 3]);
    }
    ctx.globalAlpha = 1;
    return "信号权重 " + sqrt(1 - noise).toFixed(3) + "　·　噪声标准差 " + sqrt(noise).toFixed(3);
  }

  function spring(g, [ratio, omega], time) {
    const { ctx, w, h, muted, ink, accent, red, faint } = g;
    const state = t => Models.oscillator(t, omega, ratio);
    const { position, energy } = state(time);
    const mid = h * 0.18, wall = w * 0.06, equilibrium = w * 0.694;
    const mass = equilibrium + w * 0.171 * position;
    const half = Math.min(32, w * 0.062), edge = mass - half;
    const size = Math.min(h * 0.083, 35), ground = mid + size;
    function block(x, y, width, height, radius, fill) {
      ctx.beginPath();
      ctx.roundRect(x, y, width, height, radius);
      ctx.fillStyle = fill;
      ctx.fill();
    }
    const steel = ["#577186", "#dbe8eb", "#7e99a5", "#3a5263"];
    const metal = (y, height) => Plates.gradient(ctx, 0, y, 0, y + height, steel);
    block(wall - 9, ground, w * 0.89, 6, 2, metal(ground, 6));
    block(wall - 10, mid - size - 5, 10, size * 2 + 5, 2, ink);
    for (const y of [mid - 12, mid + 12]) disc(ctx, wall - 5, y, 2, muted);
    const scaleY = ground + 10;
    for (let i = -10; i <= 10; i++) {
      const x = equilibrium + w * i * 0.0171;
      const major = i % 10 === 0;
      line(ctx, [[x, scaleY], [x, scaleY + (major ? 6 : 3)]], major ? muted : faint);
      if (major) label(g, i / 10 + " m", x, scaleY + 15, muted, "center", 11);
    }
    ctx.setLineDash([3, 4]);
    line(ctx, [[equilibrium, mid - size - 12], [equilibrium, ground]], muted);
    ctx.setLineDash([]);

    // Back and front halves of a constant-radius helix on the moving axis.
    const axis = mid - size / 2, radius = size * 0.35;
    const pitch = (edge - wall - 24) / 12;
    line(ctx, [[wall, axis], [wall + 12, axis]], muted, 3);
    line(ctx, [[edge - 12, axis], [edge, axis]], muted, 3);
    const shine = metal(axis - radius, radius * 2);
    ctx.lineCap = "round";
    for (const front of [false, true]) {
      for (let turn = 0; turn < 12; turn++) {
        const points = [];
        for (let i = 0; i <= 24; i++) {
          const phase = PI * (i / 24 + (front ? 1 : 0));
          const x = wall + 12 + pitch * (turn + phase / tau) + radius * 0.8 * sin(phase);
          points.push([x, axis - radius * cos(phase)]);
        }
        line(ctx, points, "#183c50", 3.1);
        line(ctx, points, front ? shine : "#6b8996", 1.8);
      }
    }
    ctx.lineCap = "butt";
    line(ctx, [[wall + 12, axis], [wall + 12, axis - radius]], muted, 2);
    line(ctx, [[edge - 12, axis], [edge - 12, axis - radius]], muted, 2);

    // A fixed-length rod moves the piston by exactly the block displacement.
    const dy = mid + size / 2, piston = mass - 0.433 * w;
    const end = 0.448 * w;
    block(wall, dy - 8, end - wall, 16, 3, metal(dy - 8, 16));
    block(wall + 4, dy - 5, end - wall - 8, 10, 1, "#275370");
    block(piston, dy - 5, end - piston - 4, 10, 0, "#99c8d6");
    block(piston, dy - 2, edge - piston, 4, 0, metal(dy - 2, 4));
    block(piston - 2, dy - 6, 5, 12, 1, "#da7537");
    block(edge - 6, ground - 2, 2 * half + 12, 5, 2, "#15253330");
    block(edge, mid - size, 2 * half, 2 * size, 5, Plates.gradient(ctx, edge, mid - size, mass, ground,
      ["#56879a", "#235779", "#0f314c"]));
    block(edge + 3, mid - size + 2, 2 * half - 6, 2, 1, "#ffffff80");
    label(g, "1 kg", mass, mid, "#fffdf5", "center", 12);
    line(ctx, [[mass - 4, ground - 5], [mass, ground - 1], [mass + 4, ground - 5]], "#efad6a", 1, "#efad6a");

    const plot = chart(g, 0, 8, -1, 1, h * 0.50, "位移 (m)  /  时间 (s)");
    const displacement = t => state(t).position;
    plot.plot(displacement, muted, 1.25);
    plot.plot(displacement, accent, 2.75, time);
    disc(ctx, plot.x(time), plot.y(position), 5, red);
    let type = "过阻尼";
    if (!ratio) type = "无阻尼";
    else if (ratio < 1) type = "欠阻尼";
    else if (ratio === 1) type = "临界阻尼";
    return type + "　·　位移 " + (Math.abs(position) < 0.0005 ? 0 : position).toFixed(3) + " m　·　能量 " + (energy * 100).toFixed(1) + "%";
  }

  function descent(g, [rate, condition], steps) {
    const { ctx, w, h, muted, red, accent, paper } = g;
    const path = Models.descent(rate, condition, steps);
    const last = path.at(-1);
    const extent = Math.max(0.94, Math.abs(last.y) + 0.28 * last.x);
    const scale = Math.min((w - 40) / (2 * (1 + 0.28 * extent)), (h - 60) / (2 * extent));
    ctx.save();
    ctx.translate(w / 2, h / 2);
    ctx.rotate(-0.28);
    ctx.strokeStyle = accent;
    for (let i = 1; i <= 24; i++) {
      ctx.globalAlpha = 0.12 + 0.45 * (1 - i / 24);
      ctx.beginPath();
      ctx.ellipse(0, 0, w * i / 32, w * i / (32 * sqrt(condition)), 0, 0, tau);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    const pts = path.map(p => [scale * p.x, -scale * p.y]);
    line(ctx, pts, red, 2.1);
    pts.forEach(p => disc(ctx, ...p, 3.1, red));
    disc(ctx, ...pts.at(-1), 6, red);
    disc(ctx, ...pts.at(-1), 3, paper);
    ctx.restore();
    label(g, "η = " + rate + "    /    2 ÷ κ ≈ " + (2 / condition).toFixed(3), 16, h - 18, muted, "left");
    let state = "收敛";
    if (rate * condition === 2) state = "临界振荡";
    if (rate * condition > 2) state = "发散";
    return state + "　·　目标值 " + last.loss.toPrecision(4);
  }

  function sampling(g, [f, rate], t) {
    const folded = Models.alias(f, rate);
    const { ctx, accent, red, ink } = g;
    const legend = f === folded ? "实线 原信号　圆点 采样值　时间 (s)" : "实线 原信号　虚线 混叠信号　时间 (s)";
    const plot = chart(g, 0, 1, -1, 1, 42, legend);
    plot.plot(x => cos(tau * f * x), accent, 2, t);
    if (f !== folded) {
      ctx.setLineDash([6, 5]);
      plot.plot(x => cos(tau * folded * x), red, 2.5, t);
      ctx.setLineDash([]);
    }
    for (let i = 0; i <= t * rate + 1e-10; i++)
      disc(ctx, plot.x(i / rate), plot.y(cos(tau * f * i / rate)), 4, ink);
    let state = "无混叠";
    if (rate < 2 * f) state = "发生混叠";
    if (rate === 2 * f) state = "奈奎斯特边界";
    return state + "　·　折叠频率 " + folded + " Hz";
  }

  function runge(g, _, n) {
    const equal = Models.interpolate(n, false), lobatto = Models.interpolate(n, true);
    const { ctx, accent, red, ink } = g;
    let low = -0.15, high = 1.1, a = 0, b = 0;
    for (let j = 0; j <= 2000; j++) {
      const x = j / 1000 - 1;
      const u = equal.value(x), v = lobatto.value(x);
      low = Math.min(low, u, v);
      high = Math.max(high, u, v);
      a = Math.max(a, Math.abs(Models.runge(x) - u));
      b = Math.max(b, Math.abs(Models.runge(x) - v));
    }
    const plot = chart(g, -1, 1, low, high, 42, "虚线 原函数　圆点 等距　实线 切比雪夫");
    plot.plot(equal.value, red, 1.8);
    plot.plot(lobatto.value, accent, 2);
    ctx.setLineDash([4, 4]);
    plot.plot(Models.runge, ink, 1.5);
    ctx.setLineDash([]);
    for (const x of equal.nodes) disc(ctx, plot.x(x), plot.y(Models.runge(x)), 3.5, red);
    return "最大误差　等距 " + a.toPrecision(3) + "　·　切比雪夫 " + b.toPrecision(3);
  }

  function chapterLink(key, lab) {
    if (!lab.chapter || document.querySelector(".trial")) return null;
    const course = window.COURSES_DATA?.courses.find(c => c.slug === key);
    const list = course ? course.chapters : CHAPTERS;
    return list.find(c => c.num === lab.chapter);
  }

  function bind(getDistance = () => 0) {
    const dialog = document.createElement("dialog");
    dialog.className = "laboratory";
    dialog.setAttribute("aria-label", "交互实验室");
    dialog.autofocus = true;
    const keys = window.COURSES_DATA ? ["wave", ...window.COURSES_DATA.courses.map(c => c.slug).filter(k => labs[k])] :
      [document.querySelector("[data-lab]").dataset.lab];
    const { icon } = Site;
    dialog.innerHTML = '<div class="lab-head"><span>' + icon("orbit") + ' 交互实验室</span>' +
      '<select aria-label="切换实验">' + keys.map((k, i) => '<option value="' + k + '">' +
        String(i + 1).padStart(2, "0") + '　' + labs[k].title + '</option>').join("") +
      '</select><button class="icon-btn" aria-label="关闭实验">' + icon("close") + '</button></div>' +
      '<div class="lab-body"><div class="lab-figure"><canvas role="img"></canvas>' +
      '<div class="result"></div><div class="transport"><button class="icon-btn player"></button>' +
      '<label><span></span><input type="range"></label>' +
      '<button class="icon-btn restart" title="重置实验" aria-label="重置实验">' + icon("reset") + '</button></div></div>' +
      '<aside><h2></h2><div class="formula"></div><div class="parameters"></div><p></p><a></a></aside></div>';
    document.body.appendChild(dialog);
    Site.dismiss(dialog);
    const find = sel => dialog.querySelector(sel);
    const canvas = find("canvas"), timeline = find(".transport input"), player = find(".player");
    const select = find("select"), controls = find(".parameters"), result = find(".result");
    const labelTime = find(".transport span");
    const theme = getComputedStyle(document.documentElement);
    const color = name => theme.getPropertyValue("--" + name).trim();
    let lab, frame, start, time, running = false;
    let drag;
    canvas.onpointerdown = e => {
      if (lab.draw !== field || !e.isPrimary) return;
      const yaw = controls.lastElementChild.querySelector("input");
      drag = { x: e.clientX, angle: yaw.valueAsNumber, yaw };
      canvas.setPointerCapture(e.pointerId);
    };
    canvas.onpointermove = e => {
      if (!drag || !canvas.hasPointerCapture(e.pointerId)) return;
      const angle = drag.angle + (e.clientX - drag.x) * 260 / canvas.clientWidth;
      drag.yaw.value = ((angle + 540) % 360) - 180;
      draw();
    };
    canvas.onlostpointercapture = () => { drag = null; };
    function track(input) {
      const progress = (input.valueAsNumber - Number(input.min)) / (Number(input.max) - Number(input.min));
      input.style.setProperty("--level", progress * 100 + "%");
    }
    function draw() {
      if (!dialog.open || !canvas.clientWidth) return;
      const values = [...controls.querySelectorAll("input")].map((input, i) => {
        const value = input.value + lab.controls[i][5];
        const output = input.previousElementSibling.querySelector("b");
        if (output.textContent !== value) {
          output.textContent = value;
          track(input);
          input.setAttribute("aria-valuetext", value);
        }
        return input.valueAsNumber;
      });
      if (lab.draw === array) {
        const ticks = 3 * values[0] - 2;
        if (+timeline.max !== ticks) timeline.max = ticks;
      }
      const g = {
        ctx: Plates.setup(canvas), w: canvas.clientWidth, h: canvas.clientHeight,
        ink: color("ink"), muted: color("muted"), faint: color("line"), paper: color("paper"),
        red: color("red"), accent: color("accent"), green: color("accent-2")
      };
      result.textContent = lab.draw(g, values, timeline.valueAsNumber);
      track(timeline);
      labelTime.textContent = lab.timeline[0] + "  " + timeline.value + lab.timeline[3];
      timeline.setAttribute("aria-valuetext", timeline.value + lab.timeline[3]);
    }
    function setPlaying(next) {
      running = next;
      cancelAnimationFrame(frame);
      player.title = next ? "暂停" : "播放";
      player.setAttribute("aria-label", player.title);
      player.innerHTML = icon(next ? "pause" : "play");
      result.setAttribute("aria-live", next ? "off" : "polite");
      if (next) {
        if (timeline.valueAsNumber >= +timeline.max) {
          timeline.value = timeline.min;
          draw();
        }
        start = performance.now();
        time = timeline.valueAsNumber;
        frame = requestAnimationFrame(step);
      }
    }
    function step(now) {
      const delta = (now - start) / (1000 * (lab.duration || 10));
      const before = timeline.value;
      timeline.value = time + delta * (+timeline.max - +timeline.min);
      if (timeline.value !== before) draw();
      if (timeline.valueAsNumber >= +timeline.max) setPlaying(false);
      else frame = requestAnimationFrame(step);
    }
    function reset(initial) {
      setPlaying(false);
      const [quantity, max, interval, , min = 0] = lab.timeline;
      timeline.setAttribute("aria-label", quantity);
      timeline.min = min;
      timeline.max = max;
      timeline.step = interval;
      timeline.value = initial ?? lab.initial ?? min;
      controls.innerHTML = lab.controls.map(([label, low, high, step, value]) =>
        '<label><span>' + label + '<b></b></span><input type="range" aria-label="' + label + '" min="' + low + '" max="' + high +
        '" step="' + step + '" value="' + value + '"></label>').join("");
      draw();
    }
    function choose(key) {
      lab = labs[key];
      select.value = key;
      canvas.classList.toggle("rotatable", lab.draw === field);
      select.hidden = keys.length < 2;
      find("h2").textContent = lab.title;
      find(".formula").textContent = lab.formula;
      find("aside p").textContent = lab.note;
      const link = find("aside a");
      const chapter = chapterLink(key, lab);
      link.hidden = !chapter;
      if (chapter) {
        link.textContent = "阅读第 " + chapter.num + " 讲 →";
        link.href = chapter.href + "#model";
      }
      canvas.setAttribute("aria-label", lab.title + " · " + lab.note);
      dialog.scrollTop = 0;
      const initial = key === "wave" ? getDistance() / lab.controls[0][4] : undefined;
      reset(Site.reduced.matches ? initial : (initial ?? lab.timeline[4] ?? 0));
      if (!Site.reduced.matches && !document.hidden) setPlaying(true);
    }
    select.onchange = () => {
      choose(select.value);
      if (location.hash.startsWith("#experiment")) {
        const hash = select.value === "wave" ? "#experiment" : "#experiment/" + select.value;
        history.replaceState(null, "", hash);
      }
    };
    function open(key) {
      dialog.showModal();
      choose(key);
    }
    document.addEventListener("click", e => {
      const btn = e.target.closest("[data-lab]");
      if (btn && labs[btn.dataset.lab]) open(btn.dataset.lab);
    });
    player.onclick = () => setPlaying(!running);
    find(".restart").onclick = () => reset();
    find(".lab-head button").onclick = () => dialog.close();
    dialog.addEventListener("close", () => {
      setPlaying(false);
      if (location.hash.startsWith("#experiment")) {
        history.replaceState(null, "", location.pathname + location.search);
      }
    });
    Site.reduced.addEventListener("change", () => { if (Site.reduced.matches && running) setPlaying(false); });
    document.addEventListener("visibilitychange", () => { if (document.hidden && running) setPlaying(false); });
    controls.oninput = timeline.oninput = () => {
      setPlaying(false);
      draw();
    };
    new ResizeObserver(draw).observe(canvas);
    window.addEventListener("themechange", draw);
    function fromLink() {
      const [action, key] = location.hash.split("/");
      if (action === "#experiment") open(keys.includes(key) ? key : keys[0]);
    }
    window.addEventListener("hashchange", fromLink);
    fromLink();
  }
  return { name: key => labs[key]?.title || "", bind };
})();
