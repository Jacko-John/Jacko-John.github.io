/* 数值计算速成 — 公共脚本：导航、目录、KaTeX 渲染 */
const CHAPTERS = [
  { href: "00-overview.html",      num: "00", title: "总纲：怎么用这套讲义",   tag: "必读" },
  { href: "00a-math.html",         num: "0A", title: "数学补丁：只用这五样",   tag: "前置" },
  { href: "01-error.html",         num: "01", title: "误差与有效数字",         tag: "必拿" },
  { href: "02-interpolation.html", num: "02", title: "插值",                   tag: "必拿" },
  { href: "03-least-squares.html", num: "03", title: "逼近与最小二乘",         tag: "必拿" },
  { href: "04-integration.html",   num: "04", title: "数值积分与数值微分",     tag: "必拿" },
  { href: "05-linear-systems.html",num: "05", title: "矩阵分解与迭代法",       tag: "必拿" },
  { href: "05a-root-equations.html",num: "5A", title: "方程求根：二分、不动点、牛顿", tag: "必拿" },
  { href: "06-elliptic.html",      num: "06", title: "椭圆型方程差分法",       tag: "争取" },
  { href: "07-ode.html",           num: "07", title: "常微分方程数值解",       tag: "必拿" },
  { href: "08-optimization.html",  num: "08", title: "最优化方法",             tag: "争取" },
  { href: "09-pinn.html",          num: "09", title: "深度学习求解 PDE",       tag: "背框架" },
  { href: "99-cheatsheet.html",    num: "99", title: "考前速查卡",             tag: "最后" }
];

(function () {
  const file = (location.pathname.split("/").pop() || "index.html");
  const idx = CHAPTERS.findIndex(c => c.href === file);
  const cur = idx >= 0 ? CHAPTERS[idx] : null;

  /* ---------- 侧边章节导航 ---------- */
  const nav = document.getElementById("chapters");
  if (nav) {
    CHAPTERS.forEach((c, i) => {
      const li = document.createElement("li");
      const a = document.createElement("a");
      a.href = c.href;
      a.className = i === idx ? "on" : "";
      a.innerHTML = `<span class="num">${c.num}</span><span>${c.title}</span>`;
      li.appendChild(a);
      nav.appendChild(li);
    });
  }

  /* ---------- 顶栏面包屑 ---------- */
  const topbar = document.querySelector(".topbar");
  if (topbar && !topbar.querySelector(".back-courses")) {
    const back = document.createElement("a");
    back.className = "back-courses";
    back.href = "../index.html";
    back.textContent = "← 全部课程";
    topbar.insertBefore(back, topbar.firstChild);
  }
  const crumb = document.querySelector(".topbar .crumb");
  if (crumb && cur) crumb.textContent = `第 ${cur.num} 讲 · ${cur.title}`;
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
        (next ? `<a class="next" href="${next.href}">${next.num} ${next.title} →</a>` : `<a class="next" href="99-cheatsheet.html">考前速查卡 →</a>`);
    }
  }

  /* ---------- 公式渲染 ---------- */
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
        "\\R": "\\mathbb{R}"
      }
    });
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
