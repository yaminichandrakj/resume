/* Yaminichandra K J · Case File
   A stack of paper sheets in 3D. Turning a page lifts the top sheet and flips it away.
   Vanilla JS + GSAP. */
(() => {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const phone = () => innerWidth < 768;

  const stack = $("#stack");
  const sheets = $$(".sheet", stack);
  const slugs = sheets.map((s) => s.dataset.slug);
  const tabs = $("#tabs");
  stack.appendChild(tabs); // tabs ride on the stack so they tilt with it
  const tabBtns = $$("button", tabs);

  const state = { cur: 0, busy: false };
  const SEED = [0, -1.1, 0.9, -0.6, 1.3, -0.8]; // each sheet's resting skew under the top one

  /* ---------------------------------------------------------
     Stack pose
     --------------------------------------------------------- */
  function poseFor(i) {
    const d = i - state.cur;
    if (d < 0) return { rotationY: -112, x: "-6%", z: 140, rotationZ: -2, y: 0, autoAlpha: 0 };
    return { rotationY: 0, x: d * 3, y: d * 5, z: -d * 6, rotationZ: d === 0 ? 0 : SEED[i], autoAlpha: d <= 3 ? 1 : 0 };
  }
  function layout(animate, skip = new Set()) {
    sheets.forEach((s, i) => {
      if (skip.has(i)) return;
      const p = poseFor(i);
      s.classList.toggle("is-top", i === state.cur);
      s.classList.toggle("show", i === state.cur);
      s.classList.add("in-stack");
      s.style.zIndex = String(100 - Math.abs(i - state.cur));
      if (animate && !reduced) gsap.to(s, { ...p, duration: 0.8, ease: "expo.out", overwrite: "auto" });
      else gsap.set(s, p);
    });
    sheets.forEach((s, i) => s.setAttribute("aria-hidden", String(i !== state.cur)));
    sheets.forEach((s, i) => s.inert = i !== state.cur);
  }

  /* ---------------------------------------------------------
     Things on a sheet drop into place (pop)
     --------------------------------------------------------- */
  function popIn(sheet) {
    if (reduced) return;
    const light = phone();
    $$("[data-pop]", sheet).forEach((el, k) => {
      const heavy = !light && el.dataset.pop;
      el.animate(
        heavy
          ? [{ opacity: 0, translate: "0 -28px", scale: "1.08", rotate: `${(k % 2 ? 1 : -1) * 3}deg` }, { opacity: 1, translate: "0 2px", scale: "0.995", rotate: "0deg", offset: 0.7 }, { opacity: 1, translate: "0 0", scale: "1", rotate: "0deg" }]
          : [{ opacity: 0, translate: "0 12px" }, { opacity: 1, translate: "0 0" }],
        { duration: heavy ? 700 : 520, delay: 40 + k * (light ? 40 : 60), easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "backwards" }
      );
    });
  }

  function stampIn(el, delay, shake) {
    if (!el) return;
    if (reduced) { el.style.opacity = 0.92; return; }
    el.style.opacity = 0;
    el.animate([{ opacity: 0, scale: "2.6" }, { opacity: 0.95, scale: "0.96", offset: 0.82 }, { opacity: 0.92, scale: "1" }],
      { duration: 520, delay, easing: "cubic-bezier(0.7, 0, 0.84, 0)", fill: "forwards" });
    if (shake) setTimeout(() => gsap.fromTo(stack, { y: 0 }, { y: 4, duration: 0.05, yoyo: true, repeat: 3, ease: "none", clearProps: "y" }), delay + 430);
  }

  /* ---------------------------------------------------------
     Per-sheet arrival
     --------------------------------------------------------- */
  const arrive = {
    file(s, first) { if (first) stampIn($("#stampReview"), 900); },
    engagements() { const t = $(".eng-tab[aria-selected='true']"); if (t) memoHook(t.getAttribute("aria-controls")); },
    builds() { const t = $(".pr[aria-selected='true']"); if (t) showProject(t.dataset.proj); },
    verdict(s, first) { if (first) stampIn($("#stampFinal"), 650, true); },
  };

  /* ---------------------------------------------------------
     Turning pages
     --------------------------------------------------------- */
  function chrome() {
    tabBtns.forEach((b, k) => b.setAttribute("aria-current", String(k === state.cur)));
    $("#pageNo").textContent = String(state.cur + 1).padStart(2, "0");
    $("#pageT").textContent = sheets[state.cur].dataset.title;
    $("#prevBtn").disabled = state.cur === 0;
    $("#nextBtn").disabled = state.cur === sheets.length - 1;
    if (location.hash.slice(1) !== slugs[state.cur]) history.replaceState(null, "", "#" + slugs[state.cur]);
    $$("#dots i").forEach((d, k) => d.classList.toggle("on", k === state.cur));
  }

  function go(i) {
    i = Math.max(0, Math.min(sheets.length - 1, i));
    if (i === state.cur || state.busy) return;
    closeViewer(); stopApply(); pauseMedia();
    const from = state.cur, fwd = i > from, light = phone();
    state.busy = true;
    const tl = gsap.timeline({ onComplete: () => { state.busy = false; } });

    if (reduced) {
      state.cur = i; layout(false); chrome(); land(i); state.busy = false; return;
    }
    if (fwd) {
      // the top sheet(s) lift (desktop only) and turn away, accelerating, so nothing hangs mid-turn
      const leaving = sheets.slice(from, i);
      state.cur = i;
      dismissCoach();
      const lift = light ? 0 : 0.14, turn = light ? 0.42 : 0.6, gap = light ? 0.05 : 0.09;
      leaving.forEach((s, k) => {
        const at = k * gap;
        s.style.zIndex = "300"; s.classList.add("flipping");
        if (lift) tl.to(s, { z: 70, rotationZ: -1.2, y: -5, duration: lift, ease: "power2.out" }, at);
        else tl.set(s, { z: 4 }, at);
        tl.to(s, { rotationY: -108, x: "-8%", z: light ? 40 : 140, rotationZ: -3, duration: turn, ease: "power2.in" }, at + lift)
          .to(s, { autoAlpha: 0, duration: 0.1, ease: "none" }, at + lift + turn - 0.1)
          .add(() => { s.classList.remove("show", "flipping"); }, at + lift + turn);
      });
      tl.add(() => {
        layout(true, new Set(leaving.map((s) => sheets.indexOf(s))));
        leaving.forEach((s) => s.classList.remove("is-top"));
        chrome(); land(i);
      }, 0.02);
    } else {
      const returning = sheets.slice(i, from).reverse();
      state.cur = i;
      layout(true, new Set(returning.map((s) => sheets.indexOf(s))));
      const dur = light ? 0.5 : 0.75;
      returning.forEach((s, k) => {
        const idx = sheets.indexOf(s), at = k * 0.08;
        s.style.zIndex = String(300 - k);
        s.classList.add("show");
        tl.set(s, { autoAlpha: 1 }, at).to(s, { ...poseFor(idx), duration: dur, ease: "power3.out" }, at);
      });
      tl.add(() => land(i), 0.02)
        .add(() => { chrome(); sheets.forEach((s, k) => { s.classList.toggle("is-top", k === i); s.classList.toggle("show", k === i); s.style.zIndex = String(100 - Math.abs(k - i)); }); }, dur);
    }
  }

  const visited = new Set();
  function land(i) {
    const s = sheets[i];
    const first = !visited.has(i);
    visited.add(i);
    const sc = $(".sheet-in", s); if (sc) sc.scrollTop = 0;
    if (first) popIn(s); // things drop in once; a revisit shows the sheet as you left it
    const h = arrive[s.dataset.slug]; if (h) h(s, first);
  }

  const next = () => go(state.cur + 1);
  const prev = () => go(state.cur - 1);

  document.addEventListener("click", (e) => {
    const t = e.target.closest("[data-go]"); if (!t) return;
    e.preventDefault(); go(+t.dataset.go);
  });
  $("#nextBtn").addEventListener("click", next);
  $("#prevBtn").addEventListener("click", prev);
  addEventListener("hashchange", () => { const k = slugs.indexOf(location.hash.slice(1)); if (k >= 0) go(k); });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && $("#viewer").classList.contains("is-open")) return closeViewer();
    if (e.metaKey || e.ctrlKey || e.altKey || /^(input|textarea|select)$/i.test(e.target.tagName)) return;
    if (e.target.closest("[role='tablist']") && /^Arrow/.test(e.key)) return;
    if (e.key === "ArrowRight" || e.key === "PageDown") { e.preventDefault(); next(); }
    if (e.key === "ArrowLeft" || e.key === "PageUp") { e.preventDefault(); prev(); }
  });

  /* Wheel: one page per gesture. Content that scrolls scrolls first. */
  let acc = 0, last = 0, locked = false;
  addEventListener("wheel", (e) => {
    if ($("#viewer").classList.contains("is-open") || e.target.closest(".b-body, .film iframe")) return;
    const now = performance.now(), gap = now - last; last = now;
    if (gap > 260) { locked = false; acc = 0; }
    if (locked || state.busy) return;
    const horiz = Math.abs(e.deltaX) > Math.abs(e.deltaY);
    const d = horiz ? e.deltaX : e.deltaY;
    const sc = $(".sheet-in", sheets[state.cur]);
    if (!horiz && sc && sc.scrollHeight > sc.clientHeight + 2) {
      const canDown = sc.scrollTop + sc.clientHeight < sc.scrollHeight - 2, canUp = sc.scrollTop > 2;
      if ((d > 0 && canDown) || (d < 0 && canUp)) return;
    }
    if (Math.sign(d) !== Math.sign(acc)) acc = 0;
    acc += d;
    if (Math.abs(acc) > 60) { locked = true; acc > 0 ? next() : prev(); acc = 0; }
  }, { passive: true });

  /* Touch: drag the sheet; it follows the finger and flips past a third of the width */
  let drag = null;
  stack.addEventListener("pointerdown", (e) => {
    if (e.pointerType === "mouse" || state.busy || e.target.closest(".no-swipe, .b-body, .film iframe, .bcard")) return;
    drag = { x: e.clientX, y: e.clientY, axis: null, dx: 0, id: e.pointerId, t: performance.now() };
  });
  addEventListener("pointermove", (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.axis) { if (Math.hypot(dx, dy) < 14) return; drag.axis = Math.abs(dx) > Math.abs(dy) * 1.8 ? "x" : "y"; }
    if (drag.axis !== "x") return;
    drag.dx = dx;
    const w = stack.clientWidth;
    if (dx < 0 && state.cur < sheets.length - 1) {
      gsap.set(sheets[state.cur], { rotationY: Math.max(-112, (dx / w) * 140), z: Math.min(90, -dx * 0.3), rotationZ: (dx / w) * 3 });
    } else if (dx > 0 && state.cur > 0) {
      const p = sheets[state.cur - 1]; p.classList.add("show");
      gsap.set(p, { autoAlpha: 1, zIndex: 200, rotationY: Math.min(0, -112 + (dx / w) * 140), x: 0, y: 0, z: 60, rotationZ: 0 });
    }
  });
  const endDrag = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const { dx, axis, t } = drag; drag = null;
    if (axis !== "x") return;
    const w = stack.clientWidth, v = Math.abs(dx) / (performance.now() - t);
    const commit = Math.abs(dx) > w * 0.38 || (v > 0.8 && Math.abs(dx) > 70);
    if (dx < 0 && state.cur < sheets.length - 1) commit ? next() : gsap.to(sheets[state.cur], { ...poseFor(state.cur), duration: 0.5, ease: "expo.out" });
    else if (dx > 0 && state.cur > 0) commit ? prev() : gsap.to(sheets[state.cur - 1], { ...poseFor(state.cur - 1), duration: 0.45, ease: "power2.in" });
  };
  addEventListener("pointerup", endDrag);
  addEventListener("pointercancel", endDrag);

  /* Desk tilt and lamp follow the cursor */
  const lamp = $(".lamp");
  let pressed = false;
  addEventListener("pointerdown", () => (pressed = true));
  addEventListener("pointerup", () => (pressed = false));
  if (finePointer && !reduced) {
    const rx = gsap.quickTo(stack, "rotationX", { duration: 1.1, ease: "power3.out" });
    const ry = gsap.quickTo(stack, "rotationY", { duration: 1.1, ease: "power3.out" });
    addEventListener("pointermove", (e) => {
      const nx = e.clientX / innerWidth - 0.5, ny = e.clientY / innerHeight - 0.5;
      const aiming = pressed || (e.target.closest && e.target.closest(".viewer, button, a, [role='tab'], .ticket, .bcard"));
      if (!phone() && !aiming) { rx(-ny * 5); ry(nx * 7); }
      lamp.style.setProperty("--lx", e.clientX + "px");
      lamp.style.setProperty("--ly", e.clientY + "px");
    });
    document.addEventListener("pointerleave", () => { rx(0); ry(0); });
  }

  /* ---------------------------------------------------------
     Brief: tickets flip
     --------------------------------------------------------- */
  $$(".ticket").forEach((t) => t.addEventListener("click", () => {
    const on = t.getAttribute("aria-pressed") !== "true";
    t.setAttribute("aria-pressed", String(on));
  }));

  /* ---------------------------------------------------------
     Tabs helper
     --------------------------------------------------------- */
  function wireTabs(list, onSelect) {
    const pick = (k) => {
      list.forEach((t, j) => { t.setAttribute("aria-selected", String(j === k)); t.tabIndex = j === k ? 0 : -1; });
      list[k].scrollIntoView({ block: "nearest", inline: "center", behavior: reduced ? "auto" : "smooth" });
      onSelect(list[k]);
    };
    list.forEach((t, k) => {
      t.addEventListener("click", () => { if (t.getAttribute("aria-selected") !== "true") pick(k); });
      t.addEventListener("keydown", (e) => {
        const n = /Arrow(Down|Right)/.test(e.key) ? (k + 1) % list.length : /Arrow(Up|Left)/.test(e.key) ? (k - 1 + list.length) % list.length : null;
        if (n !== null) { e.preventDefault(); pick(n); list[n].focus(); }
      });
    });
  }

  /* Engagements: memos get swapped like papers on a desk */
  wireTabs($$(".eng-tab"), (tab) => {
    const id = tab.getAttribute("aria-controls");
    const old = $(".memo:not([hidden])"), nu = $("#" + id);
    if (old === nu) return;
    const show = () => {
      $$(".memo").forEach((m) => (m.hidden = m !== nu));
      if (!reduced) gsap.fromTo(nu, { opacity: 0, y: -36, rotation: -6, scale: 1.04 }, { opacity: 1, y: 0, rotation: -0.8, scale: 1, duration: 0.75, ease: "expo.out", clearProps: "opacity,transform" });
      memoHook(id);
    };
    if (reduced || !old) return show();
    gsap.to(old, { opacity: 0, x: 40, rotation: 5, y: 10, duration: 0.25, ease: "power2.in", onComplete: () => { gsap.set(old, { clearProps: "all" }); show(); } });
  });
  function memoHook(id) {
    if (id === "m-stealth") drawMatrix(true);
    if (id === "m-after") fillMentees();
  }
  const mentees = $(".mentees");
  mentees.innerHTML = "<span></span>".repeat(15);
  function fillMentees() {
    const d = $$("span", mentees); d.forEach((x) => x.classList.remove("on"));
    d.forEach((x, k) => setTimeout(() => x.classList.add("on"), reduced ? 0 : 250 + k * 60));
  }
  const matrix = $("#matrix");
  const gaps = new Set(); { let s = 11; const r = () => (s = (s * 9301 + 49297) % 233280) / 233280; while (gaps.size < 14) gaps.add(Math.floor(r() * 24) * 33 + Math.floor(r() * 33)); }
  let raf = 0;
  function drawMatrix(anim) {
    if (!matrix.offsetParent) return;
    cancelAnimationFrame(raf);
    const dpr = Math.min(devicePixelRatio || 1, 2), w = matrix.clientWidth, h = matrix.clientHeight;
    matrix.width = w * dpr; matrix.height = h * dpr;
    const c = matrix.getContext("2d"); c.setTransform(dpr, 0, 0, dpr, 0, 0);
    const cols = 33, rows = 24, g = 2, cw = (w - g * (cols - 1)) / cols, rh = (h - g * (rows - 1)) / rows, total = cols * rows;
    const t0 = performance.now(), dur = anim && !reduced ? 1500 : 0;
    const frame = (now) => {
      const p = dur ? Math.min(1, (now - t0) / dur) : 1, e = 1 - Math.pow(1 - p, 3);
      c.clearRect(0, 0, w, h);
      for (let k = 0; k < total; k++) {
        const r = Math.floor(k / cols), col = k % cols;
        if (dur && (r + col) / (rows + cols) > e) continue;
        const gap = gaps.has(k) && p > 0.9;
        c.fillStyle = gap ? "#c4362a" : k % 6 === 0 ? "rgba(27,26,23,.38)" : "rgba(27,26,23,.13)";
        c.fillRect(col * (cw + g), r * (rh + g), cw, rh);
      }
      if (p < 1) raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
  }

  /* ---------------------------------------------------------
     Builds: live demos
     --------------------------------------------------------- */
  const P = {
    optionwise: {
      name: "Optionwise", url: "https://yaminichandrakj.github.io/optionwise/", display: "yaminichandrakj.github.io/optionwise",
      pitch: "A practice desk for NSE index options: live quotes, a broker-style option chain, a strategy builder and paper trading on a dummy balance. No real money, ever.",
      shows: "makes an intimidating product learnable by doing",
      logos: [["nodedotjs", "Node.js"]], tags: "JavaScript · live NSE data · Windows app",
      links: [["GitHub", "https://github.com/yaminichandrakj/optionwise"], ["Download", "https://github.com/yaminichandrakj/optionwise/releases"]],
      modes: [{ key: "live", label: "Live site", type: "iframe", src: "https://yaminichandrakj.github.io/optionwise/", poster: "assets/shot-optionwise.jpg" }],
    },
    thermiq: {
      name: "ThermIQ", url: "https://therm-iq.vercel.app", display: "therm-iq.vercel.app",
      pitch: "An AI knowledge platform for thermal power plants. It finds gaps in a plant's know-how against national standards and prices each gap in ₹ crore of operating risk.",
      shows: "turns a technical problem into the number a plant head acts on",
      logos: [["googlegemini", "Gemini"], ["neo4j", "Neo4j"], ["firebase", "Firebase"], ["vercel", "Vercel"]], tags: "RAG · Qdrant",
      links: [["GitHub", "https://github.com/yaminichandrakj/thermIQ"]],
      modes: [
        { key: "video", label: "Watch intro", type: "video", src: "assets/thermiq-intro.mp4", poster: "assets/thermiq-poster.jpg" },
        { key: "live", label: "Try it live", type: "iframe", src: "https://therm-iq.vercel.app", poster: "assets/shot-thermiq.jpg" },
      ],
    },
    mf: {
      name: "MF Growth Analyser", url: "https://mf-growth.streamlit.app", display: "mf-growth.streamlit.app",
      pitch: "Live analytics across 8,000+ mutual fund schemes from four APIs: SIP and lumpsum simulators with step-up, tax and inflation, index benchmarks, risk metrics and a goal planner.",
      shows: "makes an investing decision legible to non-finance people",
      logos: [["python", "Python"], ["streamlit", "Streamlit"]], tags: "pandas",
      links: [["GitHub", "https://github.com/yaminichandrakj/mf-growth-analyser"]],
      modes: [{ key: "live", label: "Live app", type: "iframe", src: "https://mf-growth.streamlit.app/?embed=true", note: "Streamlit apps sleep when idle. The first start can take up to 30 seconds." }],
    },
    apply: {
      name: "app.ly", url: null, display: "app.ly · walkthrough",
      pitch: "An AI browser extension that fills job applications, writes and attaches a tailored cover letter, and remembers recurring answers. It also talks to AI assistants over MCP.",
      shows: "automates a painful, repetitive workflow end to end",
      logos: [], tags: "Browser extension · LLMs · MCP · source private",
      links: [["Privacy policy", "https://yaminichandrakj.github.io/app.ly-privacy/"]],
      modes: [{ key: "demo", label: "Demo", type: "apply" }],
    },
  };
  const viewer = $("#viewer"), vBody = $("#vBody"), vUrl = $("#vUrl"), vOpen = $("#vOpen"), info = $("#projInfo");
  let cur = null, viewerHome = null;
  const frames = new Map();

  function showProject(key) {
    const p = P[key]; if (!p) return;
    const changed = cur !== key; cur = key;
    info.innerHTML = `
      <p>${p.pitch}</p>
      <p class="shows">↳ ${p.shows}</p>
      <div class="stack-logos">${p.logos.map(([s, n]) => `<img src="assets/logos/${s}.svg" alt="${n}" title="${n}" />`).join("")}<span>${p.tags}</span></div>
      <div class="proj-links">
        <button type="button" class="btn proj-try" id="projTry">${key === "apply" ? "Watch the demo" : "Try it here"} <i class="ph ph-arrow-right" aria-hidden="true"></i></button>
        ${p.url ? `<a class="ulink" href="${p.url}" target="_blank" rel="noopener">Open site ↗</a>` : ""}
        ${p.links.map(([l, h]) => `<a class="ulink" href="${h}" target="_blank" rel="noopener">${l}</a>`).join("")}
      </div>`;
    $("#projTry").addEventListener("click", () => openViewer());
    vUrl.textContent = p.display;
    vOpen.hidden = !p.url; if (p.url) vOpen.href = p.url;
    if (!reduced && changed) gsap.fromTo(info.children, { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.5, stagger: 0.05, ease: "expo.out", clearProps: "all" });
    if (phone()) { vBody.innerHTML = ""; return; }
    if (changed || !vBody.firstChild) {
      renderMode(p, p.modes[0].key);
      if (!reduced) gsap.fromTo(vBody, { opacity: 0.2, scale: 0.98 }, { opacity: 1, scale: 1, duration: 0.6, ease: "expo.out", clearProps: "all" });
    }
  }
  function renderMode(p, mode) {
    stopApply(); pauseMedia();
    const m = p.modes.find((x) => x.key === mode);
    vBody.innerHTML = "";
    if (m.type === "iframe") mountFrame(m);
    if (m.type === "video") {
      const v = document.createElement("video");
      Object.assign(v, { src: m.src, poster: m.poster, muted: true, loop: true, playsInline: true, controls: true, preload: "metadata" });
      v.setAttribute("aria-label", `${p.name} intro video`);
      vBody.appendChild(v); if (!reduced) v.play().catch(() => {});
    }
    if (m.type === "apply") mountApply();
    if (p.modes.length > 1) {
      const sw = document.createElement("div"); sw.className = "mode-switch";
      sw.innerHTML = p.modes.map((x) => `<button type="button" data-mode="${x.key}" aria-pressed="${x.key === mode}">${x.label}</button>`).join("");
      sw.addEventListener("click", (e) => { const b = e.target.closest("[data-mode]"); if (b) renderMode(p, b.dataset.mode); });
      vBody.appendChild(sw);
    }
    fit();
  }
  function mountFrame(m) {
    if (viewer.classList.contains("is-open")) return loadFrame(m);

    if (m.poster) { const i = document.createElement("img"); i.className = "poster"; i.src = m.poster; i.alt = ""; vBody.appendChild(i); }
    const boot = document.createElement("div"); boot.className = "boot";
    boot.innerHTML = `<div class="boot-inner">${m.poster ? "" : `<p class="boot-big">The real app, inside this frame.</p>`}
      <button type="button" class="btn">Start live demo <i class="ph ph-play" aria-hidden="true"></i></button>
      <p class="boot-note">${m.note || "Opens the real site full size, ready to click around."}</p></div>`;
    vBody.appendChild(boot);
    boot.style.cursor = "pointer";
    boot.addEventListener("click", () => openViewer(m.key));
  }
  // the real site, at full size and fully interactive (only ever inside the open window)
  function loadFrame(m) {
    const bar = document.createElement("span"); bar.className = "loading-bar"; vBody.appendChild(bar);
    const note = document.createElement("p"); note.className = "frame-note";
    note.textContent = m.note || "Loading the live site...";
    vBody.appendChild(note);
    requestAnimationFrame(() => (bar.style.width = "72%"));
    const f = document.createElement("iframe");
    f.src = m.src; f.title = "Live demo"; f.style.opacity = "0"; f.setAttribute("allow", "clipboard-write; fullscreen");
    vBody.prepend(f); fit();
    const slow = setTimeout(() => { note.innerHTML = `Still waking up. You can also <a href="${vOpen.href}" target="_blank" rel="noopener">open it in a new tab</a>.`; }, 12000);
    f.addEventListener("load", () => {
      clearTimeout(slow); bar.style.width = "100%"; setTimeout(() => (bar.style.opacity = 0), 450);
      f.style.transition = "opacity .4s"; f.style.opacity = "1";
      note.style.opacity = "0";
    }, { once: true });
  }
  function fit() {
    const f = $("iframe", vBody); if (!f) return;
    const w = vBody.clientWidth, h = vBody.clientHeight;
    if (phone() || viewer.classList.contains("is-open")) { Object.assign(f.style, { width: w + "px", height: h + "px", transform: "none" }); return; }
    const s = w / 1280;
    Object.assign(f.style, { width: "1280px", height: h / s + "px", transform: `scale(${s})` });
  }
  if ("ResizeObserver" in window) new ResizeObserver(fit).observe(vBody);
  let scrim = null;
  function openViewer(modeKey) {
    const p = P[cur];
    const live = p.modes.find((m) => m.type === "iframe" || m.type === "apply");
    const mode = modeKey || (live ? live.key : p.modes[0].key);
    stopApply(); pauseMedia();
    viewerHome = viewer.parentElement;
    scrim = document.createElement("div"); scrim.className = "v-scrim";
    scrim.addEventListener("click", closeViewer);
    document.body.appendChild(scrim);
    document.body.appendChild(viewer);
    viewer.classList.add("is-open");
    renderMode(p, mode);
    if (!reduced) {
      if (phone()) gsap.fromTo(viewer, { yPercent: 100 }, { yPercent: 0, duration: 0.5, ease: "expo.out" });
      else gsap.fromTo(viewer, { opacity: 0, y: 24, scale: 0.97 }, { opacity: 1, y: 0, scale: 1, duration: 0.5, ease: "expo.out", clearProps: "transform,opacity" });
      gsap.fromTo(scrim, { opacity: 0 }, { opacity: 1, duration: 0.35 });
    }
    $("#vClose").focus();
  }
  function closeViewer() {
    if (!viewer.classList.contains("is-open")) return;
    stopApply(); pauseMedia();
    const sc = scrim; scrim = null;
    const done = () => {
      viewer.classList.remove("is-open"); gsap.set(viewer, { clearProps: "all" });
      vBody.innerHTML = "";
      if (sc && sc.parentNode) sc.parentNode.removeChild(sc);
      if (viewerHome) viewerHome.appendChild(viewer);
      if (!phone() && cur) renderMode(P[cur], P[cur].modes[0].key); // back to the preview on the sheet
    };
    if (reduced) return done();
    if (sc) gsap.to(sc, { opacity: 0, duration: 0.3 });
    if (phone()) gsap.to(viewer, { yPercent: 100, duration: 0.4, ease: "expo.in", onComplete: done });
    else gsap.to(viewer, { opacity: 0, y: 16, scale: 0.98, duration: 0.3, ease: "power2.in", onComplete: done });
  }
  $("#vClose").addEventListener("click", closeViewer);
  function pauseMedia() { $$("video", vBody).forEach((v) => v.pause()); }

  let applyTl = null;
  function stopApply() { if (applyTl) { applyTl.kill(); applyTl = null; } }
  function mountApply() {
    const d = document.createElement("div"); d.className = "apply-demo";
    d.innerHTML = `
      <div class="apply-form">
        <h4>Founder's Office Associate</h4>
        <p class="apply-co">An early-stage startup · Bengaluru</p>
        <div class="af-row"><label>Full name</label><div class="af-field" data-t="Yaminichandra K J"></div></div>
        <div class="af-row"><label>Email</label><div class="af-field" data-t="kjyaminichandra@gmail.com"></div></div>
        <div class="af-row"><label>Why this role?</label><div class="af-field long" data-t="I like working where strategy meets execution. I've sized markets, built plans and shipped products, and a founder's office is where all three happen in the same week."></div></div>
        <div class="af-row"><label>Cover letter</label><div class="af-file"><i class="ph ph-paperclip" aria-hidden="true"></i><span>No file yet</span></div></div>
        <span class="apply-submit">Submit application</span>
      </div>
      <div class="apply-side">
        <div class="as-h">app.ly <span>is filling this in</span></div>
        <div class="as-log">
          <p><i class="ph ph-check" aria-hidden="true"></i>Read 4 fields</p>
          <p><i class="ph ph-check" aria-hidden="true"></i>Reused 2 saved answers</p>
          <p><i class="ph ph-check" aria-hidden="true"></i>Drafted "Why this role?"</p>
          <p><i class="ph ph-check" aria-hidden="true"></i>Wrote a tailored letter</p>
          <p><i class="ph ph-check" aria-hidden="true"></i>Attached it as a PDF</p>
          <p><i class="ph ph-check" aria-hidden="true"></i>Submitted, nothing retyped</p>
        </div>
      </div>`;
    vBody.appendChild(d);
    const replay = document.createElement("button"); replay.type = "button"; replay.className = "replay";
    replay.innerHTML = `<i class="ph ph-arrow-counter-clockwise" aria-hidden="true"></i>Replay`;
    replay.addEventListener("click", () => { stopApply(); d.remove(); replay.remove(); mountApply(); });
    vBody.appendChild(replay);
    const f = $$(".af-field", d), logs = $$(".as-log p", d), file = $(".af-file", d), sub = $(".apply-submit", d);
    const done = () => { file.classList.add("done"); file.lastElementChild.textContent = "Cover_Letter.pdf"; };
    if (reduced) { f.forEach((x) => { x.textContent = x.dataset.t; x.classList.add("filled"); }); logs.forEach((l) => l.classList.add("on")); done(); sub.textContent = "Submitted"; sub.classList.add("done"); return; }
    const type = (el, spd) => { const tx = el.dataset.t, o = { n: 0 }; return gsap.to(o, { n: tx.length, duration: tx.length * spd, ease: "none",
      onStart: () => el.classList.add("typing"),
      onUpdate: () => { el.innerHTML = tx.slice(0, Math.round(o.n)) + '<span class="caret"></span>'; },
      onComplete: () => { el.textContent = tx; el.classList.remove("typing"); el.classList.add("filled"); } }); };
    applyTl = gsap.timeline({ delay: 0.5 })
      .add(() => logs[0].classList.add("on"))
      .add(() => logs[1].classList.add("on"), "+=0.45")
      .add(type(f[0], 0.025), "+=0.15").add(type(f[1], 0.018))
      .add(() => logs[2].classList.add("on"), "+=0.2")
      .add(type(f[2], 0.013))
      .add(() => logs[3].classList.add("on"), "+=0.3")
      .add(() => { logs[4].classList.add("on"); done(); }, "+=0.9")
      .add(() => { logs[5].classList.add("on"); sub.textContent = "Submitted"; sub.classList.add("done"); }, "+=0.7");
  }
  wireTabs($$(".pr"), (t) => showProject(t.dataset.proj));

  /* ---------------------------------------------------------
     Off the clock and verdict
     --------------------------------------------------------- */
  $("#trailer").addEventListener("click", function () {
    const f = document.createElement("iframe");
    f.src = "https://www.youtube-nocookie.com/embed/zw1xv4f4vmI?autoplay=1&rel=0";
    f.title = "Sandigdha trailer"; f.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen"; f.allowFullscreen = true;
    this.replaceWith(f);
  });

  const bcard = $("#bcard");
  $$("[data-flip]", bcard).forEach((b) => b.addEventListener("click", () => bcard.classList.toggle("flipped")));
  $("#copyEmail").addEventListener("click", async function () {
    const lbl = $("#copyLabel"), em = this.dataset.email;
    try { await navigator.clipboard.writeText(em); lbl.textContent = "Copied to clipboard"; } catch (e) { lbl.textContent = em; }
    setTimeout(() => (lbl.textContent = em), 1800);
  });

  /* ---------------------------------------------------------
     Lights
     --------------------------------------------------------- */
  const themeBtn = $("#themeBtn");
  function paintTheme() {
    const dark = document.documentElement.dataset.theme === "dark";
    $("#themeLabel").textContent = "Desk lamp";
    themeBtn.setAttribute("aria-pressed", String(dark));
    themeBtn.setAttribute("aria-label", dark ? "Desk lamp is on (dark mode). Turn it off" : "Desk lamp is off (light mode). Turn it on");
    const m = $('meta[name="theme-color"]'); if (m) m.content = dark ? "#1b1916" : "#d4cec2";
  }
  themeBtn.addEventListener("click", () => {
    const nt = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    const apply = () => { document.documentElement.dataset.theme = nt; try { localStorage.setItem("ykj-theme", nt); } catch (e) {} paintTheme(); };
    if (!document.startViewTransition || reduced) return apply();
    const r = themeBtn.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
    const rad = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    document.startViewTransition(apply).ready.then(() => {
      document.documentElement.animate({ clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${rad}px at ${x}px ${y}px)`] },
        { duration: 800, easing: "cubic-bezier(0.76, 0, 0.24, 1)", pseudoElement: "::view-transition-new(root)" });
    }).catch(() => {});
  });
  paintTheme();

  /* ---------------------------------------------------------
     Phone: make the swipe obvious (a coach chip, an edge tab, and the sheet nudging itself)
     --------------------------------------------------------- */
  let coachEl = null, peekEl = null;
  function showCoach() {
    let seen = false; try { seen = localStorage.getItem("ykj-swiped") === "1"; } catch (e) {}
    if (seen || state.cur !== 0) return;
    coachEl = document.createElement("div");
    coachEl.className = "coach";
    coachEl.innerHTML = '<span class="hand"><i class="ph ph-hand-pointing" aria-hidden="true"></i></span>Swipe left to turn the page';
    document.body.appendChild(coachEl);
    peekEl = document.createElement("span");
    peekEl.className = "edge-peek"; peekEl.innerHTML = '<i class="ph ph-caret-left" aria-hidden="true"></i>';
    sheets[state.cur].appendChild(peekEl);
    if (reduced) { coachEl.style.opacity = 1; return; }
    coachEl.animate([{ opacity: 0, transform: "translateY(12px)" }, { opacity: 1, transform: "none" }], { duration: 500, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "forwards" });
    const s = sheets[state.cur];
    gsap.timeline({ repeat: 1, repeatDelay: 0.8, delay: 0.3 })
      .to(s, { rotationY: -16, z: 24, duration: 0.55, ease: "power2.out" })
      .to(s, { rotationY: 0, z: 0, duration: 0.7, ease: "expo.out" });
  }
  function dismissCoach() {
    try { localStorage.setItem("ykj-swiped", "1"); } catch (e) {}
    if (peekEl) { peekEl.parentNode.removeChild(peekEl); peekEl = null; }
    if (!coachEl) return;
    const c = coachEl; coachEl = null;
    c.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, fill: "forwards" }).onfinish = () => c.parentNode && c.parentNode.removeChild(c);
  }

  /* ---------------------------------------------------------
     Opening: the file is set down on the desk
     --------------------------------------------------------- */
  state.cur = Math.max(0, slugs.indexOf(location.hash.slice(1)));
  layout(false);
  chrome();
  if (reduced) land(state.cur);
  else {
    gsap.fromTo(stack, { y: 120, rotationX: 32, z: -320 }, { y: 0, rotationX: 0, z: 0, duration: 1.4, ease: "expo.out", clearProps: "y,z" });
    gsap.from(sheets.slice(state.cur + 1, state.cur + 4), { x: 0, y: 0, rotationZ: 0, duration: 1.2, delay: 0.35, ease: "expo.out", stagger: 0.06 });
    setTimeout(() => land(state.cur), 450);
    if (phone()) setTimeout(showCoach, 1500);
  }
  addEventListener("resize", fit);
})();
