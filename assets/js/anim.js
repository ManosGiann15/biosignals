/* Figure helpers shared by every signal page.
   Bio.figure(id, {height, draw})   a drawing that redraws on resize/theme change
   Bio.stepper(id, {height, steps, draw})  the same, played as captioned steps
   Text is always drawn at a fixed readable size; layouts adapt to the width. */
(function () {
  "use strict";
  const Bio = (window.Bio = window.Bio || {});
  const FONT = '"Atkinson Hyperlegible Next","Segoe UI",system-ui,sans-serif';
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");

  /* ---- colours come from the CSS variables, so dark mode just works ---- */
  let palette = {};
  Bio.col = (name) => (palette[name] ??= getComputedStyle(document.documentElement).getPropertyValue("--" + name).trim());
  const figures = [];
  document.addEventListener("bio:theme", () => { palette = {}; figures.forEach((f) => f.redraw()); });

  Bio.lerp = (a, b, p) => a + (b - a) * p;
  Bio.clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  Bio.ease = (p) => (p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2);
  /* progress of a sub-part of a step: 0 before a, 1 after b */
  Bio.part = (p, a, b) => Bio.ease(Bio.clamp((p - a) / (b - a)));

  /* ---- pen: canvas context with a few shorthands ---- */
  function pen(ctx, W, H) {
    const c = Bio.col;
    const P = { ctx, W, H, c, small: W < 520 };
    P.line = (x1, y1, x2, y2, color, w = 2, dash) => {
      ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = w; ctx.lineCap = "round"; if (dash) { ctx.setLineDash(dash); ctx.lineCap = "butt"; }
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); ctx.restore();
    };
    P.path = (pts, color, w = 2, close, fill) => {
      ctx.save(); ctx.lineJoin = "round"; ctx.lineCap = "round"; ctx.beginPath();
      pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      if (close) ctx.closePath();
      if (fill) { ctx.fillStyle = fill; ctx.fill(); }
      if (color) { ctx.strokeStyle = color; ctx.lineWidth = w; ctx.stroke(); }
      ctx.restore();
    };
    P.rect = (x, y, w, h, fill, stroke, r = 0, lw = 1.5) => {
      ctx.beginPath(); ctx.roundRect(x, y, Math.max(0, w), Math.max(0, h), r);
      if (fill) { ctx.fillStyle = fill; ctx.fill(); }
      if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
    };
    P.dot = (x, y, r, fill, stroke, lw = 1.5) => {
      ctx.beginPath(); ctx.arc(x, y, Math.max(0, r), 0, 7);
      if (fill) { ctx.fillStyle = fill; ctx.fill(); }
      if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
    };
    P.ell = (x, y, a, b, fill, stroke, lw = 1.5, rot = 0) => {
      ctx.beginPath(); ctx.ellipse(x, y, Math.max(0, a), Math.max(0, b), rot, 0, 7);
      if (fill) { ctx.fillStyle = fill; ctx.fill(); }
      if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
    };
    /* o: {size, bold, align, base, color, halo, max} ; "\n" breaks lines */
    P.text = (s, x, y, o = {}) => {
      const size = o.size || 15;
      ctx.font = `${o.bold ? 700 : 450} ${size}px ${FONT}`;
      ctx.textAlign = o.align || "left"; ctx.textBaseline = o.base || "alphabetic";
      let lines = String(s).split("\n");
      if (o.max) lines = lines.flatMap((l) => {
        const out = [""];
        for (const w of l.split(" ")) {
          const next = (out.at(-1) + " " + w).trim();
          if (out.at(-1) && ctx.measureText(next).width > o.max) out.push(w); else out[out.length - 1] = next;
        }
        return out;
      });
      lines.forEach((l, i) => {
        const yy = y + i * size * 1.25;
        if (o.halo !== false) { ctx.strokeStyle = c("bg"); ctx.lineWidth = 4; ctx.lineJoin = "round"; ctx.strokeText(l, x, yy); }
        ctx.fillStyle = o.color || c("ink"); ctx.fillText(l, x, yy);
      });
      return lines.length * size * 1.25;
    };
    P.width = (s, size = 15, bold) => { ctx.font = `${bold ? 700 : 450} ${size}px ${FONT}`; return ctx.measureText(s).width; };
    P.arrow = (x1, y1, x2, y2, color, w = 2.5, head = 8) => {
      const a = Math.atan2(y2 - y1, x2 - x1), L = Math.hypot(x2 - x1, y2 - y1);
      if (L < 2) return;
      const h = Math.min(head, L);
      P.line(x1, y1, x2 - Math.cos(a) * h * 0.8, y2 - Math.sin(a) * h * 0.8, color, w);
      P.path([[x2, y2], [x2 - h * Math.cos(a - 0.45), y2 - h * Math.sin(a - 0.45)], [x2 - h * Math.cos(a + 0.45), y2 - h * Math.sin(a + 0.45)]], null, 0, true, color);
    };
    /* label with a thin leader line to a point */
    P.tag = (s, x, y, px, py, o = {}) => {
      P.line(x, y + (py > y ? 5 : -11), px, py, c("ink-2"), 1);
      P.text(s, x, y, { align: "center", ...o });
    };
    P.alpha = (a, fn) => { ctx.save(); ctx.globalAlpha *= Bio.clamp(a); fn(); ctx.restore(); };
    P.clip = (x, y, w, h, fn) => { ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip(); fn(); ctx.restore(); };
    /* plot: box {x,y,w,h}, data array, range [lo,hi]; draws only to fraction `upto` */
    P.plot = (b, data, [lo, hi], color, o = {}) => {
      const n = data.length, end = Math.floor((o.upto ?? 1) * (n - 1));
      const X = (i) => b.x + (i / (n - 1)) * b.w, Y = (v) => b.y + b.h - ((v - lo) / (hi - lo)) * b.h;
      const pts = [];
      const per = n / b.w;
      if (per > 3) { /* many samples per pixel: keep the min and max of each */
        for (let px = 0; px < b.w; px++) {
          const a = Math.floor(px * per), z = Math.min(end + 1, Math.floor((px + 1) * per));
          if (a > end) break;
          let mn = Infinity, mx = -Infinity;
          for (let i = a; i < z; i++) { if (data[i] < mn) mn = data[i]; if (data[i] > mx) mx = data[i]; }
          if (mn <= mx) pts.push([b.x + px, Y(mx)], [b.x + px, Y(mn)]);
        }
      } else for (let i = 0; i <= end; i++) pts.push([X(i), Y(data[i])]);
      if (o.fill && pts.length) P.path([...pts, [pts.at(-1)[0], Y(Math.max(lo, 0))], [pts[0][0], Y(Math.max(lo, 0))]], null, 0, true, o.fill);
      P.path(pts, color, o.w || 1.75);
      return { X, Y, end };
    };
    P.axis = (b, o = {}) => {
      const col = c("line"), t = { size: 14, color: c("ink-2") };
      if (o.zero != null) P.line(b.x, o.zero, b.x + b.w, o.zero, col, 1);
      if (o.frame) { P.line(b.x, b.y, b.x, b.y + b.h, col, 1); P.line(b.x, b.y + b.h, b.x + b.w, b.y + b.h, col, 1); }
      (o.xt || []).forEach(([p, s]) => { const x = b.x + p * b.w; P.line(x, b.y + b.h, x, b.y + b.h + 4, col, 1); P.text(s, x, b.y + b.h + 18, { ...t, align: "center" }); });
      (o.yt || []).forEach(([y, s]) => { P.text(s, b.x - 7, y, { ...t, align: "right", base: "middle" }); });
      if (o.xl) P.text(o.xl, b.x + b.w, b.y + b.h + (o.xt ? 36 : 18), { ...t, align: "right" });
      if (o.yl) P.text(o.yl, b.x, b.y - 7, { ...t, color: c("ink") });
    };
    return P;
  }

  /* ---- figure ---- */
  Bio.figure = function (id, o) {
    const el = document.getElementById(id);
    if (!el) return null;
    const cv = document.createElement("canvas");
    cv.setAttribute("role", "img");
    cv.setAttribute("aria-label", o.label || el.querySelector(".fig-title")?.textContent || "");
    const stage = el.querySelector(".stage"), title = el.querySelector(".fig-title");
    if (stage) stage.append(cv); else if (title) title.after(cv); else el.prepend(cv);
    const f = {
      el, cv, state: o.state || {},
      redraw() {
        const W = cv.clientWidth;
        if (!W) return;
        const H = Math.round(typeof o.height === "function" ? o.height(W) : o.height);
        const dpr = Math.min(3, devicePixelRatio || 1);
        if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) {
          cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); cv.style.height = H + "px";
        }
        const ctx = cv.getContext("2d");
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, W, H);
        o.draw(pen(ctx, W, H), f.state);
      },
    };
    o.f = f; /* so draw() can set the caption through this.f */
    figures.push(f);
    new ResizeObserver(() => f.redraw()).observe(el);
    document.fonts?.ready.then(() => f.redraw());
    return f;
  };

  /* a labelled slider or checkbox wired to figure state */
  Bio.slider = function (f, o) {
    const ctl = f.el.querySelector(".fig-ctl"), lab = document.createElement("label");
    lab.className = "grow";
    const inp = Object.assign(document.createElement("input"), { type: "range", min: o.min, max: o.max, step: o.step || 1 });
    inp.value = o.value;
    const out = document.createElement("output");
    lab.append(o.label + ": ", out, inp);
    ctl.append(lab);
    const set = () => { f.state[o.key] = +inp.value; out.textContent = o.fmt ? o.fmt(+inp.value) : inp.value; inp.setAttribute("aria-valuetext", out.textContent); };
    inp.addEventListener("input", () => { set(); f.redraw(); });
    set();
    return inp;
  };
  Bio.toggle = function (f, o) {
    const ctl = f.el.querySelector(".fig-ctl"), lab = document.createElement("label");
    lab.className = "check";
    const inp = Object.assign(document.createElement("input"), { type: "checkbox", checked: !!o.value });
    lab.append(inp, document.createTextNode(o.label));
    ctl.append(lab);
    f.state[o.key] = inp.checked;
    inp.addEventListener("change", () => { f.state[o.key] = inp.checked; f.redraw(); });
    return inp;
  };
  /* one-of-many buttons */
  Bio.choice = function (f, o) {
    const ctl = f.el.querySelector(".fig-ctl"), g = document.createElement("div");
    g.setAttribute("role", "group"); g.setAttribute("aria-label", o.label);
    g.style.cssText = "display:flex;flex-wrap:wrap;gap:.5rem;width:100%";
    const btns = o.options.map(([v, t]) => {
      const b = document.createElement("button"); b.type = "button"; b.textContent = t;
      b.addEventListener("click", () => pick(v)); g.append(b); b._v = v; return b;
    });
    function pick(v) { f.state[o.key] = v; btns.forEach((b) => b.setAttribute("aria-pressed", b._v === v)); o.onpick?.(v); f.redraw(); }
    ctl.append(g); pick(o.value); return pick;
  };
  Bio.caption = function (f, html) { const c = f.el.querySelector(".fig-cap"); if (c && c.innerHTML !== html) c.innerHTML = html; };

  /* ---- stepper ----
     steps: [{t: title, c: caption, ms: duration}]
     draw(P, step, p, state): p runs 0..1 inside a step; p = 1 is the still frame. */
  Bio.stepper = function (id, o) {
    const el = document.getElementById(id);
    if (!el) return null;
    const stage = document.createElement("div"); stage.className = "stage";
    const cap = document.createElement("p"); cap.className = "fig-cap"; cap.setAttribute("aria-live", "polite");
    const ctl = document.createElement("div"); ctl.className = "fig-ctl";
    const note = el.querySelector(".fig-note");
    [stage, cap, ctl].forEach((n) => (note ? el.insertBefore(n, note) : el.append(n)));
    const mk = (t, cls) => { const b = document.createElement("button"); b.type = "button"; b.textContent = t; if (cls) b.className = cls; ctl.append(b); return b; };
    const play = mk("Play", "primary"), back = mk("Step back"), fwd = mk("Step forward"), again = mk("Restart");

    let step = 0, p = 1, mode = "still", last = 0, hold = 0, raf = 0;
    const f = Bio.figure(id, { ...o, draw: (P, s) => o.draw(P, step, p, s) });
    f.steps = o.steps;

    function ui() {
      const s = o.steps[step];
      Bio.caption(f, `<strong>Step ${step + 1} of ${o.steps.length}: ${s.t}</strong>${s.c}`);
      play.textContent = mode === "play" ? "Pause" : "Play";
      back.disabled = step === 0;
      fwd.disabled = step === o.steps.length - 1 && p === 1;
      el.dataset.step = step; el.dataset.mode = mode;
    }
    function stop() { cancelAnimationFrame(raf); raf = 0; mode = "still"; }
    /* enough time to read the caption before moving on */
    const readTime = (s) => 900 + 42 * s.c.replace(/<[^>]+>/g, "").length;
    function frame(now) {
      const dt = Math.min(60, now - last); last = now;
      const s = o.steps[step];
      if (p < 1) p = Math.min(1, p + (dt * (Bio.speed || 1)) / (s.ms || 1800));
      else {
        hold += dt * (Bio.speed || 1);
        if (mode === "once") { stop(); ui(); return f.redraw(); }
        if (hold > readTime(s)) {
          if (step === o.steps.length - 1) { stop(); ui(); return f.redraw(); }
          go(step + 1);
        }
      }
      f.redraw();
      raf = requestAnimationFrame(frame);
    }
    function go(k) { step = k; hold = 0; p = reduced.matches ? 1 : 0; ui(); }
    function run(m) { cancelAnimationFrame(raf); mode = m; hold = 0; last = performance.now(); raf = requestAnimationFrame(frame); ui(); }

    play.addEventListener("click", () => {
      if (mode === "play") { stop(); ui(); return; }
      if (step === o.steps.length - 1 && p === 1) go(0);
      else if (step === 0 && p === 1) go(0);
      run("play");
    });
    /* forward: play one step, then stop on it. Pressed mid-step: finish it at once. */
    fwd.addEventListener("click", () => {
      if (p < 1 && step === o.steps.length - 1) { stop(); p = 1; ui(); f.redraw(); return; }
      stop(); go(step + 1);
      if (reduced.matches) { ui(); f.redraw(); } else run("once");
    });
    back.addEventListener("click", () => { stop(); step = Math.max(0, step - 1); p = 1; ui(); f.redraw(); });
    again.addEventListener("click", () => { stop(); step = 0; p = 1; ui(); f.redraw(); });
    f.show = (k) => { stop(); step = k; p = 1; ui(); f.redraw(); };
    f.get = () => ({ step, p, mode });
    ui();
    return f;
  };
})();
