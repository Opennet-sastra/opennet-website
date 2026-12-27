/* =========================================================
   opennet landing page
   - latest release: version, date and file sizes (GitHub API)
   - the hero button points at the right file for your OS
   - nav, scroll reveals, hero parallax, share button
   Download links use /releases/latest/download/<name>, so they
   work even when the API is rate-limited or offline.
   ========================================================= */
(() => {
  "use strict";

  const REPO = "Opennet-sastra/opennet";
  const STAR_REPOS = ["Opennet-sastra/opennet", "Opennet-sastra/sastrakit"];
  const REDUCED = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];

  if (REDUCED) document.documentElement.classList.add("no-anim");
  $("#year").textContent = new Date().getFullYear();

  /* ---------- GitHub API with a short session cache ---------- */
  async function gh(path) {
    const key = "gh:" + path;
    try {
      const hit = JSON.parse(sessionStorage.getItem(key) || "null");
      if (hit && Date.now() - hit.t < 10 * 60 * 1000) return hit.v;
    } catch (_) { /* private mode */ }
    const res = await fetch("https://api.github.com/" + path, { headers: { Accept: "application/vnd.github+json" } });
    if (!res.ok) throw new Error(res.status);
    const v = await res.json();
    try { sessionStorage.setItem(key, JSON.stringify({ t: Date.now(), v })); } catch (_) {}
    return v;
  }

  const mb = (bytes) => (bytes / 1048576).toFixed(1) + " MB";

  /* ---------- which platform is this? ---------- */
  function detectOS() {
    const ua = navigator.userAgent;
    const hints = navigator.userAgentData;
    if (/android/i.test(ua) || (hints && /android/i.test(hints.platform || ""))) return "android";
    if (/iphone|ipad|ipod/i.test(ua) || (/macintosh/i.test(ua) && navigator.maxTouchPoints > 1)) return "ios";
    if (/windows/i.test(ua)) return "windows";
    if (/mac os/i.test(ua)) return "mac";
    // "Desktop site" on Android phones sends a Linux desktop user agent; a
    // touch screen (or the mobile hint) gives the phone away.
    if (/linux|x11/i.test(ua)) {
      const touchPhone = (hints && hints.mobile) || (navigator.maxTouchPoints > 0 && Math.min(screen.width, screen.height) < 900);
      return touchPhone ? "android" : "linux";
    }
    return "other";
  }

  const OS_LABEL = { android: "Download for Android", windows: "Download for Windows", linux: "Download for Linux" };

  function setupDownloads() {
    const os = detectOS();
    const tile = $(`.platform[data-os="${os}"]`);
    if (tile) {
      tile.classList.add("recommended");
      $("#platforms").prepend(tile);
      $("#hero-download").href = tile.href;
      $("#hero-download-label").textContent = OS_LABEL[os];
    } else if (os === "ios" || os === "mac") {
      $("#hero-download-label").textContent = "Get it on Android or PC";
    }
  }

  async function loadRelease() {
    try {
      const rel = await gh(`repos/${REPO}/releases/latest`);
      $$("[data-version]").forEach((el) => (el.textContent = rel.tag_name));
      const d = new Date(rel.published_at);
      $("#rel-date").textContent = "released " + d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
      const sizes = Object.fromEntries(rel.assets.map((a) => [a.name, a.size]));
      $$("[data-size]").forEach((el) => {
        const size = sizes[el.dataset.size];
        if (size) el.insertAdjacentHTML("beforeend", `<span class="size">${mb(size)}</span>`);
      });
    } catch (_) { /* keep the static text */ }
  }

  async function loadStars() {
    await Promise.all(STAR_REPOS.map(async (repo) => {
      try {
        const r = await gh("repos/" + repo);
        $$(`[data-stars="${repo}"]`).forEach((el) => (el.textContent = r.stargazers_count));
      } catch (_) {}
    }));
  }

  /* ---------- nav ---------- */
  function setupNav() {
    const nav = $("#nav");
    const toggle = $("#nav-toggle");
    const onScroll = () => nav.classList.toggle("scrolled", scrollY > 10);
    addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    const close = () => { nav.classList.remove("open"); toggle.setAttribute("aria-expanded", "false"); };
    toggle.addEventListener("click", () => {
      const open = !nav.classList.contains("open");
      nav.classList.toggle("open", open);
      toggle.setAttribute("aria-expanded", String(open));
    });
    $$("#nav-links a").forEach((a) => a.addEventListener("click", close));
    addEventListener("keydown", (e) => e.key === "Escape" && close());
  }

  /* ---------- reveal on scroll ---------- */
  function setupReveal() {
    const items = $$(".reveal");
    if (REDUCED || !("IntersectionObserver" in window)) {
      items.forEach((el) => el.classList.add("in"));
      return;
    }
    // stagger siblings in grids
    $$(".bento, .members, .privacy-grid, .projects, .steps, .support-grid, .faq").forEach((grid) => {
      [...grid.children].forEach((el, i) => el.style.setProperty("--d", i * 70 + "ms"));
    });
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.12 });
    items.forEach((el) => io.observe(el));
  }

  /* ---------- hero: ring fill + gentle parallax ---------- */
  function setupHero() {
    const art = $("#hero-art");
    requestAnimationFrame(() => art.classList.add("ready"));
    if (REDUCED || !matchMedia("(pointer: fine)").matches) return;
    const layers = $$("[data-depth]", art);
    let raf = 0;
    art.parentElement.addEventListener("pointermove", (e) => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        const r = art.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5;
        const y = (e.clientY - r.top) / r.height - 0.5;
        layers.forEach((el) => {
          const k = parseFloat(el.dataset.depth) * 12;
          el.style.translate = `${(-x * k).toFixed(1)}px ${(-y * k).toFixed(1)}px`;
        });
      });
    });
  }

  /* ---------- share ---------- */
  function setupShare() {
    const btn = $("#share-btn");
    const note = $("#share-note");
    btn.addEventListener("click", async () => {
      const data = {
        title: "opennet",
        text: "Attendance, marks, timetable and a campus map for SASTRA, in one free app:",
        url: location.origin + location.pathname,
      };
      try {
        if (navigator.share) { await navigator.share(data); return; }
        await navigator.clipboard.writeText(`${data.text} ${data.url}`);
        note.textContent = "Link copied. Paste it in your class group!";
      } catch (_) { /* user cancelled */ }
    });
  }

  /* ---------- watch: YouTube players, loaded on the first play or chapter tap ---------- */
  function setupVideos() {
    const YT = "https://www.youtube-nocookie.com";
    const cards = $$("[data-video]").map((el) => ({ el, frame: null, ready: false, chapters: $$("[data-t]", el) }));
    const send = (card, msg) => card.frame && card.frame.contentWindow.postMessage(JSON.stringify(msg), YT);
    const command = (card, func, args = []) => send(card, { event: "command", func, args });

    const play = (card, at) => {
      cards.forEach((c) => c !== card && command(c, "pauseVideo"));
      if (card.ready) {
        if (at !== null) command(card, "seekTo", [at, true]);
        command(card, "playVideo");
        return;
      }
      // not loaded yet (or still loading): start the player at the right second
      const q = new URLSearchParams({ autoplay: 1, playsinline: 1, rel: 0, enablejsapi: 1, origin: location.origin, start: at || 0 });
      const frame = document.createElement("iframe");
      frame.src = `${YT}/embed/${card.el.dataset.video}?${q}`;
      frame.title = $("h3", card.el).textContent;
      frame.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
      frame.allowFullscreen = true;
      frame.referrerPolicy = "strict-origin-when-cross-origin";
      frame.addEventListener("load", () => send(card, { event: "listening" })); // asks the player to report its time
      card.frame = frame;
      $(".vid-frame", card.el).replaceChildren(frame);
      frame.focus();
    };

    const mark = (card, time) => {
      let cur = null;
      card.chapters.forEach((c) => { if (time >= Number(c.dataset.t) - 0.25) cur = c; });
      card.chapters.forEach((c) => (c === cur ? c.setAttribute("aria-current", "true") : c.removeAttribute("aria-current")));
    };

    cards.forEach((card) => {
      const on = (el, at) => el.addEventListener("click", (e) => {
        if (e.ctrlKey || e.metaKey || e.shiftKey) return; // open on YouTube in a new tab
        e.preventDefault();
        play(card, at);
        const box = $(".vid-frame", card.el).getBoundingClientRect();
        if (box.top < 80) $(".vid-frame", card.el).scrollIntoView({ behavior: REDUCED ? "auto" : "smooth", block: "center" });
      });
      on($(".vid-play", card.el), null);
      card.chapters.forEach((c) => on(c, Number(c.dataset.t)));
    });

    addEventListener("message", (e) => {
      if (e.origin !== YT) return;
      const card = cards.find((c) => c.frame && c.frame.contentWindow === e.source);
      if (!card) return;
      let data;
      try { data = JSON.parse(e.data); } catch (_) { return; }
      if (data.event === "onReady" || data.event === "initialDelivery") card.ready = true;
      if (data.info && typeof data.info.currentTime === "number") mark(card, data.info.currentTime);
      if (data.info && data.info.playerState === 1) cards.forEach((c) => c !== card && command(c, "pauseVideo"));
    });
  }

  /* ---------- join form: the "You?" card opens it, Web3Forms emails it ---------- */
  function setupJoin() {
    const dialog = $("#join");
    if (!dialog || typeof dialog.showModal !== "function") return;
    const form = $("form", dialog);
    const start = $(".join-start", dialog);
    const done = $(".join-done", dialog);
    const status = $(".join-status", dialog);
    const send = $('button[type="submit"]', form);
    const issues = "https://github.com/Opennet-sastra/opennet/issues/new";

    const open = () => {
      dialog.showModal();
      document.body.classList.add("join-open");
      setTimeout(() => $('input[name="name"]', form).focus(), 50);
    };
    const close = () => dialog.close();
    dialog.addEventListener("close", () => {
      document.body.classList.remove("join-open");
      if (!done.hidden) {
        form.reset();
        done.hidden = true;
        start.hidden = false;
        status.textContent = "";
      }
    });
    $$("[data-join]").forEach((b) => b.addEventListener("click", open));
    $$("[data-close]", dialog).forEach((b) => b.addEventListener("click", close));
    dialog.addEventListener("click", (e) => { if (e.target === dialog) close(); });

    const fail = (msg) => {
      status.classList.add("is-error");
      status.innerHTML = `${msg} You can also <a href="${issues}" target="_blank" rel="noopener">write to us on GitHub</a>.`;
    };

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      status.classList.remove("is-error");
      const name = form.elements.name;
      const email = form.elements.email;
      let bad = null;
      [name, email].forEach((el) => {
        const ok = el.value.trim() !== "" && el.checkValidity();
        el.setAttribute("aria-invalid", String(!ok));
        if (!ok && !bad) bad = el;
      });
      if (bad) {
        status.classList.add("is-error");
        status.textContent = bad === name ? "Please tell us your name." : "Please add an email we can reply to.";
        bad.focus();
        return;
      }
      const key = form.dataset.key;
      if (!key) return fail("This form isn't connected yet.");

      const interests = $$('input[name="interest"]:checked', form).map((c) => c.value);
      const data = {
        access_key: key,
        subject: `opennet: ${name.value.trim()} wants to join`,
        from_name: "opennet website",
        replyto: email.value.trim(),
        name: name.value.trim(),
        email: email.value.trim(),
        "year & branch": form.elements.year.value.trim() || "-",
        github: form.elements.github.value.trim() || "-",
        "wants to help with": interests.join(", ") || "-",
        message: form.elements.message.value.trim() || "-",
      };
      send.disabled = true;
      status.textContent = "Sending…";
      try {
        // plain form data, no custom headers: a "simple" request, so there's no CORS preflight
        const body = new FormData();
        Object.entries(data).forEach(([k, v]) => body.append(k, String(v)));
        if (form.elements.botcheck.checked) body.append("botcheck", "on"); // only bots tick the hidden box
        const res = await fetch("https://api.web3forms.com/submit", { method: "POST", headers: { Accept: "application/json" }, body });
        const out = await res.json().catch(() => ({}));
        if (!res.ok || !out.success) throw new Error(out.message || res.status);
        $("[data-join-name]", dialog).textContent = data.name.split(/\s+/)[0];
        start.hidden = true;
        done.hidden = false;
        status.textContent = "";
      } catch (err) {
        fail("Couldn't send that just now.");
      } finally {
        send.disabled = false;
      }
    });
    ["name", "email"].forEach((n) => form.elements[n].addEventListener("input", (e) => e.target.removeAttribute("aria-invalid")));
  }

  /* ---------- themes: a swatch recolours the section and swaps the phone ---------- */
  function setupThemes() {
    const section = $("#themes");
    if (!section) return;
    const shot = $("#theme-shot");
    const name = $("#theme-name");
    const btns = $$(".swatch", section);
    let want = "";
    let picked = false;
    let visible = false;

    const show = async (btn) => {
      const id = (want = btn.dataset.theme);
      const img = new Image();
      img.src = `assets/screens/themes/${id}.webp`;
      try { await img.decode(); } catch (_) { return; }
      if (want !== id) return; // another theme was picked while this one loaded
      shot.classList.add("swap");
      await new Promise((r) => setTimeout(r, REDUCED ? 0 : 220));
      if (want !== id) return;
      const label = btn.textContent.trim();
      shot.src = img.src;
      shot.alt = `opennet Home in the ${label} theme`;
      name.textContent = label;
      section.style.cssText = btn.style.cssText;
      btns.forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
      const row = btn.parentNode; // one swipeable row on small screens
      row.scrollTo({ left: btn.offsetLeft - row.offsetLeft - (row.clientWidth - btn.offsetWidth) / 2, behavior: REDUCED ? "auto" : "smooth" });
      shot.classList.remove("swap");
    };

    btns.forEach((b) => b.addEventListener("click", () => { picked = true; show(b); }));
    if (REDUCED || !("IntersectionObserver" in window)) return;
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; }, { threshold: 0.3 }).observe(section);
    // plays through the themes until someone picks one; holds while the section is in use
    setInterval(() => {
      if (picked || !visible || document.hidden || section.matches(":focus-within, :hover")) return;
      const i = btns.findIndex((b) => b.getAttribute("aria-pressed") === "true");
      show(btns[(i + 1) % btns.length]);
    }, 3500);
  }

  setupNav();
  setupDownloads();
  setupReveal();
  setupHero();
  setupThemes();
  setupShare();
  setupVideos();
  setupJoin();
  loadRelease();
  loadStars();
})();
