/* 凸优化 · 章节数据供离线阅读器与工作区构建共用 */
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

const GROUPS = {
  "01": "第一部分 · 优化的难与易",
  "04": "第二部分 · KKT 与梯度递降",
  "07": "第三部分 · Warmup 与 Muon",
  "99": "附录与速查"
};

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

// The index loads the illustration and reader scripts in its markup.
if (!document.body.classList.contains("course-home")) {
  for (const name of ["site", "reader"]) {
    const script = document.createElement("script");
    script.src = "../_assets/" + name + ".js";
    script.async = false;
    document.head.appendChild(script);
  }
}
