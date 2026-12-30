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
  { href: "13-serving-2.html",     num: "13", title: "推理服务（二）：量化、投机解码、MTP/DSpark 与 CUDA Graph", tag: "核心" },
  { href: "14-post-training.html", num: "14", title: "大模型强化学习后训练系统（RL Post-Training）", tag: "新课件" },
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

  /* ---------- 全局防遗忘「符号速查」悬浮固定卡 + 上下文安全原地悬停提示 ---------- */
  const SHAPE_TIPS = {
    "[S, B, H]": {
      title: "[S, B, H] · 激活张量形状（Megatron / SP 排布）",
      desc: "S = 序列长度（词数）× B = 批大小（句子条数）× H = 隐藏维（每词特征宽度）。SP 把 S 放第 0 维方便按词连续切片。"
    },
    "[S/p, B, H]": {
      title: "[S/p, B, H] · SP 单卡激活分片",
      desc: "沿词维 S 切给 p 张卡后，每张卡仅保留 S/p 个词，但保留完整批大小 B 与完整隐藏维 H。"
    },
    "[B, S, H]": {
      title: "[B, S, H] · 激活张量形状（PyTorch 默认排布）",
      desc: "B = 批大小（句子条数）× S = 序列长度（每句词数）× H = 隐藏维（每词特征宽度，满足 H = h_q × d）。"
    },
    "[S, H]": {
      title: "[S, H] · 单句激活矩阵（B = 1）",
      desc: "S 行（每行 1 个词 Token）× H 列（每个词的完整特征向量宽度）。"
    },
    "[S/p, H]": {
      title: "[S/p, H] · SP 单卡切片（B = 1）",
      desc: "每张卡只存归自己管的 S/p 行词，每词保留完整 H 维特征，本地零通信算 Norm / 残差。"
    },
    "[B, h, S, d]": {
      title: "[B, h, S, d] · 多头注意力四维张量",
      desc: "B（批大小）× h（注意力头数）× S（序列词数）× d（单头维度，满足 h × d = H）。"
    },
    "All-Reduce": {
      title: "All-Reduce · 全员归约求和",
      desc: "把各卡数据按元素求和（= Reduce-Scatter + All-Gather），所有卡拿到完整总和；Ring 单卡发送 2(p−1)/p · M。"
    },
    "All-Gather": {
      title: "All-Gather · 全员收集拼齐",
      desc: "每张卡把本地分片广播给所有卡，拼回完整张量；Ring 单卡发送 (p−1)/p · M（SP 前向入口 g）。"
    },
    "Reduce-Scatter": {
      title: "Reduce-Scatter · 求和并按片归位",
      desc: "先对各卡部分和相加，再切分只把本卡负责的 1/p 交给本卡；Ring 单卡发送 (p−1)/p · M（SP 前向出口 ḡ）。"
    },
    "All-to-All": {
      title: "All-to-All · 全对全重排路由",
      desc: "每张卡向其余每张卡各发专属分块，用于 Ulysses 按头转置与 MoE 专家 Token 分发/回收。"
    },
    "cu_seqlens": {
      title: "cu_seqlens · 打包序列前缀偏移",
      desc: "记录拼接一维数组里每篇文档的起止位置（如 [0, 3, 5, 9]），内核据此零拷贝隔离跨文档注意力。"
    },
    "TTFT": {
      title: "TTFT · 首词延迟（Time To First Token）",
      desc: "发送请求到吐出第 1 个字的等待时间，主要由 Prefill 阶段决定。"
    },
    "TPOT": {
      title: "TPOT · 每词生成时间（Time Per Output Token）",
      desc: "Decode 阶段平均生成 1 个新词的耗时，主要卡在显存带宽搬运权重与 KV Cache。"
    },
    "ITL": {
      title: "ITL · 词间延迟（Inter-Token Latency）",
      desc: "相邻两个输出词之间的实际等待间隔，决定流式输出是否卡顿。"
    }
  };

  const COMMON_SYMBOL_GROUPS = [
    {
      group: "大模型张量形状与维度",
      items: [
        { k: "[B, S, H]", mono: true, name: "三维激活张量（PyTorch）", desc: "批大小 B × 词数 S × 隐藏维 H；Megatron/SP 常写作 [S, B, H]" },
        { k: "<i>B</i>", name: "批大小（Batch size）", desc: "一次同时并行处理的句子/请求条数（如 B = 1, 32）" },
        { k: "<i>S</i>", name: "序列长度（Seq len）", desc: "单条样本里的 Token 词元数（如 2048、128k、1M）" },
        { k: "<i>H</i>", name: "隐藏维（Hidden size）", desc: "每个词的特征向量宽度（如 4096、8192），满足 H = h_q × d" },
        { k: "<i>d</i>", name: "单头维度（Head dim）", desc: "单个注意力头的特征宽度（常见 64 或 128）" },
        { k: "<i>h<sub>q</sub>, h<sub>kv</sub></i>", name: "Q / KV 注意力头数", desc: "GQA 中多个 Q 头共享 1 个 KV 头（h_kv ≪ h_q）" },
        { k: "<i>K</i>", name: "全部 KV 总宽度", desc: "K = h_kv × d（单层单词的 K 或 V 向量总维数）" },
        { k: "<i>I</i>", name: "MLP / SwiGLU 中间宽", desc: "前馈网络升维后的中间隐藏宽度（常约 3.5×H）" },
        { k: "<i>L</i>", name: "Transformer 总层数", desc: "堆叠的解码器层数（如 32 / 64 / 80 层）" },
        { k: "<i>b</i>", name: "每元素字节数", desc: "FP32 取 4 B，BF16/FP16 取 2 B，FP8/INT8 取 1 B" }
      ]
    },
    {
      group: "分布式并行与集合通信",
      items: [
        { k: "<i>p / k</i>", name: "并行度 / GPU 卡数", desc: "通信组内的显卡数量（如 TP=8、DP=64、PP=4）" },
        { k: "<i>M</i>", name: "张量字节或参数量", desc: "10 讲指模型参数量（16M 字节）；11 讲指单份激活字节（16 MiB）" },
        { k: "<i>q</i>", name: "Ring 通信系数", desc: "q = (k−1)/k；All-Reduce 发 2qM，AG/RS 各发 qM" },
        { k: "<i>f</i> / <i class='ov'>f</i>", name: "经典 TP 共轭算子", desc: "f 前向直通/反向 AR；f̄ 前向 AR/反向直通" },
        { k: "<i>g</i> / <i class='ov'>g</i>", name: "SP 序列并行共轭算子", desc: "g 前向 AG/反向 RS；ḡ 前向 RS/反向 AG" },
        { k: "<i>m</i>", name: "微批次数（Microbatch）", desc: "流水线并行把一个大 Batch 拆成的 m 个小块，决定气泡比" }
      ]
    },
    {
      group: "硬件性能与推理服务",
      items: [
        { k: "<i>AI</i>", name: "算术强度（FLOP/Byte）", desc: "计算量 ÷ 访存字节；低于芯片拐点卡带宽，高于拐点卡算力" },
        { k: "<i>BW, α</i>", name: "带宽与启动延迟", desc: "通信耗时 ≈ α + N/BW；小消息看 α，大消息看带宽 BW" },
        { k: "LSE", mono: true, name: "Log-Sum-Exp 对数分母", desc: "log Σ exp(s_i)，安全防溢出并支持分块注意力精确归并" },
        { k: "TTFT", mono: true, name: "首词延迟", desc: "发出请求到吐出第 1 个字的时间（Prefill 决定）" },
        { k: "TPOT", mono: true, name: "每词生成耗时", desc: "Decode 阶段平均每吐 1 个字的时间（受显存带宽限制）" }
      ]
    }
  ];

  const CHAPTER_SYMBOLS = {
    "0A-hardware-math.html": [
      { k: "<i>B</i>", name: "批大小 / 分块大小", desc: "张量形状中指句子条数；五节向上取整中指每块元素数" },
      { k: "<i>S</i>", name: "序列长度（词数）", desc: "每条句子里的 Token 个数（如 2048、128k）", tex: ["S"] },
      { k: "<i>H</i>", name: "隐藏维（模型宽度）", desc: "每个词的向量长度，满足 H = h_q × d", tex: ["H"] },
      { k: "<i>b</i>", name: "单元素字节数", desc: "FP32=4 B、BF16/FP16=2 B、FP8=1 B", tex: ["b"] },
      { k: "<i>M, K, N</i>", name: "矩阵乘三维度", desc: "[M, K] × [K, N] → [M, N]，计算量 2MNK FLOPs" },
      { k: "<i>I<sub>max</sub></i>", name: "算术强度上限", desc: "总 FLOPs ÷ 理想最小访存字节（FLOP/Byte）", tex: ["I_{\\max}"] },
      { k: "LSE", mono: true, name: "Log-Sum-Exp", desc: "m + log Σ exp(s_i − m)，防溢出且支持分块归并", tex: ["\\mathrm{LSE}(s)"] }
    ],
    "01-mlsys-intro.html": [
      { k: "<i>N</i>", name: "模型参数量 / 数据规模", desc: "算力与显存随规模按幂律增长" },
      { k: "<i>Q, K, V</i>", name: "注意力查询 / 键 / 值", desc: "自注意力三矩阵，Decode 时需缓存历史 K, V" },
      { k: "<i>η</i>", name: "并行扩展效率", desc: "实际加速比 ÷ 卡数倍数，理想为 100%" }
    ],
    "02-autodiff.html": [
      { k: "<i>v<sub>i</sub></i>", name: "计算图中间节点", desc: "前向按拓扑序求值并按需保存给反向", tex: ["v_i"] },
      { k: "<i>P, S</i>", name: "注意力概率与得分矩阵", desc: "S = QKᵀ/√d，P = softmax(S)" },
      { k: "<i>dQ, dK, dV</i>", name: "反向伴随梯度", desc: "Loss 对 Q, K, V 的偏导（VJP 链式回传）", tex: ["dQ", "dK", "dV", "dS", "dP"] },
      { k: "<i>C<sub>f</sub></i>", name: "单次前向计算代价", desc: "反向 AD 求标量 Loss 全部梯度仅需 O(C_f)" }
    ],
    "03-hardware-accel.html": [
      { k: "<i>F, Q</i>", name: "计算量与访存字节", desc: "算术强度 I = F / Q（FLOP/Byte）" },
      { k: "<i>P</i>", name: "硬件峰值算力", desc: "芯片理论最高 FLOP/s（屋顶线水平天花板）" },
      { k: "<i>n</i>", name: "方阵边长", desc: "n×n 矩阵乘总计算量 2n³ FLOPs" },
      { k: "<i>t<sub>k</sub></i>", name: "分块尺寸（Tile）", desc: "切入高速片上缓存的小块边长，提高数据复用率", tex: ["t_k"] }
    ],
    "04-cuda.html": [
      { k: "<i>B</i>", name: "线程块大小 / 分块边长", desc: "单个 Thread Block 内的线程数或 Shared Memory 瓷砖边长" },
      { k: "<i>T</i>", name: "Tile 分块边长", desc: "分块 GEMM 中每个 Block 搬进共享内存的 T×T 小块" },
      { k: "Warp", mono: true, name: "32 线程锁步执行单元", desc: "GPU 最小调度单位，同 Warp 分支发散会串行化" },
      { k: "Bank", mono: true, name: "共享内存 32 通道", desc: "同 Warp 访同 Bank 不同地址会触发串行 Bank 冲突" }
    ],
    "05-ascend.html": [
      { k: "Cube / Vec", mono: true, name: "矩阵核 / 向量核", desc: "昇腾达芬奇架构把矩阵乘与逐元素向量算子物理分离" },
      { k: "L1 / L0 / UB", mono: true, name: "片上显式多级缓存", desc: "Cube 走 L1→L0A/B→L0C，Vector 走 Unified Buffer（UB）" },
      { k: "<i>t<sub>1</sub>, t<sub>2</sub>, t<sub>3</sub></i>", name: "三级流水线阶段耗时", desc: "搬入 / 计算 / 搬出，双缓冲后吞吐由 max(t1,t2,t3) 决定", tex: ["t_1", "t_2", "t_3"] }
    ],
    "06-compilation.html": [
      { k: "<i>M, N</i>", name: "前端框架数 × 后端硬件数", desc: "引入统一中间表示 IR 后适配成本从 M×N 降到 M+N" },
      { k: "IR", mono: true, name: "中间表示", desc: "图级 IR 做算子融合/内存复用，循环级 IR 做分块/张量化" },
      { k: "<i>k</i>", name: "融合算子数 / 归约轴", desc: "算子融合把 k 次显存读写压成 1 次" }
    ],
    "07-llm-arch.html": [
      { k: "<i>S</i>", name: "序列长度（词数）", desc: "上下文总 Token 数（如 1M 上下文）", tex: ["S"] },
      { k: "<i>L</i>", name: "Transformer 总层数", desc: "标准 KV Cache 随层数 L 线性膨胀", tex: ["L"] },
      { k: "<i>h<sub>q</sub>, h<sub>kv</sub></i>", name: "Q / KV 头数", desc: "GQA 用少量 KV 头服务多组 Q 头，直接压低 KV 显存", tex: ["h_q", "h_{kv}"] },
      { k: "<i>d</i>", name: "单头维度", desc: "每个注意力头的向量宽度（常见 128）" },
      { k: "<i>b</i>", name: "单元素字节数", desc: "BF16 为 2 B，FP8 量化后为 1 B", tex: ["b"] },
      { k: "<i>S<sub>t</sub></i>", name: "线性注意力定长记忆矩阵", desc: "d×d 固定大小递归状态，跨文档边界必须清零", tex: ["S_t"] },
      { k: "<i>c<sub>s</sub><sup>KV</sup></i>", name: "MLA 压缩潜向量", desc: "DeepSeek 把 K, V 联合压成极窄低秩向量缓存", tex: ["c_s^{KV}", "c_t^{KV}"] }
    ],
    "08-attention-opt.html": [
      { k: "<i>N</i>", name: "序列长度（词数）", desc: "标准注意力得分矩阵为 N×N，显存 O(N²)", tex: ["N"] },
      { k: "<i>d</i>", name: "单头维度", desc: "每个词在单头里的向量宽度（如 128）" },
      { k: "<i>S, P</i>", name: "得分矩阵与概率矩阵", desc: "S = QKᵀ/√d，P = softmax(S)；FlashAttention 不把它们落回 HBM" },
      { k: "<i>B<sub>r</sub>, B<sub>c</sub></i>", name: "FlashAttention 分块大小", desc: "外循环 Q 分块行数 B_r、内循环 KV 分块列数 B_c", tex: ["B_r", "B_c"] },
      { k: "<i>B</i>", name: "PagedAttention 内存页块长", desc: "每个物理 KV Block 固定存 B 个词（如 16），消除显存碎片" }
    ],
    "09-collectives.html": [
      { k: "<i>k</i>", name: "参与通信的 GPU 卡数", desc: "Ring 算法步数 k−1，Tree 算法步数 log₂k", tex: ["k"] },
      { k: "<i>N</i>", name: "单张完整张量字节数", desc: "Ring All-Reduce 单卡发送 2(k−1)/k · N", tex: ["N"] },
      { k: "<i>B</i>", name: "单卡链路带宽", desc: "如机内 NVLink 400–900 GB/s、跨机 RDMA 40 GB/s", tex: ["B"] },
      { k: "<i>α</i>", name: "每次通信启动延迟", desc: "小消息性能瓶颈；Tree 延迟 O(α log k) 远优于 Ring O(αk)", tex: ["\\alpha"] },
      { k: "<i>S</i>", name: "并行流 / 切块数", desc: "把消息切成 S 块做流水线发送以隐藏延迟" }
    ],
    "10-dp-zero-pp.html": [
      { k: "<i>M</i>", name: "模型参数量（个）", desc: "混合精度每参数常驻 16 B：BF16 权 2M + 梯度 2M + Adam 12M" },
      { k: "<i>P, G</i>", name: "参数与梯度字节（2M）", desc: "BF16 权重 P=2M，梯度 G=2M；ZeRO-1/2 发 4qM，ZeRO-3 发 6qM", tex: ["P", "G"] },
      { k: "<i>k</i>", name: "DP / ZeRO 切分卡数", desc: "ZeRO-3 把单卡常驻模型状态压缩到 16M / k", tex: ["k"] },
      { k: "<i>q</i>", name: "Ring 半程通信系数", desc: "q = (k−1)/k，故一次 All-Reduce 对应 2q", tex: ["q"] },
      { k: "<i>p</i>", name: "流水线阶段数（PP 度）", desc: "模型按层横切给 p 张卡，GPipe/1F1B 气泡比 (p−1)/(m+p−1)", tex: ["p"] },
      { k: "<i>m</i>", name: "微批次数（Microbatch）", desc: "把大 Batch 拆成 m 个微批填满流水线、压低气泡", tex: ["m"] },
      { k: "<i>t<sub>f</sub></i>", name: "单微批前向耗时", desc: "通常假设反向耗时 t_b ≈ 2 t_f", tex: ["t_f"] }
    ],
    "11-tp-cp-ep.html": [
      { k: "<i>S</i>", name: "序列长度（词数）", desc: "单条样本的 Token 数（如 2048、128k）；SP/CP 沿此维切分", tex: ["S"] },
      { k: "<i>B</i>", name: "批大小（句子条数）", desc: "[S, B, H] 中的句子数（128k 长文常压到 B=1）；二节中特指 MLP 权重矩阵 B" },
      { k: "<i>H</i>", name: "隐藏维（模型宽度）", desc: "每词特征向量长度（如 4096、8192）；TP 沿此维切权重", tex: ["H"] },
      { k: "<i>p</i>", name: "并行度 / GPU 卡数", desc: "TP / SP / CP 通信组里的显卡数量（如 p=4, 8）", tex: ["p"] },
      { k: "<i>M</i>", name: "单份完整激活字节", desc: "如 S=2048, H=4096, BF16 ⇒ M = 16 MiB；每卡分片 M/p" },
      { k: "<i>h<sub>q</sub>, h<sub>kv</sub></i>", name: "Q / KV 注意力头数", desc: "GQA 硬门槛：p 必须整除 h_kv，否则被迫跨卡复制 KV", tex: ["h_q", "h_{kv}"] },
      { k: "<i>K, I</i>", name: "KV 总宽 / SwiGLU 中间宽", desc: "K = h_kv·d，I 为门控 MLP 宽；单层最小保存激活宽度 4H+2K+2I", tex: ["K", "I"] },
      { k: "<i>f</i> / <i class='ov'>f</i>", name: "经典 TP 共轭算子", desc: "f 前向直通/反向 AR，f̄ 前向 AR/反向直通（注：五节 EP 公式中 f 另指外卡路由比例）", tex: ["\\bar f"] },
      { k: "<i>g</i> / <i class='ov'>g</i>", name: "SP 序列并行共轭算子", desc: "g 前向 AG/反向 RS；ḡ 前向 RS/反向 AG", tex: ["g", "\\bar g"] },
      { k: "<i>E, k</i>", name: "MoE 专家总数 / Top-k", desc: "每词只激活全部 E 个专家里的前 k 个，经 All-to-All 路由" }
    ],
    "12-serving-1.html": [
      { k: "TTFT", mono: true, name: "首词延迟", desc: "Prefill 阶段处理整段输入提示词的等待耗时" },
      { k: "TPOT", mono: true, name: "每词生成耗时", desc: "Decode 阶段平均每吐 1 个新词的耗时（带宽受限）" },
      { k: "<i>B, S</i>", name: "并发批大小 / 序列长", desc: "Continuous Batching 按步动态插入/释放请求，提高 B 吃满算力" },
      { k: "<i>M</i>", name: "最大并发请求 / 批次上限", desc: "受 KV Cache 显存容量与延迟 SLO 双重约束" },
      { k: "PD / AF", mono: true, name: "Prefill-Decode / Attn-FFN 分离", desc: "把算力密集与带宽密集阶段拆到不同卡群，互不拖累延迟" }
    ],
    "13-serving-2.html": [
      { k: "<i>s</i>", name: "量化缩放因子（Scale）", desc: "高精浮点数 ÷ s 取整映射到 INT8/FP8/FP4，按通道或分组计算", tex: ["s"] },
      { k: "<i>k</i>", name: "投机解码草稿步数", desc: "小草稿模型一次连猜 k 个词，大模型并行 1 步验完", tex: ["k"] },
      { k: "<i>α</i>", name: "单步词接受率", desc: "每步被大模型接受的概率；决定期望每轮接受词数与加速比", tex: ["\\alpha"] },
      { k: "MTP", mono: true, name: "多词预测头", desc: "大模型自带额外预测头，无需独立小模型即可自产草稿" },
      { k: "CUDA Graph", mono: true, name: "静态内核录制回放", desc: "把整条 Decode 内核链录成一张图一次提交，消除 CPU 发射开销" }
    ],
    "14-post-training.html": [
      { k: "<i>A<sub>i</sub></i>", name: "组内标准化优势", desc: "GRPO 按同组均值 μ 与标准差 σ 计算 (r_i − μ)/σ；零方差组优势为 0", tex: ["A_i", "A_t"] },
      { k: "<i>μ, π<sub>old</sub>, π<sub>θ</sub></i>", name: "行为 / 锚点 / 当前策略", desc: "μ 为实际采样器概率，π_old 控制 PPO 步幅，π_θ 提供梯度", tex: ["\\mu", "\\pi_{\\text{old}}", "\\pi_\\theta"] },
      { k: "<i>w, r</i>", name: "采样纠偏权重与 PPO 比率", desc: "解耦双比率：w = π_old / μ（可截断控方差），r = π_θ / π_old", tex: ["w", "r", "r_t"] },
      { k: "<i>Δ<sub>oldest</sub></i>", name: "最老动作版本滞后", desc: "当前训练器版本减去轨迹中最老动作的采样版本；消费出队时复检过期", tex: ["\\Delta_{\\text{oldest}}"] },
      { k: "<i>N = λW</i>", name: "Little 定律沙盒并发", desc: "在途沙盒数 N = 吞吐率 λ × 平均持有时长 W；沙盒上限直接锁死吞吐", tex: ["\\lambda", "W"] },
      { k: "TITO", mono: true, name: "Token-In Token-Out", desc: "Miles 全程透传原始采样 Token ID 与 logprob，杜绝文本重编码错位" },
      { k: "R3", mono: true, name: "Rollout Routing Replay", desc: "保存采样时每层 MoE 命中的专家 ID 并在训练端回放，消除路由翻转" }
    ],
    "99-cheatsheet.html": [
      { k: "<i>B, S, H</i>", name: "批大小 / 词数 / 隐藏维", desc: "三维激活形状 [B, S, H] 或 [S, B, H]，贯穿全课显存与通信账本" },
      { k: "<i>K, I, L</i>", name: "KV 总宽 / MLP 宽 / 层数", desc: "单层最小保存激活宽 4H + 2K + 2I，总显存乘层数 L" },
      { k: "<i>p, k, m</i>", name: "TP/PP 度 / DP 卡数 / 微批", desc: "并行切分与流水线气泡公式核心参数" },
      { k: "<i>M, b</i>", name: "参数或张量规模 / 字节数", desc: "BF16 b=2；Adam 混合精度每参数 16 B" }
    ]
  };

  const BSH_CHAPTERS = new Set([
    "0A-hardware-math.html", "07-llm-arch.html", "08-attention-opt.html",
    "10-dp-zero-pp.html", "11-tp-cp-ep.html", "12-serving-1.html",
    "13-serving-2.html", "99-cheatsheet.html"
  ]);

  const initSymbolHelper = () => {
    const curItems = CHAPTER_SYMBOLS[file] || [];
    const hasLocal = curItems.length > 0;

    /* 1. 顶栏加入「符号速查」切换按钮 */
    if (topbar && !topbar.querySelector(".sym-toggle")) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "sym-toggle";
      btn.setAttribute("aria-expanded", "false");
      btn.title = "展开或固定本讲与全课符号速查卡（快捷键 ?）";
      btn.innerHTML = `<span class="sym-ic">x</span><span>符号速查</span><span class="sym-kbd">?</span>`;
      const modeSw = topbar.querySelector(".mode-switch");
      if (modeSw) topbar.insertBefore(btn, modeSw);
      else topbar.appendChild(btn);
    }

    /* 2. 构建可固定/可搜索悬浮符号速查面板 */
    const panel = document.createElement("aside");
    panel.className = "sym-panel";
    panel.id = "sym-panel";
    panel.setAttribute("aria-label", "符号速查");

    const showBshBanner = BSH_CHAPTERS.has(file) || !hasLocal;
    const bshHref = file === "0A-hardware-math.html" ? "#bsh" : "0A-hardware-math.html#bsh";
    panel.innerHTML = `
      <div class="sym-head">
        <span class="sym-head-title">符号速查 · 边读边看</span>
        <button type="button" class="sym-close" title="收起 (Esc)">✕</button>
      </div>
      <div class="sym-bar">
        <div class="sym-tabs">
          ${hasLocal ? `<button type="button" data-tab="local" class="active">本讲</button>` : ""}
          <button type="button" data-tab="all" class="${hasLocal ? "" : "active"}">全课通用</button>
        </div>
        <input type="search" class="sym-search" placeholder="搜符号或中文…" aria-label="过滤符号">
      </div>
      ${showBshBanner ? `
      <div class="sym-bsh-banner">
        <span><code>[S, B, H]</code> = 词数 × 批大小 × 隐藏维</span>
        <a href="${bshHref}">立体图 ↗</a>
      </div>` : ""}
      <div class="sym-body"></div>
      <div class="sym-foot">
        <span>悬停正文点状下划线可原地查看</span>
        <span>快捷键 ? / Esc</span>
      </div>
    `;
    document.body.appendChild(panel);

    const bodyEl = panel.querySelector(".sym-body");
    const searchEl = panel.querySelector(".sym-search");
    const toggleBtn = topbar ? topbar.querySelector(".sym-toggle") : null;
    let activeTab = hasLocal ? "local" : "all";

    const renderRow = (it) => `
      <div class="sym-row">
        <div class="sym-key${it.mono ? " mono" : ""}">${it.k}</div>
        <div class="sym-val"><b>${it.name}</b><span>${it.desc}</span></div>
      </div>`;

    const renderPanel = () => {
      const q = (searchEl.value || "").trim().toLowerCase();
      const matchItem = (it) => {
        if (!q) return true;
        const plainK = it.k.replace(/<[^>]+>/g, "");
        return (plainK + " " + it.name + " " + it.desc).toLowerCase().includes(q);
      };

      let html = "";
      if (activeTab === "local" && hasLocal && !q) {
        html = curItems.map(renderRow).join("");
      } else if (q) {
        const localHits = curItems.filter(matchItem);
        const seen = new Set(localHits.map(i => i.name));
        if (localHits.length) {
          html += `<div class="sym-group-title">本讲匹配</div>` + localHits.map(renderRow).join("");
        }
        COMMON_SYMBOL_GROUPS.forEach(g => {
          const hits = g.items.filter(it => matchItem(it) && !seen.has(it.name));
          if (hits.length) {
            html += `<div class="sym-group-title">${g.group}</div>` + hits.map(renderRow).join("");
          }
        });
        if (!html) html = `<div class="sym-empty">未找到包含「${q.replace(/</g, "&lt;")}」的符号</div>`;
      } else {
        COMMON_SYMBOL_GROUPS.forEach(g => {
          html += `<div class="sym-group-title">${g.group}</div>` + g.items.map(renderRow).join("");
        });
      }
      bodyEl.innerHTML = html;
    };

    const setOpen = (open, persist = true) => {
      document.body.classList.toggle("sym-open", open);
      if (toggleBtn) {
        toggleBtn.classList.toggle("active", open);
        toggleBtn.setAttribute("aria-expanded", open ? "true" : "false");
      }
      if (persist) {
        try { localStorage.setItem("aisys_sym_panel", open ? "1" : "0"); } catch (e) {}
      }
    };

    if (toggleBtn) {
      toggleBtn.addEventListener("click", () => setOpen(!document.body.classList.contains("sym-open")));
    }
    panel.querySelector(".sym-close").addEventListener("click", () => setOpen(false));
    panel.querySelectorAll(".sym-tabs button").forEach(b => {
      b.addEventListener("click", () => {
        activeTab = b.dataset.tab;
        panel.querySelectorAll(".sym-tabs button").forEach(x => x.classList.toggle("active", x === b));
        renderPanel();
      });
    });
    searchEl.addEventListener("input", renderPanel);

    window.addEventListener("keydown", (e) => {
      const lb = document.querySelector(".img-lightbox.open");
      if (lb) return;
      const tag = (e.target && e.target.tagName) || "";
      if (e.key === "Escape" && document.body.classList.contains("sym-open")) {
        setOpen(false);
        return;
      }
      if (tag === "INPUT" || tag === "TEXTAREA" || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === "?" || (e.key === "/" && e.shiftKey)) {
        e.preventDefault();
        setOpen(!document.body.classList.contains("sym-open"));
      }
    });

    renderPanel();
    let savedOpen = false;
    try { savedOpen = localStorage.getItem("aisys_sym_panel") === "1"; } catch (e) {}
    if (savedOpen && window.innerWidth >= 1240) setOpen(true, false);

    /* 3. 单一智能防越界悬停提示气泡 */
    const tip = document.createElement("div");
    tip.className = "sym-tip";
    tip.setAttribute("role", "tooltip");
    document.body.appendChild(tip);

    let activeTipEl = null;
    const hideTip = () => {
      tip.classList.remove("show");
      activeTipEl = null;
    };
    const showTip = (el, title, desc) => {
      activeTipEl = el;
      tip.innerHTML = `<span class="sym-tip-h">${title}</span><span class="sym-tip-b">${desc}</span>`;
      tip.classList.add("show");
      const r = el.getBoundingClientRect();
      const tw = tip.offsetWidth || 260;
      const th = tip.offsetHeight || 64;
      let left = r.left + r.width / 2 - tw / 2;
      left = Math.max(12, Math.min(window.innerWidth - tw - 12, left));
      let top = r.top - th - 8;
      if (top < 56) top = r.bottom + 8;
      tip.style.left = `${Math.round(left)}px`;
      tip.style.top = `${Math.round(top)}px`;
    };

    const bindInlineTip = (el, title, desc) => {
      if (el.dataset.symBound) return;
      el.dataset.symBound = "1";
      el.classList.add("sym-inline");
      el.setAttribute("tabindex", "0");
      el.addEventListener("mouseenter", () => showTip(el, title, desc));
      el.addEventListener("mouseleave", hideTip);
      el.addEventListener("focus", () => showTip(el, title, desc));
      el.addEventListener("blur", hideTip);
      el.addEventListener("click", (e) => {
        if (activeTipEl === el) hideTip();
        else showTip(el, title, desc);
        e.stopPropagation();
      });
    };

    window.addEventListener("scroll", hideTip, { passive: true });
    document.addEventListener("click", (e) => {
      if (activeTipEl && !activeTipEl.contains(e.target)) hideTip();
    });

    /* 4. 标注正文明确张量形状与集合通信 <code>（跳过代码块与标题） */
    document.querySelectorAll(".content code").forEach(code => {
      if (code.closest("pre, h1, h2, h3, h4, a")) return;
      const txt = code.textContent.trim();
      const hit = SHAPE_TIPS[txt];
      if (hit) bindInlineTip(code, hit.title, hit.desc);
    });

    /* 5. 按本讲无歧义映射标注行内 KaTeX 符号（读取 annotation，零误伤） */
    const texMap = new Map();
    curItems.forEach(it => {
      if (!it.tex) return;
      const plainK = it.k.replace(/<[^>]+>/g, "");
      it.tex.forEach(t => texMap.set(t, { title: `${plainK} · ${it.name}`, desc: it.desc }));
    });
    if (texMap.size) {
      document.querySelectorAll(".content .katex").forEach(kEl => {
        if (kEl.closest(".katex-display, h1, h2, h3, h4, a, pre")) return;
        const ann = kEl.querySelector('annotation[encoding="application/x-tex"]');
        if (!ann) return;
        const hit = texMap.get(ann.textContent.trim());
        if (hit) bindInlineTip(kEl, hit.title, hit.desc);
      });
    }
  };

  /* ---------- 公式渲染与初始化 ---------- */
  const start = () => {
    initCodeBlocks();
    initLightbox();
    if (typeof renderMathInElement === "function") {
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
    }
    initSymbolHelper();
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
