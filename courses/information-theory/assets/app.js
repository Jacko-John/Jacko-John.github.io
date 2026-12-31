/* 信息科学经典理论 · 章节数据供离线阅读器与工作区构建共用 */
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

const GROUPS = {};

(function () {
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

// The index loads the illustration and reader scripts in its markup.
if (!document.body.classList.contains("course-home")) {
  for (const name of ["site", "reader"]) {
    const script = document.createElement("script");
    script.src = "../_assets/" + name + ".js";
    script.async = false;
    document.head.appendChild(script);
  }
}
