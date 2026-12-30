/* 高级机器学习 · 讲义 — 公共脚本：导航、目录、图片灯箱、离线 KaTeX 渲染 */
const CHAPTERS = [
  { href: "00-overview.html",          num: "00", title: "总纲：八大模块地图与复习路线",    tag: "必读" },
  { href: "0A-math.html",              num: "0A", title: "数学补丁：微积分、概率与量子记号", tag: "前置" },
  { href: "01-ml-foundations.html",    num: "01", title: "机器学习基础",                   tag: "模块一" },
  { href: "02-prob-causal.html",       num: "02", title: "概率统计与因果推断",              tag: "模块二" },
  { href: "03-transformer.html",       num: "03", title: "Transformer",                    tag: "模块三" },
  { href: "04-vae-gan.html",           num: "04", title: "变分自编码器（VAE）与 GAN",       tag: "模块四" },
  { href: "05-diffusion.html",         num: "05", title: "扩散模型",                       tag: "模块五" },
  { href: "06-optimal-transport.html", num: "06", title: "计算最优传输（OT）",              tag: "模块六" },
  { href: "07-llm-agents.html",        num: "07", title: "大模型智能体、后训练与算法发现",   tag: "模块七" },
  { href: "08-quantum-ml.html",        num: "08", title: "量子机器学习",                   tag: "模块八" },
  { href: "99-cheatsheet.html",        num: "99", title: "考前速查卡：公式与手算总表",       tag: "速查" }
];

(function () {
  const file = (location.pathname.split("/").pop() || "index.html");
  const idx = CHAPTERS.findIndex(c => c.href === file);
  const cur = idx >= 0 ? CHAPTERS[idx] : null;

  /* ---------- 侧边分组导航 ---------- */
  const nav = document.getElementById("chapters");
  if (nav) {
    const groups = {
      "01": "第一部分 · 基础与统计因果",
      "03": "第二部分 · 序列、生成与传输",
      "07": "第三部分 · 智能体与量子前沿",
      "99": "考前收束"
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
    else if (cur.num === "00") crumb.textContent = `00 · ${cur.title}`;
    else crumb.textContent = `${cur.tag} · ${cur.title}`;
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

  /* ---------- 配图点击放大灯箱 ---------- */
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
        "\\diag": "\\operatorname{diag}",
        "\\softmax": "\\operatorname{softmax}",
        "\\argmin": "\\operatorname*{arg\\,min}",
        "\\argmax": "\\operatorname*{arg\\,max}"
      }
    });
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
