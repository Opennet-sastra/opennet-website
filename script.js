/* =========================================================
   opennet website: everything is "generated" as you scroll
   ========================================================= */
(() => {
  "use strict";

  const REDUCED = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  /* =========================================================
     RELEASES CONFIG: edit when you publish GitHub Releases.
     Links use /releases/latest/download/<file>, which GitHub
     redirects to the newest asset with that exact filename,
     so the browser starts the download straight away.
     ========================================================= */
  const RELEASES = {
    repo: "Opennet-sastra/project-opensource", // EDIT: the repo that holds the releases (e.g. the app repo)
    version: "v0.1.0-alpha",                   // shown until fetchLatest fills it in
    fetchLatest: false,                        // true = read version/date/sizes from the GitHub API
    assets: [
      // EDIT: `file` must match the asset name you upload to each release exactly.
      { os: "android", name: "Android",  icon: "🤖", file: "opennet-android-arm64.apk", kind: "APK · arm64",       ready: true },
      { os: "windows", name: "Windows",  icon: "🪟", file: "opennet-windows-x64.exe",   kind: "installer · x64",   ready: true },
      { os: "linux",   name: "Linux",    icon: "🐧", file: "opennet-linux-x86_64.AppImage", kind: "AppImage · x64", ready: false },
      { os: "mac",     name: "macOS",    icon: "🍎", file: "opennet-macos.dmg",         kind: "dmg · universal",   ready: false },
    ],
  };

  /* =========================================================
     SPONSOR CONFIG: edit these when your payment details are ready
     ========================================================= */
  const SPONSOR = {
    upiId: "your-upi-id@bank",   // EDIT: your UPI ID, e.g. opennet@okaxis
    payeeName: "opennet",        // name shown in the UPI app
    qrImage: "upi-qr.png",       // EDIT: put your QR image next to index.html
    monthlyGoal: 5000,           // EDIT: in rupees
    raised: 0,                   // EDIT: update by hand as sponsors come in
    defaultTier: 1,              // which tier is pre-selected (0-based)
    tiers: [
      { amt: 49,  em: "☕", name: "a chai",       impact: "fuels one late-night debugging session." },
      { amt: 149, em: "🍕", name: "a meal",       impact: "keeps a contributor going through a whole PR review.", popular: true },
      { amt: 499, em: "📱", name: "a test run",   impact: "helps us test opennet on real Android phones." },
      { amt: 999, em: "🚀", name: "a release",    impact: "helps cover tooling and hosting for the next release." },
    ],
  };

  const GLYPHS = "!<>-_\\/[]{}=+*^?#01アイウエオ$&%";

  /* ---------- text scramble ("decoding" effect) ---------- */
  function scramble(el, finalText = el.dataset.text || el.textContent, speed = 1) {
    el.dataset.text = finalText;
    if (REDUCED) { el.textContent = finalText; return Promise.resolve(); }
    return new Promise((resolve) => {
      const queue = [...finalText].map((ch, i) => ({
        ch,
        start: Math.floor(Math.random() * 12 + i * 1.2) / speed,
        end: Math.floor(Math.random() * 14 + 14 + i * 1.6) / speed,
      }));
      let frame = 0;
      const tick = () => {
        let out = "", done = 0;
        for (const q of queue) {
          if (frame >= q.end || q.ch === " ") { out += q.ch; done++; }
          else if (frame >= q.start) out += GLYPHS[(Math.random() * GLYPHS.length) | 0];
          else out += " ";
        }
        el.textContent = out;
        if (done === queue.length) return resolve();
        frame++;
        requestAnimationFrame(tick);
      };
      tick();
    });
  }

  /* ---------- typewriter for plain text ---------- */
  async function typeText(el, text, delay = 28) {
    if (REDUCED) { el.textContent = text; return; }
    el.textContent = "";
    for (const ch of text) { el.textContent += ch; await sleep(delay); }
  }

  /* ---------- typewriter that keeps syntax-highlighting spans ---------- */
  function prepareTypeCode(pre) {
    pre.style.minHeight = pre.offsetHeight + "px"; // reserve space, no layout jump
    const walker = document.createTreeWalker(pre, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    pre._nodes = nodes.map((n) => ({ n, text: n.textContent }));
    pre._nodes.forEach((o) => (o.n.textContent = ""));
  }
  async function typeCode(pre) {
    if (!pre._nodes || pre._typed) return;
    pre._typed = true;
    const caret = document.createElement("span");
    caret.className = "cur";
    pre.appendChild(caret);
    for (const o of pre._nodes) {
      o.n.after(caret); // caret follows the text being typed
      for (let i = 0; i < o.text.length; i += 2) {
        o.n.textContent = o.text.slice(0, i + 2);
        if (o.text[i] === "\n") await sleep(18); else await sleep(6);
      }
      o.n.textContent = o.text;
    }
    await sleep(1500);
    caret.remove();
  }

  /* ---------- reveal on scroll ---------- */
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        const el = e.target;
        el.classList.add("in");
        io.unobserve(el);
        onReveal(el);
      }
    },
    { threshold: 0.18, rootMargin: "0px 0px -6% 0px" }
  );

  function onReveal(el) {
    if (el.dataset.anim === "type") typeText(el, el.dataset.text);
    if (el.matches("[data-typecode]")) typeCode(el);
    $$("[data-typecode]", el).forEach(typeCode);
    $$(".count", el).forEach(countUp);
    if (el.id === "pipeline") runPipeline();
  }

  function countUp(el) {
    const to = +el.dataset.to;
    if (to === 0) { scramble(el, "0", 0.6); return; }
    const t0 = performance.now(), dur = 1400;
    const step = (t) => {
      const p = Math.min(1, (t - t0) / dur);
      el.textContent = Math.round(to * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  /* ---------- hero terminal ---------- */
  const HERO_SCRIPT = [
    { cmd: "git clone https://github.com/Opennet-sastra/project-opensource" },
    { out: '<span class="t-dim">Cloning into \'project-opensource\'... done.</span>' },
    { cmd: "cargo run --example cli" },
    { out: '<span class="t-dim">   Compiling</span> domain, scraper, captcha, storage, sync', wait: 500 },
    { out: '<span class="t-cyan">→</span> fetching captcha ................ <span class="t-ok">ok</span>' },
    { out: '<span class="t-cyan">→</span> solving on-device (ONNX) ........ <span class="t-hl">"x7k2p"</span> <span class="t-dim">12ms</span>' },
    { out: '<span class="t-cyan">→</span> logging in ...................... <span class="t-ok">ok</span>' },
    { out: '<span class="t-cyan">→</span> syncing portal data ............. <span class="t-ok">8 sections</span>' },
    { out: "" },
    { out: '<span class="t-ok">✓ done.</span> bytes sent to third parties: <span class="t-ok">0</span>' },
  ];

  async function runHeroTerm() {
    const term = $("#hero-term");
    if (!term) return;
    const caret = '<span class="cur"></span>';
    let html = "";
    if (REDUCED) {
      term.innerHTML = HERO_SCRIPT.map((l) => (l.cmd ? `<span class="t-prompt">$</span> ${l.cmd}` : l.out)).join("\n");
      return;
    }
    await sleep(700);
    for (const line of HERO_SCRIPT) {
      if (line.cmd) {
        const prefix = html + '<span class="t-prompt">$</span> ';
        for (let i = 1; i <= line.cmd.length; i++) {
          term.innerHTML = prefix + line.cmd.slice(0, i) + caret;
          await sleep(18 + Math.random() * 30);
        }
        html = prefix + line.cmd + "\n";
        term.innerHTML = html + caret;
        await sleep(450);
      } else {
        html += line.out + "\n";
        term.innerHTML = html + caret;
        await sleep(line.wait || 260);
      }
    }
    term.innerHTML = html + '<span class="t-prompt">$</span> ' + caret;
  }

  /* ---------- captcha pipeline (loops while visible) ---------- */
  let pipelineRunning = false;
  async function runPipeline() {
    if (pipelineRunning) return;
    pipelineRunning = true;
    const stages = $$("#pipeline .stages li");
    const bar = $("#pipeline .stages");
    const cap = $("#pipeline .captcha");
    const out = $("#decoded");
    while (true) {
      stages.forEach((s) => s.classList.remove("on"));
      bar.style.setProperty("--prog", "0%");
      out.textContent = '"_____"';
      await sleep(600);
      for (let i = 0; i < stages.length; i++) {
        stages[i].classList.add("on");
        bar.style.setProperty("--prog", (i / (stages.length - 1)) * 100 + "%");
        if (i === 1) { cap.classList.remove("scan"); void cap.offsetWidth; cap.classList.add("scan"); }
        if (i === 3) await scramble(out, '"x7k2p"', 0.7);
        await sleep(650);
      }
      await sleep(2600);
    }
  }

  /* ---------- open tasks (from docs/tasks) ---------- */
  const LABELS = {
    "good first issue": "#7ee787", networking: "#56d4dd", api: "#bc8cff", captcha: "#f0883e",
    tests: "#e3b341", storage: "#ff7b72", docs: "#a5d6ff", ci: "#56d4dd", app: "#bc8cff", infra: "#8b97a7",
  };
  const TASKS = [
    { n: "01", t: "Make public-site requests pass the TLS handshake", l: ["networking"], f: "01-public-site-tls.md" },
    { n: "02", t: "Report partial portal results with per-section errors", l: ["api"], f: "02-portal-error-reporting.md" },
    { n: "03", t: "Ship ONNX Runtime for on-device captcha on phones", l: ["captcha"], f: "03-onnx-runtime.md" },
    { n: "04", t: "Sanitised portal fixtures + parser tests", l: ["tests", "good first issue"], f: "04-portal-fixtures-tests.md" },
    { n: "05", t: "Persist session & cache on-device (encrypted)", l: ["storage"], f: "05-persistent-storage.md" },
    { n: "06", t: "Rustdoc every public item + a headless CLI example", l: ["docs", "good first issue"], f: "06-api-docs-example.md" },
    { n: "07", t: "CI: check the aarch64-linux-android target", l: ["ci", "good first issue"], f: "07-ci-android.md" },
    { n: "08", t: "Verify the demo app on Windows", l: ["app", "good first issue"], f: "08-app-verify-windows.md" },
    { n: "09", t: "Split the core and app into separate repos", l: ["infra"], f: "09-repo-split.md" },
  ];
  function renderIssues() {
    const host = $("#issues");
    if (!host) return;
    const base = "https://github.com/Opennet-sastra/project-opensource/blob/main/docs/tasks/";
    host.innerHTML = TASKS.map((t, i) => `
      <a class="issue reveal" data-anim="rise" style="--i:${i % 3}" href="${base}${t.f}" target="_blank" rel="noopener">
        <div class="issue-top">
          <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path fill="currentColor" d="M8 9.5a1.5 1.5 0 100-3 1.5 1.5 0 000 3z"/><path fill="currentColor" d="M8 0a8 8 0 110 16A8 8 0 018 0zM1.5 8a6.5 6.5 0 1013 0 6.5 6.5 0 00-13 0z"/></svg>
          <span>task #${t.n} · open</span>
        </div>
        <h3>${t.t}</h3>
        <div class="labels">${t.l.map((l) => `<span class="label" style="color:${LABELS[l]};border-color:${LABELS[l]}55;background:${LABELS[l]}14">${l}</span>`).join("")}</div>
      </a>`).join("");
  }

  /* ---------- contribution heatmap ---------- */
  function renderHeatmap() {
    const hm = $("#heatmap");
    if (!hm) return;
    const cols = innerWidth < 640 ? 26 : 53;
    let html = "";
    for (let c = 0; c < cols; c++) {
      for (let r = 0; r < 7; r++) {
        const last = c === cols - 1 && r === 3;
        // activity grows over the "year": the project is picking up steam
        const v = Math.random() * (0.35 + (c / cols) * 0.9);
        const lvl = v > 0.95 ? 4 : v > 0.7 ? 3 : v > 0.45 ? 2 : v > 0.25 ? 1 : 0;
        html += `<i class="${last ? "you" : lvl ? "l" + lvl : ""}" style="--dl:${(c * 0.025 + r * 0.02).toFixed(3)}s"${last ? ' title="your contribution"' : ""}></i>`;
      }
    }
    hm.style.gridTemplateColumns = `repeat(${cols}, 1fr)`;
    hm.innerHTML = html;
  }

  /* ---------- roadmap: commits appear one by one ---------- */
  function setupGitlog() {
    const commits = $$("#gitlog .commits li");
    const hex = () => Math.random().toString(16).slice(2, 9);
    const cio = new IntersectionObserver((es) => {
      es.forEach((e) => {
        if (e.isIntersecting) {
          const li = e.target;
          setTimeout(() => li.classList.add("in"), (+li.dataset.k % 5) * 90);
          cio.unobserve(li);
        }
      });
    }, { threshold: 0.4 });
    commits.forEach((li, k) => { li.dataset.sha = hex(); li.dataset.k = k; cio.observe(li); });
  }

  /* ---------- scroll-driven bits ---------- */
  function onScroll() {
    const h = document.documentElement;
    const p = h.scrollTop / (h.scrollHeight - h.clientHeight || 1);
    const pct = Math.round(p * 100);
    h.style.setProperty("--p", pct + "%");
    $(".push-fill").style.width = pct + "%";
    $("#push-pct").textContent = pct;
    $("#nav").classList.toggle("scrolled", h.scrollTop > 30);
    const sp = $("#sponsor").getBoundingClientRect();
    const sponsorVisible = sp.top < innerHeight && sp.bottom > 0;
    $("#float-sponsor").classList.toggle("show", p > 0.25 && !sponsorVisible);

    const gl = $("#gitlog");
    if (gl) {
      const r = gl.getBoundingClientRect();
      const g = Math.min(1, Math.max(0, (innerHeight * 0.75 - r.top) / r.height));
      gl.style.setProperty("--grow", g.toFixed(3));
    }
  }

  /* ---------- background: open-source "contributor network" ---------- */
  function startNetwork() {
    const cv = $("#net");
    const ctx = cv.getContext("2d");
    let W, H, pts = [];
    const mouse = { x: -999, y: -999 };
    const COLORS = ["#3fb950", "#56d4dd", "#bc8cff", "#f0883e"];

    function resize() {
      const dpr = Math.min(devicePixelRatio || 1, 2);
      W = cv.width = innerWidth * dpr; H = cv.height = innerHeight * dpr;
      cv.style.width = innerWidth + "px"; cv.style.height = innerHeight + "px";
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.scale(dpr, dpr);
      const n = Math.min(80, Math.floor((innerWidth * innerHeight) / 18000));
      pts = Array.from({ length: n }, () => ({
        x: Math.random() * innerWidth, y: Math.random() * innerHeight,
        vx: (Math.random() - 0.5) * 0.35, vy: (Math.random() - 0.5) * 0.35,
        r: Math.random() * 1.8 + 0.8, c: COLORS[(Math.random() * COLORS.length) | 0],
      }));
    }
    function draw() {
      ctx.clearRect(0, 0, innerWidth, innerHeight);
      for (const p of pts) {
        p.x += p.vx; p.y += p.vy;
        if (p.x < 0 || p.x > innerWidth) p.vx *= -1;
        if (p.y < 0 || p.y > innerHeight) p.vy *= -1;
        const dx = mouse.x - p.x, dy = mouse.y - p.y, d = Math.hypot(dx, dy);
        if (d < 160) { p.x += dx * 0.004; p.y += dy * 0.004; }
      }
      for (let i = 0; i < pts.length; i++) {
        for (let j = i + 1; j < pts.length; j++) {
          const a = pts[i], b = pts[j];
          const d = Math.hypot(a.x - b.x, a.y - b.y);
          if (d < 130) {
            ctx.strokeStyle = `rgba(63,185,80,${(1 - d / 130) * 0.25})`;
            ctx.lineWidth = 1;
            ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
          }
        }
      }
      for (const p of pts) {
        ctx.fillStyle = p.c;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
      }
      if (!REDUCED) requestAnimationFrame(draw);
    }
    addEventListener("resize", resize);
    addEventListener("mousemove", (e) => { mouse.x = e.clientX; mouse.y = e.clientY; });
    resize(); draw();
  }

  /* ---------- tiny shell ---------- */
  const COMMANDS = {
    help: () => `available commands:
  <span class="t-ok">about</span>       what is opennet?
  <span class="t-ok">features</span>    why use it
  <span class="t-ok">crates</span>      workspace layout
  <span class="t-ok">contribute</span>  how to help
  <span class="t-ok">tasks</span>       open tasks
  <span class="t-ok">license</span>     licensing
  <span class="t-ok">download</span>    get the app
  <span class="t-ok">sponsor</span>     support the project 💚
  <span class="t-ok">github</span>      open the repository
  <span class="t-ok">clear</span>       clear the screen`,
    about: () => "opennet is an open-source Rust core for SASTRA student apps.\nIt logs in, solves the captcha and scrapes your data, all on your device.",
    features: () => "🔒 private by design\n🧠 on-device captcha (ONNX)\n🧩 UI-agnostic core\n⚡ fast & small\n🛡️ secure defaults",
    crates: () => "domain · scraper · captcha · storage · sync\n<span class=\"t-dim\">apps depend only on</span> <span class=\"t-hl\">sync</span>",
    contribute: () => "1. pick a task in docs/tasks/\n2. git checkout -b feat/your-thing\n3. just check\n4. open a PR with a conventional commit title",
    tasks: () => TASKS.map((t) => `#${t.n}  ${t.t}`).join("\n"),
    license: () => "MIT OR Apache-2.0, at your option.",
    github: () => { open("https://github.com/Opennet-sastra/project-opensource", "_blank", "noopener"); return "opening github…"; },
    sponsor: () => { setTimeout(() => $("#sponsor").scrollIntoView({ behavior: "smooth" }), 400); return `💚 taking you to the sponsor section…\nUPI: <span class="t-ok">${SPONSOR.upiId}</span>`; },
    download: () => RELEASES.assets.map((a) => `${a.icon} ${a.name.padEnd(8)} ${a.ready ? `<a href="${assetUrl(a.file)}" style="color:var(--green-2)">${a.file}</a>` : '<span class="t-dim">coming soon</span>'}`).join("\n"),
    ls: () => "crates/  docs/  fixtures/  models/  README.md  LICENSE  justfile",
    whoami: () => "a future contributor 👀",
    sudo: () => '<span style="color:var(--red)">nice try.</span> unsafe is forbidden workspace-wide.',
    "rm -rf /": () => "🦀 the borrow checker says no.",
    date: () => new Date().toString(),
    echo: (args) => args.join(" "),
  };
  function setupShell() {
    const input = $("#shell-in"), out = $("#shell-out");
    if (!input) return;
    const hist = []; let hi = 0;
    const print = (html) => { const d = document.createElement("div"); d.innerHTML = html; out.appendChild(d); out.scrollTop = out.scrollHeight; };
    const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
    input.addEventListener("keydown", (e) => {
      if (e.key === "ArrowUp") { hi = Math.max(0, hi - 1); input.value = hist[hi] || ""; e.preventDefault(); return; }
      if (e.key === "ArrowDown") { hi = Math.min(hist.length, hi + 1); input.value = hist[hi] || ""; e.preventDefault(); return; }
      if (e.key !== "Enter") return;
      const raw = input.value.trim(); input.value = "";
      print(`<span class="t-prompt">guest@opennet:~$</span> ${esc(raw)}`);
      if (!raw) return;
      hist.push(raw); hi = hist.length;
      if (raw === "clear") { out.innerHTML = ""; return; }
      const [cmd, ...args] = raw.split(/\s+/);
      const fn = COMMANDS[raw] || COMMANDS[cmd];
      print(fn ? fn(args.map(esc)) : `<span class="t-dim">command not found: ${esc(cmd)}. try 'help'</span>`);
    });
    $("#shell").addEventListener("click", () => input.focus());
  }

  /* ---------- misc interactions ---------- */
  function setupInteractions() {
    const glow = $(".glow");
    addEventListener("mousemove", (e) => {
      glow.style.setProperty("--mx", e.clientX + "px");
      glow.style.setProperty("--my", e.clientY + "px");
    });
    $$(".card").forEach((c) =>
      c.addEventListener("mousemove", (e) => {
        const r = c.getBoundingClientRect();
        c.style.setProperty("--x", e.clientX - r.left + "px");
        c.style.setProperty("--y", e.clientY - r.top + "px");
      })
    );
    $$(".copy").forEach((b) =>
      b.addEventListener("click", async () => {
        const src = document.getElementById(b.dataset.copy);
        const text = src._nodes ? src._nodes.map((o) => o.text).join("") : src.textContent;
        try { await navigator.clipboard.writeText(text); b.textContent = "copied ✓"; }
        catch { b.textContent = "failed"; }
        setTimeout(() => (b.textContent = "copy"), 1600);
      })
    );
    // scramble nav links on hover
    $$(".nav-links a").forEach((a) => a.addEventListener("mouseenter", () => scramble(a, a.dataset.text || a.textContent, 2.5)));
  }

  /* ---------- download / store ---------- */
  const DL_SVG = '<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path fill="currentColor" d="M7.25 1.75a.75.75 0 011.5 0v7.19l2.22-2.22a.75.75 0 111.06 1.06l-3.5 3.5a.75.75 0 01-1.06 0l-3.5-3.5a.75.75 0 111.06-1.06l2.22 2.22V1.75zM2.75 12.5a.75.75 0 000 1.5h10.5a.75.75 0 000-1.5H2.75z"/></svg>';
  const assetUrl = (file) => `https://github.com/${RELEASES.repo}/releases/latest/download/${file}`;

  function detectOS() {
    const ua = navigator.userAgent;
    if (/android/i.test(ua)) return "android";
    if (/iphone|ipad|ipod/i.test(ua)) return "ios";
    if (/windows/i.test(ua)) return "windows";
    if (/mac os x|macintosh/i.test(ua)) return "mac";
    if (/linux|x11/i.test(ua)) return "linux";
    return null;
  }

  function renderDownloads(sizes = {}) {
    const host = $("#platforms");
    if (!host) return;
    const mine = detectOS();
    host.innerHTML = RELEASES.assets.map((a) => {
      const meta = `${a.kind}${sizes[a.file] ? " · " + sizes[a.file] : ""}`;
      return a.ready
        ? `<a class="plat${a.os === mine ? " mine" : ""}" href="${assetUrl(a.file)}" rel="noopener" data-file="${a.file}">
             <span class="plat-ico">${a.icon}</span>
             <span class="plat-info"><b>${a.name}</b><small>${meta}</small></span>
             <span class="plat-dl">${DL_SVG}</span>
           </a>`
        : `<div class="plat soon" title="Not built yet. Contributions welcome!">
             <span class="plat-ico">${a.icon}</span>
             <span class="plat-info"><b>${a.name}</b><small>${meta}</small></span>
             <span class="plat-dl">soon</span>
           </div>`;
    }).join("");

    const rec = $("#recommend");
    const pick = RELEASES.assets.find((a) => a.os === mine);
    if (mine === "ios") {
      rec.innerHTML = `<p>📱 No iPhone build yet.<small>Want to help bring opennet to iOS?</small></p>
        <a class="btn btn-ghost btn-sm" href="#tasks">see open tasks →</a>`;
    } else if (pick && pick.ready) {
      rec.innerHTML = `<p>Looks like you're on <b>${pick.name}</b>.<small>${pick.file}</small></p>
        <a class="btn btn-primary btn-sm" href="${assetUrl(pick.file)}" rel="noopener">${DL_SVG} Download for ${pick.name}</a>`;
    } else {
      rec.innerHTML = "";
    }
    $("#all-releases").href = `https://github.com/${RELEASES.repo}/releases`;
    $("#rel-version").textContent = RELEASES.version;
  }

  async function fetchLatestRelease() {
    if (!RELEASES.fetchLatest) return;
    try {
      const r = await fetch(`https://api.github.com/repos/${RELEASES.repo}/releases/latest`);
      if (!r.ok) return;
      const rel = await r.json();
      RELEASES.version = rel.tag_name || RELEASES.version;
      if (rel.published_at) {
        $("#rel-date").textContent = new Date(rel.published_at).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
      }
      const sizes = {};
      for (const a of rel.assets || []) sizes[a.name] = (a.size / 1048576).toFixed(1) + " MB";
      renderDownloads(sizes);
    } catch { /* offline or rate-limited: keep the static info */ }
  }

  // little celebration when a download starts
  document.addEventListener("click", (e) => {
    const a = e.target.closest('a[href*="/releases/latest/download/"]');
    if (a) crabRain();
  });

  /* ---------- sponsor ---------- */
  const inr = (n) => "₹" + Number(n).toLocaleString("en-IN");
  let donateAmt = SPONSOR.tiers[SPONSOR.defaultTier].amt;

  function impactFor(amt) {
    const exact = SPONSOR.tiers.find((t) => t.amt === amt);
    if (exact) return `${exact.em} ${inr(amt)} = ${exact.name}: ${exact.impact}`;
    const chais = Math.max(1, Math.floor(amt / 49));
    return `☕ ${inr(amt)} ≈ ${chais} chai${chais > 1 ? "s" : ""} for the people writing your attendance tracker.`;
  }
  function upiLink(amt) {
    const q = new URLSearchParams({ pa: SPONSOR.upiId, pn: SPONSOR.payeeName, am: String(amt), cu: "INR", tn: "Sponsor opennet" });
    return "upi://pay?" + q.toString();
  }
  function setAmount(amt, fromTier) {
    donateAmt = amt;
    $("#donate-amt").textContent = inr(amt);
    $("#impact").textContent = impactFor(amt);
    if (!fromTier) $$(".tier").forEach((t) => t.setAttribute("aria-checked", "false"));
  }
  function crabRain() {
    if (REDUCED) return;
    for (let i = 0; i < 26; i++) {
      const c = document.createElement("span");
      c.className = "crab";
      c.textContent = ["🦀", "💚", "☕", "✨"][i % 4];
      c.style.left = Math.random() * 100 + "vw";
      c.style.top = -40 - Math.random() * 200 + "px";
      c.style.setProperty("--r", (Math.random() * 720 - 360) + "deg");
      c.style.animationDuration = 2 + Math.random() * 2 + "s";
      document.body.appendChild(c);
      setTimeout(() => c.remove(), 4500);
    }
  }
  function openModal() {
    $("#modal-amt").textContent = inr(donateAmt);
    $("#upi-link").href = upiLink(donateAmt);
    $("#modal").hidden = false;
    $("#modal-x").focus();
    crabRain();
  }
  function closeModal() { $("#modal").hidden = true; }

  function setupSponsor() {
    const host = $("#tiers");
    if (!host) return;
    host.innerHTML = SPONSOR.tiers.map((t, i) => `
      <button class="tier" role="radio" aria-checked="${i === SPONSOR.defaultTier}" data-amt="${t.amt}">
        ${t.popular ? '<span class="pop">popular</span>' : ""}
        <span class="em">${t.em}</span><b>${inr(t.amt)}</b><small>${t.name}</small>
      </button>`).join("");
    $$(".tier", host).forEach((b) => b.addEventListener("click", () => {
      $$(".tier", host).forEach((x) => x.setAttribute("aria-checked", "false"));
      b.setAttribute("aria-checked", "true");
      $("#custom-amt").value = "";
      setAmount(+b.dataset.amt, true);
    }));
    $("#custom-amt").addEventListener("input", (e) => {
      const v = Math.floor(+e.target.value);
      if (v > 0) setAmount(v, false);
    });
    setAmount(donateAmt, true);

    $("#donate-btn").addEventListener("click", openModal);
    $("#modal-x").addEventListener("click", closeModal);
    $("#modal").addEventListener("click", (e) => { if (e.target.id === "modal") closeModal(); });
    addEventListener("keydown", (e) => { if (e.key === "Escape") closeModal(); });

    $("#upi-id").textContent = SPONSOR.upiId;
    $("#copy-upi").addEventListener("click", async (e) => {
      try { await navigator.clipboard.writeText(SPONSOR.upiId); e.target.textContent = "copied ✓"; }
      catch { e.target.textContent = "failed"; }
      setTimeout(() => (e.target.textContent = "copy"), 1600);
    });
    const img = $("#qr-img");
    img.onload = () => $("#qr").classList.add("has-img");
    img.src = SPONSOR.qrImage;

    // monthly goal meter (fills when the section scrolls into view)
    $("#goal-target").textContent = inr(SPONSOR.monthlyGoal);
    $("#goal-note").textContent = SPONSOR.raised > 0
      ? `${Math.round((SPONSOR.raised / SPONSOR.monthlyGoal) * 100)}% compiled. Help us reach the release build.`
      : "0% compiled. Be the first sponsor and start the build 🚀";
    const gio = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      gio.disconnect();
      $("#goal-fill").style.width = Math.min(100, (SPONSOR.raised / SPONSOR.monthlyGoal) * 100) + "%";
      const t0 = performance.now();
      const step = (t) => {
        const p = Math.min(1, (t - t0) / 1600);
        $("#goal-raised").textContent = inr(Math.round(SPONSOR.raised * p));
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    }, { threshold: 0.4 });
    gio.observe($(".goal"));
  }

  /* ---------- boot ---------- */
  function init() {
    $("#year").textContent = new Date().getFullYear();
    renderIssues();
    renderHeatmap();
    setupGitlog();

    $$(".chips").forEach((ul) => $$("li", ul).forEach((li, i) => li.style.setProperty("--i", i)));
    $$('[data-anim="type"]').forEach((el) => { el.dataset.text = el.textContent.trim(); el.textContent = " "; });
    if (!REDUCED) $$("[data-typecode]").forEach(prepareTypeCode);

    $$(".reveal, #arch-svg").forEach((el) => io.observe(el));

    // hero headline decodes on load, line by line
    $$(".hero-title [data-scramble]").forEach((el, i) => {
      const txt = el.textContent; el.textContent = " ";
      setTimeout(() => scramble(el, txt), 250 + i * 280);
    });
    runHeroTerm();

    startNetwork();
    setupShell();
    setupSponsor();
    renderDownloads();
    fetchLatestRelease();
    setupInteractions();
    addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }

  document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", init) : init();
})();
