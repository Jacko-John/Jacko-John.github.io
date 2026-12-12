/* 信息科学经典理论 · 讲义 — 公共脚本：导航、目录、KaTeX 渲染 */
const CHAPTERS = [
  { href: "00-overview.html",     num: "00", title: "总纲：这门课在讲什么",       tag: "必读" },
  { href: "0A-math.html",         num: "0A", title: "数学补丁：五件工具",           tag: "前置" },
  { href: "01-what-is-info.html", num: "01", title: "信息是什么",                 tag: "绪论" },
  { href: "02-entropy.html",      num: "02", title: "熵、条件熵、互信息",         tag: "核心" },
  { href: "03-inequalities.html", num: "03", title: "散度与不等式工具箱",         tag: "核心" },
  { href: "04-channel.html",      num: "04", title: "信道容量与编码定理",         tag: "核心" },
  { href: "05-compression.html",  num: "05", title: "无损压缩：Kraft 与 Huffman", tag: "核心" },
  { href: "06-rate-distortion.html", num: "06", title: "率失真与信息瓶颈",        tag: "拓展" },
  { href: "07-mdl.html",          num: "07", title: "最小描述长度",               tag: "拓展" },
  { href: "08-fisher.html",       num: "08", title: "Fisher 信息",                tag: "拓展" },
  { href: "09-dsp.html",          num: "09", title: "数字信号处理",               tag: "拓展" },
  { href: "99-cheatsheet.html",   num: "99", title: "考前速查卡",                 tag: "最后" }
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
  if (crumb && cur) {
    if (cur.num === "0A") crumb.textContent = `前置 · ${cur.title}`;
    else if (cur.num === "99") crumb.textContent = cur.title;
    else crumb.textContent = `第 ${cur.num} 讲 · ${cur.title}`;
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
        "\\R": "\\mathbb{R}",
        "\\E": "\\mathbb{E}",
        "\\H": "\\mathcal{H}"
      }
    });
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
