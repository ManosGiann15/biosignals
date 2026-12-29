/* MRI figures for sections 1 to 3: spins, magnetization, RF pulse, relaxation. */
(function () {
  "use strict";
  const { lerp, clamp, part } = Bio, D = DSP, PI = Math.PI;
  const neg = (s) => String(s).replace("-", "−");

  /* ---- shared drawing ---- */
  /* an arrow in 3-D: alpha from the z axis, phi around it (degrees); returns its tip */
  const tip = (cx, cy, R, al, ph) => { const a = (al * PI) / 180, f = (ph * PI) / 180; return [cx + R * Math.sin(a) * Math.cos(f), cy - R * Math.cos(a) + 0.32 * R * Math.sin(a) * Math.sin(f)]; };
  const axes = (P, cx, cy, R, o = {}) => {
    const c = P.c; P.ell(cx, cy, R, R * 0.32, o.plane === false ? null : c("panel-2"), c("line"), 1.2);
    P.line(cx, cy + (o.down || 0), cx, cy - R * 1.12, c("line"), 1.5); P.text("z", cx + 6, cy - R * 1.08, { size: 14, color: c("ink-2") });
    if (o.b0 !== false) { P.arrow(cx - R * 1.02, cy - R * 0.45, cx - R * 1.02, cy - R * 1.12, c("c-b0"), 4, 11); P.text("B₀", cx - R * 1.02 + 9, cy - R * 0.95, { bold: true, size: 15, color: c("c-b0") }); }
  };
  const vec = (P, cx, cy, R, al, ph, col, w = 3, h = 10) => { const t = tip(cx, cy, R, al, ph); P.arrow(cx, cy, t[0], t[1], col, w, h); return t; };
  const proton = (P, x, y, ang, L, col) => { const a = (ang * PI) / 180, u = Math.sin(a), v = -Math.cos(a); P.arrow(x - u * L, y - v * L, x + u * L, y + v * L, col, 2.4, 8); P.dot(x, y, L * 0.42, P.c("panel-2"), P.c("ink"), 1.4); P.text("+", x, y + 0.5, { size: Math.max(12, L * 0.6), bold: true, align: "center", base: "middle", halo: false }); };
  const wave = (P, x, y, w, amp, n, col, lw = 2.2, ph = 0) => P.path(Array.from({ length: 80 }, (_, i) => [x + (i / 79) * w, y + amp * Math.sin((i / 79) * n * 2 * PI + ph)]), col, lw);
  /* letter with a real subscript */
  const sub = (P, a, b, x, y, o = {}) => { const s = o.size || 16, w1 = P.width(a, s, o.bold), w2 = P.width(b, s * 0.72, o.bold), x0 = o.align === "center" ? x - (w1 + w2) / 2 : x; P.text(a, x0, y, { ...o, align: "left", size: s }); P.text(b, x0 + w1, y + s * 0.28, { ...o, align: "left", size: s * 0.72 }); if (o.after) P.text(o.after, x0 + w1 + w2 + 5, y, { ...o, align: "left", size: s }); };
  Bio.mri = { tip, axes, vec, proton, wave, sub };

  const r0 = D.rng(12), RAND = Array.from({ length: 12 }, (_, i) => i * 30 + r0() * 12), ORD = [4, 9, 1, 7, 11, 2, 6, 0, 10, 5, 3, 8], UP = [1, 1, 0, 1, 0, 1, 1, 0, 1, 1, 0, 1];
  /* 12 protons; o = 0 random, 1 aligned */
  const crowd = (P, x, y, w, h, o) => {
    const nx = 4, ny = 3, L = Math.min(w / nx, h / ny) * 0.36;
    for (let i = 0; i < 12; i++) { let a = RAND[ORD[i]]; const target = (UP[i] ? 0 : 180) + (i % 2 ? 24 : -24); let d = ((target - a + 540) % 360) - 180; proton(P, x + ((i % nx) + 0.5) * (w / nx), y + (Math.floor(i / nx) + 0.5) * (h / ny), a + d * o, L, P.c(o > 0.5 && !UP[i] ? "ink-2" : "ink")); }
  };

  /* ---------- 1. the whole way in five pictures ---------- */
  const phantom = Bio.phantom = (n) => Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => {
    const x = ((j + 0.5) / n - 0.5) * 2, y = ((i + 0.5) / n - 0.5) * 2, e = (cx, cy, a, b) => ((x - cx) / a) ** 2 + ((y - cy) / b) ** 2 < 1;
    if (!e(0, 0, 0.72, 0.88)) return 0; if (!e(0, 0, 0.66, 0.82)) return 0.95; if (!e(0, 0, 0.61, 0.77)) return 0.12;
    if (e(-0.14, -0.1, 0.09, 0.26) || e(0.14, -0.1, 0.09, 0.26)) return 0.15; if (e(0.3, 0.38, 0.1, 0.1)) return 1;
    if (e(0, 0, 0.5, 0.64)) return 0.75; return 0.5;
  }));
  /* draw a matrix of 0..1 as gray (or with a color function returning [r,g,b]) */
  Bio.image = (P, M, x, y, w, h, fn) => {
    const ny = M.length, nx = M[0].length, cv = document.createElement("canvas"); cv.width = nx; cv.height = ny;
    const g = cv.getContext("2d"), d = g.createImageData(nx, ny);
    for (let i = 0; i < ny; i++) for (let j = 0; j < nx; j++) { const v = clamp(M[i][j]) * 255, k = 4 * (i * nx + j), q = fn ? fn(M[i][j], i, j) : [v, v, v]; d.data[k] = q[0]; d.data[k + 1] = q[1]; d.data[k + 2] = q[2]; d.data[k + 3] = 255; }
    g.putImageData(d, 0, 0); P.ctx.save(); P.ctx.imageSmoothingEnabled = false; P.ctx.drawImage(cv, x, y, w, h); P.ctx.restore();
  };
  const PH = phantom(32), FIDW = (P, x, y, w, a, col, up = 1) => P.path(Array.from({ length: Math.floor(300 * up) + 1 }, (_, i) => [x + (i / 300) * w, y - a * Math.exp(-i / 85) * Math.cos(i * 0.24)]), col, 2.2);

  Bio.stepper("m-chain", {
    height: 250,
    steps: [
      { t: "the body is full of small magnets", c: "Hydrogen nuclei (H⁺, protons) are in water and fat. Each one behaves like a tiny magnet. They point in all directions, so together they give nothing." },
      { t: "a strong magnet puts them in order", c: "The field B₀ aligns them, along the field or against it. A few more point along it. Their sum is the net magnetization M." },
      { t: "a radio pulse tips them over", c: "An RF pulse (radio waves) with exactly the right frequency tips M away from its axis." },
      { t: "a coil listens", c: "After the pulse, M turns back to its place. This moving magnetization induces a small voltage in the receiver coil. That is the MR signal." },
      { t: "the computer makes the picture", c: "Extra fields that differ from place to place mark where each signal comes from. A Fourier transform turns the signals into the image." },
    ],
    draw(P, k, p) {
      const { c, W } = P, w = Math.min(W - 40, 380), x = (W - w) / 2, cx = W / 2;
      if (k < 2) { crowd(P, x + (k ? 24 : 0), 18, w - (k ? 90 : 0), 212, k ? part(p, 0.1, 0.8) : 0); if (k) P.alpha(part(p, 0, 0.3), () => { P.arrow(x, 210, x, 50, c("c-b0"), 6, 14); P.text("B₀", x + 10, 48, { bold: true, color: c("c-b0"), size: 17 }); P.alpha(part(p, 0.7, 1), () => { P.arrow(x + w - 30, 190, x + w - 30, 90, c("c-mag"), 6, 15); P.text("M", x + w - 30, 78, { bold: true, align: "center", color: c("c-mag"), size: 17 }); }); }); }
      if (k === 2) { const R = 100, y = 172, q = part(p, 0.15, 0.9); axes(P, cx, y, R); const wx = Math.min(cx + R * 1.08 - 40, W - 84); wave(P, wx, 60, 74, 9, 4, c("c-rf"), 2.6, -p * 18); P.text("RF pulse", wx, 40, { bold: true, size: 15, color: c("c-rf") }); const t = vec(P, cx, y, R, 90 * q, 30 + q * 700, c("c-mag"), 5, 14); P.text("M", t[0] + 10, t[1] - 8, { bold: true, size: 17, color: c("c-mag") }); }
      if (k === 3) { const R = 62, a = W < 430 ? 78 : cx - 150, y = 145; axes(P, a, y, R); vec(P, a, y, R, 90 - 70 * p, p * 1500 + 40, c("c-mag"), 4, 12); const x1 = a + R + 34; P.ell(x1, y, 10, 40, null, c("ink"), 4); P.text("coil", x1, y - 50, { align: "center", size: 15, bold: true }); const b = x1 + 24, bw = Math.min(W - 14 - b, 210); P.rect(b, y - 48, bw, 96, c("panel"), null, 6); FIDW(P, b, y, bw, 40, c("c-signal"), p); P.text("signal", b + bw, y - 56, { align: "right", bold: true, size: 15, color: c("c-signal") }); }
      if (k === 4) { const s = 200, q = part(p, 0, 0.9), rows = Math.max(1, Math.round(32 * q)); P.rect(cx - s / 2, 22, s, s, "#000"); Bio.image(P, PH.map((r, i) => (i < rows ? r : r.map(() => 0))), cx - s / 2, 22, s, s); }
    },
  });

  /* ---------- 2. from many spins to one arrow ---------- */
  Bio.stepper("m-spin", {
    height: (W) => (W < 520 ? 290 : 270),
    steps: [
      { t: "no field: random", c: "Each magnetic moment μ points somewhere else. With very many of them, every direction is balanced by the opposite one. The sum is zero." },
      { t: "B₀ on: parallel or anti-parallel", c: "Now only two orders are possible: with the field (parallel, spin-up) or against it (anti-parallel, spin-down). A few more are parallel. Notice the angle: they do not line up perfectly." },
      { t: "precession", c: "Because of this angle, each moment circles around the axis of B₀, like a spinning top that leans. This is Larmor precession. The dashed line is the path of the tip." },
      { t: "add them all up", c: "Up and down: more moments point up, so a sum M<sub>z</sub> stays. Sideways: they are spread around the circle (out of phase), so the sideways parts cancel. The net magnetization M points along B₀." },
    ],
    draw(P, k, p) {
      const { c, W } = P, H = P.H, cx = W / 2, w = Math.min(W - 30, 400);
      if (k < 2) { crowd(P, cx - w / 2 + (k ? 26 : 0), 14, w - (k ? 26 : 0), H - 34, k ? part(p, 0.1, 0.9) : 0); if (k) P.alpha(part(p, 0, 0.2), () => { P.arrow(cx - w / 2 + 4, H - 40, cx - w / 2 + 4, 50, c("c-b0"), 6, 14); P.text("B₀", cx - w / 2 + 12, 44, { bold: true, color: c("c-b0"), size: 17 }); }); return; }
      const R = 104, y = k === 2 ? H - 62 : H / 2 + 4, x = k === 2 ? cx : cx - Math.min(80, W * 0.2);
      if (k === 2) {
        const [tx, ty] = tip(x, y, R * 1.35, 34, 0), rr = tx - x; P.arrow(x, y + 18, x, 14, c("c-b0"), 5, 13); P.text("B₀", x + 10, 26, { bold: true, color: c("c-b0"), size: 17 });
        P.ctx.save(); P.ctx.setLineDash([5, 5]); P.ell(x, ty, rr, rr * 0.32, null, c("control"), 1.6); P.ctx.restore();
        const t = tip(x, y, R * 1.35, 34, 40 - p * 1080); P.arrow(x, y, t[0], t[1], c("ink"), 4, 13); P.dot(lerp(x, t[0], 0.45), lerp(y, t[1], 0.45), 17, c("panel-2"), c("ink"), 1.6); P.text("+", lerp(x, t[0], 0.45), lerp(y, t[1], 0.45), { bold: true, size: 18, align: "center", base: "middle", halo: false });
        P.text("μ", t[0] + 10, t[1] + 4, { bold: true, size: 17 }); P.text("ω₀", x + rr + 12, ty + 22, { size: 16, color: c("ink-2") }); return;
      }
      const q = part(p, 0.45, 0.95); P.line(x, 12, x, H - 12, c("line"), 1.5);
      const n = 9, m = 6; P.alpha(lerp(1, 0.35, q), () => { for (let i = 0; i < n; i++) vec(P, x, y, R, 34, (i * 360) / n + 10, c("ink"), 2, 8); for (let i = 0; i < m; i++) { const t = tip(x, y, R, 146, (i * 360) / m + 10); P.arrow(x, y, t[0], t[1], c("ink-2"), 2, 8); } });
      P.text("9 up", x + 72, y - 92, { size: 15 }); P.text("6 down", x + 72, y + 104, { size: 15, color: c("ink-2") });
      P.alpha(q, () => { P.arrow(x, y, x, y - 82 * q - 6, c("c-mag"), 7, 16); const X = x + Math.min(120, W * 0.3); P.text("M", X, y - 26, { bold: true, size: 20, color: c("c-mag") }); sub(P, "M", "z", X, y + 2, { size: 16, after: "≠ 0" }); P.text("sideways ≈ 0", X, y + 26, { size: 16 }); });
    },
  });

  /* ---------- 2. Larmor frequency ---------- */
  const lar = Bio.figure("m-larmor", {
    height: 250,
    draw(P, s) {
      const { c, W } = P, b = { x: 50, y: 28, w: W - 74, h: 170 }, X = (B) => b.x + (B / 7.5) * b.w, Y = (f) => b.y + b.h - (f / 320) * b.h, f = D.larmor(s.b);
      P.axis(b, { frame: true, xt: [[0, "0"], [1.5 / 7.5, "1.5"], [3 / 7.5, "3"], [7 / 7.5, "7"]], yt: [0, 100, 200, 300].map((v) => [Y(v), v]), yl: "Larmor frequency in MHz", xl: "field B₀ in tesla (T)" });
      P.line(X(0), Y(0), X(7.4), Y(D.larmor(7.4)), c("c-b0"), 3); P.line(X(s.b), b.y + b.h, X(s.b), Y(f), c("ink"), 1.5, [5, 4]); P.line(b.x, Y(f), X(s.b), Y(f), c("ink"), 1.5, [5, 4]); P.dot(X(s.b), Y(f), 7, c("c-rf"), c("bg"), 2);
      P.text(f.toFixed(1) + " MHz", clamp(X(s.b) - 10, b.x + 90, W), Y(f) + (f > 250 ? 24 : -12), { bold: true, align: "right", size: 16 });
      Bio.caption(this.f, `<strong>${s.b} T: ${f.toFixed(1)} million turns per second</strong>${s.b === 1.5 || s.b === 3 ? "This is a normal hospital scanner. " : s.b === 7 ? "7 T is used for special applications. " : ""}Twice the field gives twice the frequency.`);
    },
  });
  if (lar) Bio.slider(lar, { key: "b", label: "Field B₀", min: 0.5, max: 7, step: 0.5, value: 1.5, fmt: (v) => v + " T" });

  /* ---------- 3. flip angle ---------- */
  const rf = Bio.figure("m-rf", {
    height: 264,
    draw(P, s) {
      const { c, W } = P, a = D.flip(s.b, s.t), small = W < 480, R = small ? 74 : 100, cx = small ? 98 : W * 0.34, y = 142; axes(P, cx, y, R);
      if (a > 95) P.line(cx, y, cx, y + R * 1.05, c("line"), 1.5);
      const n = Math.max(2, Math.round(a * 1.5)), pts = Array.from({ length: n }, (_, i) => { const q = (i / (n - 1)) * a; return tip(cx, y, R, q, 20 + q * 12); }); P.path(pts, c("c-mag"), 1.2);
      vec(P, cx, y, R, a, 20 + a * 12, c("c-mag"), 5, 14);
      const x = small ? W - 100 : W * 0.68, mz = Math.cos((a * PI) / 180), mx = Math.abs(Math.sin((a * PI) / 180)), Z = 140, h = 88;
      P.line(x - 14, Z, x + 90, Z, c("ink"), 1.5);
      [["z", mz], ["xy", mx]].forEach(([n, v], i) => { const X = x + i * 48; P.rect(X, v >= 0 ? Z - v * h : Z, 30, Math.abs(v) * h, i ? c("c-signal") : c("c-mag"), null, 3); sub(P, "M", n, X + 15, v < -0.05 ? Z - 12 : Z + 20, { bold: true, align: "center", size: 16 }); });
      P.text("up", x + 15, 38, { size: 14, align: "center", color: c("ink-2") }); P.text("sideways", x + 63, 38, { size: 14, align: "center", color: c("ink-2") });
      const A = Math.round(a); Bio.caption(this.f, `<strong>Flip angle ${A}°</strong>${A < 3 ? "No pulse yet. M points along B₀ and the coil hears nothing." : Math.abs(A - 90) <= 3 ? "M lies in the x-y plane. This gives the strongest signal in the coil." : Math.abs(A - 180) <= 5 ? "M is turned upside down. There is almost no sideways part, so almost no signal." : A < 90 ? "A part of M already lies sideways. Only this part can be measured." : "M went past the plane. The sideways part gets smaller again."}`);
    },
  });
  if (rf) { Bio.slider(rf, { key: "t", label: "Pulse duration Δt", min: 0, max: 2, step: 0.05, value: 0.95, fmt: (v) => v.toFixed(2) + " ms" }); Bio.slider(rf, { key: "b", label: "Pulse strength B₁", min: 1, max: 6, value: 3, fmt: (v) => v + " µT" }); }

  /* ---------- 3. the whole story ---------- */
  const SPR = [-1, -0.62, -0.3, 0, 0.35, 0.66, 1];
  Bio.stepper("m-story", {
    height: 372,
    steps: [
      { t: "waiting", c: "Only B₀. M points up. The single moments are spread around the circle, so nothing is left sideways. The coil hears nothing." },
      { t: "RF pulse on", ms: 3200, c: "B₁ turns with the Larmor frequency, so it can push the moments. It does two things: it tips M down, and it makes the moments rotate <b>in phase</b> (together). M spirals toward the x-y plane." },
      { t: "RF pulse off", ms: 2200, c: "After a 90° pulse, M lies in the plane and rotates. All moments point the same way. The coil gets its strongest voltage." },
      { t: "transverse relaxation (T2)", ms: 3600, c: "Neighboring spins disturb each other. Some run a little faster, some slower. The arrows fan out, their sum gets smaller, and the signal decays. This is fast." },
      { t: "longitudinal relaxation (T1)", ms: 3600, c: "The spins give their energy to the surrounding molecules and go back to their old order. M<sub>z</sub> grows again. This is slower, and the coil does not hear it." },
    ],
    draw(P, k, p) {
      const { c, W } = P, small = W < 520, R = small ? Math.min(66, W * 0.2) : 88, x1 = small ? W * 0.27 : W * 0.28, x2 = small ? W * 0.76 : W * 0.73, y = 140;
      const q = k === 1 ? part(p, 0.05, 1) : 0;
      let al = [0, 90 * q, 90, 90, 90][k], coh = [0, q, 1, Math.exp(-p * 4.2), 0.015][k], mz = [1, Math.cos((al * PI) / 180), 0, 0.12 * p, lerp(0.12, 1, 1 - Math.exp(-p * 4))][k], mxy = [0, Math.sin((al * PI) / 180), 1, coh, 0][k], ph = [0, q * 900, p * 1000, p * 1300, 0][k] + 30;
      P.text(small ? "M seen\nfrom the side" : "M seen from the side", x1, 20, { bold: true, align: "center", size: 15 }); P.text("the moments\nseen from above", x2, 20, { bold: true, align: "center", size: 15 });
      axes(P, x1, y, R, {}); if (k === 1) { wave(P, x1 + R * 0.5, 52, 56, 7, 4, c("c-rf"), 2.4, -p * 26); P.text("B₁", x1 + R * 0.5 + 62, 57, { bold: true, color: c("c-rf"), size: 15 }); }
      const M = Math.hypot(mz, mxy), an = (Math.atan2(mxy, mz) * 180) / PI; vec(P, x1, y, R * M, an, ph, c("c-mag"), 5, Math.min(14, 6 + 10 * M));
      const yc = 132; P.dot(x2, yc, R * 0.92, c("panel"), c("line"), 1.5); const fan = k === 0 || k === 4 ? 154 : k === 3 ? 154 * (1 - coh) : k === 1 ? 154 * (1 - coh) : 0;
      SPR.forEach((s) => { const a = ((ph + s * fan) * PI) / 180, L = R * 0.8 * (k === 4 ? lerp(1, 0.55, p) : k === 0 ? 0.55 : k === 1 ? lerp(0.55, 1, q) : 1); P.arrow(x2, yc, x2 + L * Math.cos(a), yc + L * Math.sin(a), c("ink"), 2, 8); });
      P.text(k === 0 || k === 4 ? "out of phase" : k === 3 ? "losing the phase" : k === 1 && q < 0.9 ? "getting in phase" : "in phase", x2, yc + R + 20, { align: "center", size: 15 });
      const b = { x: 14, y: 254, w: W - 28, h: 92 }, t0 = 0.22, ends = [0, t0, t0 + 0.09, 0.72, 1], a = k ? ends[k - 1] : 0, now = lerp(a, ends[k], p);
      P.text("Voltage in the coil", 14, 246, { bold: true, size: 15, color: c("c-signal") }); P.rect(b.x, b.y, b.w, b.h, c("panel"), null, 6); if (k >= 1) { P.rect(b.x, b.y, b.w * Math.min(now, t0), b.h, c("panel-2"), null, 6); P.text(small ? "RF" : "RF pulse", b.x + 6, b.y + 17, { size: 14, color: c("c-rf"), halo: false, bold: true }); }
      const pts = []; for (let i = 0; i <= 600; i++) { const t = i / 600; if (t > now) break; const v = t < t0 ? 0 : t < t0 + 0.09 ? 1 : Math.exp(-((t - t0 - 0.09) / 0.41) * 4.2); pts.push([b.x + t * b.w, b.y + b.h / 2 - v * 40 * Math.sin((t - t0) * 260)]); } P.path(pts, c("c-signal"), 2);
      P.text("time", W - 14, 364, { size: 14, align: "right", color: c("ink-2") });
    },
  });

  /* ---------- 3. T1 and T2 curves ---------- */
  const rel = Bio.figure("m-relax", {
    height: (W) => (W < 600 ? 480 : 256),
    draw(P, s) {
      const { c, W } = P, small = W < 600, w = small ? W - 86 : (W - 158) / 2;
      const g = (x, y, title, tmax, f, m, T, name, col, xt) => {
        const b = { x, y, w, h: 150 }, X = (t) => x + (t / tmax) * w, Y = (v) => y + 150 - v * 150;
        P.axis(b, { frame: true, xt: xt.map((t) => [t / tmax, t + (t === xt.at(-1) ? " ms" : "")]), yt: [[Y(0), "0"], [Y(1), "100%"]] }); sub(P, "M", title[0], x - 36, y - 24, { bold: true, size: 15, after: title[1] });
        if (name === "T2" && s.fid) { P.ctx.save(); P.ctx.setLineDash([7, 6]); P.path(Array.from({ length: 200 }, (_, i) => { const t = (i / 199) * tmax; return [X(t), Y(D.t2(t, T / 2.5))]; }), c("ink"), 2.2); P.ctx.restore(); P.text("dashed: T2*", x + w, y + 14, { size: 14, align: "right" }); }
        P.path(Array.from({ length: 200 }, (_, i) => { const t = (i / 199) * tmax; return [X(t), Y(f(t))]; }), col, 3.2);
        P.line(x, Y(m), X(T), Y(m), c("ink"), 1.4, [5, 4]); P.line(X(T), Y(m), X(T), Y(0), c("ink"), 1.4, [5, 4]); P.dot(X(T), Y(m), 6, c("ink"), c("bg"), 2);
        P.text(`${Math.round(m * 100)}% after ${name}`, X(T) + 10, Y(m) + (name === "T1" ? 20 : -8), { bold: true, size: 15 });
      };
      g(50, 44, ["z", "comes back (T1)"], 4000, (t) => D.t1(t, s.t1), 0.632, s.t1, "T1", c("c-mag"), [0, 1000, 2000, 3000, 4000].filter((v) => !small || v % 2000 === 0)); g(small ? 50 : 50 + w + 74, small ? 276 : 44, ["xy", "goes away (T2)"], 300, (t) => D.t2(t, s.t2), 0.368, s.t2, "T2", c("c-signal"), [0, 100, 200, 300]);
      Bio.caption(this.f, `<strong>T1 = ${s.t1} ms, T2 = ${s.t2} ms</strong>T1: the time until 63% is back. T2: the time until only 37% is left. In tissue, T2 is always shorter than T1.${s.fid ? " The real signal, the FID, decays faster (dashed line, T2*), because the field is not perfectly even." : ""}`);
    },
  });
  if (rel) { Bio.slider(rel, { key: "t1", label: "T1 of the tissue", min: 200, max: 2000, step: 50, value: 900, fmt: (v) => v + " ms" }); Bio.slider(rel, { key: "t2", label: "T2 of the tissue", min: 30, max: 150, step: 5, value: 80, fmt: (v) => v + " ms" }); Bio.toggle(rel, { key: "fid", label: "Show the real, faster decay (T2*)", value: false }); }
})();
