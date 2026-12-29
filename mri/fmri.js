/* MRI figures for sections 7 to 10: DTI, BOLD, fMRI experiment, GLM, statistics. */
(function () {
  "use strict";
  const { lerp, clamp, part } = Bio, D = DSP;
  const neg = (s) => String(s).replace("-", "−");

  /* ---------- 7. diffusion ---------- */
  const walk = (tract) => { const r = D.rng(31), out = []; for (let m = 0; m < 26; m++) { let x = 0, y = 0; const path = [[0, 0]]; if (tract) y = (r() - 0.5) * 0.2; path[0] = [0, y]; for (let i = 0; i < 90; i++) { x += r.normal() * 0.062; y += r.normal() * 0.062; if (tract) { if (y > 0.13) y = 0.26 - y; if (y < -0.13) y = -0.26 - y; y = clamp(y, -0.13, 0.13); } path.push([x, y]); } out.push(path); } return out; };
  const WALK = { free: walk(false), tract: walk(true) };
  const dti = Bio.figure("m-dti", {
    height: 244,
    draw(P, s) {
      const { c, W } = P, cx = W / 2, cy = 134, R = Math.min(92, W * 0.29); P.clip(8, 34, W - 16, 200, () => {
        if (s.k === "tract") for (let i = -3; i <= 3; i++) { P.rect(cx - R * 1.9, cy + i * R * 0.32 - R * 0.15, R * 3.8, R * 0.3, i ? c("panel") : c("panel-2"), c("c-nerve"), 8, 1.4); }
        WALK[s.k].forEach((w) => { P.alpha(0.35, () => P.path(w.map(([x, y]) => [cx + x * R, cy + y * R]), c("c-inh"), 1.1)); }); WALK[s.k].forEach((w) => { const [x, y] = w.at(-1); P.dot(cx + x * R, cy + y * R, 4, c("c-inh"), c("bg"), 1); });
        P.dot(cx, cy, 6, c("ink"), c("bg"), 2);
      });
      P.text("26 water molecules, all start at the dot", 14, 22, { size: 14 });
      Bio.caption(this.f, s.k === "free" ? "<strong>Free water: equal in all directions</strong>The molecules move randomly. After some time they form a round cloud. There is no preferred direction." : "<strong>Inside a white matter tract: along the fibers</strong>The walls of the fibers stop the movement sideways. The cloud is long and thin. Its long axis shows the direction of the fibers. This is what DTI uses.");
    },
  });
  if (dti) Bio.choice(dti, { key: "k", label: "Where is the water?", value: "free", options: [["free", "Free water"], ["tract", "In a fiber tract"]] });

  /* ---------- 7. BOLD ---------- */
  const rb = D.rng(5), CELLS = Array.from({ length: 64 }, () => [rb(), rb(), rb()]);
  Bio.stepper("m-bold", {
    height: (W) => (W < 520 ? 372 : 330),
    steps: [
      { t: "rest", c: "Normal blood flow. Some hemoglobin carries oxygen (red), some has given it away (blue, marked −)." },
      { t: "the neurons become active", c: "They need more energy, so they use more oxygen. For a short moment there is a little more deoxyhemoglobin." },
      { t: "the blood flow increases", c: "The body answers: much more fresh blood flows in. It brings <b>more</b> oxygen than the neurons use." },
      { t: "the signal rises", c: "So the active area now has a high concentration of oxyhemoglobin and less deoxyhemoglobin. The two have different magnetic properties. Deoxyhemoglobin disturbs the field; with less of it, the MRI signal gets stronger." },
    ],
    draw(P, k, p) {
      const { c, W } = P, q = part(p, 0, 0.8), use = lerp([1, 1, 1.4, 1.4][k], [1, 1.4, 1.4, 1.4][k], q), flow = lerp([1, 1, 1, 2][k], [1, 1, 2, 2][k], q), deo = lerp([0.42, 0.42, 0.52, 0.2][k], [0.42, 0.52, 0.2, 0.2][k], q), sig = lerp([1, 1, 0.94, 0.94][k], [1, 0.94, 0.94, 1.5][k], q);
      const x = 14, w = W - 28, yv = 116, h = 40 + 10 * (flow - 1); /* neurons above the vessel */
      for (let i = 0; i < 5; i++) { const X = x + ((i + 0.5) * w) / 5, on = k > 0 ? (k === 1 ? q : 1) : 0; for (let a = 0; a < 6; a++) { const b = (a * Math.PI) / 3 + i; P.line(X, 42, X + 22 * Math.cos(b), 42 + 22 * Math.sin(b), c("c-nerve"), 2.5); } P.dot(X, 42, 11, on > 0.4 ? c("c-nerve") : c("bg"), c("c-nerve"), 2.5); }
      P.text(k ? "active neurons" : "neurons at rest", 14, 82, { size: 14 });
      P.rect(x, yv - h / 2 + 14, w, h + 12, c("panel"), null, 0); for (const g of [0, 1]) P.line(x, yv - h / 2 + 14 + g * (h + 12), x + w, yv - h / 2 + 14 + g * (h + 12), c("c-o2"), 3);
      const n = Math.round((w / 340) * 24 * lerp(1, 1.5, flow - 1)); P.clip(x, yv - h, w, 2 * h + 40, () => { for (let i = 0; i < Math.min(64, n); i++) { const [a, b, d] = CELLS[i], X = x + ((a + p * 0.25 * flow) % 1) * w, Y = yv - h / 2 + 22 + b * (h - 4), blue = d < deo; P.dot(X, Y, 6, blue ? c("c-noo2") : c("c-o2")); if (blue) P.line(X - 3, Y, X + 3, Y, c("bg"), 1.8); } });
      const lab = [["oxygen use", use, "c-nerve"], ["blood flow", flow, "c-o2"], ["deoxyhemoglobin", deo / 0.42, "c-noo2"], ["MRI signal", sig, "c-signal"]], y0 = 192, lw = 132, bw = w - lw - 8, rh = P.small ? 40 : 32;
      lab.forEach(([t, v, col], i) => { const y = y0 + i * rh; P.text(t, x, y + 14, { size: 15, bold: true }); P.rect(x + lw, y, (bw * v) / 2.1, 18, c(col), null, 3); }); const X1 = x + lw + bw / 2.1; P.line(X1, y0 - 8, X1, y0 + 4 * rh - 8, c("ink"), 1.4, [5, 4]); P.text("rest level", X1, y0 + 4 * rh + 8, { size: 14, align: "center", color: c("ink-2") });
    },
  });

  /* ---------- 7. the haemodynamic response of slide 47 ---------- */
  const HR = D.curve([[-3, 0], [0.6, 0], [2.2, -0.08], [3.2, -0.22], [4.2, 0], [5.6, 1.6], [7.2, 2.4], [9, 1.75], [11, 0.75], [13.6, 0], [17, -0.16], [20, -0.16], [25, -0.02], [27, 0]]);
  const hr = Bio.figure("m-hrf", {
    height: 276,
    draw(P, s) {
      const { c, W } = P, b = { x: 46, y: 26, w: W - 64, h: 196 }, X = (t) => b.x + ((t + 3) / 30) * b.w, Y = (v) => b.y + b.h - ((v + 0.7) / 3.5) * b.h, v = HR(s.t);
      P.axis(b, { frame: true, xt: [0, 5, 10, 15, 20, 25].map((t) => [(t + 3) / 30, t]), yt: [0, 1, 2].map((q) => [Y(q), q + "%"]), yl: "BOLD response", xl: "seconds after the stimulus" }); P.line(b.x, Y(0), b.x + b.w, Y(0), c("line"), 1.3);
      P.path(Array.from({ length: 301 }, (_, i) => [X(-3 + i * 0.1), Y(HR(-3 + i * 0.1))]), c("c-signal"), 3.2);
      P.arrow(X(0), Y(-0.68), X(0), Y(-0.12), c("c-nerve"), 5, 12); P.text("stimulus", X(0), Y(0) - 12, { size: 14, bold: true, color: c("c-nerve"), align: "center" });
      P.text("peak", X(7.2) + 14, Y(2.4) + 2, { size: 15 }); P.text("initial dip", X(3.4), Y(-0.55), { size: 14, align: "left" }); P.text(P.small ? "undershoot" : "post-stimulus undershoot", X(18.5), Y(-0.5), { size: 14, align: "center" });
      P.line(X(s.t), b.y, X(s.t), b.y + b.h, c("ink"), 1.4, [5, 4]); P.dot(X(s.t), Y(v), 7, c("c-signal"), c("bg"), 2);
      const t = s.t, d = t < 0 ? ["Before the stimulus", "Nothing happens yet."] : t < 1.5 ? ["The stimulus", "The neurons already work, but the blood has not answered yet."] : t < 4.3 ? ["Initial dip", "Oxygen is used before new blood arrives. The signal drops a little."] : t < 6 ? ["Rising", "Fresh blood flows in, more than needed."] : t < 8.5 ? ["Peak", "The strongest signal comes about 5 to 8 seconds after the stimulus."] : t < 13.6 ? ["Falling", "The blood flow goes back to normal."] : t < 24 ? ["Post-stimulus undershoot", "The signal is a little below the rest level."] : ["Back to the start", "The whole response took about 25 seconds."];
      Bio.caption(this.f, `<strong>${neg(t)} s: ${d[0]}</strong>${d[1]}`);
    },
  });
  if (hr) Bio.slider(hr, { key: "t", label: "Time", min: -3, max: 27, step: 0.5, value: 7, fmt: (v) => neg(v) + " s" });

  /* ---------- 8. block design ---------- */
  const DT = 0.1, KER = Array.from({ length: 320 }, (_, i) => D.hrf(i * DT)), KS = KER.reduce((a, b) => a + b, 0) * DT;
  const resp = (st) => D.convolve(st, KER, DT).map((v) => v / KS);
  const blocks = (n, on, off, t0, T) => Array.from({ length: Math.round(T / DT) }, (_, i) => { const t = i * DT - t0, u = t % (on + off); return t >= 0 && t < n * (on + off) && u < on ? 1 : 0; });
  const step = (P, st, X, y0, h, col, w = 2.4) => { const pts = []; st.forEach((v, i) => { if (i && v !== st[i - 1]) pts.push([X(i * DT), y0 - st[i - 1] * h]); pts.push([X(i * DT), y0 - v * h]); }); P.path(pts, col, w); };
  const des = Bio.figure("m-block", {
    height: 276,
    draw(P, s) {
      P.text("BOLD signal", 14, 16, { bold: true, size: 15, color: P.c("c-signal") }); P.ctx.translate(0, 20);
      const { c, W } = P, on = 10, T = 3 * on + 2 * s.r + 34, st = blocks(3, on, s.r, 4, T), y = resp(st), X = (t) => 14 + (t / T) * (W - 28), y0 = 196, H = 132; P.line(14, y0, W - 14, y0, c("line"), 1.3);
      for (let i = 0; i < 3; i++) { const a = 4 + i * (on + s.r); P.rect(X(a), 30, X(a + on) - X(a), y0 - 30, c("panel-2")); P.text("task", (X(a) + X(a + on)) / 2, 22, { bold: true, align: "center", size: 14, color: c("c-nerve") }); }
      step(P, st, X, 232, 20, c("c-nerve")); P.path(y.map((v, i) => [X(i * DT), y0 - v * H]), c("c-signal"), 3);
      const lowest = Math.min(...y.slice(Math.round((4 + on) / DT), Math.round((4 + on + s.r) / DT)), y[Math.round((4 + on + s.r) / DT)]), ok = lowest < 0.05; P.text(Math.round(T) + " s", W - 14, 250, { size: 14, align: "right", color: c("ink-2") });
      Bio.caption(this.f, `<strong>${s.r} s of rest between the tasks: ${ok ? "enough" : "too short"}</strong>${ok ? "The response is about back at the rest level before the next task starts. Task and rest are easy to tell apart." : "The next task starts while the old response is still there. The responses run into each other, and the signal hardly returns to the rest level."}`);
    },
  });
  if (des) Bio.slider(des, { key: "r", label: "Rest between the tasks", min: 2, max: 24, value: 16, fmt: (v) => v + " s" });

  /* ---------- 8. slice timing ---------- */
  const TR = 2.5, NV = 11, SL = 2, truth = (t) => D.hrf(t - 5);
  const tim = Bio.figure("m-timing", {
    height: 304,
    draw(P, s) {
      const { c, W } = P, b = { x: 78, y: 30, w: W - 96 }, X = (t) => b.x + (t / (TR * (NV - 1) + 2.2)) * b.w;
      for (let v = 0; v < NV; v++) P.line(X(v * TR), 24, X(v * TR), 262, c("line"), 1);
      const s1 = Array.from({ length: NV }, (_, v) => truth(v * TR)), s5 = Array.from({ length: NV + 1 }, (_, v) => truth((v - 1) * TR + SL)); /* index v: volume v-1 */
      const fix = Array.from({ length: NV }, (_, v) => lerp(s5[v], s5[v + 1], (TR - SL) / TR));
      const row = (y, d, col, n, dx = 0) => { const pts = d.map((v, i) => [X(i * TR + dx), y - v * 74]); P.path(pts, col, 2.6); pts.forEach((q) => P.dot(q[0], q[1], 4.5, col, c("bg"), 1.4)); P.text(n, 10, y - 20, { bold: true, size: 15 }); };
      row(120, s1, c("c-signal"), "Slice 1\n(first)"); if (s.on) P.alpha(0.55, () => { P.path(s1.map((v, i) => [X(i * TR), 236 - v * 74]), c("c-signal"), 6); }); row(236, s.on ? fix : s5.slice(1), c("ink"), "Slice 5\n(last)");
      P.text("one line = one volume (TR 2.5 s)", b.x, 284, { size: 14, color: c("ink-2") });
      Bio.caption(this.f, s.on ? "<strong>After: shifted and interpolated</strong>The values of slice 5 are recalculated for the moment at which slice 1 was measured. Now both curves have almost the same shape. The interpolation makes small errors: look at the peak." : "<strong>Before: same reaction, different numbers</strong>Both slices react at the same moment. But slice 5 is measured 2 s later in every volume. The computer believes that all slices of a volume belong to one moment, so the curve of slice 5 looks shifted.");
    },
  });
  if (tim) Bio.toggle(tim, { key: "on", label: "Correct the slice timing", value: false });

  /* ---------- 8. motion ---------- */
  const rm = D.rng(8), MN = Array.from({ length: 60 }, () => rm.normal() * 0.05);
  const mot = Bio.figure("m-motion", {
    height: (W) => (W < 520 ? 366 : 236),
    draw(P, s) {
      const { c, W } = P, small = W < 520, g = 20, nx = 9, ny = 9, x0 = small ? (W - nx * g) / 2 : 20, y0 = 34, mv = s.on ? 0 : s.d, cx = x0 + 4.2 * g, cy = y0 + 4.5 * g;
      P.text("later volumes", x0, 22, { bold: true, size: 15 }); P.ctx.save(); P.ctx.setLineDash([5, 4]); P.ell(cx, cy, 3.4 * g, 4.1 * g, null, c("control"), 2); P.ctx.restore(); P.ell(cx + mv * g, cy, 3.4 * g, 4.1 * g, c("panel-2"), c("ink"), 2); P.rect(x0 + 5 * g + mv * g, y0 + 3 * g, g, 2 * g, c("c-signal"), null, 3);
      for (let i = 0; i <= nx; i++) { P.line(x0 + i * g, y0, x0 + i * g, y0 + ny * g, c("line"), 0.8); P.line(x0, y0 + i * g, x0 + nx * g, y0 + i * g, c("line"), 0.8); } P.rect(x0 + 5 * g, y0 + 3 * g, g, g, null, c("bad"), 0, 3.5);
      const b = small ? { x: 14, y: 254, w: W - 28, h: 80 } : { x: x0 + nx * g + 40, y: 50, w: W - x0 - nx * g - 56, h: 130 }; P.text("Time series of the red voxel", b.x, b.y - 10, { bold: true, size: 15 }); P.rect(b.x, b.y, b.w, b.h, c("panel"), null, 6);
      const cover = clamp(1 - mv), inHead = 1, d = MN.map((n, i) => (i < 30 ? 1 : cover) * 0.9 * inHead + n); P.line(b.x + b.w / 2, b.y, b.x + b.w / 2, b.y + b.h, c("ink"), 1.4, [5, 4]); P.text(s.d ? "head moves" : "", b.x + b.w / 2 + 5, b.y + b.h + 17, { size: 14 }); P.plot(b, d, [-0.2, 1.3], c("c-signal"), { w: 2.4 });
      Bio.caption(this.f, s.d === 0 ? "<strong>No movement</strong>The red voxel always contains the same piece of brain." : s.on ? "<strong>After the registration</strong>Every later volume was moved back onto the reference volume. The voxel contains the same piece of brain again." : `<strong>Head moved by ${s.d} voxel: ${s.d > 0.5 ? "correction needed (more than 0.5)" : "still small"}</strong>The red voxel stays in the same place in the scanner, but the brain moved. So it now contains other tissue, and its signal changes although the brain did nothing.`);
    },
  });
  if (mot) { Bio.slider(mot, { key: "d", label: "Head movement", min: 0, max: 1.5, step: 0.1, value: 0.8, fmt: (v) => v.toFixed(1) + " voxel" }); Bio.toggle(mot, { key: "on", label: "Correct the motion", value: false }); }

  /* ---------- 8. smoothing ---------- */
  const SN = 40, VOX = 3, rs = D.rng(77), NOI = Array.from({ length: SN }, () => Array.from({ length: SN }, () => rs.normal())), SIG = Array.from({ length: SN }, (_, i) => Array.from({ length: SN }, (_, j) => 1.6 * Math.exp(-((i - 15) ** 2 + (j - 25) ** 2) / 18)));
  const blur = (M, fw) => { const sg = fw / 2.355 / VOX; if (sg < 0.05) return M; const R = Math.ceil(3 * sg), k = Array.from({ length: 2 * R + 1 }, (_, i) => Math.exp(-((i - R) ** 2) / (2 * sg * sg))), S = k.reduce((a, b) => a + b, 0), w = (i) => (i + 5 * SN) % SN, h = M.map((r) => r.map((_, j) => k.reduce((a, q, m) => a + q * r[w(j + m - R)], 0) / S)); return h.map((r, i) => r.map((_, j) => k.reduce((a, q, m) => a + q * h[w(i + m - R)][j], 0) / S)); };
  const snr = (fw) => Math.max(...blur(SIG, fw).flat()) / D.rms(blur(NOI, fw).flat()); Bio.smoothSnr = snr;
  const smo = Bio.figure("m-smooth", {
    height: (W) => Math.min(250, (W - 42) / 2) + 44,
    draw(P, s) {
      const { c, W } = P, S = Math.min(250, (W - 42) / 2), x1 = (W - 2 * S - 14) / 2, x2 = x1 + S + 14, a = blur(SIG, s.f), n = blur(NOI, s.f), M = a.map((r, i) => r.map((v, j) => v + n[i][j])), R = SIG.map((r, i) => r.map((v, j) => v + NOI[i][j])), m = Math.max(1e-9, ...M.flat()), l = Math.min(...M.flat());
      P.text("Original", x1, 22, { bold: true, size: 15 }); P.text("Smoothed", x2, 22, { bold: true, size: 15 }); Bio.image(P, R.map((r) => r.map((v) => (v + 3) / 7)), x1, 34, S, S); Bio.image(P, M.map((r) => r.map((v) => (v - l) / (m - l))), x2, 34, S, S);
      P.ctx.save(); P.ctx.setLineDash([5, 4]); for (const x of [x1, x2]) P.dot(x + (25.5 / SN) * S, 34 + (15.5 / SN) * S, S * 0.13, null, "#ffd24a", 2); P.ctx.restore();
      const q = snr(s.f); Bio.caption(this.f, `<strong>FWHM ${s.f} mm: signal is ${q.toFixed(1)} times the noise</strong>${s.f === 0 ? "One active area is inside the yellow circle. It is hidden in the noise." : s.f < 6 ? "The noise gets weaker, because neighboring voxels are averaged." : s.f <= 13 ? "Now the active area is easy to see. The filter is about as wide as the area." : "Too much: the area is smeared out and small details would be lost. The filter must fit the size of what you look for."}`);
    },
  });
  if (smo) Bio.slider(smo, { key: "f", label: "Width of the filter (FWHM)", min: 0, max: 24, value: 8, fmt: (v) => v + " mm" });

  /* ---------- 8. normalization ---------- */
  const SUB = [[0.78, 1.12, -14, 0.1], [1.16, 0.88, 11, -0.08]];
  Bio.stepper("m-norm", {
    height: 262,
    steps: [
      { t: "two people, two brains", c: "The same function is active in both, but one brain is long and narrow, the other short and wide. The active spot (green) has different coordinates. You cannot simply average the images." },
      { t: "co-registration, within one person", c: "First the blurry fMRI image is laid over the person's own sharp T1-weighted image. It is the same head, so moving and turning is enough (linear). Here the tilt is gone." },
      { t: "normalization to the template", c: "Then each brain is stretched and squeezed until it fits a common template, such as MNI152. Shapes are changed on purpose (linear and non-linear). Now the spots lie at the same place, and the group can be compared." },
    ],
    draw(P, k, p) {
      const { c, W } = P, r = Math.min(78, W * 0.15), cy = 128, q = part(p, 0.1, 0.9), rot = k === 0 ? 1 : k === 1 ? 1 - q : 0, wp = k === 2 ? q : 0;
      SUB.forEach(([a, b, t, d], i) => {
        const x = W * (k === 2 ? lerp(0.28 + i * 0.44, 0.19 + i * 0.62, q) : 0.28 + i * 0.44), A = r * lerp(a, 1, wp), B = r * 1.15 * lerp(b, 1, wp), g = P.ctx; g.save(); g.translate(x, cy); g.rotate((t * rot * Math.PI) / 180);
        P.ell(0, 0, A, B, c("panel-2"), c("ink"), 2.4); P.line(0, -B, 0, B, c("control"), 1.4); P.path([[-7, -B], [0, -B - 11], [7, -B]], c("ink"), 2.2); P.ell(0, 0, A * 0.18, B * 0.3, c("bg"), c("control"), 1.2); P.dot(A * 0.5, -B * 0.36, 10, c("c-signal")); g.restore(); P.text("Person " + "AB"[i], x, 244, { bold: true, align: "center", size: 15 });
      });
      if (k === 2) P.alpha(q, () => { const x = W / 2; P.ctx.save(); P.ctx.setLineDash([5, 4]); P.ell(x, cy, r, r * 1.15, null, c("ink"), 2.4); P.ctx.restore(); P.dot(x + r * 0.5, cy - r * 1.15 * 0.36, 10, null, c("c-signal"), 3); P.text("template", x, 244, { bold: true, align: "center", size: 15 }); });
    },
  });

  /* ---------- 9. convolution, numbers of slide 69 ---------- */
  const ST = Array.from({ length: 1000 }, (_, i) => { const t = i * DT; return [10, 40, 70].some((a) => t >= a && t < a + 15) ? 1 : 0; }), EV = resp(ST);
  Bio.stepper("m-conv", {
    height: 330,
    steps: [
      { t: "the stimulus as zeros and ones", c: "1 = the stimulus is shown, 0 = it is not. Here: three blocks of 15 seconds. But the BOLD signal does not jump like this." },
      { t: "the response to one short moment", c: "One short stimulus gives the hemodynamic response: slow up, slow down, a small undershoot." },
      { t: "every moment starts its own response", ms: 5200, c: "Each moment of the block starts such a response. All of them are added. That is what convolution (∗) means: copy, shift, add." },
      { t: "the result: the final EV", c: "The sum is smooth, starts later and ends later than the stimulus. This curve is what an active voxel should look like. It becomes one column of the model." },
    ],
    draw(P, k, p) {
      const { c, W } = P, X = (t) => 14 + (t / 100) * (W - 28), bars = (y, h) => [10, 40, 70].forEach((a) => P.rect(X(a), y - h, X(a + 15) - X(a), h, c("panel-2"), c("c-nerve"), 0, 2));
      P.text("Stimulus", 14, 18, { bold: true, size: 15, color: c("c-nerve") }); P.line(14, 92, W - 14, 92, c("line"), 1.3); bars(92, 60);
      P.text("BOLD signal", 14, 122, { bold: true, size: 15, color: c("c-signal") }); const y0 = 276, H = 118; P.line(14, y0, W - 14, y0, c("line"), 1.3);
      if (k === 1) P.path(Array.from({ length: 260 }, (_, i) => [X(10 + i * 0.12), y0 - D.hrf(i * 0.12) * H]).filter((_, i) => i < 260 * part(p, 0, 0.9) + 2), c("c-signal"), 3);
      if (k >= 2) { const now = k === 2 ? p * 100 : 100; if (k === 2) for (const a of [10, 40, 70]) for (let d = 0; d < 15; d += 1.5) if (a + d < now) P.alpha(0.55, () => P.path(Array.from({ length: 100 }, (_, i) => [a + d + i * 0.25, D.hrf(i * 0.25)]).filter(([t]) => t < now).map(([t, v]) => [X(t), y0 - v * H * 0.3]), c("c-noise"), 1.3)); P.path(EV.map((v, i) => [X(i * DT), y0 - v * H]).slice(0, Math.max(2, Math.floor(now * 10))), c("c-signal"), 3.4); if (k === 3) P.alpha(0.5, () => step(P, ST, X, y0, H, c("c-nerve"), 1.6)); }
      [0, 20, 40, 60, 80, 100].forEach((t) => P.text(t + (t === 100 ? " s" : ""), X(t), 318, { size: 14, align: t === 0 ? "left" : t === 100 ? "right" : "center", color: c("ink-2") }));
    },
  });

  /* ---------- 9. fit a voxel by hand, example of slides 72 and 73 ---------- */
  const GT = 120, gb = (l) => Array.from({ length: GT / DT }, (_, i) => (l.some((a) => i * DT >= a && i * DT < a + 14) ? 1 : 0)), dec = (x) => x.filter((_, i) => i % 5 === 0), S1 = gb([12, 44]), S2 = gb([78]), E1 = dec(resp(S1)), E2 = dec(resp(S2)), rg = D.rng(21), YV = E1.map((v, i) => 1.0 * v + 2.1 * E2[i] + rg.normal() * 0.11);
  const BEST = D.lsq([E1, E2], YV); Bio.glmBest = BEST; const sse = (a, b) => YV.reduce((s, y, i) => s + (y - a * E1[i] - b * E2[i]) ** 2, 0);
  const glm = Bio.figure("m-glm", {
    height: 336,
    draw(P, s) {
      const { c, W } = P, b = { x: 14, y: 30, w: W - 28, h: 176 }, R = [-1.1, 3.1], fit = E1.map((v, i) => s.a * v + s.b * E2[i]), n = E1.length, X = (i) => b.x + (i / (n - 1)) * b.w, Y = (v) => b.y + b.h - ((v - R[0]) / (R[1] - R[0])) * b.h;
      P.rect(b.x, b.y, b.w, b.h, c("panel"), null, 6); P.line(b.x, Y(0), b.x + b.w, Y(0), c("line"), 1.2); P.clip(b.x, b.y, b.w, b.h, () => { for (let i = 0; i < n; i++) P.line(X(i), Y(YV[i]), X(i), Y(fit[i]), c("panel-2"), Math.max(1.5, b.w / n)); P.path(YV.map((v, i) => [X(i), Y(v)]), c("c-signal"), 2.2); P.path(fit.map((v, i) => [X(i), Y(v)]), c("ink"), 3); });
      P.text("measured y", 14, 20, { bold: true, size: 15, color: c("c-signal") }); P.text("model ŷ (thick)", W - 14, 20, { bold: true, size: 15, align: "right" });
      [["EV 1: Task 1", E1, S1], ["EV 2: Task 2", E2, S2]].forEach(([t, e, st], k) => { const y = 256 + k * 46, q = dec(st); P.line(14, y, W - 14, y, c("line"), 1); P.alpha(0.6, () => P.path(q.map((v, i) => [X(i), y - v * 22]), c("c-nerve"), 1.4)); P.path(e.map((v, i) => [X(i), y - v * 22]), c("c-nerve"), 2.6); P.text(t, k ? 18 : W - 18, y - 9, { size: 14, bold: true, align: k ? "left" : "right" }); });
      const e = sse(s.a, s.b), m = sse(...BEST), good = e < m * 1.6; Bio.caption(this.f, `<strong>Error (sum of squares): ${e.toFixed(1)}. Smallest possible: ${m.toFixed(1)}</strong>${good ? "Very close. What is left is only noise: the residual ε. Both β are clearly above zero, so the voxel reacts to both tasks, and about twice as much to Task 2." : Math.abs(s.b) < 0.05 && Math.abs(s.a - BEST[0]) < 0.25 ? "With Task 1 alone, the first two bumps fit. The third one stays unexplained. The model needs EV 2." : "The gray area between the two curves is the error. Change β₁ and β₂ until it is as small as possible."}`);
    },
  });
  if (glm) {
    const a = Bio.slider(glm, { key: "a", label: "β₁ (Task 1)", min: -1, max: 3, step: 0.05, value: 0.3, fmt: (v) => neg(v.toFixed(2)) }), b = Bio.slider(glm, { key: "b", label: "β₂ (Task 2)", min: -1, max: 3, step: 0.05, value: 0, fmt: (v) => neg(v.toFixed(2)) });
    const go = document.createElement("button"); go.type = "button"; go.textContent = "Least squares: find the best β"; go.addEventListener("click", () => { a.value = BEST[0]; b.value = BEST[1]; [a, b].forEach((q) => q.dispatchEvent(new Event("input"))); }); glm.el.querySelector(".fig-ctl").append(go);
  }

  /* ---------- 10. p-value ---------- */
  const pdf = (x) => Math.exp(-x * x / 2) / Math.sqrt(2 * Math.PI), fp = (p) => (p < 0.0001 ? "less than 0.0001" : p.toFixed(p < 0.01 ? 4 : 3));
  const pv = Bio.figure("m-p", {
    height: 250, state: { t: 1.8 },
    draw(P, s) {
      const { c, W } = P, b = { x: 18, y: 34, w: W - 36, h: 166 }, X = (t) => b.x + ((t + 4.2) / 8.4) * b.w, Y = (v) => b.y + b.h - (v / 0.42) * b.h, two = s.k === "two", crit = two ? 1.96 : 1.645, p = two ? 2 * D.tail(Math.abs(s.t)) : D.tail(s.t), rej = p < 0.05;
      const area = (a, z, col) => { const pts = Array.from({ length: 80 }, (_, i) => { const t = lerp(a, z, i / 79); return [X(t), Y(pdf(t))]; }); P.path([[X(a), Y(0)], ...pts, [X(z), Y(0)]], null, 0, true, col); };
      area(-4.2, 4.2, c("panel")); if (two) { area(-4.2, -Math.abs(s.t), c("c-signal")); area(Math.abs(s.t), 4.2, c("c-signal")); } else area(s.t, 4.2, c("c-signal"));
      P.path(Array.from({ length: 200 }, (_, i) => { const t = -4.2 + (i / 199) * 8.4; return [X(t), Y(pdf(t))]; }), c("ink"), 2.4); P.line(b.x, Y(0), b.x + b.w, Y(0), c("ink"), 1.6);
      for (const q of two ? [-crit, crit] : [crit]) { P.line(X(q), Y(0.2), X(q), Y(0) + 6, c("bad"), 2.4, [6, 4]); P.text(neg(q), X(q), Y(0.2) - 8, { size: 14, align: "center", color: c("bad"), bold: true }); }
      P.line(X(s.t), Y(pdf(s.t)) - 14, X(s.t), Y(0), c("ink"), 3.5); P.text("T", X(s.t), Y(pdf(s.t)) - 20, { bold: true, align: "center", size: 17 }); P.text("0", X(0), Y(0) + 20, { align: "center", size: 14, color: c("ink-2") }); P.text(P.small ? "red: α = 0.05" : "red: border for α = 0.05", 18, 20, { size: 14, color: c("ink-2") }); P.text("colored area = p", W - 18, 20, { size: 14, bold: true, align: "right", color: c("c-signal") });
      Bio.caption(this.f, `<strong>T = ${neg(s.t.toFixed(1))}, p ${p < 0.0001 ? "&lt; 0.0001" : "= " + fp(p)}: ${rej ? "reject H₀" : "do not reject H₀"}</strong>${rej ? "p is smaller than 0.05. If there were no effect, such a large T would be rare. So we call the effect statistically significant." : !two && s.t < -1.6 ? "T is far on the negative side. A one-tailed test for β > 0 does not look there. The two-tailed test would find it." : "p is not smaller than 0.05. Such a T is not unusual without any effect. This does not prove that there is no effect."}`);
    },
  });
  if (pv) { Bio.choice(pv, { key: "k", label: "Kind of test", value: "two", options: [["two", "Two-tailed (H₀: β = 0)"], ["one", "One-tailed (H₀: β ≤ 0)"]] }); Bio.slider(pv, { key: "t", label: "T value of the voxel", min: -4, max: 4, step: 0.1, value: 1.8, fmt: (v) => neg(v.toFixed(1)) }); }

  /* ---------- 10. many voxels ---------- */
  const MNX = 100, rz = D.rng(2026), ZN = Array.from({ length: MNX }, () => Array.from({ length: MNX }, () => rz.normal())), hot = (i, j) => (i - 34) ** 2 + (j - 66) ** 2 < 60, NH = ZN.flat().filter((_, q) => hot(Math.floor(q / MNX), q % MNX)).length;
  const LV = { a: [1.6449, "0.05"], b: [3.0902, "0.001"], c: [4.4172, "0.05 / 10,000 = 0.000005"] };
  Bio.falsePos = (k) => { let f = 0; ZN.forEach((r) => r.forEach((z) => (f += z > LV[k][0]))); return f; };
  const mc = Bio.figure("m-many", {
    height: (W) => Math.min(300, W - 28) + 44,
    draw(P, s) {
      const { c, W } = P, S = Math.min(300, W - 28), x = (W - S) / 2, th = LV[s.k][0]; let fpz = 0, tp = 0; const dk = document.documentElement.dataset.mode === "dark", bg = dk ? [30, 39, 46] : [232, 237, 240];
      const M = ZN.map((r, i) => r.map((z, j) => { const h = s.on && hot(i, j), v = z + (h ? 5.2 : 0), sig = v > th; if (sig) h ? tp++ : fpz++; return sig ? (h ? 2 : 1) : 0; }));
      Bio.image(P, M, x, 26, S, S, (v) => (v === 0 ? bg : v === 1 ? (dk ? [255, 157, 148] : [179, 38, 30]) : dk ? [63, 201, 191] : [0, 117, 111])); P.rect(x, 26, S, S, null, c("control"), 0, 1.2); P.text("10,000 voxels", x, 18, { size: 14, bold: true }); if (s.on) P.dot(x + (66.5 / 100) * S, 26 + (34.5 / 100) * S, S * 0.105, null, c("ink"), 1.8);
      Bio.caption(this.f, `<strong>Threshold p &lt; ${LV[s.k][1]}: ${fpz} false positives${s.on ? `, ${tp} of ${NH} active voxels found` : ""}</strong>${s.k === "a" ? "Red voxels look active, but it is only chance. About 5% of 10,000 = 500 are expected." : s.k === "b" ? "Much better, but about 10 false ones are still expected." : `Bonferroni: false positives are now very unlikely.${s.on ? " The price: some truly active voxels are missed." : ""}`}`);
    },
  });
  if (mc) { Bio.choice(mc, { key: "k", label: "Threshold", value: "a", options: [["a", "p < 0.05"], ["b", "p < 0.001"], ["c", "Bonferroni"]] }); Bio.toggle(mc, { key: "on", label: "Add one area that is really active (circle)", value: false }); }
})();
