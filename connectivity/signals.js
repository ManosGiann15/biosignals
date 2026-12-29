/* Connectivity figures for sections 1 to 6: types, nodes, families, cross-correlation, PLI, Granger causality.
   All values shown (correlation, PLI, Granger causality, AIC) are calculated from the signals of the figure. */
(function () {
  "use strict";
  const { lerp, clamp, part } = Bio, D = DSP, TAU = 2 * Math.PI;
  const neg = (s) => String(s).replace("-", "−"), f2 = (v) => neg(v.toFixed(2));

  /* ---------- shared: a network ---------- */
  /* N: {name: [x, y]}, E: [from, to, {color, w, dash, arrow, bend}] */
  const net = (Bio.drawNet = function (P, N, E, o = {}) {
    const { c, ctx } = P, R = o.r || 15;
    E.forEach(([a, b, e = {}]) => {
      const [x1, y1] = N[a], [x2, y2] = N[b], L = Math.hypot(x2 - x1, y2 - y1) || 1, ux = (x2 - x1) / L, uy = (y2 - y1) / L, col = e.color || c("c-link"), w = e.w || 2.5, bend = e.bend || 0;
      const mx = (x1 + x2) / 2 - uy * bend, my = (y1 + y2) / 2 + ux * bend, d1 = Math.hypot(mx - x1, my - y1), d2 = Math.hypot(x2 - mx, y2 - my), g = R + (e.arrow ? 3 : 0);
      const s = [x1 + ((mx - x1) / d1) * R, y1 + ((my - y1) / d1) * R], q = [x2 - ((x2 - mx) / d2) * g, y2 - ((y2 - my) / d2) * g];
      ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = w; if (e.dash) ctx.setLineDash([6, 5]); ctx.beginPath(); ctx.moveTo(...s); ctx.quadraticCurveTo(mx, my, ...q); ctx.stroke(); ctx.restore();
      if (e.arrow) { const a2 = Math.atan2(q[1] - my, q[0] - mx), h = 8 + w * 1.3; P.path([[q[0] + 2 * Math.cos(a2), q[1] + 2 * Math.sin(a2)], [q[0] - h * Math.cos(a2 - 0.42), q[1] - h * Math.sin(a2 - 0.42)], [q[0] - h * Math.cos(a2 + 0.42), q[1] - h * Math.sin(a2 + 0.42)]], null, 0, true, col); }
      if (e.label != null) P.text(e.label, mx, my, { size: 14, bold: true, align: "center", base: "middle" });
    });
    for (const k in N) { const [x, y, fill, ink] = N[k]; P.dot(x, y, R, fill || c("bg"), c("ink"), 2); if (o.names !== false) P.text(k, x, y + 0.5, { size: o.size || 15, bold: true, align: "center", base: "middle", halo: false, color: ink || c("ink") }); }
  });
  const smooth = (seed, n, w) => { const r = D.rng(seed), x = Array.from({ length: n + 4 * w }, () => r.normal()), y = D.movingAverage(D.movingAverage(x, w), w).slice(2 * w, 2 * w + n), m = D.mean(y), s = D.rms(y.map((v) => v - m)); return y.map((v) => (v - m) / s); };
  Bio.smoothNoise = smooth;

  /* ---------- 1. structural and functional ---------- */
  const g1 = smooth(3, 160, 7), g2 = smooth(8, 160, 7), area = (g, s) => { const r = smooth(s, 160, 3); return g.map((v, i) => v + 0.35 * r[i]); };
  const TR = { A: area(g1, 21), B: area(g2, 22), C: area(g1, 23), D: area(g2, 24), E: smooth(25, 160, 7) };
  const FIB = [["A", "B"], ["B", "C"], ["B", "D"], ["D", "E"]], FUN = [["A", "C"], ["B", "D"]];
  const ty = Bio.figure("n-types", {
    height: (W) => (W < 520 ? 470 : 280),
    draw(P, s) {
      const { c, W } = P, sm = P.small, cx = sm ? W / 2 : 150, cy = 142, a = 108, b = 122;
      P.path([[cx - 12, cy - b + 2], [cx, cy - b - 13], [cx + 12, cy - b + 2]], c("ink-2"), 2, false, c("panel")); P.ell(cx, cy, a, b, c("panel"), c("ink-2"), 2);
      const N = { A: [cx - 48, cy - 66], B: [cx + 4, cy - 14], C: [cx + 58, cy - 58], D: [cx - 44, cy + 46], E: [cx + 44, cy + 66] };
      if (s.k !== "fun") FIB.forEach(([u, v]) => { const [x1, y1] = N[u], [x2, y2] = N[v], L = Math.hypot(x2 - x1, y2 - y1); for (let i = -2; i <= 2; i++) { const ox = (-(y2 - y1) / L) * i * 3, oy = ((x2 - x1) / L) * i * 3; P.line(x1 + ox, y1 + oy, x2 + ox, y2 + oy, c("c-nerve"), 1.4); } });
      net(P, N, s.k === "str" ? [] : FUN.map(([u, v], i) => [u, v, { w: 5, color: c("c-link"), dash: true, bend: i ? 26 : -22 }]), { r: 16 });
      const x0 = sm ? 14 : 292, w = W - x0 - 14, y0 = sm ? 300 : 40, dy = sm ? 34 : 46;
      Object.keys(TR).forEach((k, i) => { const y = y0 + i * dy; P.text(k, x0, y + 5, { bold: true }); const on = s.k === "str" ? "ink-2" : i === 4 ? "ink-2" : "AC".includes(k) ? "c-xi" : "c-xj"; P.plot({ x: x0 + 20, y: y - dy / 2 + 3, w: w - 20, h: dy - 6 }, TR[k], [-2.8, 2.8], c(on), { w: 2.2 }); });
      const T = { str: ["Structural: the cables", "The lines are fiber tracts of the white matter. They show where a signal <b>can</b> travel. They do not show what the areas do now."], fun: ["Functional: working together", "A and C go up and down together. B and D too. The dashed lines join areas with similar activity. That is not a cable."], both: ["Both together", "B and D have a cable and work together. A and C also work together, but there is <b>no direct cable</b> between them. A physical connection is not required."] }[s.k];
      Bio.caption(this.f, `<strong>${T[0]}</strong>${T[1]}`);
    },
  });
  if (ty) Bio.choice(ty, { key: "k", label: "What to show", value: "str", options: [["str", "Structural"], ["fun", "Functional"], ["both", "Both"]] });

  const E4 = [["1", "2", 5], ["2", "3", 1.5], ["3", "5", 3], ["2", "5", 7], ["4", "5", 1.5], ["1", "4", 3]];
  const four = Bio.figure("n-four", {
    height: 244,
    draw(P, s) {
      const { c, W } = P, cx = W / 2, N = { 1: [cx - 96, 60], 2: [cx + 6, 36], 3: [cx + 100, 78], 4: [cx - 70, 190], 5: [cx + 40, 200] };
      net(P, N, E4.map(([a, b, w]) => [a, b, { w: s.w ? w : 2.5, arrow: s.d }]), { r: 17 });
      Bio.caption(this.f, `<strong>${s.w ? "Weighted" : "Binary"} ${s.d ? "directional" : "non-directional"} network</strong>${s.w ? "Thick line = strong connection. Each connection has a weight, a number." : "A connection exists or it does not. All look the same."} ${s.d ? "The arrow shows which area leads: 1 → 2 is not the same as 2 → 1." : "No arrows: 1–2 is the same as 2–1."}`);
    },
  });
  if (four) { Bio.toggle(four, { key: "d", label: "Show the direction" }); Bio.toggle(four, { key: "w", label: "Show the strength (weight)" }); four.redraw(); }

  /* ---------- 2. workflow ---------- */
  const base = [smooth(41, 256, 6), smooth(42, 256, 6)], M6 = [0, 1, 2, 3, 4, 5].map((i) => { const r = smooth(50 + i, 256, 4), g = base[i < 3 ? 0 : 1], h = base[i < 3 ? 1 : 0]; return g.map((v, t) => v + 0.55 * r[t] + (i === 2 || i === 3 ? 0.45 * h[t] : 0)); });
  const C6 = M6.map((a) => M6.map((b) => Math.abs(D.corr(a, b)))), TH = 0.4, A6 = C6.map((r, i) => r.map((v, j) => (i !== j && v > TH ? 1 : 0)));
  const mat = (Bio.drawMatrix = function (P, x, y, cell, A, names, o = {}) {
    const { c } = P, mx = o.max || Math.max(...A.flat()), n = A.length;
    A.forEach((r, i) => r.forEach((v, j) => { const X = x + j * cell, Y = y + i * cell; P.rect(X, Y, cell, cell, i === j ? c("panel-2") : c("bg"), c("line"), 0, 1); if (i !== j && v && o.heat !== false) P.alpha(clamp(v / mx), () => P.rect(X + 1, Y + 1, cell - 2, cell - 2, c("c-link"))); if (o.nums) P.text(o.fmt ? o.fmt(v) : v, X + cell / 2, Y + cell / 2 + 1, { size: 14, align: "center", base: "middle", halo: false, bold: o.hi && o.hi(i, j), color: i === j ? c("ink-2") : c("ink") }); if (o.hi && o.hi(i, j)) P.rect(X + 1, Y + 1, cell - 2, cell - 2, null, c("c-link"), 0, 2.4); }));
    for (let i = 0; i < n; i++) { P.text(names[i], x + (i + 0.5) * cell, y - 7, { size: 14, align: "center", bold: true }); P.text(names[i], x - 8, y + (i + 0.5) * cell, { size: 14, align: "right", base: "middle", bold: true }); }
  });
  Bio.stepper("n-flow", {
    height: 262,
    steps: [
      { t: "M signals", c: "One signal for each node, for example EEG channels or brain sources. Here M = 6." },
      { t: "study the relationships", c: "A connectivity measure gives one number g<sub>ij</sub> for every pair of signals. Strong color = strong connection. Here the measure is correlation." },
      { t: "build the network", c: "Keep only the important connections, by a threshold or by statistics. Here: everything above 0.4." },
      { t: "study the network", c: "Graph theory describes the network with numbers. Here: the degree, the number of connections of each node." },
      { t: "statistical analysis", c: "Compare people, conditions or populations. Is the difference between two groups more than chance?" },
    ],
    draw(P, k, p) {
      const { c, W } = P, nm = ["1", "2", "3", "4", "5", "6"], q = part(p, 0, 0.8), cx = W / 2;
      if (k === 0) M6.forEach((x, i) => { P.text(nm[i], 16, 34 + i * 38, { bold: true, base: "middle" }); P.plot({ x: 34, y: 16 + i * 38, w: W - 50, h: 36 }, x, [-3.6, 3.6], c("c-signal"), { upto: q, w: 2 }); });
      if (k === 1 || k === 2) { const cell = 33, x = cx - 3 * cell + 8; mat(P, x, 36, cell, k === 1 ? C6.map((r, i) => r.map((v, j) => ((i * 6 + j) / 36 <= q ? v : 0))) : C6.map((r, i) => r.map((v, j) => (A6[i][j] ? 1 : v * (1 - q)))), nm, { max: 1 }); }
      if (k === 3) { const R = 86, N = {}; nm.forEach((s, i) => { const a = -Math.PI / 2 + (i * TAU) / 6 - TAU / 6; N[s] = [cx + R * (P.small ? 0.6 : 1.25) * Math.cos(a), 132 + R * Math.sin(a)]; }); net(P, N, D.net.edges(A6).map(([a, b]) => [nm[a], nm[b], { w: 3 }]), { r: 16 }); P.alpha(q, () => D.net.degree(A6).forEach((d, i) => { const [x, y] = N[nm[i]], l = x < cx ? -1 : 1; P.text("degree " + d, x + l * 24, y + 5, { size: 14, align: l < 0 ? "right" : "left" }); })); }
      if (k === 4) { const r = D.rng(12), y0 = 206, v = [0, 1].map((g) => Array.from({ length: 9 }, () => (g ? 0.42 : 0.68) + 0.09 * r.normal())); P.line(cx - 130, y0, cx + 130, y0, c("line"), 1.5); v.forEach((l, g) => { const X = cx + (g ? 66 : -66); l.forEach((u, i) => P.dot(X + (i - 4) * 9, y0 - u * 170 * q, 5.5, g ? c("c-xj") : c("c-xi"))); const m = D.mean(l); P.line(X - 48, y0 - m * 170 * q, X + 48, y0 - m * 170 * q, c("ink"), 3); P.text(g ? "Group 2" : "Group 1", X, y0 + 22, { align: "center", bold: true }); }); P.text("a network value, one dot = one person", cx, 20, { size: 14, align: "center" }); }
    },
  });

  /* ---------- 2. voxels and regions ---------- */
  const RX = 12, RY = 9, reg = (x, y) => (x < 6 ? (y < 4.5 ? 0 : 2) : y < 4.5 ? 1 : 3), RS = [61, 62, 63, 64].map((s) => smooth(s, 120, 6)), VOX = [];
  for (let y = 0; y < RY; y++) for (let x = 0; x < RX; x++) if (((x - 5.5) / 6.1) ** 2 + ((y - 4) / 4.7) ** 2 <= 1) { const r = D.rng(700 + y * RX + x), g = reg(x, y); VOX.push({ x, y, g, v: RS[g].map((u) => u + 1.1 * r.normal()) }); }
  const meanOf = (l) => l[0].v.map((_, t) => D.mean(l.map((o) => o.v[t])));
  const parc = Bio.figure("n-parc", {
    height: (W) => (W < 520 ? 350 : 238),
    draw(P, s) {
      const { c, W } = P, sm = P.small, cell = 19, x0 = sm ? (W - RX * cell) / 2 : 20, y0 = 30, fill = ["c-xi", "c-xj", "c-nerve", "c-link"];
      const bad = s.k === "bad", inBad = (o) => o.x >= 4 && o.x <= 7 && o.y >= 1 && o.y <= 3;
      VOX.forEach((o) => { P.alpha(0.32, () => P.rect(x0 + o.x * cell, y0 + o.y * cell, cell - 1, cell - 1, c(fill[o.g]))); if (s.k === "vox") P.dot(x0 + (o.x + 0.5) * cell - 0.5, y0 + (o.y + 0.5) * cell - 0.5, 3, c("ink")); });
      let src, label; const tr = (l) => { src = meanOf(l); };
      if (s.k === "vox") { const o = VOX.find((q) => q.x === 3 && q.y === 2); tr([o]); P.rect(x0 + 3 * cell, y0 + 2 * cell, cell - 1, cell - 1, null, c("ink"), 0, 3); label = "Signal of the marked voxel"; }
      if (s.k === "roi") { tr(VOX.filter((o) => o.g === 0)); label = "Mean signal of region 1"; [0, 1, 2, 3].forEach((g) => { const l = VOX.filter((o) => o.g === g); P.dot(x0 + (D.mean(l.map((o) => o.x)) + 0.5) * cell, y0 + (D.mean(l.map((o) => o.y)) + 0.5) * cell, 14, c("bg"), c("ink"), 2); P.text(g + 1, x0 + (D.mean(l.map((o) => o.x)) + 0.5) * cell, y0 + (D.mean(l.map((o) => o.y)) + 0.5) * cell + 1, { bold: true, align: "center", base: "middle", halo: false }); }); }
      if (bad) { tr(VOX.filter(inBad)); label = "Mean signal of the red box"; P.rect(x0 + 4 * cell - 1, y0 + cell - 1, 4 * cell, 3 * cell, null, c("c-false"), 2, 3); }
      const b = sm ? { x: 14, y: 236, w: W - 28, h: 96 } : { x: 276, y: 62, w: W - 292, h: 110 }; P.text(label, b.x, b.y - 12, { bold: true }); P.rect(b.x, b.y, b.w, b.h, c("panel"), null, 6);
      if (bad) [0, 1].forEach((g) => P.alpha(0.55, () => P.plot(b, RS[g], [-3.6, 3.6], c(fill[g]), { w: 2 }))); P.plot(b, src, [-3.6, 3.6], c("ink"), { w: 2 });
      const n = VOX.length, T = { vox: [`Voxel-based: ${n} nodes`, `Every voxel is a node. Very detailed, but the signals are noisy, and there are ${(n * (n - 1)) / 2} pairs to calculate.`], roi: ["Region-based: 4 nodes", "All voxels of a region are averaged at each time point. The noise gets smaller. Only 6 pairs are left."], bad: ["A bad region", "The box mixes voxels of two different regions. Its mean (the noisy line) follows neither of the two. A region must be homogeneous."] }[s.k];
      Bio.caption(this.f, `<strong>${T[0]}</strong>${T[1]}`);
    },
  });
  if (parc) Bio.choice(parc, { key: "k", label: "What is a node?", value: "vox", options: [["vox", "Voxels"], ["roi", "Regions (ROIs)"], ["bad", "A badly chosen region"]] });

  /* ---------- 3. amplitude and phase ---------- */
  const NA = 512, env = (s) => smooth(s, NA, 34).map((v) => 1.15 + 0.62 * clamp(v, -1.5, 1.5)), drift = (s, k) => smooth(s, NA, 60).map((v) => v * k);
  const osc = (e, ph) => e.map((a, i) => a * Math.cos((TAU * 16 * i) / NA + ph[i]));
  const eA = env(101), eB = env(107), zero = Array(NA).fill(0), AP = { amp: [osc(eA, drift(103, 1.9)), osc(eA.map((v) => v * 0.95), drift(109, 1.9).map((v) => v + 1))], pha: [osc(eA, zero), osc(eB, zero.map(() => -1.05))] };
  const APV = {}; for (const k in AP) { const [a, b] = AP[k].map(D.analytic), cut = (x) => x.slice(24, -24); APV[k] = { a, b, amp: D.corr(cut(a.amp), cut(b.amp)), pli: D.pli(cut(a.phase.map((v, i) => v - b.phase[i]))) }; }
  Bio.ampPhase = APV;
  const ap = Bio.figure("n-amp", {
    height: 250,
    draw(P, s) {
      const { c, W } = P, V = APV[s.k]; ["a", "b"].forEach((k, i) => { const b = { x: 14, y: 26 + i * 112, w: W - 28, h: 92 }, col = c(i ? "c-xj" : "c-xi"); P.text(i ? "Signal 2" : "Signal 1", 14, b.y - 6, { bold: true, color: col }); P.plot(b, AP[s.k][i].slice(24, -24), [-2.4, 2.4], col, { w: 1.7 }); for (const g of [1, -1]) P.path(V[k].amp.slice(24, -24).map((v, t) => [b.x + (t / (NA - 49)) * b.w, b.y + b.h / 2 - (g * v * b.h) / 4.8]).filter((_, t) => t % 4 === 0), c("ink"), 1.5); });
      Bio.caption(this.f, s.k === "amp" ? `<strong>Amplitude: correlation ${f2(V.amp)}. Phase: PLI ${f2(V.pli)}</strong>The outer lines show the amplitude. Both signals get strong and weak at the same time. But one wave does not keep a fixed delay to the other. An amplitude-based measure finds this connection.` : `<strong>Amplitude: correlation ${f2(V.amp)}. Phase: PLI ${f2(V.pli)}</strong>The amplitudes change independently. But signal 2 always comes one sixth of a wave later. A phase-based measure finds this connection.`);
    },
  });
  if (ap) Bio.choice(ap, { key: "k", label: "What is shared?", value: "amp", options: [["amp", "Shared amplitude"], ["pha", "Shared phase"]] });

  /* ---------- 3. bivariate and multivariate, the example of slide 23 ---------- */
  const r23 = D.rng(2), src = [0, 0]; for (let t = 2; t < 620; t++) src.push(0.6 * src[t - 1] - 0.5 * src[t - 2] + r23.normal());
  const X5 = [0, 1, 2, 3, 4].map((d) => Array.from({ length: 600 }, (_, t) => src[t + 20 - d] + (d ? 0.5 : 0) * r23.normal()));
  const links = (multi) => { const l = []; for (let j = 0; j < 5; j++) for (let i = 0; i < 5; i++) if (i !== j && D.granger(X5, j, i, 5, multi ? null : [j, i]) > 0.1) l.push([j, i]); return l; };
  let L23; Bio.links23 = () => (L23 ??= { bi: links(false), multi: links(true) });
  const mv = Bio.figure("n-multi", {
    height: 262,
    draw(P, s) {
      const { c, W } = P, cx = W / 2, w = Math.min(W - 60, 420), N = { 1: [cx, 40, c("c-nerve"), c("bg")] }; [2, 3, 4, 5].forEach((k, i) => (N[k] = [cx + (i / 3 - 0.5) * w, 168]));
      const l = Bio.links23()[s.k]; net(P, N, l.map(([a, b]) => (a === 0 ? ["1", String(b + 1), { w: 3, arrow: 1 }] : [String(a + 1), String(b + 1), { color: c("c-false"), dash: true, arrow: 1, bend: b - a === 1 ? 0 : 34 + 22 * (b - a - 1) }])), { r: 17 });
      const bad = l.filter(([a]) => a).length; P.text("activity source", cx + 26, 34, { size: 14 });
      Bio.caption(this.f, s.k === "bi" ? `<strong>Bivariate: 4 true connections and ${bad} false ones</strong>Each pair is studied alone. Node 2 gets the signal earlier than node 3, so 2 seems to drive 3. But both only listen to node 1.` : `<strong>Multivariate: 4 true connections and ${bad} false ones</strong>All channels are in one model. It knows node 1, so node 2 has nothing new to say about node 3. The indirect connections disappear.`);
    },
  });
  if (mv) Bio.choice(mv, { key: "k", label: "Method", value: "bi", options: [["bi", "Bivariate: pair by pair"], ["multi", "Multivariate: all together"]] });

  /* ---------- 4. cross-correlation ---------- */
  const NX = 200, long = smooth(211, NX + 80, 5), XC = {}; for (const [k, d] of [["i", 12], ["j", -12], ["0", 0]]) { const n1 = smooth(5, NX, 2), n2 = smooth(6, NX, 2), x = Array.from({ length: NX }, (_, t) => long[t + 40] + 0.25 * n1[t]), y = Array.from({ length: NX }, (_, t) => long[t + 40 - d] + 0.25 * n2[t]); const cc = []; for (let q = -40; q <= 40; q++) cc.push(D.xcorr(x, y, q)); XC[k] = { x, y, cc, best: cc.indexOf(Math.max(...cc)) - 40 }; }
  Bio.xc = XC;
  const xc = Bio.figure("n-xcorr", {
    height: 330, state: { tau: 0 },
    draw(P, s) {
      const { c, W } = P, V = XC[s.k], b = { x: 14, y: 34, w: W - 28, h: 104 }, X = (t) => b.x + (t / (NX - 1)) * b.w, Y = (v) => b.y + b.h / 2 - v * 17; P.text("xᵢ(t)", 14, 18, { bold: true, color: c("c-xi") }); P.text(s.tau ? `xⱼ(t ${s.tau > 0 ? "+" : "−"} ${Math.abs(s.tau)})` : "xⱼ(t)", 74, 18, { bold: true, color: c("c-xj") });
      P.rect(b.x, b.y, b.w, b.h, c("panel"), null, 6); P.path(V.x.map((v, t) => [X(t), Y(v)]), c("c-xi"), 2.4); P.clip(b.x, b.y, b.w, b.h, () => P.path(V.y.map((v, t) => [X(t - s.tau), Y(v)]), c("c-xj"), 2.4));
      const g = { x: 40, y: 176, w: W - 58, h: 104 }, GX = (q) => g.x + ((q + 40) / 80) * g.w, GY = (v) => g.y + g.h / 2 - (v * g.h) / 2.1; P.axis(g, { frame: true, xt: [-40, -20, 0, 20, 40].map((q) => [(q + 40) / 80, neg(q)]), yt: [[GY(1), 1], [GY(0), 0], [GY(-1), "−1"]], yl: "C(τ)", xl: "lag τ in samples" }); P.line(g.x, GY(0), g.x + g.w, GY(0), c("line"), 1.2);
      P.path(V.cc.map((v, i) => [GX(i - 40), GY(v)]), c("ink"), 2.4); const v = V.cc[s.tau + 40]; P.line(GX(s.tau), GY(0), GX(s.tau), GY(v), c("c-link"), 2, [4, 4]); P.dot(GX(s.tau), GY(v), 6.5, c("c-link"), c("bg"), 2);
      const at = s.tau === V.best; Bio.caption(this.f, `<strong>τ = ${neg(s.tau)}: C = ${f2(v)}${at ? ", the highest value" : ""}</strong>${at ? (V.best > 0 ? "The best match needs a later value of x<sub>j</sub>. So x<sub>j</sub> repeats what x<sub>i</sub> did before: <b>τ<sub>c</sub> &gt; 0, x<sub>i</sub> precedes</b>." : V.best < 0 ? "The best match needs an earlier value of x<sub>j</sub>. So x<sub>j</sub> was first: <b>τ<sub>c</sub> &lt; 0, x<sub>j</sub> precedes</b>." : "The best match needs no shift: the two signals are <b>synchronized</b>. C(0) is the Pearson correlation.") : "Move the lag until the two curves lie on top of each other."}`);
    },
  });
  if (xc) { Bio.choice(xc, { key: "k", label: "Which pair of signals?", value: "i", options: [["i", "Pair 1"], ["j", "Pair 2"], ["0", "Pair 3"]] }); Bio.slider(xc, { key: "tau", label: "Lag τ", min: -40, max: 40, value: 0, fmt: neg }); xc.redraw(); }

  const rs = D.rng(15), SC = {}; for (const k of ["pos", "neg", "no", "bow"]) SC[k] = Array.from({ length: 90 }, (_, i) => { const u = -1.8 + (3.6 * i) / 89, n = rs.normal(); return k === "pos" ? [u, 0.9 * u + 0.35 * n] : k === "neg" ? [u, -0.9 * u + 0.35 * n] : k === "no" ? [u, 0.85 * n] : [u, 1.05 * u * u - 1.2 + 0.22 * n]; });
  { const u = SC.no.map((q) => q[0]), v = SC.no.map((q) => q[1]), l = D.corr(u, v) * D.rms(v.map((z) => z - D.mean(v))) / D.rms(u); SC.no = SC.no.map(([a, b]) => [a, b - l * a]); }
  const sc = Bio.figure("n-scatter", {
    height: 236,
    draw(P, s) {
      const { c, W } = P, R = 96, cx = W / 2, cy = 118, r = D.corr(SC[s.k].map((q) => q[0]), SC[s.k].map((q) => q[1])); P.rect(cx - R - 20, cy - R, 2 * R + 40, 2 * R, c("panel"), null, 6); P.line(cx - R - 20, cy, cx + R + 20, cy, c("line"), 1.3); P.line(cx, cy - R, cx, cy + R, c("line"), 1.3);
      SC[s.k].forEach(([u, v]) => P.dot(cx + u * 56, cy - v * 34, 3.6, c("c-link"))); P.text("xᵢ", cx + R + 26, cy + 5, { bold: true, color: c("c-xi") }); P.text("xⱼ", cx, 12, { bold: true, align: "center", color: c("c-xj") });
      const T = { pos: "When one is high, the other is high: strong positive linear correlation.", neg: "When one is high, the other is low: strong negative linear correlation. This is also a strong relation.", no: "Knowing one tells you nothing about the other.", bow: "There is a clear relation, a curve. But it is not a line, so C is about zero. C = 0 only means <b>no linear</b> correlation." }[s.k];
      Bio.caption(this.f, `<strong>C = ${f2(Math.abs(r) < 0.005 ? 0 : r)}</strong>${T}`);
    },
  });
  if (sc) Bio.choice(sc, { key: "k", label: "Relation", value: "pos", options: [["pos", "Close to 1"], ["neg", "Close to −1"], ["no", "No relation"], ["bow", "A curve"]] });

  /* ---------- 5. phase ---------- */
  const dt = Bio.figure("n-dt", {
    height: 204,
    draw(P, s) {
      const { c, W } = P, b = { x: 14, y: 40, w: W - 28, h: 118 }, X = (t) => b.x + (t / 6) * b.w, Y = (v) => b.y + b.h / 2 - v * 48, deg = 0.18 * s.f; P.rect(b.x, b.y, b.w, b.h, c("panel"), null, 6);
      for (const [d, col] of [[0, "c-xi"], [0.5, "c-xj"]]) P.path(Array.from({ length: 401 }, (_, i) => [X((i * 6) / 400), Y(Math.sin(TAU * (s.f / 1000) * ((i * 6) / 400 - d)))]), c(col), 2.6);
      P.text("signal 1", 14, 20, { bold: true, color: c("c-xi") }); P.text("signal 2, 0.5 ms later", 86, 20, { bold: true, color: c("c-xj") }); P.text("0", b.x, 178, { size: 14, color: c("ink-2") }); P.text("6 ms", W - 14, 178, { size: 14, align: "right", color: c("ink-2") });
      const m = deg % 360; Bio.caption(this.f, `<strong>f = ${s.f} Hz: Δφ = ${Math.round(deg)}°</strong>${m === 0 ? "A full circle. The two waves look identical, although one is later. 360° looks like 0°. This is the trap." : deg > 360 ? `More than a full circle. It looks like only ${Math.round(m)}°.` : `${Math.round(deg)}° = ${f2(deg / 360)} of one wave. The delay is always 0.5 ms, but a faster wave gets a larger phase difference.`}`);
    },
  });
  if (dt) Bio.slider(dt, { key: "f", label: "Frequency", min: 100, max: 2500, step: 100, value: 500, fmt: (v) => v + " Hz" });

  Bio.stepper("n-phase", {
    height: 262,
    steps: [
      { t: "the measured signal", c: "x(t) is only one number at each moment. From one number alone you cannot say where in the wave you are: 0.5 on the way up or 0.5 on the way down?", ms: 2600 },
      { t: "the Hilbert transform", c: "It shifts every wave by a quarter of its length. This gives a second signal, H{x(t)}.", ms: 2600 },
      { t: "the analytic signal", c: "Take x(t) to the right and H{x(t)} upward. Together they are an arrow. Its <b>length</b> is the amplitude A(t). Its <b>angle</b> is the phase φ(t). Now you know the place in the wave at every moment.", ms: 4200 },
      { t: "two signals, one phase difference", c: "Do this for both signals. The angle between the arrows is Δφ(t). If it stays the same while the arrows turn, the signals are <b>phase locked</b>.", ms: 4200 },
    ],
    draw(P, k, p) {
      const { c, W } = P, R = P.small ? 58 : 84, cx = 16 + R, cy = 138, b = { x: cx + R + 22, y: 50, w: W - cx - R - 36, h: 176 }, T = 0.14 + 0.72 * p * (k < 2 ? 1 : 1.6), am = (t) => 0.86 + 0.14 * Math.sin(TAU * t * 0.7), ph = (t) => TAU * 2 * t, u = k < 2 ? clamp(T) : T;
      const x = (t, d = 0) => am(t) * Math.cos(ph(t) - d), h = (t, d = 0) => am(t) * Math.sin(ph(t) - d), mid = b.y + b.h / 2, s = b.h * 0.4, tt = (i) => (k < 2 ? i / 200 : u - 1 + i / 200), X = (i) => b.x + (i / 200) * b.w, two = k === 3;
      const curve = (fn, col, w, dash, end = 200) => { P.ctx.save(); if (dash) P.ctx.setLineDash([5, 4]); P.path(Array.from({ length: end + 1 }, (_, i) => [X(i), mid - fn(tt(i)) * s]), col, w); P.ctx.restore(); };
      P.line(b.x, mid, b.x + b.w, mid, c("line"), 1.2); const e = k < 2 ? 200 : 200;
      if (k === 0) { curve((t) => x(t), c("c-xi"), 3, false, Math.round(200 * clamp(p * 1.1))); } else if (k === 1) { curve((t) => x(t), c("c-xi"), 3); curve((t) => h(t), c("ink-2"), 2, true, Math.round(200 * clamp(p * 1.1))); } else if (k === 2) { curve((t) => x(t), c("c-xi"), 3, false, e); curve((t) => h(t), c("ink-2"), 2, true, e); } else { curve((t) => x(t), c("c-xi"), 3, false, e); curve((t) => x(t, 0.9), c("c-xj"), 3, false, e); }
      P.text(two ? "signal 1" : "x(t)", b.x, 34, { bold: true, color: c("c-xi") }); if (k === 1 || k === 2) P.text("H{x(t)}", b.x + 48, 34, { bold: true, color: c("ink-2") }); if (two) P.text("signal 2", b.x + 66, 34, { bold: true, color: c("c-xj") });
      if (k >= 2) {
        P.dot(cx, cy, R, c("panel"), c("line"), 1.5); P.line(cx - R, cy, cx + R, cy, c("ink-2"), 1); P.line(cx, cy - R, cx, cy + R, c("ink-2"), 1);
        const A = (d, col) => { const X1 = cx + x(u, d) * R, Y1 = cy - h(u, d) * R; P.arrow(cx, cy, X1, Y1, col, 3.5, 11); return [X1, Y1]; };
        if (two) { const a1 = ph(u) % TAU, pts = [[cx, cy]]; for (let i = 0; i <= 12; i++) { const a = a1 - (0.9 * i) / 12; pts.push([cx + R * 0.42 * Math.cos(a), cy - R * 0.42 * Math.sin(a)]); } P.alpha(0.45, () => P.path(pts, null, 0, true, c("c-nerve"))); A(0.9, c("c-xj")); P.text("Δφ", cx + R * 0.62 * Math.cos(a1 - 0.45), cy - R * 0.62 * Math.sin(a1 - 0.45), { bold: true, align: "center", base: "middle", size: 14 }); }
        else { const a1 = ((ph(u) % TAU) + TAU) % TAU, pts = []; for (let i = 0; i <= 24; i++) pts.push([cx + R * 0.32 * Math.cos((a1 * i) / 24), cy - R * 0.32 * Math.sin((a1 * i) / 24)]); P.path(pts, c("c-nerve"), 3); P.text("φ", cx + R * 0.5 * Math.cos(a1 / 2), cy - R * 0.5 * Math.sin(a1 / 2), { bold: true, align: "center", base: "middle" }); }
        const [X1, Y1] = A(0, c("c-xi")); if (!two) { P.line(X1, Y1, X1, cy, c("ink-2"), 1.4, [4, 4]); }
        P.dot(b.x + b.w, mid - x(u) * s, 6, c("c-xi"), c("bg"), 2); P.text("circle: one turn = one wave", 16, 250, { size: 14, color: c("ink-2") });
      }
    },
  });

  const rp = D.rng(77), DP = { lag: Array.from({ length: 160 }, () => (55 + 16 * rp.normal()) * (Math.PI / 180)), zero: Array.from({ length: 160 }, (_, i) => (i % 2 ? 1 : -1) * Math.abs(9 * rp.normal()) * (Math.PI / 180)), rnd: Array.from({ length: 160 }, () => rp() * TAU - Math.PI) };
  Bio.pliDemo = DP;
  const pl = Bio.figure("n-pli", {
    height: (W) => (W < 520 ? 356 : 244),
    draw(P, s) {
      const { c, W } = P, d = DP[s.k], R = 84, cx = P.small ? W / 2 : 130, cy = 126, up = c("c-link"), dn = c("c-false"), pos = d.filter((v) => v > 0).length; P.dot(cx, cy, R, c("panel"), c("line"), 1.5); P.line(cx - R - 12, cy, cx + R + 12, cy, c("ink"), 1.6);
      P.arrow(cx, cy, cx + R - 6, cy, c("c-xi"), 3.5, 11); d.forEach((v, i) => { const q = R + ((i * 7) % 5) * 3 - 6; P.dot(cx + q * Math.cos(v), cy - q * Math.sin(v), 3.4, v > 0 ? up : dn); }); P.text("+ side", cx, 24, { align: "center", bold: true, color: up }); P.text("− side", cx, cy + R + 26, { align: "center", bold: true, color: dn });
      const b = P.small ? { x: 14, y: 274, w: W - 28 } : { x: 270, y: 80, w: W - 286 }, w = b.w / 160; P.text("Sign of Δφ at each moment", b.x, b.y - 10, { size: 14, bold: true }); d.forEach((v, i) => P.rect(b.x + i * w, v > 0 ? b.y : b.y + 26, Math.max(1, w * 0.8), 24, v > 0 ? up : dn)); P.text(`+ ${pos} times,  − ${160 - pos} times`, b.x, b.y + 74, { size: 15 });
      const v = D.pli(d), T = { lag: "Signal 2 always comes later by about the same part of a wave. All signs are equal, so the mean sign is 1.", zero: "The phase difference is about zero, as when both electrodes see the same source. Small noise makes it a little + or a little −. The signs cancel. <b>PLI rejects connections without delay.</b>", rnd: "Sometimes signal 1 is ahead, sometimes signal 2. The signs cancel. There is no fixed relation." }[s.k];
      Bio.caption(this.f, `<strong>PLI = |${pos} − ${160 - pos}| / 160 = ${f2(v)}</strong>${T}`);
    },
  });
  if (pl) Bio.choice(pl, { key: "k", label: "Phase difference", value: "lag", options: [["lag", "Constant delay"], ["zero", "No delay"], ["rnd", "Random"]] });

  /* ---------- 6. Granger causality ---------- */
  const rg = D.rng(19), gj = [0, 0], gi = [0, 0]; for (let t = 2; t < 460; t++) { gj.push(0.75 * gj[t - 1] - 0.35 * gj[t - 2] + rg.normal()); gi.push(0.35 * gi[t - 1] + 0.85 * gj[t - 2] + 0.55 * rg.normal()); }
  const GX2 = [gi.slice(40), gj.slice(40)], F1 = D.arFit(GX2, 0, [0], 3), F2 = D.arFit(GX2, 0, [0, 1], 3), v1 = D.mean(F1.res.map((v) => v * v)), v2 = D.mean(F2.res.map((v) => v * v));
  Bio.gcDemo = { v1, v2, gc: Math.log(v1 / v2), back: D.granger(GX2, 0, 1, 3) };
  Bio.stepper("n-gc", {
    height: 330,
    steps: [
      { t: "two channels", c: "Question: does channel j help to predict channel i?" },
      { t: "predict i from its own past", c: "The model uses only earlier values of channel i. The dashed line is the prediction. The shaded area is the error. It is large.", ms: 2600 },
      { t: "add the past of j", c: "Now the model also uses earlier values of channel j. The prediction is much better, the error is smaller.", ms: 2600 },
      { t: "compare the two errors", c: `GC<sub>j→i</sub> = ln(error without j / error with j) = ln(${v1.toFixed(2)} / ${v2.toFixed(2)}) = <b>${Math.log(v1 / v2).toFixed(2)}</b>. That is clearly more than 0, so j predicts i. In the other direction the value is only ${Bio.gcDemo.back.toFixed(2)}.` },
    ],
    draw(P, k, p) {
      const { c, W } = P, a0 = 60, n = P.small ? 44 : 80, X = (t) => 14 + (t / (n - 1)) * (W - 28), q = k === 1 || k === 2 ? clamp(p * 1.15) : 1, F = k >= 2 ? F2 : F1; const yj = (v) => 62 - v * 10, yi = (v) => 172 - v * 13, S = (x, off) => x.slice(a0 + off, a0 + off + n);
      P.text("channel j", 14, 20, { bold: true, color: c("c-xj") }); P.path(S(GX2[1], 0).map((v, t) => [X(t), yj(v)]), c("c-xj"), 2.5); P.text("channel i", 14, 120, { bold: true, color: c("c-xi") }); const real = S(GX2[0], 0), hat = S(F.hat, -3);
      if (k) { const e = Math.max(2, Math.round(q * n)); P.alpha(0.4, () => P.path([...real.slice(0, e).map((v, t) => [X(t), yi(v)]), ...hat.slice(0, e).map((v, t) => [X(t), yi(v)]).reverse()], null, 0, true, c("c-false"))); P.path(real.map((v, t) => [X(t), yi(v)]), c("c-xi"), 2.5); P.ctx.save(); P.ctx.setLineDash([5, 4]); P.path(hat.slice(0, e).map((v, t) => [X(t), yi(v)]), c("ink"), 1.8); P.ctx.restore(); P.text("prediction", 92, 120, { size: 14 }); } else P.path(real.map((v, t) => [X(t), yi(v)]), c("c-xi"), 2.5);
      if (k) { const bw = W - 176; P.text("Mean squared error", 14, 248, { bold: true, size: 14 }); [["only past of i", v1, 1], ["past of i and j", v2, 2]].forEach(([t, v, s], i) => { if (k < s) return; const y = 260 + i * 32; P.text(t, 14, y + 15, { size: 14 }); P.rect(122, y, (bw * v) / v1 * (k === s ? q : 1), 20, c("c-false"), null, 3); if (k > s || q > 0.95) P.text(v.toFixed(2), 128 + (bw * v) / v1, y + 15, { size: 14, bold: true }); }); }
    },
  });

  const ro = D.rng(23), o1 = [0, 0, 0, 0, 0], o2 = [0, 0, 0, 0, 0]; for (let t = 5; t < 340; t++) { o2.push(0.6 * o2[t - 1] - 0.45 * o2[t - 3] + ro.normal()); o1.push(0.4 * o1[t - 1] - 0.3 * o1[t - 2] + 0.6 * o2[t - 5] + ro.normal()); }
  let AIC; const aicOf = (Bio.aicDemo = () => (AIC ??= Array.from({ length: 14 }, (_, i) => D.aic([o1.slice(40), o2.slice(40)], i + 1))));
  const od = Bio.figure("n-order", {
    height: 290,
    draw(P, s) {
      const { c, W } = P, Q = aicOf(), best = Q.reduce((m, v, i) => (v.sum < Q[m].sum ? i : m), 0) + 1, hi = Math.max(...Q.map((v) => v.sum)) + 0.06, lo = -0.06, mn = Math.min(...Q.map((v) => v.err), lo), b = { x: 20, y: 48, w: W - 38, h: 190 }, X = (i) => b.x + ((i - 0.5) / 14) * b.w, Y = (v) => b.y + b.h - ((v - mn) / (hi - mn)) * b.h;
      P.axis(b, { frame: true, xt: [1, 3, 5, 7, 9, 11, 13].map((i) => [(i - 0.5) / 14, i]), xl: "model order p" }); P.path(Q.map((v, i) => [X(i + 1), Y(v.err)]), c("c-false"), 2.4); P.ctx.save(); P.ctx.setLineDash([6, 4]); P.path(Q.map((v, i) => [X(i + 1), Y(v.pen)]), c("ink-2"), 2.4); P.ctx.restore(); P.path(Q.map((v, i) => [X(i + 1), Y(v.sum)]), c("c-link"), 3.6);
      P.text("error term", 20, 18, { bold: true, color: c("c-false"), size: 14 }); P.text("penalty (dashed)", 104, 18, { bold: true, color: c("ink-2"), size: 14 }); P.text("sum = AIC (thick)", 20, 37, { bold: true, color: c("c-link"), size: 14 });
      const v = Q[s.p - 1]; P.line(X(s.p), b.y, X(s.p), b.y + b.h, c("ink"), 1.4, [5, 4]); [["err", "c-false"], ["pen", "ink-2"], ["sum", "c-link"]].forEach(([k, col]) => P.dot(X(s.p), Y(v[k]), 5.5, c(col), c("bg"), 2));
      Bio.caption(this.f, `<strong>p = ${s.p}: AIC = ${f2(v.sum)}${s.p === best ? ", the minimum" : ""}</strong>${s.p === best ? "The best compromise. In these simulated signals the influence takes 5 samples, and the criterion finds this." : s.p < best ? "Too low. The model looks back too little and misses a part of the dynamics. The error is large." : "Too high. The error hardly gets smaller, but there are many more coefficients. They start to model the noise: overfitting."}`);
    },
  });
  if (od) Bio.slider(od, { key: "p", label: "Model order p", min: 1, max: 14, value: 2 });
})();
