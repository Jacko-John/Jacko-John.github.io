/* 凸优化与非线性优化 · 讲义 — 公共脚本：导航、目录、图片灯箱、离线 KaTeX 渲染 */
const CHAPTERS = [
  { href: "00-overview.html",             num: "00", title: "总纲：课程地图与三条暗线",           tag: "必读" },
  { href: "0A-math.html",                 num: "0A", title: "前置补丁：记号、分解与范数",         tag: "前置" },
  { href: "01-hard-and-easy.html",        num: "01", title: "优化为什么难：图灵机到 GPU",         tag: "第 1 讲" },
  { href: "02-convex-foundations.html",   num: "02", title: "凸集、凸函数与为什么凸“简单”",       tag: "第 1 讲" },
  { href: "03-simplex-ipm-lp.html",       num: "03", title: "线性规划：单纯形、对偶与内点法",     tag: "第 1 讲" },
  { href: "04-duality-kkt.html",          num: "04", title: "拉格朗日对偶、Slater 与 KKT",        tag: "第 2 讲" },
  { href: "05-gd-prox-momentum.html",     num: "05", title: "GD、近端/ADMM、谱分析与动量",        tag: "第 2 讲" },
  { href: "06-sgd-moments-scaling.html",  num: "06", title: "SGD 精确矩、临界批量与非凸预算",     tag: "第 2 讲" },
  { href: "07-init-warmup-eos.html",      num: "07", title: "归一化、初始化、Warmup 与 EoS",      tag: "第 3 讲" },
  { href: "08-unified-norm-geometry.html",num: "08", title: "Hessian、牛顿法与统一范数框架",      tag: "第 3 讲" },
  { href: "09-signgd-adam-natgrad.html",  num: "09", title: "SignGD、Adam、自然梯度与 KFAC",      tag: "第 3 讲" },
  { href: "10-spectral-muon-lowrank.html",num: "10", title: "谱范数、Shampoo、Muon 与低秩",      tag: "第 3 讲" },
  { href: "11-newton-schulz-polar.html",  num: "11", title: "Newton–Schulz 与 Polar Express",     tag: "第 3 讲" },
  { href: "99-cheatsheet.html",           num: "99", title: "速查卡：核心定理与 LMO 总表",        tag: "速查" }
];

(function () {
  const file = (location.pathname.split("/").pop() || "index.html");
  const idx = CHAPTERS.findIndex(c => c.href === file);
  const cur = idx >= 0 ? CHAPTERS[idx] : null;

  /* ---------- 侧边分组导航 ---------- */
  const nav = document.getElementById("chapters");
  if (nav) {
    const groups = {
      "01": "第一部分 · 优化的难与易",
      "04": "第二部分 · KKT 与梯度递降",
      "07": "第三部分 · Warmup 与 Muon",
      "99": "附录与速查"
    };
    CHAPTERS.forEach((c, i) => {
      if (groups[c.num]) {
        const g = document.createElement("li");
        g.className = "nav-group";
        g.textContent = groups[c.num];
        nav.appendChild(g);
      }
      const li = document.createElement("li");
      const a = document.createElement("a");
      a.href = c.href;
      a.className = i === idx ? "on" : "";
      a.innerHTML = `<span class="num">${c.num}</span><span>${c.title}</span>`;
      li.appendChild(a);
      nav.appendChild(li);
    });
  }

  /* ---------- 顶栏返回与面包屑 ---------- */
  const topbar = document.querySelector(".topbar");
  if (topbar && !topbar.querySelector(".back-courses")) {
    const back = document.createElement("a");
    back.className = "back-courses";
    back.href = "../index.html";
    back.textContent = "← 全部课程";
    topbar.insertBefore(back, topbar.firstChild);
  }
  const crumb = document.querySelector(".topbar .crumb");
  if (crumb && cur) {
    if (cur.num === "0A") crumb.textContent = `前置 · ${cur.title}`;
    else if (cur.num === "99") crumb.textContent = cur.title;
    else crumb.textContent = `${cur.num} · ${cur.title}（${cur.tag}）`;
  }
  if (crumb && !cur) crumb.textContent = "目录";

  /* ---------- 本页目录 ---------- */
  const toc = document.getElementById("toc");
  if (toc) {
    const heads = [...document.querySelectorAll(".content h2")];
    if (!heads.length) {
      const box = toc.closest(".toc");
      if (box) box.style.display = "none";
    } else {
      heads.forEach((h, i) => {
        if (!h.id) h.id = "s" + i;
        const li = document.createElement("li");
        const a = document.createElement("a");
        a.href = "#" + h.id;
        a.textContent = h.textContent.trim();
        li.appendChild(a);
        toc.appendChild(li);
      });
    }
  }

  /* ---------- 上一讲 / 下一讲 ---------- */
  if (idx >= 0) {
    const pager = document.querySelector(".pager");
    if (pager) {
      const prev = CHAPTERS[idx - 1], next = CHAPTERS[idx + 1];
      pager.innerHTML =
        (prev ? `<a class="prev" href="${prev.href}">← ${prev.num} ${prev.title}</a>` : `<a class="prev" href="index.html">← 返回目录</a>`) +
        (next ? `<a class="next" href="${next.href}">${next.num} ${next.title} →</a>` : `<a class="next" href="index.html">返回目录 ↑</a>`);
    }
  }

  /* ---------- 图片放大灯箱 ---------- */
  const imgs = [...document.querySelectorAll(".content figure img:not(.no-zoom)")];
  if (imgs.length) {
    const box = document.createElement("div");
    box.className = "lightbox";
    const big = document.createElement("img");
    box.appendChild(big);
    document.body.appendChild(box);
    const close = () => box.classList.remove("open");
    box.addEventListener("click", close);
    document.addEventListener("keydown", e => { if (e.key === "Escape") close(); });
    imgs.forEach(img => {
      img.addEventListener("click", () => {
        big.src = img.currentSrc || img.src;
        big.alt = img.alt || "";
        box.classList.add("open");
      });
    });
  }

  /* ---------- 离线 KaTeX 渲染 ---------- */
  const start = () => {
    if (typeof renderMathInElement !== "function") return;
    renderMathInElement(document.querySelector(".content") || document.body, {
      delimiters: [
        { left: "$$", right: "$$", display: true },
        { left: "\\[", right: "\\]", display: true },
        { left: "$",  right: "$",  display: false },
        { left: "\\(", right: "\\)", display: false }
      ],
      throwOnError: false,
      errorColor: "#b3261e",
      strict: false,
      trust: false,
      macros: {
        "\\dd": "\\mathrm{d}",
        "\\R": "\\mathbb{R}",
        "\\E": "\\mathbb{E}",
        "\\Var": "\\operatorname{Var}",
        "\\Cov": "\\operatorname{Cov}",
        "\\tr": "\\operatorname{tr}",
        "\\dom": "\\operatorname{dom}",
        "\\conv": "\\operatorname{conv}",
        "\\sign": "\\operatorname{sign}",
        "\\msign": "\\operatorname{msign}",
        "\\argmin": "\\operatorname*{arg\\,min}",
        "\\argmax": "\\operatorname*{arg\\,max}",
        "\\prox": "\\operatorname{prox}"
      }
    });
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
