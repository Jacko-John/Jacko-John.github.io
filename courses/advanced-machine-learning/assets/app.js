/* 高级机器学习 · 章节数据供离线阅读器与工作区构建共用 */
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

const GROUPS = {
  "01": "第一部分 · 基础与统计因果",
  "03": "第二部分 · 序列、生成与传输",
  "07": "第三部分 · 智能体与量子前沿",
  "99": "考前收束"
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

// The index loads the illustration and reader scripts in its markup.
if (!document.body.classList.contains("course-home")) {
  for (const name of ["site", "reader"]) {
    const script = document.createElement("script");
    script.src = "../_assets/" + name + ".js";
    script.async = false;
    document.head.appendChild(script);
  }
}
