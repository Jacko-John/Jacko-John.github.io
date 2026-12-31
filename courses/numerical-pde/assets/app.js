/* 偏微分方程的数值解 · 章节数据供离线阅读器与工作区构建共用 */
const CHAPTERS = [
  { href: "00-overview.html",            num: "00", title: "总纲：课程脉络与阅读顺序",          tag: "必读" },
  { href: "0A-math.html",                num: "0A", title: "前置补丁：微积分、变分与随机工具",   tag: "前置" },
  { href: "01-ode-numerics.html",        num: "01", title: "常微分方程初值问题数值解",          tag: "Lect.04a" },
  { href: "02-resnet-neural-ode.html",   num: "02", title: "残差网络、神经微分方程与最优控制",  tag: "Lect.04b–c" },
  { href: "03-damped-oscillator.html",   num: "03", title: "阻尼简谐振动与三态解析解",          tag: "Lect.08" },
  { href: "04-hyperbolic-lelm.html",     num: "04", title: "双曲守恒律与升维嵌入学习",          tag: "Lect.01a–b" },
  { href: "05-elliptic-greens.html",     num: "05", title: "椭圆型方程、奇性编码格林函数与混合迭代", tag: "Lect.02a–b" },
  { href: "06-brachistochrone.html",     num: "06", title: "变分法与最速降线",                 tag: "Lect.03" },
  { href: "07-sgd-modified-eq.html",     num: "07", title: "随机梯度下降及其修正方程",          tag: "Lect.05" },
  { href: "08-diffusion-reverse-sde.html", num: "08", title: "反向随机微分方程与扩散模型",      tag: "Lect.06" },
  { href: "09-uq-robust-control.html",   num: "09", title: "不确定性量化与鲁棒路径控制",        tag: "Lect.07" },
  { href: "98-exam-rescue.html",         num: "98", title: "零基础速通总览与 5 分钟数学补丁",   tag: "零基础入口" },
  { href: "98a-ode-step.html",           num: "98A", title: "ODE 单步法、截断误差与 RK2 推导",  tag: "第 1 天上" },
  { href: "98b-ode-stability.html",      num: "98B", title: "稳定性、刚性与多步法判收敛",        tag: "第 1 天下" },
  { href: "98c-oscillator-shock.html",   num: "98C", title: "阻尼振动三态与堵车激波 LELM",       tag: "第 2 天" },
  { href: "98d-neural-ode-elliptic.html", num: "98D", title: "伴随方程与受力绳子、格林函数",      tag: "第 3 天" },
  { href: "98e-extension-defence.html",  num: "98E", title: "最速降线、拓展保底与默写清单",      tag: "第 4 天" },
  { href: "99-cheatsheet.html",          num: "99", title: "速查卡：核心公式与算法总表",        tag: "速查" }
];

const GROUPS = {
  "01": "主线四次课（Lect.04 → 08 → 01 → 02）",
  "06": "专题拓展（Lect.03 / 05 / 06 / 07）",
  "98": "考前零基础速通与速查"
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
        "\\jump": "\\llbracket #1 \\rrbracket",
        "\\argmin": "\\operatorname*{arg\\,min}",
        "\\argmax": "\\operatorname*{arg\\,max}",
        "\\arginf": "\\operatorname*{arg\\,inf}"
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
