/* 人工智能系统（System for AI）· 讲义 — 公共脚本：导航、双轨切换、目录、语法高亮代码块、图片放大灯箱、KaTeX 渲染 */
const CHAPTERS = [
  { href: "00-overview.html",      num: "00", title: "总纲：这门课在讲什么",                 tag: "必读" },
  { href: "0A-hardware-math.html", num: "0A", title: "前置补丁：数值格式、算力与步长",         tag: "前置" },
  { href: "01-mlsys-intro.html",   num: "01", title: "深度学习与机器学习系统全景",             tag: "绪论" },
  { href: "02-autodiff.html",      num: "02", title: "计算图与自动微分",                     tag: "核心" },
  { href: "03-hardware-accel.html",num: "03", title: "硬件加速、Roofline 与矩阵分块",         tag: "核心" },
  { href: "04-cuda.html",          num: "04", title: "GPU 架构与 CUDA 编程",                tag: "核心" },
  { href: "05-ascend.html",        num: "05", title: "昇腾 NPU 架构与 Ascend C 流水线",       tag: "核心" },
  { href: "06-compilation.html",   num: "06", title: "机器学习编译与算子生成",                 tag: "核心" },
  { href: "07-llm-arch.html",      num: "07", title: "大模型架构演进与 KV 缓存账本",           tag: "核心" },
  { href: "08-attention-opt.html", num: "08", title: "FlashAttention 与 PagedAttention",     tag: "核心" },
  { href: "09-collectives.html",   num: "09", title: "分布式互联与集合通信算法",               tag: "核心" },
  { href: "10-dp-zero-pp.html",    num: "10", title: "数据并行、ZeRO/FSDP 与流水线并行",      tag: "核心" },
  { href: "11-tp-cp-ep.html",      num: "11", title: "张量并行、序列/上下文并行与专家并行",     tag: "核心" },
  { href: "12-serving-1.html",     num: "12", title: "推理服务（一）：连续批处理、PD/AF 分离与前缀缓存", tag: "核心" },
  { href: "13-serving-2.html",     num: "13", title: "推理服务（二）：量化、投机解码、MTP/DSpark 与 CUDA Graph", tag: "新课件" },
  { href: "99-cheatsheet.html",    num: "99", title: "考前速查卡",                           tag: "最后" }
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

  /* ---------- 顶栏面包屑与双轨阅读模式切换器 ---------- */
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

  const applyMode = (mode) => {
    document.documentElement.setAttribute("data-mode", mode);
    const panels = document.querySelectorAll("details.extend, details.deep-dive");
    panels.forEach(d => {
      if (mode === "full") d.setAttribute("open", "");
      else d.removeAttribute("open");
    });
    document.querySelectorAll(".mode-switch button").forEach(btn => {
      btn.classList.toggle("active", btn.dataset.mode === mode);
    });
  };

  let savedMode = "core";
  try { savedMode = localStorage.getItem("aisys_reading_mode") || "core"; } catch (e) {}

  if (topbar && !topbar.querySelector(".mode-switch")) {
    const spacer = document.createElement("span");
    spacer.className = "spacer";
    const sw = document.createElement("div");
    sw.className = "mode-switch";
    sw.title = "切换基础主线（默认收起进阶拓展，顺畅入门）与含进阶拓展（展开所有前沿与高阶细节）";
    sw.innerHTML = `
      <button type="button" data-mode="core">基础主线</button>
      <button type="button" data-mode="full">含进阶拓展</button>
    `;
    sw.querySelectorAll("button").forEach(btn => {
      btn.addEventListener("click", () => {
        const m = btn.dataset.mode;
        try { localStorage.setItem("aisys_reading_mode", m); } catch (e) {}
        applyMode(m);
      });
    });
    topbar.appendChild(spacer);
    topbar.appendChild(sw);
  }
  applyMode(savedMode);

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

  /* ---------- 离线零依赖语法高亮与代码块编辑器装饰（支持 Python/PyTorch/Triton/TileLang/CUDA/Ascend C/C++） ---------- */
  const initCodeBlocks = () => {
    const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

    const KW_PY = new Set([
      "def","class","for","in","if","elif","else","return","with","import","from","as",
      "while","break","continue","pass","assert","yield","lambda","and","or","not","is",
      "True","False","None","try","except","finally","raise","global","nonlocal"
    ]);
    const KW_CPP = new Set([
      "for","if","else","while","do","switch","case","break","continue","return",
      "inline","const","constexpr","static","struct","class","public","private",
      "template","typename","using","namespace","new","delete","sizeof","true","false","nullptr"
    ]);
    const TYPES = new Set([
      "void","int","float","double","half","nv_bfloat16","size_t","uint32_t","int32_t","int64_t","bool","auto",
      "float4","dim3","cudaError_t","cudaStream_t","cudaEvent_t",
      "torch","nn","F","dist","tl","ct","T","I","R","TQue","TPipe","LocalTensor","GlobalTensor","QuePosition",
      "HardEvent","RegTensor","DTensor","Shard","Replicate","DeviceMesh","MixedPrecisionPolicy","Constant"
    ]);
    const BUILTINS = new Set([
      "blockIdx","blockDim","threadIdx","gridDim","warpSize","__syncthreads","__syncwarp",
      "cudaMalloc","cudaMemcpy","cudaFree","cudaGetLastError","cudaDeviceSynchronize",
      "cudaEventCreate","cudaEventRecord","cudaEventSynchronize","cudaEventElapsedTime",
      "cudaMemcpyHostToDevice","cudaMemcpyDeviceToHost","cudaSuccess",
      "AllocTensor","FreeTensor","EnQue","DeQue","DataCopy","SetFlag","WaitFlag","UpdateMask","GetTensorC",
      "program_id","arange","load","store","dot","bid","mma","alloc_shared","alloc_fragment","alloc_l1","alloc_l0c","alloc_ub",
      "Pipelined","Kernel","Parallel","dual_copy","fully_shard","no_grad","inference_mode","no_sync",
      "save_for_backward","backward","zero_grad","step","all_reduce","all_gather_into_tensor",
      "reduce_scatter_tensor","all_to_all_single","init_process_group","to_empty","to_local","detach","requires_grad_"
    ]);

    const detectLang = (codeEl, raw) => {
      const cls = (codeEl.className || "") + " " + (codeEl.parentElement.className || "");
      const m = cls.match(/lang(?:uage)?-([a-z0-9_+-]+)/i);
      if (m) return m[1].toLowerCase();
      if (/__global__|__shared__|cudaMalloc|blockIdx|<<<|__syncthreads/.test(raw)) return "cuda";
      if (/TQue<|LocalTensor|EnQue|DeQue|AllocTensor|__simd_vf__|DataCopy/.test(raw)) return "ascend";
      if (/tl\.program_id|tl\.load|triton/.test(raw)) return "triton";
      if (/T\.Kernel|T\.Pipelined|T\.alloc_/.test(raw)) return "tilelang";
      if (/ct\.bid|ct\.load|ct\.mma/.test(raw)) return "cutile";
      if (/\b(int|float|void)\s+[a-zA-Z_]\w*\s*\(|#include|\+\+/.test(raw)) return "cpp";
      return "python";
    };

    const LANG_LABELS = {
      python: "Python · PyTorch",
      py: "Python",
      triton: "Python · Triton DSL",
      tilelang: "Python · TileLang",
      cutile: "Python · cuTile",
      cuda: "CUDA C++",
      ascend: "Ascend C (NPU)",
      cpp: "C++",
      c: "C",
      bash: "Shell"
    };

    const highlightCode = (raw, lang) => {
      const isCppLike = (lang === "cuda" || lang === "cpp" || lang === "c" || lang === "ascend");
      const kwSet = isCppLike ? KW_CPP : KW_PY;

      // Single-pass master regex so tokens never re-parse each other's HTML spans
      const tokenRe = isCppLike
        ? /(\/\*[\s\S]*?\*\/|\/\/[^\n]*)|("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')|(^\s*#\s*[a-zA-Z_]\w*|\b__(?:global|device|host|shared|constant|restrict|aicore|simd_vf|simt_vf)__\b)|(<<<|>>>)|(0x[0-9a-fA-F]+|\b\d+(?:\.\d+)?(?:[eE][+-]?\d+)?f?\b)|(\b[a-zA-Z_]\w*\b)|(->|::)/gm
        : /(#[^\n]*)|("""[\s\S]*?"""|'''[\s\S]*?'''|f?"(?:\\.|[^"\\\n])*"|f?'(?:\\.|[^'\\\n])*')|(@[a-zA-Z_][\w.]*)|(0x[0-9a-fA-F]+|\b\d+(?:\.\d+)?(?:[eE][+-]?\d+)?\b)|(\b[a-zA-Z_]\w*\b)|(->)/gm;

      let out = "";
      let last = 0;
      let match;
      while ((match = tokenRe.exec(raw)) !== null) {
        if (match.index > last) out += esc(raw.slice(last, match.index));
        const tok = match[0];

        if (isCppLike) {
          const [, com, str, dec, chev, num, ident, op] = match;
          if (com) out += `<span class="tok-com">${esc(com)}</span>`;
          else if (str) out += `<span class="tok-str">${esc(str)}</span>`;
          else if (dec) out += `<span class="tok-dec">${esc(dec)}</span>`;
          else if (chev) out += `<span class="tok-num">${esc(chev)}</span>`;
          else if (num) out += `<span class="tok-num">${esc(num)}</span>`;
          else if (op) out += `<span class="tok-op">${esc(op)}</span>`;
          else if (ident) {
            const nextChar = raw.slice(tokenRe.lastIndex).match(/^\s*(\()/);
            if (kwSet.has(ident)) out += `<span class="tok-kw">${esc(ident)}</span>`;
            else if (BUILTINS.has(ident)) out += `<span class="tok-bi">${esc(ident)}</span>`;
            else if (TYPES.has(ident)) out += `<span class="tok-typ">${esc(ident)}</span>`;
            else if (nextChar) out += `<span class="tok-fn">${esc(ident)}</span>`;
            else out += esc(ident);
          }
        } else {
          const [, com, str, dec, num, ident, op] = match;
          if (com) out += `<span class="tok-com">${esc(com)}</span>`;
          else if (str) out += `<span class="tok-str">${esc(str)}</span>`;
          else if (dec) out += `<span class="tok-dec">${esc(dec)}</span>`;
          else if (num) out += `<span class="tok-num">${esc(num)}</span>`;
          else if (op) out += `<span class="tok-op">${esc(op)}</span>`;
          else if (ident) {
            const nextChar = raw.slice(tokenRe.lastIndex).match(/^\s*(\()/);
            if (kwSet.has(ident)) out += `<span class="tok-kw">${esc(ident)}</span>`;
            else if (BUILTINS.has(ident)) out += `<span class="tok-bi">${esc(ident)}</span>`;
            else if (TYPES.has(ident)) out += `<span class="tok-typ">${esc(ident)}</span>`;
            else if (nextChar) out += `<span class="tok-fn">${esc(ident)}</span>`;
            else out += esc(ident);
          }
        }
        last = tokenRe.lastIndex;
      }
      if (last < raw.length) out += esc(raw.slice(last));
      return out;
    };

    document.querySelectorAll(".content pre").forEach(pre => {
      if (pre.closest(".code-card")) return;
      let codeEl = pre.querySelector("code");
      if (!codeEl) {
        codeEl = document.createElement("code");
        codeEl.textContent = pre.textContent;
        pre.textContent = "";
        pre.appendChild(codeEl);
      }
      const raw = codeEl.textContent.replace(/^\n+/, "").replace(/\s+$/, "");
      const lang = detectLang(codeEl, raw);
      const label = pre.dataset.langLabel || LANG_LABELS[lang] || lang.toUpperCase();
      const title = pre.dataset.title || codeEl.dataset.title || "";

      codeEl.innerHTML = highlightCode(raw, lang);

      const lineCount = raw.split("\n").length;
      const gutterHtml = Array.from({ length: lineCount }, (_, i) => `<span>${i + 1}</span>`).join("");

      const card = document.createElement("div");
      card.className = "code-card";
      card.innerHTML = `
        <div class="code-head">
          <div class="code-head-left">
            <span class="code-dots"><i></i><i></i><i></i></span>
            <span class="code-lang">${esc(label)}</span>
            ${title ? `<span class="code-title">· ${esc(title)}</span>` : ""}
          </div>
          <button type="button" class="code-copy" title="复制代码">复制</button>
        </div>
        <div class="code-body">
          <div class="code-gutter" aria-hidden="true">${gutterHtml}</div>
        </div>
      `;
      pre.parentNode.insertBefore(card, pre);
      card.querySelector(".code-body").appendChild(pre);

      const copyBtn = card.querySelector(".code-copy");
      copyBtn.addEventListener("click", async () => {
        try {
          await navigator.clipboard.writeText(raw);
        } catch (e) {
          const ta = document.createElement("textarea");
          ta.value = raw;
          document.body.appendChild(ta);
          ta.select();
          document.execCommand("copy");
          ta.remove();
        }
        copyBtn.textContent = "✓ 已复制";
        copyBtn.classList.add("copied");
        setTimeout(() => {
          copyBtn.textContent = "复制";
          copyBtn.classList.remove("copied");
        }, 1600);
      });
    });
  };

  /* ---------- 图片点击放大全屏灯箱（滚轮缩放 + 拖拽平移 + 键盘左右翻图） ---------- */
  const initLightbox = () => {
    const imgs = [...document.querySelectorAll(".content figure img")];
    if (!imgs.length) return;

    imgs.forEach(img => {
      const fig = img.closest("figure");
      if (fig && !fig.querySelector(".zoom-hint")) {
        const hint = document.createElement("span");
        hint.className = "zoom-hint";
        hint.textContent = "点击放大";
        fig.appendChild(hint);
      }
    });

    const lb = document.createElement("div");
    lb.className = "img-lightbox";
    lb.setAttribute("role", "dialog");
    lb.setAttribute("aria-modal", "true");
    lb.innerHTML = `
      <div class="lb-topbar">
        <span class="lb-counter"></span>
        <div class="lb-controls">
          <button type="button" data-act="out" title="缩小 (−)">−</button>
          <span class="lb-zoom-label">100%</span>
          <button type="button" data-act="in" title="放大 (+)">+</button>
          <button type="button" data-act="reset" title="适应屏幕 (0)">重置</button>
          <a class="lb-raw" href="#" target="_blank" rel="noopener" title="在新标签页打开原始高清图">原图 ↗</a>
          <button type="button" data-act="close" title="关闭 (Esc)">关闭 ✕</button>
        </div>
      </div>
      <div class="lb-stage">
        <button type="button" class="lb-nav prev" title="上一张 (←)">‹</button>
        <img src="" alt="">
        <button type="button" class="lb-nav next" title="下一张 (→)">›</button>
      </div>
      <div class="lb-caption"></div>
    `;
    document.body.appendChild(lb);

    const stage = lb.querySelector(".lb-stage");
    const bigImg = lb.querySelector(".lb-stage img");
    const counter = lb.querySelector(".lb-counter");
    const zoomLabel = lb.querySelector(".lb-zoom-label");
    const rawLink = lb.querySelector(".lb-raw");
    const capBox = lb.querySelector(".lb-caption");
    const prevBtn = lb.querySelector(".lb-nav.prev");
    const nextBtn = lb.querySelector(".lb-nav.next");

    let curIdx = 0;
    let scale = 1;
    let tx = 0, ty = 0;
    let dragging = false, moved = false, startX = 0, startY = 0;

    const clampScale = (s) => Math.min(4.5, Math.max(0.6, s));

    const updateTransform = () => {
      if (scale <= 1.01) { tx = 0; ty = 0; }
      bigImg.style.transform = `translate(${tx}px, ${ty}px) scale(${scale})`;
      zoomLabel.textContent = `${Math.round(scale * 100)}%`;
      stage.classList.toggle("zoomed", scale > 1.02);
    };

    const showAt = (i) => {
      curIdx = (i + imgs.length) % imgs.length;
      const srcImg = imgs[curIdx];
      scale = 1; tx = 0; ty = 0;
      bigImg.src = srcImg.src;
      bigImg.alt = srcImg.alt || "";
      rawLink.href = srcImg.src;
      counter.textContent = `图 ${curIdx + 1} / ${imgs.length}（滚轮缩放 · 拖拽平移 · ←/→ 切换 · Esc 关闭）`;
      const fig = srcImg.closest("figure");
      const cap = fig ? fig.querySelector("figcaption") : null;
      capBox.innerHTML = cap ? cap.innerHTML : (srcImg.alt || "");
      prevBtn.style.display = imgs.length > 1 ? "" : "none";
      nextBtn.style.display = imgs.length > 1 ? "" : "none";
      updateTransform();
    };

    const openAt = (i) => {
      showAt(i);
      lb.classList.add("open");
      document.body.style.overflow = "hidden";
    };

    const closeLb = () => {
      lb.classList.remove("open");
      document.body.style.overflow = "";
    };

    imgs.forEach((img, i) => {
      img.addEventListener("click", (e) => {
        e.preventDefault();
        openAt(i);
      });
    });

    lb.querySelector(".lb-controls").addEventListener("click", (e) => {
      const btn = e.target.closest("button[data-act]");
      if (!btn) return;
      const act = btn.dataset.act;
      if (act === "in") { scale = clampScale(scale * 1.3); updateTransform(); }
      else if (act === "out") { scale = clampScale(scale / 1.3); updateTransform(); }
      else if (act === "reset") { scale = 1; tx = 0; ty = 0; updateTransform(); }
      else if (act === "close") closeLb();
    });

    prevBtn.addEventListener("click", (e) => { e.stopPropagation(); showAt(curIdx - 1); });
    nextBtn.addEventListener("click", (e) => { e.stopPropagation(); showAt(curIdx + 1); });

    stage.addEventListener("wheel", (e) => {
      e.preventDefault();
      const factor = e.deltaY < 0 ? 1.14 : (1 / 1.14);
      scale = clampScale(scale * factor);
      updateTransform();
    }, { passive: false });

    bigImg.addEventListener("mousedown", (e) => {
      e.preventDefault();
      dragging = true;
      moved = false;
      startX = e.clientX - tx;
      startY = e.clientY - ty;
      if (scale > 1.02) stage.classList.add("dragging");
    });

    window.addEventListener("mousemove", (e) => {
      if (!dragging) return;
      const nx = e.clientX - startX;
      const ny = e.clientY - startY;
      if (Math.hypot(nx - tx, ny - ty) > 4) moved = true;
      if (scale > 1.02) {
        tx = nx;
        ty = ny;
        updateTransform();
      }
    });

    window.addEventListener("mouseup", () => {
      if (!dragging) return;
      dragging = false;
      stage.classList.remove("dragging");
    });

    bigImg.addEventListener("click", (e) => {
      e.stopPropagation();
      if (moved) return;
      scale = scale > 1.05 ? 1 : 2.0;
      tx = 0; ty = 0;
      updateTransform();
    });

    stage.addEventListener("click", (e) => {
      if (e.target === stage) closeLb();
    });

    window.addEventListener("keydown", (e) => {
      if (!lb.classList.contains("open")) return;
      if (e.key === "Escape") closeLb();
      else if (e.key === "ArrowLeft" && imgs.length > 1) showAt(curIdx - 1);
      else if (e.key === "ArrowRight" && imgs.length > 1) showAt(curIdx + 1);
      else if (e.key === "+" || e.key === "=") { scale = clampScale(scale * 1.25); updateTransform(); }
      else if (e.key === "-") { scale = clampScale(scale / 1.25); updateTransform(); }
      else if (e.key === "0") { scale = 1; tx = 0; ty = 0; updateTransform(); }
    });
  };

  /* ---------- 公式渲染与初始化 ---------- */
  const start = () => {
    initCodeBlocks();
    initLightbox();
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
