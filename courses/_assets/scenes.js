/* Three live drawings in a shared 1500 × 500 projection. The paper, rock,
   trees, instruments and sky are generated at the viewport's resolution. */
(() => {
  "use strict";
  const frame = document.querySelector("[data-scene]");
  if (!frame) return;
  const scene = frame.dataset.scene;
  const { sin, cos, abs, floor, min, max, PI } = Math;
  const tau = 2 * PI;
  const layers = ["sky", "celestial", "horizon", "foreground", "motion"].map(name => {
    const canvas = document.createElement("canvas");
    canvas.className = name;
    frame.append(canvas);
    return canvas.getContext("2d");
  });

  let ctx, seed, night, ink, gold, ivory, sky;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  function span(low, high) { return low + random() * (high - low); }
  function mix(a, b, t) { return a + (b - a) * t; }
  function clamp(t) { return max(0, min(1, t)); }
  function tint(day, dark) { return night ? dark : day; }
  const samples = new Float32Array(4096);
  seed = 3105;
  for (let i = 0; i < samples.length; i++) samples[i] = span(-1, 1);
  function noise(t) {
    const i = floor(t);
    const f = t - i;
    return mix(samples[i & 4095], samples[(i + 1) & 4095], f * f * (3 - 2 * f));
  }
  function crags(x) {
    let scale = 1, value = 0;
    for (let i = 0; i < 6; ++i) {
      value += scale * noise(x);
      x = x * 2.13 + 73;
      scale *= .57;
    }
    return value;
  }
  function colors(gradient, stops) {
    stops.forEach((c, i) => gradient.addColorStop(i / (stops.length - 1), c));
    return gradient;
  }
  function grad(x, y, u, v, ...stops) { return colors(ctx.createLinearGradient(x, y, u, v), stops); }
  function radial(x, y, r, ...stops) { return colors(ctx.createRadialGradient(x, y, 0, x, y, r), stops); }
  function paint(path, fill, stroke, width) {
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill(path);
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = width;
      ctx.stroke(path);
    }
  }
  function draw(d, fill, stroke, w = 1) { paint(new Path2D(d), fill, stroke, w); }
  function line(x, y, u, v, stroke, width = 1) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(u, v);
    ctx.stroke();
  }
  function oval(x, y, rx, ry, fill, stroke, w = 1, angle = 0) {
    const p = new Path2D();
    p.ellipse(x, y, rx, ry, angle, 0, tau);
    paint(p, fill, stroke, w);
  }
  function disc(x, y, r, fill) { oval(x, y, r, r, fill); }
  function rect(x, y, w, h, fill) {
    ctx.fillStyle = fill;
    ctx.fillRect(x, y, w, h);
  }
  function at(x, y, scale, fn) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    fn();
    ctx.restore();
  }
  function star(x, y, r, color) {
    at(x, y, r, () => draw("M0-1 Q.04-.1.64 0 Q.06.08 0 1 Q-.04.1-.64 0 Q-.07-.08 0-1", color));
  }
  function chart() {
    const brass = tint("#a56528", "#e4b875");
    ctx.save();
    ctx.translate(scene === "array" ? 1070 : 1180, scene === "coast" ? 82 : 83);
    ctx.rotate(-.21);
    ctx.globalAlpha = .62;
    for (const radius of [75, 147, 226]) {
      ctx.setLineDash(radius === 147 ? [3, 5] : []);
      oval(0, 0, radius, radius * .24, null, brass, .85);
    }
    ctx.restore();
    [[980, 98], [1418, 50], [746, 117], [1043, 38]].forEach(([x, y], i) => {
      star(x, y, 8 + 2 * i, brass);
      if (i > 1) return;
      oval(x, y, 16, 16, null, brass, .55);
      line(x - 25, y, x + 25, y, brass, .6);
      line(x, y - 25, x, y + 25, brass, .6);
    });
  }
  function skyLayer() {
    const x = scene === "array" ? 861 : 881;
    const y = scene === "coast" ? 179 : 154;
    const r = night ? 47 : 62;
    rect(-950, -240, 3400, 800, night ?
      grad(0, 0, 0, 440, "#071423", "#143350", "#32627a") :
      grad(0, 0, 0, 420, "#e2edeb", "#ffecc9", "#f8c999"));
    if (night) {
      for (let i = 0; i < 1550; i++) {
        const u = span(40, 1900);
        const v = i < 850 ? span(0, 390) : 400 - u * .28 + (random() + random() - 1) * 95;
        ctx.globalAlpha = span(.18, .94);
        disc(u, v, span(.15, .92), i % 5 ? "#fff9e1" : "#ffcf77");
      }
      ctx.globalAlpha = 1;
    }
    disc(x, y, 315, radial(x, y, 315,
      ...tint(["#ffdc9299", "#ffdf9c55", "#ffdeb400"], ["#76aff333", "#87c7cf11", "#99def000"])));
    disc(x, y, r * 1.7, radial(x, y, r * 1.7, gold, gold + "3d", gold + "00"));
    disc(x, y, r, grad(x, y - r, x, y + r, ...tint(["#fa652c", "#ff9835"], ["#fff7d2", "#f6be70"])));
    if (night) {
      for (let i = 0; i < 130; i++) {
        const a = random() * tau, d = Math.sqrt(random()) * r * .89;
        disc(x + cos(a) * d, y + sin(a) * d, span(.6, 5.2), i % 2 ? "#c077401d" : "#fff8cb57");
      }
    }
    for (const radius of [r + 12, r + 18]) oval(x, y, radius, radius, null, gold, .55);
    if (!night) {
      for (let n = 0; n < 21; n++) {
        const cx = span(390, 1560), cy = span(134, 270);
        for (let i = 0; i < 47; i++) {
          const dx = span(-82, 82);
          const h = max(.5, (1 - abs(dx) / 82) * (5 + 8 * noise(cx + dx / 24)));
          oval(cx + dx, cy - h, span(4, 39), h, i % 3 ? "#fff9e755" : "#fff8de66");
        }
      }
    }
    chart();
  }

  // A profile describes the main peaks. Six scales of seeded displacement
  // break up the skyline, then strokes flow down the projected rock faces.
  function profile(knots, roughness, seedOffset) {
    return x => {
      let i = 2;
      while (i < knots.length - 2 && x > knots[i]) i += 2;
      const t = clamp((x - knots[i - 2]) / (knots[i] - knots[i - 2]));
      return mix(knots[i - 1], knots[i + 1], t) + crags(x / 37 + seedOffset) * roughness;
    };
  }
  function silhouette(height, left = -200, right = 2090, step = 2) {
    const p = new Path2D();
    p.moveTo(left, 580);
    for (let x = left; x <= right; x += step) p.lineTo(x, height(x));
    p.lineTo(right, 580);
    p.closePath();
    return p;
  }
  function ridge(knots, jag, palette, haze, snow = 0) {
    const offset = random() * 999;
    const top = profile(knots, jag, offset);
    const path = silhouette(top);
    ctx.save();
    ctx.clip(path);
    rect(-200, 0, 2400, 540, palette[0]);
    for (let x = 140; x < 1850; x += 1.9) {
      const y = top(x);
      const slope = (top(x + 13) - top(x - 13)) / 26;
      const sunlit = slope < -.1;
      const worn = noise(offset + x * .045);
      const depth = 110 + worn * 70 + random() * 36;
      const dx = -depth * (.48 + noise(x * .009) * .32);
      const frost = snow - y + worn * 34;
      const fill = frost > 0 && sunlit ? palette[3] : palette[sunlit ? 1 : 2];
      ctx.globalAlpha = clamp(.27 + abs(slope) * .6 + span(-.2, .15));
      const p = new Path2D();
      p.moveTo(x, y);
      for (let i = 1; i <= 7; i++) {
        const t = i / 7;
        p.lineTo(x + t * dx + noise(t * 12 + x / 85) * 5, y + t * depth);
      }
      p.lineTo(x + span(1, 10), y - 6);
      paint(p, fill);
      if (frost > 0) {
        const length = min(frost, 90) * span(.15, 1.1);
        line(x, y, x + length * dx / depth, y + length, palette[3], span(.6, 3));
      }
    }
    ctx.globalAlpha = 1;
    rect(0, 0, 2200, 530, grad(0, haze - 125, 0, haze, sky + "00", sky + "6b", sky + "e8"));
    ctx.restore();
    return top;
  }
  function pine(x, y, height, color) {
    const lean = span(-.06, .06) * height;
    line(x, y, x + lean, y - height, color, max(.55, height * .025));
    const p = new Path2D();
    p.moveTo(x + lean, y - height);
    const n = max(4, floor(height / 5));
    for (const sign of [-1, 1]) {
      p.moveTo(x + lean, y - height);
      for (let i = 1; i <= n; i++) {
        const t = .86 * i / n;
        const xx = x + lean * (1 - t), yy = y - height * (1 - t);
        const w = sign * height * (.04 + t * .18) * span(.65, 1.12);
        p.lineTo(xx + w, yy + height * .05);
        p.lineTo(xx + w * .42, yy + height * .027);
        p.lineTo(xx + w * .65, yy + height * .051);
        p.lineTo(xx + w * .19, yy);
      }
      p.lineTo(x, y - height * .2);
    }
    paint(p, color);
  }
  function forest(top, start, end, h, color) {
    for (let x = start; x <= end; x += span(1, h * .18)) {
      const height = h * span(.28, 1.15) * (.9 + .25 * noise(x / 29));
      pine(x, top(x) + height * .2, height, color);
    }
  }
  function alpine() {
    const distant = tint(["#b1bcb3", "#f4d7b2", "#7497a0", "#fff0d2"],
      ["#315676", "#55839d", "#1d3957", "#a0c5cf"]);
    const stone = tint(["#588297", "#a9bab1", "#254f6c", "#fff3d6"],
      ["#204363", "#426a88", "#0a243f", "#accecf"]);
    const near = tint(["#285f72", "#579294", "#183b51"], ["#123451", "#265270", "#0a1d34"]);
    ridge([0,409,460,300,650,294,797,227,870,244,967,171,1080,204,1280,125,1420,178,1640,90], 12, distant, 377, 201);
    ridge([0,450,380,375,618,311,710,337,912,248,970,266,1048,175,1112,212,1204,172,
      1248,185,1350,87,1420,158,1470,126,1620,198], 11, stone, 395, 177);
    const woods = ridge([0,512,440,481,630,409,729,363,769,361,866,305,945,328,
      1056,282,1220,239,1340,271,1520,179], 7, near, 466);
    forest(woods, 453, 1710, 13, tint("#28586a", "#143650"));
    const pines = profile([340,562,776,426,864,399,965,337,1060,361,1220,278,1430,258,1700,189], 5, 271);
    paint(silhouette(pines), grad(0, 280, 0, 540, tint("#225063", "#09263e"), tint("#87a7a4", "#315676")));
    forest(pines, 575, 1800, 25, tint("#255566", "#112c45"));

  }

  function observatory() {
    const metal = grad(-62, 0, 62, 0, ivory, tint("#e9c594", "#6e9099"),
      tint("#7d9291", "#254960"), tint("#244b60", "#112432"));
    const lit = tint("#23485c", "#ffbe53");
    // Service wing, railings and the telescope drum.
    draw("M31-45H119L150-33V1H31Z", metal, ink);
    rect(84, -34, 68, 33, tint("#406174", "#16334a"));
    draw("M63-46H126L153-34H83Z", ink);
    for (let x = 91; x < 147; x += 9) rect(x, -29, 5, 12, lit);
    line(82, -13, 152, -13, ivory, 1.2);
    line(117, -45, 117, -88, ink, 1.3);
    line(108, -76, 126, -76, ink, 1);
    disc(117, -88, 2.3, "#ee6d33");
    draw("M-60-66Q0-54 60-66V0Q0 13-60 0Z", metal, ink, 1.6);
    draw("M-61-61Q0-48 61-61V-45Q0-32-61-45Z", ink);
    for (let i = -5; i <= 5; i++) {
      const theta = i * .258;
      const x = 59 * sin(theta);
      rect(x - 4 * cos(theta), -57 + cos(theta) * 6, 8 * cos(theta), 9, night ? "#ffbe67" : "#7098a2");
      line(x, -34 + cos(theta) * 4, x, -2 + cos(theta) * 6, ink + "6e", .85);
    }
    rect(-24, -24, 15, 28, ink);
    rect(-22, -20, 11, 9, lit);
    for (const y of [-41, -35, -8]) draw("M-60 " + y + "q60 12 120 0", null, ink, 1.1);
    const shell = radial(-35, -116, 105, ivory, tint("#f3dfbb", "#81a2ac"), tint("#537382", "#122c46"));
    draw("M-65-68a65 65 0 0 1 130 0q-65 15-130 0", shell, ink, 1.4);
    line(-74, -2, -74, -59, ink, 1.5);
  }
  // The dome rotates around its vertical axis. Project its meridians into
  // the same shallow view as the fixed drum, including the aperture edges.
  function dome(t, aim) {
    const yaw = -.56 + .19 * sin(t * .54) + aim * .34;
    function meridian(a) {
      const points = [];
      for (let j = 0; j <= 18; j++) {
        const phi = j * PI / 36;
        const radius = 65 * cos(phi);
        points.push([radius * sin(a), -68 - 65 * sin(phi) + .108 * radius * cos(a)]);
      }
      return points;
    }
    function trace(points, fill, edge, weight) {
      const path = new Path2D();
      for (const [x, y] of points) path.lineTo(x, y);
      paint(path, fill, edge, weight);
    }
    for (let i = -6; i <= 8; i++) {
      const angle = yaw + i * PI / 12;
      if (abs(angle) < PI / 2) trace(meridian(angle), null, ink + "9c", .95);
    }
    const left = meridian(yaw - .25), right = meridian(yaw + .25);
    trace([...left, ...right.reverse()], ink, ivory, 2.1);
    const axis = meridian(yaw);
    const [x, y] = axis[4], [u, v] = axis[8];
    const lens = u + 35 * sin(yaw);
    line(x, y, lens, v, ink, 14);
    line(x, y, lens, v, gold, 11);
    line(x+2, y-2, lens+2, v-2, ivory, 2.5);
    oval(lens, v, 6.8, 4, ink, gold, 2.1, yaw);
    star(lens, v, 4 + sin(2*t), ivory);
    draw("M-66-69Q0-55 66-69V-62Q0-48-66-62Z", ink);
    draw("M-65-64Q0-50 65-64", null, gold, 1.4);
    for (let x = -67; x < 68; x += 11) line(x, -74 + 8 * cos(x * .02), x, -63 + 8 * cos(x * .02), ink, .85);
    draw("M-67-70Q0-58 67-70", null, ink, .9);
    const flutter = 2.4 * sin(t * 3.8);
    draw("M-74-56q-12 " + flutter + " -23 " + (5-flutter) + "L-74-46Z", "#ed5d27");
    if (night) disc(x, y, 30, radial(x, y, 30, "#ffc25c80", "#ffbb3300"));
  }
  function bluff(knots, shade, edge, texture) {
    const rim = profile(knots, 3.1, 156);
    const area = silhouette(rim, 300, 2000, 1.35);
    paint(area, shade);
    ctx.save();
    ctx.clip(area);
    for (let i = 0; i < 470; i++) {
      const x = span(526, 1700);
      const y = rim(x) + Math.pow(random(), 1.8) * 179;
      const len = span(9, 56);
      const h = span(3, 35);
      const tilt = noise(x / 56 + y / 124) * .4 - .24;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(tilt);
      ctx.scale(len, h);
      ctx.globalAlpha = span(.3, .95);
      draw("M-.28.6 0 0 .55-.08 1 .18 .8 .58 .44 1Z", texture[i % texture.length]);
      draw("M-.28.6 0 0 .55-.08 1 .18 .3 .1Z", edge);
      ctx.restore();
      for (let j = 0; j < 4; j++) {
        line(x + j, y + j, x + len * .44 + j, y + tilt * len * .44 + j, ink + "45", .75);
      }
    }
    for (let x = 480; x < 1600; x += .9) {
      const y = rim(x);
      line(x, y - 1, x - span(2, 14), y + span(2, 14), edge, span(.6, 1.7));
    }
    ctx.restore();
    return rim;
  }
  function walker(x, y, scale) {
    at(x, y, scale, () => {
      draw("M-4-18L-7-1M1-17 5 0", null, ink, 3.7);
      draw("M-6-29Q-2-33 3-30L7-16H-6Z", "#f05926", ink);
      draw("M-4-27L-11-17M3-28 9-20", null, "#c84423", 3);
      line(10, -21, 13, -1, ink, 1);
      rect(-9, -28, 7, 11, ink);
      disc(-1, -34, 4.3, ink);
      disc(-2, -36, 3, "#f36928");
    });
  }
  function summit() {
    const fir = tint("#12364a", "#04121f");
    forest(profile([1210,300,1510,269], 6, 74), 1286, 1730, 76, fir);
    at(1190, 313, 1.16, observatory);
    const top = bluff([560,574,746,514,909,434,965,424,1010,395,1054,390,1100,345,
      1135,322,1310,317,1370,287,1490,263,1690,260], tint("#2e4654", "#081d32"),
      tint("#d89956", "#48748a"), tint(["#254656", "#344c53", "#61615b", "#192f42"], ["#0b2339", "#16374b", "#1c3a52", "#122635"]));
    draw("M910 514C971 463 1189 433 1140 412S1079 388 1186 357Q1225 344 1175 319Q1250 340 1201 361C1156 381 1079 378 1161 405S1065 476 1041 515",
      tint("#d9944d", "#946440"));
    draw("M960 505C1072 459 1201 430 1143 408S1093 389 1188 359Q1231 342 1176 320", null, gold, 2);
    walker(1113, 450, 1.21);
    forest(top, 1350, 1630, 69, fir);
    for (const [x, h] of [[1380, 111], [1435, 142], [1458, 104], [1501, 202]]) pine(x, top(x)+24, h, fir);
    const front = profile([1075,550,1300,446,1492,363,1660,331], 7, 66);
    paint(silhouette(front), fir);
    forest(front, 1130, 1700, 95, fir);
  }

  function desert() {
    const far = tint(["#bd8380", "#f8b97e", "#93768a", "#ffedcc"], ["#3f4268", "#9b707c", "#202844", "#d3cdcb"]);
    const near = tint(["#975469", "#dc865d", "#614762", "#ffd2a0"], ["#2d3558", "#68475f", "#121d3b", "#a97e81"]);
    ridge([50,386,455,342,596,298,687,305,777,234,824,256,948,202,1020,265,1142,216,1242,238,1350,149,1522,176], 12, far, 360, 258);
    ridge([175,433,522,336,688,355,819,311,950,312,1085,246,1204,309,1270,289,1493,221], 9, near, 400);
    const cliff = profile([300,426,640,375,726,364,771,326,847,321,855,341,965,338,997,311,
      1075,310,1121,341,1310,319,1430,239,1480,240,1520,195], 2.6, 814);
    const rim = silhouette(cliff);
    ctx.save();
    ctx.clip(rim);
    rect(-100, 190, 2250, 355, grad(0, 250, 0, 445, ...tint(["#b06358","#e19157","#ffdb9e"], ["#252c4d","#6a4258","#874b48"])));
    for (let x = 300; x < 1750; x += span(.7, 5)) {
      const y = cliff(x);
      const run = span(1, 11), drop = 22 + 9*noise(x / 62) + span(-7, 9);
      line(x, y, x - run, y + drop, ink + "55", span(.5, 6));
      line(x - 2, y, x - run - 2, y + drop * .61, gold + "a5", .8);
    }
    for (let n = 0; n < 185; n++) {
      const x = span(400, 1690), y = span(305, 464);
      line(x, y, x + span(6, 106), y - span(0, 4), n % 3 ? gold + "63" : ink + "41", span(.5, 1.7));
    }
    ctx.restore();
  }
  function mesa() {
    const stone = tint("#98544b", "#192741");
    bluff([400,551,696,495,793,427,876,418,926,395,1011,394,1058,357,1308,354,1418,343,1680,301],
      stone, tint("#efaa62", "#ab6a52"),
      tint(["#433249","#9d5451","#593950","#b86a48"],["#0b1729","#12213a","#2f2438","#382a41"]));
    const rock = profile([480,550,861,488,1060,471,1200,414,1380,428,1530,356,1790,355], 6, 31);
    paint(silhouette(rock), grad(1070, 450, 1100, 530, stone, ink));
    for (let i = 0; i < 370; i++) {
      const x = span(850, 1600), y = rock(x) + span(0, 70);
      line(x, y, x - span(6, 33), y + span(0, 10), i%3 ? ink + "8a" : gold + "70", span(.6, 2.9));
    }
    walker(1084, 451, 1.06);
  }
  function antennaStand() {
    const metal = grad(-35, 0, 36, 0, ivory, tint("#d2a976","#647687"), tint("#6a6265","#283a54"), ink);
    draw("M-36-12L-12-102H12L36-12Z", metal, ink, 1.6);
    for (const sign of [-1, 1]) {
      line(0, -90, sign * 46, -17, ink, 3);
      line(sign * 8, -93, sign * 12, -12, ink, 2);
      line(sign * 10, -63, sign * 19, -41, ivory, 1.6);
    }
    for (let i = 0; i < 10; i++) line(-9, -17 - i*6, 8, -17 - i*6, ink, 1.25);
    draw("M-55-22H55V1H-55Z", metal, ink, 1.4);
    for (let i = -48; i < 48; i += 11) rect(i, -18, 7, 12, tint(ink, "#ffbd66"));
    rect(-60, -4, 120, 6, ink);
    rect(-47, -31, 94, 7, metal);
    rect(-16, -95, 32, 23, ink);
    disc(0, -94, 17, ink);
    disc(0, -94, 12, gold);
  }
  const array = [[818, 419, .32], [974, 392, .56], [1230, 356, 1.13]];
  // The reflector is a paraboloid of revolution. Both the rings and ribs
  // share one orthographic projection. Elevation pivots on the yoke.
  function dish(angle) {
    ctx.rotate(angle);
    const surface = (r, a) => [r * cos(a), -19 - .0034 * r * r + .27 * r * sin(a)];
    const metal = grad(-100, 0, 100, 0, ivory, tint("#d4ac87","#57768c"), tint("#4c4754","#0f203a"));
    for (let i = 0; i < 22; i++) {
      const a = i * tau / 22;
      const [x, y] = surface(127, a);
      const [u, v] = surface(90, a - .32);
      line(x, y, x * .23, -3, ink, 1.7);
      line(x, y, u, v + 19, ink, 1);
      line(u, v + 19, u, v, gold, 1.25);
    }
    draw("M-127-74Q0 38 127-74Z", metal, ink, 1.7);
    for (let i = 0; i <= 16; i++) {
      const [x, y] = surface(127, PI * i / 16);
      line(x, y, x * .19, -8, ink, .95);
    }
    oval(0, -74, 127, 34.3, grad(0, -108, 0, -37, tint("#deb17f","#4c516a"), ivory), ink, 1.65);
    for (const r of [32, 57, 81, 103, 119]) {
      oval(0, -74, r, r * .27, null, ink + "88", .7);
    }
    for (let i = 0; i < 32; i++) line(0, -74, 127 * cos(i * tau/32), -74 + 34.3*sin(i * tau/32), ink + "93", .72);
    for (const x of [-83, 83, -48, 48]) {
      line(x, x%2 ? -86 : -49, 0, -152, ink, 2.4);
      line(x-2, x%2 ? -86 : -49, -2, -152, ivory, .9);
    }
    rect(-9, -160, 18, 18, metal);
    line(-10, -142, 10, -142, ink, 3);
    line(-7, -151, 7, -151, ivory, 2);
    line(0, -159, 0, -178, ink, 2);
    disc(0, -178, 3.4, "#fa6221");
    disc(0, 0, 8, ink);
  }

  function shore() {
    const stone = tint(["#508697", "#71999a", "#315a6c"], ["#1e4758", "#2b536e", "#0d3144"]);
    ridge([240,416,610,385,762,345,834,337,901,293,952,303,1087,248,1167,236,1315,241,1415,195,1525,206], 7, stone, 381);
    const top = profile([720,406,913,328,1058,310,1192,244,1304,260,1493,219], 4.8, 41);
    paint(silhouette(top), grad(1080, 250, 1000, 366, tint("#2e5965", "#081e35"), tint("#d0ccb3","#386481")));
    forest(top, 1027, 1740, 15, tint("#244655","#0e2a43"));
    const surf = grad(0, 340, 0, 508, ...tint(["#98babb", "#207585", "#073649"], ["#497689", "#133955", "#071b2e"]));
    rect(-300, 344, 2350, 215, surf);
    for (let i = 0; i < 2000; i++) {
      const x = span(5, 1780), y = span(344, 508);
      const glint = Math.abs(x - 883) < span(8, 91) * (y - 240) / 190;
      line(x, y, x + span(.4, 34), y, glint ? gold + "b9" : i % 2 ? ivory + "53" : ink + "60", span(.4, 1.7));
    }
  }
  function lighthouse() {
    const lit = tint("#fff3cd","#ffca63");
    const paintwork = grad(-33, 0, 34, 0, ivory, tint("#ffe2b1", "#668596"), tint("#466d78","#14334c"));
    draw("M-34 0L-19-152H19L34 0Z", paintwork, ink, 1.6);
    draw("M-24-107Q0-100 24-107L26-79Q0-71-26-79Z", grad(-23,0,24,0,"#ff8b43","#be4925","#752f26"), ink, 1);
    draw("M-35-5Q0 2 35-5L37 5Q0 12-37 5Z", ink);
    for (let i = 0; i < 3; i++) {
      const x = -8+i*4;
      rect(x, -128 + i * 39, 6, 13, ink);
      rect(x+1, -127 + i * 39, 3, 10, lit);
    }
    rect(-8,-26,16,25,ink);
    draw("M-31-158H31L19-140H-19Z", ink);
    rect(-19,-189,38,30,ink);
    for (let i = 0; i < 4; i++) rect(-17 + i*9, -187, 7, 24, lit);
    draw("M-25-189L0-210L25-189Z", tint("#cd532e","#723531"), ink, 2);
    line(0,-210,0,-229,ink,1.8);
    disc(0,-213,3.5,gold);
    for (let x = -31; x <= 31; x += 6.2) line(x,-171,x,-159,ink,1.25);
    line(-32,-171,32,-171,ink,1.65);
    line(-34,-159,34,-159,ink,3.5);
    draw("M29 0V-46L61-67L93-46H133V0Z",paintwork,ink);
    draw("M19-44L60-70H105L139-44H90L60-63L28-44Z",tint("#b04a26","#6e382b"),ink,2);
    rect(88,-41,45,39,ink);
    for (const x of [38,67,94,108,122]) rect(x,-35,8,16,lit);
  }
  const beacon = [1230, 312];
  function cape() {
    const tree = tint("#163944", "#031727");
    forest(profile([1270,285,1500,246], 5, 378), 1322, 1660, 77, tree);
    at(...beacon, 1, lighthouse);
    const top = bluff([800,572,958,412,1001,367,1065,353,1166,309,1300,308,1377,288,1490,242],
      tint("#34515a","#102236"), tint("#f1bd74","#7093a0"),
      tint(["#3c5351","#233d48","#4c6260","#142e38"],["#0c263b","#061526","#193852","#263f4a"]));
    forest(top, 1353, 1700, 69, tree);
    for (const [x, h] of [[1399,106],[1450,150],[1514,131]]) pine(x,top(x)+10,h,tree);
  }

  // Motion has separate surfaces. Only these two layers are repainted per frame.
  function heavens(t, aim) {
    const brass = tint("#ac5c19", "#ffcc79");
    ctx.save();
    ctx.translate(scene === "array" ? 1070 : 1180, 83);
    ctx.rotate(-.21);
    for (const [r, period, start] of [[75, 11, .6], [147, 18, 4.46], [226, 29, 2.48]]) {
      const a = start + t * tau / period + aim * .32;
      const x = cos(a) * r, y = sin(a) * r * .24;
      disc(x, y, r === 147 ? 5 : 3.4, brass);
      if (r === 147) oval(x, y, 8, 8, null, brass, .9);
    }
    ctx.restore();
    if (night) {
      for (let i = 0; i < 32; ++i) {
        const x = 550 + i * 89 % 980, y = 17 + i * 127 % 173;
        star(x, y, 2.7 + 2.5 * sin(t * 1.45 + i), ivory);
      }
      return;
    }
    for (let i = 0; i < 5; i++) {
      const u = (t * .047 + i * .03 + .16) % 1;
      const x = 518 + 770 * u;
      const y = 222 - 145 * u + 15 * sin(i * 2.2) + 7 * sin(t * .93 + i);
      ctx.globalAlpha = clamp(min(u, 1 - u) * 8);
      const flap = 2.3 + 5.3 * cos(4 * t + 1.57 * i);
      at(x, y, .78 - .08 * i, () => {
        ctx.rotate(-.12);
        draw("M-15 " + -flap + " Q-6 -3 0 1 Q6 -3 14 " + -flap +
          " Q5 -1 0 4 Q-6 -1 -15 " + -flap, ink);
      });
    }
    ctx.globalAlpha = 1;
  }
  // Linear deep-water gravity waves, omega² = g k. The projection below
  // exaggerates vertical displacements and draws contours under each crest.
  const modes = [[86, .54], [53, .29], [35, .17], [15, .06], [7, .03]].map(([wavelength, weight]) => {
    const k = tau / wavelength;
    return { k, omega: Math.sqrt(9.81 * k), weight };
  });
  function waves(x, y, length, height, t, depth) {
    const gradient = grad(0, y-height, 0, y+height, ...tint(["#76b8b1","#126980","#08374f"], ["#3c8490","#13425c","#0b243c"]));
    const distance = 175 - depth * 19;
    const phases = modes.map(({ k, omega }) => depth * k * 22 - omega * t);
    const crest = (u, band) => {
      const metres = distance * u / length;
      let elevation = 0;
      for (let i = 0; i < modes.length; i++) {
        const { k, weight } = modes[i];
        elevation += weight * sin(k * metres + phases[i] + (i + 1) * band * .021);
      }
      if (impulse && impulse.y > 320) {
        const age = t - impulse.start;
        const delta = abs(x + u - impulse.x) - age * 102;
        elevation += .26 * cos(delta / 9) * Math.exp(-delta * delta / 2000 - age * 2);
      }
      return y + band * 2.4 + height * elevation;
    };
    for (let i = 0; i < 17; i++) {
      const p = new Path2D();
      for (let u = 0; u < length; u += 5) {
        const h = crest(u, i);
        const v = x + u - (h - y) * .29;
        if (u === 0) p.moveTo(v, h);
        else p.lineTo(v, h);
      }
      if (i === 0) {
        p.lineTo(x + length + 90, 580);
        p.lineTo(x - 90, 580);
        paint(p, gradient);
      }
      const edge = tint("#fff9e2", "#c5e7e8");
      paint(p, null, i < 2 ? edge : edge + (i % 2 ? "44" : "7e"), i < 2 ? 1.65 : .74);
    }
    for (let i = 0; i < 146; i++) {
      const u = (i * 137.7 + t * 10) % length;
      const h = crest(u, 0);
      if (h > y - height * .47) continue;
      disc(x + u + (y - h) * .29, h - 5 * sin(i + t*3), 1.4 + sin(i*5), ivory);
    }
  }
  function seaMotion(t, aim) {
    const glimmer = tint("#fffbcb", "#fff4c3");
    const beam = -0.08 + .23 * sin(t * .74) + aim * .16;
    ctx.save();
    ctx.translate(beacon[0], beacon[1] - 176);
    ctx.rotate(beam);
    draw("M0 0L-740 -55V56Z", grad(0, 0, -740, 0, glimmer + (night ? "ae" : "99"), glimmer + "00"));
    ctx.restore();
    const [bx, by] = beacon;
    disc(bx, by-176, 46, radial(bx,by-176,46,"#fffbd5",gold + "6a",gold + "00"));
    for (let i = 0; i < 164; i++) {
      const x = 880 + sin(i * 6.12) * (64 + i % 31);
      const y = 347 + (i * 2.65) % 132 + cos(t * 2 + i);
      const len = 5 + sin(i * 12 + t * 2.1) * 5;
      line(x, y, x + len * 1.7, y, glimmer + "c2", 1.25);
    }
    const phase = t * .59;
    at(825 + 60 * sin(phase * .17), 394 + 2 * sin(phase * 3), .84, () => {
      ctx.rotate(.05 * cos(phase * 2.8));
      draw("M-27-2H27L15 7H-18Z", ink);
      line(0, -64, 0, 0, ink, 1.6);
      draw("M-3-60Q-23-32-25-8L-3-6Z", "#fff5de", ink, .65);
      draw("M3-46L22-8H3Z", tint("#ffb566","#ffcc82"), ink, .65);
      line(-28, 9, 34, 9, ivory, 1.5);
    });
    waves(130, 439, 1800, 26, t, 0);
    waves(110, 470, 1790, 37, t, 1);
    waves(170, 511, 1770, 47, t, 2);
  }
  function nightLights(t) {
    if (!night) return;
    ctx.globalAlpha = .58 + .42 * sin(t * 3);
    disc(1326, 211, 11, radial(1326, 211, 11, "#fe622fc4", "#fc703100"));
    ctx.globalAlpha = 1;
  }
  function shootingStar(x, y, age, i) {
    const u = clamp(age - i * .12);
    const side = x > 1210 ? -1 : 1;
    const slope = min(1, max(.25, y / 195));
    const ax = x + 268 * side * (1 - u) - i * 18;
    const ay = y - 160 * slope * (1 - u) + i * 12;
    ctx.globalAlpha = sin(u * PI);
    const color = night ? "#fff0bb" : "#d36524";
    const dx = ax + 140 * side, dy = ay - 84 * slope;
    line(ax, ay, dx, dy, grad(ax, ay, dx, dy, color, color + "00"), 1.55);
    star(ax, ay, 8 - i, color);
    ctx.globalAlpha = 1;
  }
  const control = document.createElement("button");
  control.className = "art-play";
  frame.after(control);
  const pointer = { x: 0, y: 0 };
  let time = 0, aim = 0, offsetY = 0, impulse = null;
  let scale, ox, oy, width, height;
  function motion() {
    ctx = layers[1];
    ctx.clearRect(-1000, -600, 3600, 1700);
    heavens(time, aim);
    ctx = layers[4];
    ctx.clearRect(-1000, -600, 3600, 1700);
    if (scene === "coast") seaMotion(time, aim);
    if (scene === "summit") {
      at(1190, 313, 1.16, () => dome(time, aim));
      nightLights(time);
    }
    if (scene === "array") array.forEach(([x, y, zoom], i) => {
      at(x, y - 94 * zoom, zoom, () => dish(-.66 + .12 * sin(time * .44 + i * .7) + aim * .16));
    });
    if (impulse) {
      const { x, y, start } = impulse;
      const age = time - start;
      if (age > 1.65) impulse = null;
      else if (scene === "coast" && y > 320) {
        for (let i = 0; i < 3; i++) {
          const u = clamp((age - i * .15) / 1.3);
          ctx.globalAlpha = 1 - u;
          if (u > 0) oval(x, y, u * 100, u * 19, null, ivory, 1.8);
        }
        ctx.globalAlpha = 1;
      } else {
        ctx.globalAlpha = 1 - clamp(age * 1.7);
        oval(x, y, age * 52, age * 52, null, gold, 1.6);
        ctx.globalAlpha = 1;
        for (let i = 0; i < 3; i++) shootingStar(x, y, age, i);
      }
    }
  }
  const player = Site.player(control, "风景动画", (target, t, dt) => {
    time = t;
    const factor = 1 - Math.exp(-dt / .23);
    aim = mix(aim, pointer.x, factor);
    offsetY = mix(offsetY, pointer.y, factor);
    target.style.setProperty("--shift", (-aim * 7).toFixed(2) + "px");
    target.style.setProperty("--lift", (-offsetY * 3).toFixed(2) + "px");
    motion();
  });
  // Reuse one seed-stable paper texture over the three static surfaces.
  const paper = document.createElement("canvas");
  paper.width = paper.height = 144;
  const grain = paper.getContext("2d");
  const fibers = grain.createImageData(144, 144);
  for (let i = 0; i < fibers.data.length; i += 4) {
    const white = random() < .55;
    fibers.data[i] = white ? 255 : 47;
    fibers.data[i+1] = white ? 247 : 53;
    fibers.data[i+2] = white ? 225 : 74;
    fibers.data[i+3] = random() * 20;
  }
  grain.putImageData(fibers, 0, 0);

  function layout() {
    width = frame.clientWidth;
    height = frame.clientHeight;
    if (!width || !height) return;
    const mobile = window.innerWidth <= 700;
    const density = min(2, devicePixelRatio, Math.sqrt(2000000 / (width * height)));
    scale = max(width/1980, min(height / 500, width / (mobile ? 850 : 1220)));
    ox = (width - scale * 1500) * (mobile ? .975 : .67);
    oy = height - scale * 500;
    night = document.documentElement.dataset.theme === "dark";
    ink = tint("#102f40", "#040f1c");
    ivory = tint("#fff3d7", "#9fc4d5");
    sky = tint("#ffeace", "#193d59");
    gold = tint("#eaa351", "#ffbd5f");
    seed = 1759;
    for (const pen of layers) {
      pen.canvas.width = Math.round(width * density);
      pen.canvas.height = Math.round(height * density);
      pen.setTransform(scale*density, 0, 0, scale*density, ox*density, oy*density);
      pen.lineJoin = "round";
      pen.lineCap = "round";
    }
    ctx = layers[0];
    skyLayer();
    // Sky details consume a different number of samples at night. Keep
    // silhouettes and foreground objects identical across theme changes.
    seed = 60781;
    ctx = layers[2];
    if (scene === "summit") alpine();
    if (scene === "coast") shore();
    if (scene === "array") desert();
    seed = 11628;
    ctx = layers[3];
    if (scene === "summit") summit();
    if (scene === "coast") cape();
    if (scene === "array") {
      array.forEach(([x, y, zoom]) => at(x, y, zoom, antennaStand));
      mesa();
    }
    for (const g of [layers[0], layers[2], layers[3]]) {
      g.save();
      g.globalCompositeOperation = "source-atop";
      g.globalAlpha = night ? .38 : .9;
      g.fillStyle = g.createPattern(paper, "repeat");
      g.fillRect(-520, -160, 2700, 730);
      g.restore();
    }
    motion();
  }
  const hero = frame.parentElement;
  function steer(e) {
    const box = frame.getBoundingClientRect();
    const x = clamp((e.clientX - box.left) / width);
    const y = clamp((e.clientY - box.top) / height);
    pointer.x = x * 2 - 1;
    pointer.y = y * 2 - 1;
  }
  hero.addEventListener("pointermove", e => {
    if (e.pointerType !== "touch" && player.playing) steer(e);
  });
  hero.addEventListener("pointerleave", () => { pointer.x = pointer.y = 0; });
  hero.addEventListener("click", e => {
    if (!player.playing || e.target.closest("a, button, input, select, h1, p")) return;
    const box = frame.getBoundingClientRect();
    if (e.clientY < box.top) return;
    steer(e);
    impulse = { x: (e.clientX-box.left-ox) / scale, y: (e.clientY-box.top-oy) / scale, start: time };
  });
  new ResizeObserver(layout).observe(frame);
  window.addEventListener("themechange", layout);
  player.observe(frame);
})();
