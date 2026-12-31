/* 数值计算 · 章节数据供离线阅读器与工作区构建共用 */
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
        "\\R": "\\mathbb{R}"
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
