/* Three live drawings in a shared 1500 × 500 projection. The paper, rock,
   trees, instruments and sky are generated at the viewport's resolution. */
(() => {
  "use strict";
  const frame = document.querySelector("[data-scene]");
  if (!frame) return;
  const scene = frame.dataset.scene;
  const { sin, cos, abs, floor, min, max, PI } = Math;
  const tau = 2 * PI;
  const layers = ["sky", "celestial", "horizon", "foreground", "motion"].map((name) => {
    const canvas = document.createElement("canvas");
    canvas.className = name;
    frame.append(canvas);
    return canvas.getContext("2d");
  });

  let ctx, seed, night, ink, gold, ivory;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  function span(low, high) {
    return low + random() * (high - low);
  }
  function mix(a, b, t) {
    return a + (b - a) * t;
  }
  function clamp(t) {
    return max(0, min(1, t));
  }
  function tint(day, dark) {
    return night ? dark : day;
  }
  const samples = new Float32Array(4096);
  seed = 3105;
  for (let i = 0; i < samples.length; i++) samples[i] = span(-1, 1);
  function noise(t) {
    const i = floor(t);
    const f = t - i;
    return mix(samples[i & 4095], samples[(i + 1) & 4095], f * f * (3 - 2 * f));
  }
  function crags(x) {
    let scale = 1,
      value = 0;
    for (let i = 0; i < 6; ++i) {
      value += scale * noise(x);
      x = x * 2.13 + 73;
      scale *= 0.57;
    }
    return value;
  }
  function withStops(gradient, stops) {
    stops.forEach((c, i) => gradient.addColorStop(i / (stops.length - 1), c));
    return gradient;
  }
  function grad(x, y, u, v, ...stops) {
    return withStops(ctx.createLinearGradient(x, y, u, v), stops);
  }
  function radialGradient(x, y, r, ...stops) {
    return withStops(ctx.createRadialGradient(x, y, 0, x, y, r), stops);
  }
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
  function draw(d, fill, stroke, w = 1) {
    paint(new Path2D(d), fill, stroke, w);
  }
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
  function disc(x, y, r, fill) {
    oval(x, y, r, r, fill);
  }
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

  function shape(points, fill, stroke, weight = 1) {
    const p = new Path2D();
    for (const [x, y] of points) p.lineTo(x, y);
    if (fill) p.closePath();
    paint(p, fill, stroke, weight);
    return p;
  }
  function cut(path, fn) {
    ctx.save();
    ctx.clip(path);
    fn();
    ctx.restore();
  }

  // Follow each ink edge in its own normal direction instead of drawing
  // parallel hatch marks. Long edges break at several scales.
  function inkEdge(nodes, amount = 1) {
    const points = [nodes[0]];
    for (let i = 1; i < nodes.length; i++) {
      const [x, y] = nodes[i - 1],
        [u, v] = nodes[i];
      const n = Math.ceil(Math.hypot(u - x, v - y) / 1.65);
      for (let j = 1; j < n; j++) {
        const t = j / n;
        const d = (amount * (noise(j / 5 + x - y) + span(-0.55, 0.55))) / n;
        points.push([mix(x, u, t) + (y - v) * d, mix(y, v, t) + (u - x) * d]);
      }
      points.push(nodes[i]);
    }
    return points;
  }
  function rock(nodes, color, amount = 1) {
    return shape(inkEdge([...nodes, nodes[0]], amount), color);
  }
  function profile(knots, amplitude = 2, wavelength = 28) {
    const base = span(12, 930);
    return (x) => {
      let i = 1;
      while (i < knots.length - 1 && x > knots[i][0]) i++;
      const [x0, y0] = knots[i - 1],
        [x1, y1] = knots[i];
      const t = clamp((x - x0) / (x1 - x0));
      return mix(y0, y1, t) + crags(base + x / wavelength) * amplitude;
    };
  }
  function land(height, color, bottom = 550) {
    const path = new Path2D();
    path.moveTo(-440, bottom);
    for (let x = -440; x <= 2090; x += 1.5) path.lineTo(x, height(x));
    path.lineTo(2090, bottom);
    path.closePath();
    paint(path, color);
    return path;
  }
  function wash(x, y, w, h, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(w, h);
    disc(0, 0, 1, radialGradient(0, 0, 1, color, color.slice(0, 7) + "00"));
    ctx.restore();
  }
  function skyLayer() {
    const light = {
      summit: ["#cddde1", "#f8ead7", "#ffdfbd"],
      array: ["#ccd6e0", "#f5dfd1", "#f8ca9e"],
      coast: ["#bad8df", "#e9ece1", "#f9dec0"],
    };
    const dark = {
      summit: ["#0a1a2a", "#19364b", "#59737d"],
      array: ["#0e192a", "#293451", "#986c66"],
      coast: ["#091c2c", "#19354b", "#426b79"],
    };
    const colors = night ? dark[scene] : light[scene];
    rect(-720, -300, 3200, 900, grad(0, -10, 0, 355, ...colors));
    if (night) {
      // The sky stays quiet over the buildings. Only the desert gets a
      // dense star field, where the antennae have a clear line of sight.
      const count = scene === "array" ? 430 : 128;
      for (let i = 0; i < count; i++) {
        const x = span(490, 1870),
          y = span(-62, 300);
        const a = span(0.2, 0.86) * clamp((278 - y) / 176);
        ctx.globalAlpha = a;
        disc(x, y, span(0.26, 0.97), i % 8 ? "#f7f3db" : "#96c8e1");
      }
      ctx.globalAlpha = 1;
    }
    if (scene === "coast") {
      const x = 865,
        y = night ? 112 : 224,
        r = night ? 22 : 36;
      wash(x, y, 265, 218, tint("#ffdaa5aa", "#7eabc42e"));
      wash(x, y, 80, 80, tint("#fff1ceba", "#f5dba729"));
      disc(x, y, r, grad(x, y - r, x, y + r, ...tint(["#f58148", "#ffbc76"], ["#fff7dc", "#f9da9c"])));
    } else if (scene === "summit" && night) {
      wash(800, 113, 76, 76, "#e7facd19");
      at(800, 113, 1, () => {
        ctx.rotate(-0.58);
        const face = new Path2D();
        face.arc(0, 0, 19, PI / 2, PI * 1.5);
        face.ellipse(0, 0, 8.2, 19, 0, -PI / 2, PI / 2, true);
        disc(0, 0, 19, "#587e9433");
        paint(face, grad(-19, 0, -5, 0, "#fff3cf", "#f9cf91"));
      });
    } else if (!night) {
      wash(815, 241, 420, 156, "#fff0cbaa");
    }
  }
  function swifts(t, cx, cy) {
    for (let i = 0; i < 3; i++) {
      const u = (t / 32 + 0.38 + i * 0.065) % 1;
      const x = cx + 550 * (u - 0.45),
        y = cy - 48 * u + 10 * sin(5 * u + 2 * i) + 0.8 * sin(t * 0.7 + i);
      const wing = 1.1 + 2.1 * sin(t * 3.1 + i) * Math.pow(max(0, sin(t * 0.85 + i)), 3);
      ctx.globalAlpha = 0.78 * clamp(min(u, 1 - u) * 7);
      at(x, y, 1.08 - i * 0.18, () => {
        ctx.rotate(-0.13 + 0.18 * sin(t * 0.6 + i));
        draw("M-9 " + (-1 - wing) + " Q-4 -2 0 0 Q4 -4 9 " + (-2 - wing) + " Q4 -2 0 1.65 Q-4 -1 -9 " + (-1 - wing), "#254554");
      });
    }
    ctx.globalAlpha = 1;
  }
  function heavens(t) {
    if (night) {
      for (let i = 0; i < 21; i++) {
        const x = 672 + ((i * 163) % 802),
          y = 10 + ((i * 47) % 172);
        const q = 0.52 + 0.43 * sin(t * 0.74 + i * 2.5);
        ctx.globalAlpha = q;
        disc(x, y, 0.7 + 0.36 * q, "#fff0cf");
        if (i % 4 === 0) wash(x, y, 6, 6, "#b0ccef65");
      }
      ctx.globalAlpha = 1;
      return;
    }
    const breeze = (t * 3.1) % 1640;
    for (let i = 0; i < 7; i++) {
      const x = ((i * 811 + breeze) % 1640) + 160;
      const y = (scene === "coast" ? 225 : 122) + ((i * 29) % 67);
      wash(x, y, 136, 4 + (i % 4), "#fffbed76");
    }
    if (scene === "summit") swifts(t, 805, 162);
    if (scene === "coast") swifts(t, 1008, 202);
  }

  // Trees are anchored to a single terrain profile. The distant tree
  // line is rendered as a silhouette rather than scaled-up foreground trees.
  function pine(x, y, h, shade, rim) {
    const lean = span(-0.064, 0.025),
      tip = x + h * lean;
    const slender = span(0.145, 0.226);
    const bottom = span(0.77, 0.975);
    const whorls = max(9, Math.round(h * 0.33));
    const center = (t) => mix(tip, x, t);
    line(tip, y - h, x, y, shade, max(0.6, h * 0.011));
    if (h > 44) {
      shape(
        [
          [x - h * 0.014, y],
          [tip, y - h],
          [x + h * 0.014, y],
        ],
        shade
      );
      line(x - h * 0.008, y, center(0.84), y - h * 0.16, rim, 0.55);
    }
    for (const sign of [-1, 1]) {
      const p = new Path2D();
      p.moveTo(tip, y - h);
      for (let i = 1; i <= whorls; i++) {
        const f = (bottom * (i - 0.5 + random() * 0.7)) / whorls;
        const xx = center(f),
          yy = y - h + f * h;
        const len = h * slender * sign * (0.09 + f) * span(0.51, 1.33);
        const sag = abs(len) * span(0.18, 0.6);
        p.lineTo(xx + 0.36 * len, yy - sag * 0.3);
        p.lineTo(xx + 0.83 * len, yy + sag * 0.4);
        p.lineTo(xx + len, yy + sag * 0.2);
        p.lineTo(xx + 0.72 * len, yy + sag * 0.89);
        p.lineTo(xx + 0.51 * len, yy + sag * 0.63);
        p.lineTo(xx + 0.61 * len, yy + sag);
        p.lineTo(xx, yy + sag * 0.28);
        if (h > 36 && sign < 0 && i % 3) line(xx + len, yy + sag * 0.2, xx + len * 0.41, yy - 0.4 * sag, rim, 0.72);
      }
      paint(p, shade);
    }
  }
  function woods(top, start, end, size, color) {
    const p = new Path2D();
    for (let x = start; x < end; x += 0.94) {
      const y = top(x);
      const h = size * span(0.27, 1.1) * (0.79 + 0.34 * noise(x * 0.041));
      p.moveTo(x - 0.16 * h, y + 1);
      p.lineTo(x, y - h);
      p.lineTo(x + 0.14 * h, y + 1);
    }
    paint(p, color);
  }

  // The skyline, its sunlit faces and the gullies are separate ink plates.
  // Large snowfields are left intact. Crevices follow the individual ridges.
  function alpine() {
    const snow = tint("#ffefd9", "#99bacb");
    const sun = tint("#edc9ad", "#527c99");
    const blue = tint("#87a3af", "#244762");
    const rockFace = tint("#54788e", "#102e49");
    const ice = tint("#c4d1cd", "#38637e");
    const haze = tint("#f8ebd4", "#5b7487");
    const far = profile(
      [
        [0, 405], [410, 342], [584, 280], [656, 263], [702, 269], [777, 219], [855, 264], [1070, 261],
        [1134, 227], [1228, 272], [1320, 241], [1435, 187], [1485, 174], [1660, 249],
      ],
      5,
      46
    );
    land(far, grad(0, 156, 0, 351, tint("#b9bdba", "#29465c"), haze));
    const crest = [
      [195, 400], [542, 354], [644, 314], [704, 305], [749, 259], [770, 266], [786, 253], [807, 249], [839, 218],
      [847, 220], [863, 204], [880, 212], [906, 192], [925, 188], [945, 159], [949, 160], [956, 151], [967, 169],
      [979, 174], [1004, 208], [1021, 215], [1032, 209], [1040, 218], [1047, 214], [1066, 232], [1077, 229],
      [1113, 263], [1141, 249], [1168, 284], [1224, 263], [1349, 324], [1490, 282], [1613, 241], [1890, 296],
      [1890, 510], [195, 510],
    ];
    const peak = rock(crest, grad(0, 160, 0, 375, blue, ice, haze), 1.34);
    cut(peak, () => {
      rock(
        [
          [535, 377], [676, 216], [813, 112], [959, 137], [959, 172], [953, 191], [947, 195], [951, 201],
          [928, 220], [920, 234], [879, 254], [871, 273], [808, 318], [685, 363],
        ],
        snow
      );
      rock(
        [
          [956, 151], [948, 176], [933, 186], [927, 207], [909, 224], [910, 231], [883, 255], [905, 243],
          [885, 261], [851, 281], [829, 306], [846, 278], [862, 266], [870, 246], [887, 232], [903, 208],
          [933, 177],
        ],
        sun,
        0.8
      );
      rock(
        [
          [956, 151], [961, 175], [968, 182], [965, 194], [981, 225], [971, 219], [976, 241], [1002, 276],
          [974, 260], [960, 231], [944, 219], [947, 200], [953, 188],
        ],
        rockFace,
        0.9
      );
      rock(
        [
          [955, 151], [941, 175], [942, 185], [934, 196], [931, 213], [914, 231], [909, 244], [856, 282],
          [896, 236], [903, 234], [922, 210], [925, 192], [934, 172],
        ],
        ice,
        0.89
      );
      rock(
        [
          [950, 156], [937, 177], [913, 196], [883, 211], [891, 218], [871, 226], [844, 253], [821, 266],
          [794, 296], [874, 251], [813, 311], [748, 334], [611, 383], [693, 238], [932, 136],
        ],
        snow,
        0.9
      );
      rock(
        [
          [866, 198], [878, 214], [873, 228], [837, 247], [834, 253], [844, 248], [816, 273], [799, 276],
          [753, 320], [749, 311], [791, 270], [808, 266], [837, 238],
        ],
        blue
      );
      rock(
        [
          [862, 203], [855, 217], [845, 221], [836, 238], [822, 240], [819, 256], [773, 283], [805, 254],
          [798, 259], [830, 227],
        ],
        sun,
        0.86
      );
      rock(
        [
          [1030, 194], [1028, 216], [1020, 230], [1012, 247], [1040, 231], [1041, 253], [1070, 263], [1089, 278],
          [1078, 249], [1108, 280], [1128, 277], [1121, 299], [1194, 290], [1174, 214],
        ],
        ice
      );
      rock(
        [
          [1153, 234], [1135, 266], [1077, 294], [1093, 273], [1048, 272], [1020, 244], [992, 243], [1010, 228],
          [989, 196], [978, 172], [1025, 197], [1063, 230], [1092, 231],
        ],
        blue,
        0.94
      );
      rock(
        [
          [970, 163], [982, 182], [984, 195], [1002, 223], [989, 211], [978, 196], [972, 178], [958, 148],
          [1002, 176], [1021, 223], [1002, 204], [991, 185],
        ],
        ice,
        0.7
      );
      rock(
        [
          [1085, 215], [1072, 245], [1098, 267], [1079, 261], [1067, 250], [1039, 249], [1052, 216],
        ],
        sun
      );
      rock(
        [
          [900, 192], [915, 184], [904, 205], [877, 221],
        ],
        ice,
        0.62
      );
      rock(
        [
          [925, 213], [903, 229], [899, 238], [921, 225], [947, 207], [924, 235], [913, 255], [892, 259],
          [878, 273], [888, 272], [852, 307], [804, 321], [821, 293], [860, 275], [886, 247],
        ],
        snow
      );
      const seams = [
        [956, 159, 971, 227], [951, 179, 911, 238], [969, 174, 1015, 246], [940, 215, 878, 278],
        [862, 208, 806, 267], [914, 190, 858, 228], [1034, 207, 990, 265], [910, 229, 811, 305],
        [828, 235, 754, 308], [1069, 233, 1108, 285],
      ];
      for (const [x, y, u, v] of seams) {
        for (let i = 0; i < 20; i++) {
          const f = random(),
            xx = mix(x, u, f) + span(-9, 9),
            yy = mix(y, v, f) + span(-4, 6);
          const dx = span(0.035, 0.22) * (u - x),
            dy = span(0.027, 0.16) * (v - y);
          const c = i % 4 === 0 ? snow : rockFace;
          rock(
            [
              [xx, yy],
              [xx + dx * 0.53 + 1, yy + dy * 0.35],
              [xx + dx, yy + dy],
              [xx + dx * 0.5 - 1, yy + dy * 0.41],
            ],
            c + "81",
            0.44
          );
        }
      }
      rect(260, 140, 1500, 295, grad(0, 183, 0, 338, haze + "00", haze + "40", haze + "ff"));
    });
    const shoulder = profile(
      [
        [0, 476], [540, 355], [684, 315], [760, 303], [823, 258], [884, 299], [930, 328], [976, 322],
        [1097, 272], [1161, 307], [1274, 328], [1430, 233], [1650, 203],
      ],
      3.2,
      41
    );
    land(shoulder, grad(0, 258, 0, 386, tint("#90a8ad", "#25455c"), haze));
    wash(938, 323, 330, 27, tint("#fff3d6b5", "#7594a14a"));
    const mist = tint("#eef0db", "#476979");
    const foothills = profile(
      [
        [0, 562], [544, 424], [718, 386], [873, 349], [971, 302], [1020, 291], [1060, 286], [1110, 307],
        [1281, 347], [1478, 288], [1650, 256],
      ],
      3.6,
      48
    );
    land(foothills, grad(0, 291, 0, 424, tint("#537889", "#173850"), mist));
    woods(foothills, 600, 1470, 6, tint("#648696", "#14344b"));
    wash(943, 390, 352, 51, tint("#fff0d3cb", "#98b0ae33"));
    const spur = profile(
      [
        [0, 514], [591, 478], [693, 418], [754, 404], [879, 384], [965, 365], [996, 369], [1090, 412],
        [1215, 408], [1378, 321], [1580, 239], [1900, 340],
      ],
      3.25,
      46
    );
    land(spur, grad(0, 365, 0, 505, tint("#366577", "#102f49"), tint("#b5c7bf", "#426379")));
    woods(spur, 480, 1800, 10, tint("#3e6572", "#15324a"));
    const near = profile(
      [
        [485, 560], [679, 502], [787, 457], [863, 455], [981, 407], [1160, 438], [1234, 388], [1430, 330],
        [1580, 264],
      ],
      3.4,
      60
    );
    land(near, grad(0, 389, 0, 535, tint("#234c5a", "#0a273d"), tint("#588087", "#284958")));
    woods(near, 557, 1730, 17, tint("#234c5a", "#0b273d"));
  }

  function observatory() {
    const panel = tint("#67828a", "#344d60");
    const reflected = tint("#96a7a1", "#314958");
    const steel = tint("#354e57", "#142838");
    const bulb = tint("#345365", "#ffcc80");
    // The annex sits behind the drum. Its roof and window heads share a vanishing line.
    draw("M-58 4L70-4 155 11 69 18 -16 11Z", ink + "5e");
    draw("M28-37L105-35 131-29V0L105 3 28 4Z", reflected);
    draw("M105-35L131-29V0L105 3Z", steel);
    draw("M20-43L101-42 135-30 105-32 38-33Z", panel);
    draw("M31-38L105-36 135-30V-27L104-32 31-33Z", steel);
    line(56, -38, 105, -36, ivory, 0.95);
    for (let x = 68; x < 103; x += 10) {
      rect(x, -29, 7, 14, steel);
      rect(x + 1, -27, 5, 10, bulb);
      line(x, -24, x + 6, -24, panel, 0.6);
      if (night) wash(x + 3, -20, 9, 14, "#f6b86645");
    }
    for (let j = 0; j < 3; j++) rect(109 + 7 * j, -24 + 1.35 * j, 4, 10, night ? gold : ink);
    line(83, -42, 83, -79, steel, 1.15);
    line(83, -63, 98, -42, steel, 0.46);
    line(80, -73, 86, -73, steel, 0.76);
    line(80, -69, 86, -69, steel, 0.76);
    line(83, -61, 70, -42, steel, 0.47);
    disc(83, -79, 1.5, tint("#a94d2e", "#f67e50"));

    // Cylindrical plinth and a recessed strip of glazing under the azimuth ring.
    const wall = grad(
      -63,
      0,
      64,
      0,
      ...tint(
        ["#f1d5a7", "#fff2ce", "#e5d2ad", "#aaa997", "#687d80", "#435f6d"],
        ["#a6b4ac", "#8da7af", "#5f7e91", "#304c60", "#1c354a", "#162938"]
      )
    );
    draw("M-62-65Q0-53 62-65V.4Q0 12-62 .4Z", wall, steel, 0.88);
    draw("M-62-6Q0 5 62-6V5Q0 12-62 5Z", steel);
    draw("M-63-61Q0-47 63-61V-50Q0-37-63-50Z", ink);
    for (let i = -10; i <= 10; i++) {
      const a = i * 0.145,
        x = 62 * sin(a),
        z = cos(a),
        w = 7.4 * z;
      rect(x - 0.5 * w, -59 + z * 6.5, w, 6, night && [-7, -6, -3, -2, -1, 4, 5, 9].includes(i) ? bulb : panel);
      line(x - 0.5 * w, -59 + z * 6.5, x + w * 0.5, -59 + z * 6.5, reflected, 0.9);
      line(x, -44 + z * 6, x, z * 6 - 8, steel + "49", 0.53);
    }
    draw("M-63-48Q0-35 63-48L63-45Q0-32-63-45Z", steel);
    draw("M-62-45Q0-32 62-45V-40Q0-28-62-40Z", ink + "42");
    draw("M-62-26Q0-14 62-26M-62-11Q0 1 62-11", null, panel + "8c", 0.6);
    draw("M-32-20L-18-19V4L-32 3Z", steel);
    draw("M-30-18L-20-17V4L-30 3Z", ink);
    rect(-28, -16, 6.6, 9, bulb);
    draw("M-35-20L-15-19 -13-17 -33-18Z", ink);
    draw("M-37 3L-15 4 -12 8 -42 7Z", reflected);
    line(-42, 7, -12, 8, steel, 1.8);
    line(-39, 4.8, -13, 5.7, steel, 0.73);
    for (const x of [-46, -3, 16, 31, 43]) {
      const y = -27 + 6 * Math.sqrt(1 - (x * x) / (62 * 62));
      rect(x - 3, y, 6, 8, steel);
      rect(x - 2, y + 1, 3.8, 5.1, bulb);
    }
    for (const x of [52, 57]) line(x, -53, x, -2, steel, 1);
    for (let y = -49; y < 0; y += 4) line(52, y, 57, y, steel, 0.75);
    if (night) {
      wash(-25, -9, 18, 20, "#ffba6350");
      draw("M-28-2L-20-1 -36 12 -56 13Z", "#ffca6940");
    }
  }

  // A meridian slot has parallel sides in the mechanism's frame. Project
  // the aperture and the two raised rails with the same rotation as the shell.
  function dome(t, aim) {
    const yaw = -0.65 + 0.15 * sin(t * 0.34) + aim * 0.26;
    const rim = tint("#5a7177", "#263e53");
    const bright = tint("#fff3ce", "#b1c8c8");
    const shade = tint("#274958", "#102636");
    const metal = radialGradient(
      -37,
      -122,
      107,
      ...tint(["#fffae1", "#f4e2bf", "#d3ccaf", "#91a4a2", "#506e7d"], ["#bfd1cf", "#95b0b8", "#618499", "#2b4d68", "#152c41"])
    );
    const cap = new Path2D("M-64-66A64 64 0 0 1 64-66Q0-54-64-66Z");
    paint(cap, metal, rim, 0.82);
    function shell(theta, elevation, width = 0, r = 64) {
      const ring = Math.sqrt(r * r - width * width),
        radial = ring * sin(elevation);
      return [
        radial * sin(theta) + width * cos(theta),
        -66 - ring * cos(elevation) + 0.09 * (radial * cos(theta) - width * sin(theta)),
      ];
    }
    const arc = (theta, width, r = 64, l = -0.14, h = PI / 2) =>
      Array.from({ length: 28 }, (_, i) => shell(theta, mix(l, h, i / 27), width, r));
    cut(cap, () => {
      for (let j = -6; j < 11; j++) {
        const a = yaw + (j * PI) / 15;
        if (abs(a) > PI / 2) continue;
        shape(arc(a, 0, 64, 0.12), null, rim + "70", 0.59);
        shape(arc(a + 0.015, 0, 64, 0.16), null, bright + "79", 0.51);
      }
      for (const angle of [0.66, 1.11, 1.45]) {
        const seam = Array.from({ length: 36 }, (_, i) => shell(PI * (i / 35 - 0.5), angle));
        shape(seam, null, rim + "68", 0.58);
      }
      // The telescope is recessed behind the edge of the shutter.
      const slot = shape(arc(yaw, -13).concat(arc(yaw, 13).reverse()), ink);
      cut(slot, () => {
        const [x, y] = shell(yaw, 0.94);
        const theta = yaw * 0.53;
        oval(x, y, 14, 9.3, shade, rim, 0.82, theta);
        oval(x, y, 11.5, 7.8, ink, shade, 0.9, theta);
        line(x - 12, y - 2, x + 10, y + 5, rim, 0.66);
        line(x - 2, y - 8, x + 1, y + 6, rim, 0.66);
        oval(x, y, 2.9, 1.9, rim, ink, 0.65, theta);
        line(x + 9, y - 5, x + 11, y - 2, bright, 0.67);
        const sill = shell(yaw, 1.19);
        draw("M-80 " + (sill[1] - 3) + "l160 9V-58H-80Z", metal, rim, 0.8);
        line(-80, sill[1] - 2, 80, sill[1] + 7, bright, 1.24);
      });
    });
    for (const sign of [-1, 1]) {
      const rail = arc(yaw, sign * 14, 66, -0.1);
      const edge = arc(yaw, sign * 17, 68, -0.12);
      shape(rail.concat(edge.slice().reverse()), sign < 0 ? rim : shade, shade, 0.6);
      shape(edge, null, bright, 1.85);
      shape(arc(yaw, sign * 18, 68, -0.11), null, rim, 0.52);
    }
    shape([shell(yaw, -0.08, -17, 68), shell(yaw, -0.08, 17, 68)], null, rim, 2);
    draw("M-66-68Q0-56 66-68V-62Q0-50-66-62Z", shade);
    draw("M-66-62Q0-50 66-62", null, bright, 1.12);
    for (let i = -9; i <= 9; i++) {
      const x = 67 * sin(i * 0.172),
        y = -62 + cos(i * 0.172) * 6;
      line(x, y - 7, x, y, rim, 0.74);
    }
    draw("M-67-69Q0-57 67-69", null, rim, 0.74);
  }

  // A single boot-ground contact for the downhill foot. All other points
  // are in the same coordinate system, including the tip of the pole.
  function hiker() {
    const jacket = tint("#b84829", "#ba5136");
    const sleeve = tint("#ed7334", "#ec8649");
    const cloth = tint("#233d47", "#112836");
    draw("M-7 1 L-3 0 4-3 9-3 28 2 17 3 26 7 11 6Z", ink + "58");
    draw("M-3-19L1-14 -3-8 -4-2 -7-1 -7-10Z", cloth, ink, 0.54);
    draw("M-7-3L-4-3 -2-.6 -2 .3 -8 .6Z", ink);
    draw("M-2-19L4-19 8-12 7-4 4-4 4-11 -1-15Z", ink);
    draw("M4-5L7-5 10-3.2 10-2.4 4-2.5Z", ink);
    line(5, -11, 6, -5, "#769094", 0.57);
    draw("M2-32Q-.3-33 0-35L1-38 5-38 6-36 7-35 6-34 5-32 5-30Z", tint("#d59a67", "#d0966d"));
    draw("M0-33Q-2-36 .8-38.6Q5-41 6-37L8.5-36.5 8-35.8 3.6-36 3-33Z", ink);
    draw("M-.8-37Q.4-40 3-39L5-38Z", sleeve);
    draw("M-4-30Q-2-34 2-33L5-32 5-28 4-23 5-18Q1-17-5-18Z", jacket, ink, 0.48);
    draw("M-3-31Q0-35 4-33L5-31Q2-29-3-31M3-30Q6-31 7-26L9-23 12-24 13-22 8-20 4-23Z", sleeve);
    draw("M3-25L5-20 4-19 0-20ZM5-27L6-24 9-22 12-23 13-22 8-20 5-22Z", tint("#993523", "#813523"));
    draw("M-4-30Q-8-30-8-26L-8-19Q-6-17-2-18L-.5-22 -1-28Z", cloth, ink, 0.72);
    draw("M-8-27L-8-29 -4-31 -1-30 -1-27Z", tint("#476367", "#456171"));
    line(-7, -22, -3, -22, "#9b8768", 0.68);
    draw("M-3-30Q3-33 4-27L3-22 -2-21", null, cloth, 1.1);
    line(12, -25, 15, -4, ink, 0.76);
    disc(12.4, -22.7, 1.35, ink);
  }
  function grass(x, y, size, color) {
    const p = new Path2D();
    for (let j = 0; j < 5; j++) {
      const h = size * span(0.31, 1.14),
        d = h * span(-0.93, 0.21);
      const root = x + span(-0.23, 0.23) * size;
      p.moveTo(root - 0.62, y);
      p.quadraticCurveTo(root + d * 0.23, y - h * 0.86, root + d * 1.62, y - h);
      p.quadraticCurveTo(root + d * 0.27, y - h * 0.8, root + 0.35, y + 0.37);
    }
    paint(p, color);
  }
  function summit() {
    const pineShade = tint("#153c46", "#081e30");
    const pineLight = tint("#3c5b59", "#18374b");
    const edgeLight = tint("#cfaa70", "#5d8590");
    const moss = tint("#65735e", "#304c54");
    const summitLine = profile(
      [
        [536, 574], [811, 489], [923, 446], [1020, 391], [1089, 377], [1140, 352], [1206, 346], [1300, 346],
        [1346, 351], [1415, 309], [1570, 312], [1900, 300],
      ],
      1.3
    );
    const hillside = land(
      summitLine,
      grad(0, 339, 120, 536, ...tint(["#d6b679", "#77816a", "#3a5751"], ["#50707b", "#1e3947", "#0e2430"]))
    );
    cut(hillside, () => {
      // Broken light and rock strata on the grassy slope.
      for (let i = 0; i < 300; i++) {
        const x = span(743, 1640),
          y = summitLine(x) + random() ** 1.5 * 163;
        const len = span(6, 24);
        const color = i % 3 ? pineShade + "1b" : edgeLight + "65";
        const incline = noise(x / 89 + y / 75) * 0.21 - 0.22;
        const end = y + incline * len;
        shape(
          [
            [x, y],
            [x + 0.45 * len, y - 2],
            [x + len, end],
            [x + 0.32 * len, y + 1],
          ],
          color
        );
      }
      rock(
        [
          [819, 501], [845, 478], [878, 469], [889, 457], [935, 446], [957, 451], [927, 456], [930, 465],
          [870, 490],
        ],
        pineLight,
        1.5
      );

      rock(
        [
          [928, 466], [990, 429], [1016, 430], [1042, 422], [1043, 418], [1013, 420], [981, 427],
        ],
        moss
      );
      rock(
        [
          [1003, 413], [1046, 382], [1130, 371], [1156, 350], [1167, 381], [1090, 388], [1055, 404],
        ],
        edgeLight + "aa"
      );
      rock(
        [
          [1157, 400], [1218, 352], [1269, 350], [1320, 353], [1352, 369], [1211, 379],
        ],
        pineShade + "6b"
      );
      for (let i = 0; i < 460; i++) {
        const x = span(820, 1480),
          y = summitLine(x) + random() ** 1.55 * 133;
        grass(x, y, span(1, 4.6), i % 3 ? pineShade + "50" : ivory + "6a");
      }
      // Receding trail, with two independent eroded verges.
      const path = new Path2D(
        "M804 528 C897 490 1006 472 1078 443 " +
          "C1118 424 995 429 1046 400 C1072 386 1170 386 1147 370 Q1137 359 1204 345 " +
          "L1214 345 Q1154 360 1156 367 C1186 389 1088 390 1069 405 " +
          "C1044 422 1167 413 1099 456 C1041 489 987 508 960 540 Z"
      );
      paint(path, grad(1120, 347, 1160, 501, ...tint(["#d7b97f", "#dbb377", "#d7b180"], ["#856955", "#90795a", "#b38f67"])));
      cut(path, () => {
        for (let i = 0; i < 1850; i++) {
          const x = span(885, 1225),
            y = span(361, 504);
          line(x, y, x + span(0.4, 5), y - span(0.12, 1.3), i % 3 ? ivory + "59" : ink + "3d", span(0.34, 0.94));
        }
      });
    });

    for (const [x, h] of [
      [1321, 49], [1334, 36], [1353, 69], [1377, 94], [1393, 50], [1424, 107], [1459, 122], [1512, 95],
      [1556, 160],
    ]) {
      pine(x, summitLine(x) + 12, h, pineLight, moss);
    }
    // A level cut for the foundation, with a shadow across the upper path.
    rock(
      [
        [1141, 353], [1163, 342], [1248, 337], [1355, 340], [1370, 344], [1330, 360], [1270, 357], [1190, 354],
        [1162, 356],
      ],
      moss,
      0.46
    );
    shape(
      [
        [1163, 340], [1362, 339], [1362, 345], [1322, 351], [1175, 352], [1163, 349],
      ],
      pineLight
    );
    at(1228, 343, 1, observatory);
    for (let i = 0; i < 86; i++) {
      const x = span(1137, 1363);
      grass(x, 353 + noise(x * 0.09) * 2, span(1.1, 4.5), i % 3 ? moss : edgeLight);
    }
    at(1084, 449, 0.89, hiker);

    const front = profile(
      [
        [960, 570], [1098, 494], [1178, 469], [1212, 434], [1285, 414], [1320, 389], [1360, 390], [1416, 363],
        [1510, 345], [1850, 338],
      ],
      3,
      29
    );
    land(front, grad(1160, 429, 1215, 518, pineLight, pineShade));
    for (let x = 1008; x < 1630; x += span(1, 4)) {
      const y = front(x);
      grass(x, y + 2, span(3, 11), pineLight);
      if (noise(x / 62) > 0.4) grass(x, y + span(3, 23), span(4, 14), moss);
    }
    rock(
      [
        [1100, 528], [1172, 484], [1224, 481], [1244, 457], [1297, 451], [1323, 415], [1364, 407], [1410, 383],
        [1493, 395], [1590, 504],
      ],
      pineShade,
      2.25
    );
    for (let i = 0; i < 12; i++) {
      const x = span(1230, 1418),
        y = front(x) + span(5, 50),
        w = span(12, 42);
      rock(
        [
          [x - w, y + 9],
          [x, y],
          [x + w * 0.7, y + 1],
          [x + w, y + 12],
          [x - w * 0.6, y + 17],
        ],
        pineShade,
        0.66
      );
      rock(
        [
          [x - w, y + 9],
          [x, y],
          [x + w * 0.7, y + 1],
          [x + w * 0.12, y + 3],
        ],
        pineLight,
        0.65
      );
    }
    for (const [x, h] of [
      [1328, 66], [1344, 47], [1370, 115], [1418, 93], [1456, 181], [1489, 116], [1529, 226], [1590, 148],
      [1646, 203], [1664, 89], [1681, 164], [1709, 145], [1773, 158], [1799, 192], [1826, 157], [1864, 162],
      [1896, 221], [1935, 182], [1976, 149], [2004, 235],
    ]) {
      pine(x, front(x) + 40, h, pineShade, pineLight);
    }
    woods(front, 1555, 2060, 78, pineShade);
    for (let i = 0; i < 154; i++) {
      const x = span(1115, 1470),
        y = front(x) + span(0, 84);
      grass(x, y, span(3, 14), i % 11 ? pineShade : pineLight);
    }
  }

  function desert() {
    const rim = tint("#f3d3b4", "#905f61");
    const mountains = profile(
      [
        [0, 356], [570, 315], [688, 304], [750, 276], [794, 294], [822, 279], [858, 272], [890, 258], [914, 260],
        [942, 270], [964, 268], [1016, 300], [1098, 278], [1200, 311], [1380, 275], [1450, 250], [1570, 232],
        [1660, 268], [1770, 298],
      ],
      3.7,
      34
    );
    land(mountains, grad(0, 236, 0, 337, tint("#afa0a5", "#383857"), rim));
    const mesa = profile(
      [
        [410, 377], [734, 329], [818, 327], [837, 319], [849, 290], [908, 286], [917, 305], [948, 307],
        [970, 329], [1110, 353], [1328, 306], [1361, 284], [1387, 279], [1399, 252], [1410, 251], [1422, 225],
        [1453, 226], [1466, 221], [1482, 224], [1510, 222], [1533, 228], [1545, 269], [1628, 312],
      ],
      1.45,
      26
    );
    const rockColor = tint("#a35c4a", "#3a2943");
    const cliff = land(mesa, grad(0, 247, 0, 355, rockColor, tint("#d9885b", "#644151"), rim));
    cut(cliff, () => {
      // The caprock erodes in steps, leaving a scree slope below it.
      for (const [x, y, u, v] of [
        [849, 291, 911, 326], [1398, 252, 1426, 299], [1421, 225, 1570, 309],
      ]) {
        const height = v - y;
        rock(
          [
            [x - 7, y - 8],
            [x + height * 0.53, y - 8],
            [x + height * 0.29, y + height * 0.42],
            [x - 4, v],
            [x - 60, v + 11],
          ],
          tint("#f5bb7a", "#c07555"),
          1.1
        );
        for (let j = x + 4; j < u; j += span(4, 11)) {
          const w = span(1, 7),
            h = height * span(0.28, 0.85);
          rock(
            [
              [j, y - 5],
              [j + w, y - 5],
              [j + w - 3, y + h * 0.6],
              [j - 6, y + h],
              [j - 2, y + h * 0.46],
            ],
            j % 3 > 1 ? rockColor + "9a" : rim + "88",
            0.54
          );
        }
        line(x, y + 5, u, y + 4, rim + "4d", 0.68);
        for (let i = 1; i < 9; i++) {
          const width = (u - x) * span(0.3, 1.1);
          const left = span(x - 10, u - width);
          const y0 = y + height * i * 0.091;
          line(left, y0, left + width, y0 + span(-1, 0.1), rockColor + "50", 0.67);
        }
      }
      rock(
        [
          [1180, 395], [1340, 306], [1386, 291], [1414, 287], [1478, 259], [1567, 279], [1750, 313], [1840, 420],
        ],
        grad(0, 270, 0, 360, tint("#b96b4a", "#502e46"), rim),
        1.45
      );
    });
    const ridge = profile(
      [
        [221, 467], [670, 372], [746, 346], [833, 324], [917, 344], [1220, 365], [1392, 310], [1465, 318],
        [1536, 294], [1680, 288],
      ],
      1.63
    );
    land(ridge, grad(0, 314, 0, 385, tint("#bb735a", "#3d2b45"), rim));
    wash(931, 339, 355, 16, tint("#ffe6c174", "#d389621a"));
  }

  const array = [
    [806, 366, 0.23], [964, 373, 0.44], [1258, 391, 1.03],
  ];
  function desertFloor() {
    const dune = profile(
      [
        [0, 408], [453, 360], [880, 354], [1023, 359], [1338, 346], [1487, 341], [1780, 317],
      ],
      1.2,
      37
    );
    land(dune, grad(0, 345, 0, 521, ...tint(["#dfad79", "#c37b52", "#754349"], ["#835350", "#3d2a40", "#192338"])));
    const ochre = tint("#edb474", "#925747");
    const shadow = tint("#6e4043", "#171f33");
    for (let i = 0; i < 666; i++) {
      const x = span(492, 1780),
        y = dune(x) + random() ** 1.7 * 142;
      line(x, y, x + span(1, 42), y - 0.75, i % 3 ? ochre + "77" : shadow + "3c", span(0.36, 1.26));
    }
    // Service track converges on the telescope bases.
    draw(
      "M721 513 Q812 459 1051 423 T1252 390 Q1269 411 1052 430 Q864 456 806 511Z",
      grad(0, 391, 0, 510, ochre + "4e", ochre + "a6", ochre + "7d")
    );
    draw("M785 501Q841 461 1056 427T1256 390", null, shadow + "49", 0.92);
    for (const [x, y, zoom] of array) {
      at(x, y, zoom, () => {
        shape(
          [
            [-71, 2], [100, -5], [245, 7], [264, 14], [144, 8], [99, 13], [-31, 11],
          ],
          grad(60, 0, 264, 0, shadow + (night ? "85" : "bc"), shadow + "00")
        );
        wash(0, 1, 112, 13, shadow + "e0");
        ctx.globalAlpha = min(1, 0.39 + zoom);
        antennaStand();
      });
    }
    const ridge = profile(
      [
        [420, 546], [722, 468], [766, 473], [887, 504], [1061, 471], [1230, 436], [1302, 435], [1444, 407],
        [1494, 409], [1570, 379],
      ],
      3.8,
      64
    );
    land(ridge, grad(0, 417, 0, 528, tint("#9e5946", "#2a2436"), shadow));
    rock(
      [
        [985, 505], [1206, 464], [1309, 452], [1359, 451], [1471, 423], [1562, 420], [1665, 402], [1778, 411],
        [1904, 385], [2072, 403], [2072, 513],
      ],
      shadow + "ac",
      2.4
    );
    for (let i = 0; i < 245; i++) {
      const x = span(687, 1560),
        y = ridge(x) + span(0, 66);
      const w = span(1.3, 10);
      shape(
        [
          [x - w, y + 1],
          [x - w * 0.23, y - 2],
          [x + 2, y - 1],
          [x + w, y + 2],
        ],
        i % 6 ? shadow + "9a" : ochre + "73"
      );
    }
    for (let i = 0; i < 62; i++) {
      const x = span(1090, 1650);
      grass(x, ridge(x) + span(3, 55), span(4, 14), shadow);
    }
  }

  function antennaStand() {
    const white = tint("#fff0ce", "#b1b5b3");
    const plate = tint("#b7aa98", "#51627c");
    const beam = tint("#665b60", "#182337");
    const light = tint("#fce0ad", "#df9766");
    // Rails, a travelling base, and two braced legs of the elevation fork.
    draw("M-66-7L33-9 75-6 75 0 40 4 -66 2Z", beam);
    draw("M-66-7L33-9 60-7 48-4 -66-3Z", white);
    for (const x of [-54, 22, 53]) {
      rect(x, -12, 16, 7, ink);
      rect(x, -13, 13, 4, plate);
    }
    draw("M-50-31L30-34 64-30 64-11 30-8 -50-10Z", plate, beam, 0.78);
    draw("M-50-31L34-30 34-8 -50-10Z", white);
    draw("M34-30L64-30V-11L34-8Z", beam);
    for (let x = -45; x <= 26; x += 10.5) {
      rect(x, -26, 6, 13, plate);
      if (x < -19) rect(x, -25, 5, 6, night ? gold : beam);
      else for (let j = 0; j < 4; j++) line(x, -24 + j * 2, x + 6, -24 + j * 2, beam, 0.58);
    }
    for (const x of [39, 47, 55]) rect(x, -26, 4, 9, night ? light : plate);
    for (const sign of [-1, 1]) {
      const x = sign * 47;
      shape(
        [
          [x - 8, -33],
          [sign * 8 - 7, -99],
          [sign * 8 + 6, -99],
          [x + 6, -33],
        ],
        plate,
        beam,
        1.25
      );
      line(x - 6, -35, sign * 8 - 6, -95, white, 2.36);
      line(-x * 0.74, -33, sign * 18, -76, beam, 3.72);
      line(-x * 0.74, -33, sign * 18, -76, white, 1.7);
    }
    rect(-54, -35, 118, 5, beam);
    line(-54, -35, 65, -35, white, 1.1);
    for (let x = -55; x <= 65; x += 10) line(x, -43, x, -35, beam, 0.85);
    line(-55, -43, 65, -43, beam, 0.85);
    draw("M-12-44L-12-98Q-11-110 0-110Q11-109 12-98L15-44Z", plate, beam, 0.92);
    rect(-10, -88, 5, 44, white);
    for (let i = 0; i < 10; i++) line(5, -83 + i * 5, 11, -83 + i * 5, beam, 0.82);
    disc(0, -99, 13, beam);
    disc(0, -99, 10, plate);
    disc(0, -99, 7, ink);
  }

  // Revolve a parabola around the optical axis. In the local frame z is
  // axial height. The receiver sits at the focus, z = R²/(4 × depth).
  function dish(t, aim, index) {
    const radius = 123,
      depth = 23,
      focus = radius ** 2 / (4 * depth);
    const metal = tint("#536075", "#1f3046");
    const beam = tint("#473f46", "#0a1b30");
    const white = tint("#fff3d6", "#bbd1dc");
    const sun = tint("#edc086", "#c7936b");
    ctx.globalAlpha = index === 0 ? 0.6 : index === 1 ? 0.82 : 1;
    const angle = 0.65 + 0.058 * sin(t * 0.33 + index * 0.34) - 0.115 * aim;
    const facing = 0.432 + 0.02 * cos(t * 0.33 + index * 0.34) + 0.015 * aim;
    const s = sin(facing),
      c = cos(facing);
    ctx.rotate(-angle);
    const vertex = 43;
    const y = (z) => -c * (vertex + z);
    const point = (r, a, z = depth * (r / radius) ** 2) => [r * cos(a), y(z) + s * r * sin(a)];
    const rig = (a, b, color, w) => line(...a, ...b, color, w);

    // The rear truss sits below the reflector. Every rib terminates on the
    // same projected ring as its neighbours, including at grazing angles.
    const sides = 28;
    for (let i = 0; i < sides; i++) {
      const a = (i * tau) / sides,
        b = ((i + 0.5) * tau) / sides;
      const outer = point(radius, a);
      const joint = point(88, b, -11);
      const hub = point(26, a, -37);
      rig(outer, joint, beam, 1.52);
      rig(joint, point(radius, a + tau / sides), metal, 1.26);
      rig(joint, point(88, b), beam, 1.06);
      rig(hub, joint, beam, 1.69);
      rig(hub, point(88, b), sun, 0.82);
      rig(joint, point(88, b + tau / sides, -11), metal, 1.68);
    }
    draw("M-29-39L-13 9 12 11 30-38Z", metal, beam, 1.2);
    draw("M-28-38L-8 9 -11-13 24-38Z", sun);
    disc(0, 0, 9, beam);
    disc(0, 0, 6, metal);
    disc(0, 0, 3, sun);

    const bowl = grad(
      0,
      y(depth) - s * radius,
      radius * 0.16,
      y(depth) + s * radius,
      ...tint(["#a59d94", "#d4c4ac", "#fff0cf", "#eed0ab"], ["#354663", "#687898", "#9db1c7", "#cabbac"])
    );
    oval(0, y(depth), radius, s * radius, bowl, beam, 1.5);
    for (let j = 1; j <= 9; j++) {
      const r = (radius * j) / 9;
      oval(0, y(depth * (r / radius) ** 2), r, r * s, null, metal + "9c", j % 3 ? 0.5 : 0.87);
    }
    for (let j = 0; j < 48; j++) {
      const a = (tau * j) / 48;
      const inner = j % 2 ? 0.55 : 0;
      const meridian = Array.from({ length: 12 }, (_, i) => point(radius * mix(inner, 1, i / 11), a));
      shape(meridian, null, metal + "a2", 0.58);
    }
    oval(0, y(depth), radius - 1.4, s * radius - 1.4, null, white, 1.74);
    oval(0, y(0), 12, 12 * s, metal, beam, 1);
    oval(0, y(0), 7, 7 * s, ink, sun, 0.68);
    const feed = y(focus);
    for (const a of [0.58, PI - 0.58, PI + 0.69, tau - 0.69]) {
      const foot = point(radius * 0.8, a);
      const tip = [cos(a) * 7, feed + 5 + 3 * sin(a)];
      rig(foot, tip, beam, 2.52);
      rig([foot[0] - 1, foot[1]], tip, white, 0.87);
      disc(...foot, 2.05, metal);
    }
    rect(-7, feed - 6, 14, 12, metal);
    rect(-6, feed - 6, 5, 12, white);
    oval(0, feed + 6, 12, 3.6, beam, white, 0.88);
    oval(0, feed - 6, 7, 2.5, sun, beam, 0.65);
  }

  const beacon = [1244, 329];
  const seaLevel = 332;
  function shore() {
    const far = profile(
      [
        [0, 390], [680, 343], [738, 336], [782, 342], [838, 334], [910, 327], [968, 303], [1003, 305],
        [1102, 274], [1120, 277], [1199, 312], [1282, 311], [1427, 244], [1592, 220], [1731, 235], [1788, 196],
        [1890, 226], [2100, 218],
      ],
      2.14,
      36
    );
    land(far, grad(0, 257, 0, seaLevel, tint("#96a9a6", "#22415a"), tint("#d2cfc0", "#476977")));
    const bank = profile(
      [
        [742, 351], [929, 330], [981, 325], [1048, 302], [1102, 293], [1155, 301], [1302, 314], [1378, 259],
        [1460, 234], [1588, 189], [1693, 225], [1782, 218], [1947, 255], [2060, 230],
      ],
      1.42
    );
    land(bank, grad(0, 251, 0, seaLevel, tint("#547c80", "#123247"), tint("#9fb2ad", "#315567")));
    rect(
      -540,
      seaLevel,
      2800,
      230,
      grad(
        0,
        seaLevel,
        0,
        500,
        ...tint(["#b9d0c7", "#7ab0b2", "#438a98", "#236278"], ["#477186", "#2b536e", "#153955", "#0c243e"])
      )
    );
    line(561, seaLevel, 1540, seaLevel, tint("#b19b79", "#7a9aab"), 0.77);
  }

  function cottage() {
    const stone = tint("#f4d7a6", "#6c8692");
    const shade = tint("#71888a", "#243d50");
    const roof = tint("#3e555a", "#122535");
    const window = tint("#2a4957", "#ffbf69");
    draw("M15-4V-36L47-54L135-45L148-23V-1L58 8Z", shade);
    draw("M14-34L39-56L74-34V5L14 1Z", stone);
    draw("M35-56L116-56L152-31L71-32Z", roof);
    draw("M64-33H150L148-29H68Z", ink);
    draw("M19-32L39-56L72-32H65L39-50L23-30Z", roof);
    line(39, -56, 116, -56, ivory, 1.08);
    draw("M39-53L72-32 149-30V-25L72-28 39-49Z", ink + "5c");
    for (let i = 0; i < 5; i++) line(44 + i * 5, -53 + i * 4.45, 117 + i * 6, -53 + i * 4.45, ivory + "46", 0.47);
    rect(95, -65, 10, 18, shade);
    rect(95, -65, 4, 18, stone);
    rect(94, -66, 12, 3, roof);
    draw("M34-23H44V3H34Z", roof);
    rect(35, -21, 8, 10, window);
    line(39, -21, 39, -12, shade, 0.72);
    for (const x of [54, 78, 97, 117, 135]) {
      const y = -23 + 0.025 * x;
      rect(x - 1, y - 1, 9, 14, roof);
      rect(x, y, 7, 12, window);
      line(x + 3.5, y, x + 3.5, y + 11, shade, 0.7);
      line(x, y + 5, x + 7, y + 5, shade, 0.6);
      line(x - 1, y + 13, x + 8, y + 13, stone, 1);
      if (night) wash(x + 4, y + 7, 11, 14, "#ffb75554");
    }
    draw("M70 0L148-5V1L68 7Z", roof);
    for (const x of [76, 144]) line(x, -29, x, 1, roof, 1.49);
  }

  function lighthouse() {
    const rim = tint("#26404a", "#09192a");
    const metal = tint("#274653", "#0b1d2d");
    const white = tint("#fff7d9", "#a5bbc2");
    const ledge = tint("#a9ad9b", "#345069");
    const body = grad(
      -30,
      0,
      30,
      0,
      ...tint(
        ["#f3dcaf", "#fff4d3", "#f9e8c5", "#c5bfa5", "#83999a", "#476372"],
        ["#a7bac0", "#8aa9b8", "#7895a8", "#365573", "#1b384f", "#0c2236"]
      )
    );
    const red = grad(
      -23,
      0,
      22,
      0,
      ...tint(["#e98b5c", "#d85f3d", "#a44633", "#73342d"], ["#b26355", "#95453b", "#562d34", "#352334"])
    );
    cottage();
    // Tapered white masonry. Each window follows the taper of its floor.
    draw("M-31-2Q-19-71-18-140H18Q19-71 31-2Q0 5-31-2Z", body, rim, 0.81);
    draw("M-20-104Q0-100 20-104L22-81Q0-77-22-81Z", red);
    for (let i = 0; i < 34; i++) {
      const y = -137 + i * 3.78;
      const w = 18.2 + i * i * 0.0098;
      draw("M" + -w + " " + y + "q" + w + " 3 " + 2 * w + " 0", null, rim + "40", 0.38);
    }
    for (const [x, y] of [
      [-5, -121], [-6, -92], [-7, -64], [-8, -36],
    ]) {
      rect(x - 3.4, y - 6, 6.8, 12, ledge);
      rect(x - 2.8, y - 5.6, 5.3, 10.5, rim);
      rect(x - 2.3, y - 4.9, 4, 9, night ? gold : metal);
      line(x - 2.3, y - 0.2, x + 1.8, y - 0.2, rim, 0.74);
      line(x - 4, y + 5.5, x + 4, y + 5.5, white, 1.23);
      line(x - 4, y + 7, x + 4, y + 7, ledge, 0.94);
    }
    draw("M-32-8Q0-1 32-8L33 1Q0 7-33 1Z", metal);
    draw("M-16 2V-17a6 6 0 0 1 12 0V3Z", rim);
    draw("M-14 2V-16a4 4 0 0 1 8 0V2Z", tint("#6f4738", "#be8248"));
    line(-10, -20, -10, 2, ink, 0.6);
    draw("M-21-22L-20-26 -17-24 -17-21Z", metal);
    rect(-20, -24, 2.2, 3, gold);
    if (night) wash(-19, -23, 10, 10, "#ffbd75bc");
    draw("M-18-139Q0-134 18-139L19-131Q0-128-19-133Z", rim + "5e");
    // Corbels, projecting gallery, slender iron guardrail.
    draw("M-26-146Q0-142 26-146L18-134Q0-130-18-134Z", body, rim, 0.85);
    for (let i = -5; i <= 5; i++) {
      const x = 24 * sin(i * 0.28),
        z = cos(i * 0.28);
      line(x, -144 + z * 3, x * 0.76, -134 + z * 2, metal, 1.37);
    }
    draw("M-28-149Q0-144 28-149V-144Q0-139-28-144Z", metal);
    draw("M-17-157L-16-181H16L17-157V-147Q0-144-17-147Z", metal);
    const glass = grad(
      -15,
      -157,
      14,
      -175,
      ...tint(["#aac5c6", "#ffe3a7", "#87a7b1", "#577683"], ["#f6a749", "#ffefb4", "#ffda74", "#e69c43"])
    );
    rect(-15, -178, 30, 21, glass);
    for (let i = -3; i <= 3; i++) {
      const x = 16 * sin(i * 0.52);
      line(x, -180, x, -155, metal, 1.05);
      line(x + 0.74, -178, x + 0.74, -169, white, 0.49);
    }
    line(-15, -168, 15, -168, metal, 0.58);
    draw("M-21-179Q-13-181-11-185Q-4-189-1-194H1Q7-187 11-185Q16-181 21-179Z", metal, rim, 1.4);
    draw("M-16-180Q-5-187 0-192Q-6-181-8-180Z", ledge);
    line(-20, -179, 20, -179, rim, 2.4);
    line(0, -205, 0, -194, metal, 1.3);
    disc(0, -195.5, 2.55, metal);
    for (let i = -7; i <= 7; i++) {
      const x = 27 * sin(i * 0.22),
        z = cos(i * 0.22);
      line(x, -159 + z * 2, x, -147 + z * 2, rim, 0.93);
    }
    draw("M-27-159Q0-155 27-159M-27-154Q0-150 27-154", null, metal, 0.95);
    line(-27, -149, 27, -149, white, 0.68);
  }

  function cape() {
    const dark = tint("#233f4b", "#05192b");
    const shadow = tint("#375860", "#0d233a");
    const cliff = tint("#647374", "#203d56");
    const moss = tint("#929457", "#3a5352");
    const sun = tint("#e2b673", "#64808b");
    const grassLine = profile(
      [
        [904, 473], [989, 416], [1023, 407], [1053, 380], [1086, 371], [1128, 346], [1175, 340], [1207, 328],
        [1247, 327], [1390, 320], [1421, 305], [1502, 280], [1678, 286], [1837, 337], [1933, 294], [2090, 276],
      ],
      2.1,
      35
    );
    const landform = land(grassLine, grad(0, 328, 0, 427, moss, shadow));
    cut(landform, () => {
      rock(
        [
          [945, 446], [1059, 386], [1124, 372], [1148, 359], [1235, 347], [1253, 371], [1223, 411], [1365, 414],
          [1600, 363], [1621, 481], [983, 465],
        ],
        shadow,
        1.88
      );
      rock(
        [
          [970, 440], [1041, 391], [1095, 381], [1128, 379], [1104, 415], [1170, 392], [1294, 390], [1341, 466],
          [968, 469],
        ],
        cliff,
        1.54
      );
      rock(
        [
          [1103, 431], [1147, 375], [1218, 355], [1217, 376], [1281, 373], [1295, 398], [1415, 366], [1410, 420],
          [1295, 459],
        ],
        dark,
        1.4
      );
      rock(
        [
          [1003, 420], [1042, 392], [1090, 385], [1077, 400], [1057, 399], [1036, 418],
        ],
        sun,
        1.1
      );
      rock(
        [
          [1093, 396], [1151, 368], [1150, 391], [1104, 417],
        ],
        cliff,
        1
      );
      rock(
        [
          [1116, 421], [1163, 375], [1205, 360], [1191, 379], [1174, 389], [1164, 406],
        ],
        shadow,
        1.36
      );
      rock(
        [
          [1156, 380], [1164, 368], [1216, 356], [1177, 376],
        ],
        sun,
        0.85
      );
      rock(
        [
          [1170, 414], [1184, 391], [1215, 377], [1200, 406], [1247, 393], [1250, 413],
        ],
        cliff,
        1.36
      );
      rock(
        [
          [1254, 405], [1301, 370], [1357, 351], [1422, 327], [1547, 300], [2080, 310], [2080, 480], [1248, 458],
        ],
        shadow,
        1.49
      );
      rock(
        [
          [1241, 425], [1264, 402], [1324, 381], [1329, 393], [1308, 410], [1268, 427],
        ],
        cliff,
        1.45
      );
      rock(
        [
          [1130, 383], [1217, 353], [1164, 373], [1216, 363], [1151, 390], [1135, 392],
        ],
        sun + "7c",
        1.06
      );
      rock(
        [
          [1016, 413], [1040, 404], [1085, 398], [1070, 411], [1064, 414], [1043, 415],
        ],
        shadow,
        1.1
      );
      rock(
        [
          [1307, 425], [1329, 400], [1358, 393], [1399, 414],
        ],
        dark,
        1.29
      );
      for (let i = 0; i < 220; i++) {
        const x = span(1004, 1534),
          y = span(376, 442),
          w = span(3, 31);
        if (y < grassLine(x) + 16) continue;
        shape(
          [
            [x, y],
            [x + 0.24 * w, y - 3.3],
            [x + w, y - 0.64 * w],
            [x + 0.43 * w, y - 0.1 * w],
          ],
          i % 6 ? dark + "50" : sun + "84"
        );
      }
    });
    // Clip the land at the shore, with the same waterline throughout.
    ctx.save();
    ctx.globalCompositeOperation = "destination-out";
    rock(
      [
        [-510, 421], [1003, 424], [1023, 419], [1065, 422], [1093, 419], [1116, 428], [1170, 425], [1209, 430],
        [1266, 430], [1424, 440], [1583, 444], [2080, 433], [2080, 560], [-510, 560],
      ],
      ink,
      1
    );
    ctx.restore();
    for (let i = 0; i < 110; i++) {
      const x = span(1038, 1506);
      grass(x, grassLine(x) + span(2, 14), span(1, 4.3), i % 4 ? moss : sun);
    }
    rock(
      [
        [1141, 349], [1213, 325], [1384, 317], [1448, 303], [1451, 321], [1271, 352], [1195, 362],
      ],
      moss,
      0.91
    );
    shape(
      [
        [1209, 326], [1377, 322], [1420, 333], [1337, 349], [1278, 336], [1209, 335],
      ],
      dark + "b3"
    );
    shape(
      [
        [1203, 335], [1244, 328], [1272, 332], [1320, 335], [1325, 350], [1283, 342],
      ],
      shadow + "a6"
    );
    at(...beacon, 1, lighthouse);
    for (let i = 0; i < 155; i++) {
      const x = span(1100, 1482),
        y = span(326, 374);
      if (y < 339 || y < grassLine(x) + 3 || y > 390 - (x - 1100) * 0.11) continue;
      grass(x, y, span(1, 5), i % 4 ? shadow + "6b" : sun + "a4");
    }
    const fence = [
      [1077, 373], [1121, 353], [1151, 353], [1180, 345], [1228, 336],
    ];
    for (let i = 1; i < fence.length; i++) {
      const [x, y] = fence[i - 1],
        [u, v] = fence[i];
      line(x, y, u, v, sun, 3.2);
      line(x, y - 6, u, v - 6, dark, 0.87);
      for (let f = 0; f < 1; f += 0.3334) {
        const X = mix(x, u, f),
          Y = mix(y, v, f);
        line(X, Y - 7, X, Y + 1, dark, 1.12);
      }
    }
    for (let i = 0; i < 4; i++) line(1225 - i * 2, 332 + i * 1.56, 1241 - i * 2, 332 + i * 1.56, ivory, 0.8);

    // Dark headland near the viewer, separated from the distant cliff.
    const bluff = profile(
      [
        [1025, 551], [1172, 493], [1234, 484], [1279, 454], [1326, 455], [1389, 395], [1449, 372], [1487, 347],
        [1654, 326], [1773, 374], [1910, 321], [2050, 302],
      ],
      4.1,
      39
    );
    land(bluff, grad(0, 381, 0, 511, shadow, dark));
    for (let x = 1140; x < 2050; x += span(0.7, 2.7)) {
      const y = bluff(x);
      grass(x, y + span(2, 15), span(1, 9), noise(x / 13) > 0.4 ? moss : dark);
    }
    rock(
      [
        [1192, 516], [1246, 483], [1312, 466], [1330, 430], [1395, 411], [1447, 370], [1547, 357], [1692, 364],
        [1789, 401], [2050, 322], [2050, 514],
      ],
      dark,
      2.4
    );
  }

  // The camera looks across five deep-water waves. The world space phase
  // follows omega² = g k. Perspective compresses ripples near the horizon.
  const modes = [
    [86, 0.54], [53, 0.29], [35, 0.17], [15, 0.06], [7, 0.03],
  ].map(([wavelength, weight]) => {
    const k = tau / wavelength;
    return { k, omega: Math.sqrt(9.81 * k), weight };
  });
  function swell(x, z, t) {
    let u = 0;
    for (const { k, omega, weight } of modes) u += weight * sin(k * x + z * 0.78 * k - omega * t);
    return u;
  }
  function breakers() {
    const dark = tint("#214150", "#071a2a");
    const haze = tint("#679195", "#244960");
    rock(
      [
        [949, 347], [1003, 337], [1027, 324], [1052, 320], [1085, 307], [1132, 309], [1202, 289], [1320, 305],
        [1409, 270], [1468, 268], [1570, 220], [1674, 216], [1850, 228], [2088, 186], [2088, 349], [1210, 349],
      ],
      grad(0, 306, 0, 349, haze, tint("#8caeaa", "#294e5d")),
      0.86
    );
    line(955, 348, 1113, 349, tint("#e6e8ce", "#4d7b8e"), 1.45);
    const ledge = [
      [893, 357, 6], [955, 403, 10], [974, 404, 19], [1064, 462, 26], [1101, 465, 8],
    ];
    for (const [x, y, size] of ledge) {
      at(x, y, size / 20, () => {
        wash(0, 0, 36, 3.7, ivory + "9f");
        rock(
          [
            [-20, 0], [-12, -3], [-10, -6], [-3, -9], [2, -7], [7, -6], [13, -2], [20, 0], [6, 2], [-5, 1],
          ],
          dark,
          1.21
        );
        shape(
          [
            [-20, 0], [-10, -6], [-3, -9], [-6, -6], [-9, -4],
          ],
          haze
        );
        line(-15, 3, 16, 3, dark + "90", 1.1);
        line(-8, 6, 8, 6, dark + "85", 0.76);
      });
    }
  }
  function sailboat(t) {
    const x = 798 + sin(t * 0.081) * 42;
    const y = 393 + 1.1 * swell(x * 0.18, 30, t);
    const cloth = tint("#fff9df", "#c1d7dc");
    const shade = tint("#d19963", "#61879a");
    for (let j = 0; j < 15; j++) {
      const depth = j / 15;
      const length = 13 - 10 * depth + 3 * cos(5 * j + 0.86 * t);
      const dx = 6 * sin(5 * j + t * 1.76);
      line(x - length + dx, y + 2 + j * 1.6, x + length + dx, y + 2 + j * 1.6, (j < 3 ? ink : cloth) + "99", 1.15);
    }
    at(x, y, 0.87, () => {
      ctx.rotate(0.044 * sin(t * 1.16));
      draw("M-22-6Q-6-4 24-7L15 .5H-12Z", ink);
      line(-17, -3, 20, -5, shade, 1.4);
      rect(-13, -10, 14, 5, cloth);
      rect(-10, -9, 7, 1.8, ink);
      line(0, -62, 0, -5, ink, 1.03);
      line(0, -59, 22, -7, ink, 0.49);
      line(0, -59, -20, -7, ink, 0.43);
      draw("M-2-58Q-17-34-16-15L-2-12Z", cloth);
      draw("M2-49Q16-25 19-10L2-12Z", tint("#ffe4b3", "#84a9ba"));
      draw("M-2-58Q-17-34-16-15L-13-16Q-14-37-2-58", shade);
      line(-2, -30, -13, -31, shade + "88", 0.72);
      draw("M0-61L-9-59 -1-57Z", "#d66838");
      line(16, 1, 37, 2, cloth + "b7", 1.3);
    });
  }
  // Short, broken highlights follow the wave fronts. Their lengths and
  // spacing depend on depth, not on the resolution of the canvas.
  const ripples = Array.from({ length: 1120 }, () => {
    const f = random() ** 1.48;
    return [span(186, 1482), f, span(1.3, 8.2) * (1 + f), random()];
  });
  function rings(x, y, age) {
    for (let i = 0; i < 3; i++) {
      const f = clamp((age - i * 0.14) / 1.28);
      const radius = f * 96;
      if (f > 0 && f < 1) {
        ctx.globalAlpha = (1 - f) ** 1.4;
        oval(x, y, radius, radius * 0.18, null, ivory, 1.6);
        oval(x, y + 1.2, radius, radius * 0.18, null, ink + "44", 1);
      }
    }
  }
  function seaMotion(t) {
    const bright = tint("#fff4ce", "#fbe3b7");
    const dusk = tint("#174f6b", "#061b30");
    const foam = tint("#d6ede5", "#8bb4c5");
    ctx.save();
    ctx.beginPath();
    ctx.rect(-420, seaLevel, 2570, 225);
    ctx.clip();
    wash(865, seaLevel, 85, 92, bright + "5d");
    for (let j = 1; j <= 19; j++) {
      const f = (j / 19) ** 1.65;
      const y = seaLevel + f * 175;
      const amp = 7 * f * f;
      const path = new Path2D();
      const z = 123 / (f + 0.32);
      for (let x = 124; x <= 1655; x += 7) {
        const h = swell((x * 0.18) / (f + 0.34), z, t);
        path.lineTo(x, y - amp * h);
      }
      path.lineTo(1655, 539);
      path.lineTo(124, 539);
      paint(path, j % 3 ? dusk + "0e" : foam + "0e", j % 5 ? dusk + "2a" : foam + "59", 0.5 + f * 0.66);
    }
    ctx.lineCap = "butt";
    for (const [x, f, len, q] of ripples) {
      const wave = swell((x * 0.18) / (f + 0.34), 123 / (f + 0.32), t);
      const drift = sin(t * 1.32 + q * 35);
      const u = x + drift * (2 + 5 * f),
        y = seaLevel + f * (171 - 7 * f * wave);
      const gloss = clamp(0.5 + 0.36 * drift + wave * 0.42);
      const w = len * (0.63 + gloss);
      const color = wave > 0.5 ? foam : q < 0.6 ? dusk : ivory;
      ctx.globalAlpha = 0.12 + 0.39 * gloss;
      ctx.beginPath();
      ctx.moveTo(u - w, y);
      ctx.lineTo(u + w * 0.32, y - 0.35 - f * 0.76);
      ctx.lineTo(u + w, y + f * wave);
      ctx.lineTo(u - w * 0.51, y + 0.34 + f * 0.32);
      ctx.fillStyle = color;
      ctx.fill();
    }
    for (let i = 0; i < 206; i++) {
      const depth = (i / 206) ** 1.6;
      const shimmer = cos(t * 2 + i * 14);
      const x = 865 + noise(i * 18 + t * 0.55) * (13 + 57 * depth) + 5 * shimmer;
      const y = seaLevel + depth * 140;
      ctx.globalAlpha = (0.56 + 0.44 * shimmer) * (1 - 0.9 * depth);
      const w = 6.4 + 5.7 * cos(i * 13 + t * 0.9);
      line(x - w, y, x + w, y + 0.23, bright, 0.83 + depth * 1.45);
    }
    if (impulse && impulse.y >= seaLevel) rings(impulse.x, impulse.y, t - impulse.start);
    ctx.restore();
    sailboat(t);
    // The cliff masks the landward part of the foam.
    for (let i = 0; i < 106; i++) {
      const x = 969 + i * 3.41 + cos(t * 0.9 + i) * 4;
      const y = 424 + (x - 998) * 0.039 + 4 * sin(i * 4.6 + t * 0.81) + noise(i * 8) * 3;
      const len = 4 + 8 * (1 + cos(t * 1.18 + i));
      line(x, y, x + len, y + 0.55, foam + (i % 3 ? "a6" : "50"), 0.6 + (i % 2));
    }
  }

  function signal(t, aim) {
    const [x, base] = beacon,
      y = base - 168;
    const turn = t * 0.68 + aim * 0.7;
    const sweep = (0.5 + 0.5 * cos(turn)) ** 1.65;
    if (night) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(-0.072 + 0.067 * sin(turn));
      ctx.globalAlpha = 0.14 + 0.86 * sweep;
      // Soft shoulders keep the beam in the air rather than over the sea.
      for (let i = 1; i <= 11; i++) {
        const r = 21 + i * 5;
        const p = new Path2D();
        p.moveTo(-4, -4);
        p.lineTo(-694, -r);
        p.lineTo(-694, r);
        p.lineTo(-4, 4);
        paint(p, grad(0, 0, -694, 0, "#ffe7ae1e", "#ffe7ae09", "#ffe7ae00"));
      }
      ctx.restore();
    }
    const glow = night ? 0.59 + 0.41 * sweep : 0.11 + 0.26 * sweep;
    ctx.globalAlpha = glow;
    wash(x, y, night ? 46 : 23, night ? 46 : 23, "#ffad36c9");
    wash(x, y, night ? 27 : 14, night ? 23 : 14, "#ffe99b");
    ctx.globalAlpha = 1;
    disc(x, y, night ? 3.8 : 2.15, "#fff6cf");
  }
  function shootingStar(x, y, age) {
    const u = clamp(age);
    const side = x > 1210 ? -1 : 1;
    const ax = x + 216 * side * (1 - u);
    const ay = min(y, 184) - 95 * (1 - u);
    ctx.globalAlpha = sin(u * PI);
    const color = night ? "#ffedb6" : "#c36830";
    const dx = ax + 115 * side,
      dy = ay - 51;
    line(ax, ay, dx, dy, grad(ax, ay, dx, dy, color, color + "00"), 1.24);
    star(ax, ay, 5, color);
    ctx.globalAlpha = 1;
  }

  const control = document.createElement("button");
  control.className = "art-play";
  frame.after(control);
  const pointer = { x: 0, y: 0 };
  let time = 0,
    aim = 0,
    offsetY = 0,
    impulse = null;
  let scale, ox, oy, width, height;
  function motion() {
    ctx = layers[1];
    ctx.clearRect(-1000, -600, 3600, 1700);
    heavens(time);
    if (scene === "coast") seaMotion(time);
    if (impulse) {
      const { x, y, start } = impulse;
      const age = time - start;
      if (age > 1.65) impulse = null;
      else if (scene !== "coast" || y < seaLevel) shootingStar(x, y, age);
    }
    ctx = layers[4];
    ctx.clearRect(-1000, -600, 3600, 1700);
    if (scene === "coast") signal(time, aim);
    if (scene === "summit") {
      at(1228, 343, 1, () => dome(time, aim));
    }
    if (scene === "array")
      array.forEach(([x, y, zoom], i) => {
        at(x, y - 99 * zoom, zoom, () => dish(time, aim, i));
      });
  }
  const player = Site.player(control, "风景动画", (target, t, dt) => {
    time = t;
    const factor = 1 - Math.exp(-dt / 0.23);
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
    const white = random() < 0.55;
    fibers.data[i] = white ? 255 : 47;
    fibers.data[i + 1] = white ? 247 : 53;
    fibers.data[i + 2] = white ? 225 : 74;
    fibers.data[i + 3] = random() * 20;
  }
  grain.putImageData(fibers, 0, 0);

  function layout() {
    width = frame.clientWidth;
    height = frame.clientHeight;
    if (!width || !height) return;
    const mobile = window.innerWidth <= 700;
    const density = min(2.5, devicePixelRatio, Math.sqrt(2320000 / (width * height)));
    scale = min(height / 500, width / (mobile ? 850 : 1220));
    // Keep the viewpoint fixed on wide monitors instead of clipping the sky.
    ox = max(width - scale * 2000, (width - scale * 1500) * (mobile ? 0.975 : 0.67));
    // Keep the fade clear of the text as the margins widen.
    frame.style.setProperty("--clear-sky", max(0, ox + 272 * scale) + "px");
    oy = height - scale * 500;
    night = document.documentElement.dataset.theme === "dark";
    ink = tint("#102f40", "#040f1c");
    ivory = tint("#fff3d7", "#9fc4d5");
    gold = tint("#eaa351", "#ffbd5f");
    seed = 1759;
    for (const pen of layers) {
      const padX = (pen.canvas.clientWidth - width) / 2,
        padY = (pen.canvas.clientHeight - height) / 2;
      pen.canvas.width = Math.round(pen.canvas.clientWidth * density);
      pen.canvas.height = Math.round(pen.canvas.clientHeight * density);
      pen.setTransform(scale * density, 0, 0, scale * density, (ox + padX) * density, (oy + padY) * density);
      pen.lineJoin = "round";
      pen.lineCap = "round";
    }
    ctx = layers[0];
    skyLayer();
    if (scene === "coast") {
      seed = 9701;
      shore();
    }
    // Sky details consume a different number of samples at night. Keep
    // silhouettes and foreground objects identical across theme changes.
    seed = 60781;
    ctx = layers[2];
    if (scene === "summit") alpine();
    if (scene === "coast") breakers();
    if (scene === "array") desert();
    seed = 11628;
    ctx = layers[3];
    if (scene === "summit") summit();
    if (scene === "coast") cape();
    if (scene === "array") desertFloor();
    for (const g of [layers[0], layers[2], layers[3]]) {
      g.save();
      g.globalCompositeOperation = "source-atop";
      g.globalAlpha = night ? 0.38 : 0.9;
      g.fillStyle = g.createPattern(paper, "repeat");
      g.fillRect(-540, -160, 2740, 730);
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
  hero.addEventListener("pointermove", (e) => {
    if (e.pointerType !== "touch" && player.playing) steer(e);
  });
  hero.addEventListener("pointerleave", () => {
    pointer.x = pointer.y = 0;
  });
  hero.addEventListener("click", (e) => {
    if (!player.playing || e.target.closest("a, button, input, select, h1, p")) return;
    const box = frame.getBoundingClientRect();
    if (e.clientY < box.top) return;
    steer(e);
    impulse = { x: (e.clientX - box.left - ox) / scale, y: (e.clientY - box.top - oy) / scale, start: time };
  });
  new ResizeObserver(layout).observe(frame);
  window.addEventListener("themechange", layout);
  player.observe(frame);
})();
