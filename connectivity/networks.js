/* Connectivity figures for sections 7 to 10: windows and problems, graphs and metrics, topology, statistics.
   All values shown are calculated from the drawn networks and signals. */
(function () {
  "use strict";
  const { clamp, part } = Bio, D = DSP, N$ = D.net, TAU = 2 * Math.PI, net = Bio.drawNet, smooth = Bio.smoothNoise;
  const neg = (s) => String(s).replace("-", "−"), f2 = (v) => neg(v.toFixed(2)), inf = (v) => (v === Infinity ? "∞" : f2(v));

  /* ---------- 7. sliding window ---------- */
  const FS = 50, NW = 1200, w1 = smooth(301, NW, 3), w2o = smooth(302, NW, 3), W2 = w2o.map((v, i) => { const t = i / FS, a = clamp((t - 10) / 0.4) * clamp((13.4 - t) / 0.4); return v * (1 - a) + a * (0.95 * w1[i] + 0.3 * v); }), whole = Math.abs(D.corr(w1, W2));
  const winOf = (sec) => { const n = Math.round(sec * FS), st = Math.max(1, Math.round(n / 4)), o = []; for (let a = 0; a + n <= NW; a += st) o.push([(a + n / 2) / FS, Math.abs(D.corr(w1.slice(a, a + n), W2.slice(a, a + n)))]); return o; };
  const WL = [0.4, 1, 2, 3, 4, 6, 8, 12, 16, 24]; Bio.windowDemo = { winOf, whole };
  const wd = Bio.figure("n-window", {
    height: 330,
    draw(P, s) {
      const { c, W } = P, len = WL[s.k], o = winOf(len), b = { x: 40, w: W - 56 }, X = (t) => b.x + (t / 24) * b.w, Y = (v) => 286 - v * 104;
      P.rect(X(10), 14, X(13.4) - X(10), 272, c("panel-2")); P.text("really connected", X(11.7), 26, { size: 14, align: "center", bold: true });
      [[w1, "c-xi", 62], [W2, "c-xj", 118]].forEach(([x, col, y]) => P.plot({ x: b.x, y: y - 24, w: b.w, h: 48 }, x, [-3.2, 3.2], c(col), { w: 1.4 }));
      const mid = o.reduce((m, v) => (v[1] > m[1] ? v : m), [0, -1])[0], x1 = X(mid - len / 2), x2 = X(mid + len / 2); P.rect(x1, 34, x2 - x1, 112, null, c("ink"), 5, 2.4);
      P.axis({ x: b.x, y: 182, w: b.w, h: 104 }, { frame: true, xt: [0, 6, 12, 18, 24].map((t) => [t / 24, t]), yt: [[Y(1), 1], [Y(0.5), "0.5"], [Y(0), 0]], xl: "seconds", yl: "connectivity in each window" });
      if (o.length > 1) P.path(o.map(([t, v]) => [X(t), Y(v)]), c("c-link"), 2.4); if (o.length < 60) o.forEach(([t, v]) => P.dot(X(t), Y(v), 4, c("c-link"))); P.line(b.x, Y(whole), b.x + b.w, Y(whole), c("ink"), 1.8, [6, 4]);
      const T = len < 1.5 ? ["Too short", "Only a few samples in each window. The values jump up and down by chance, also where there is no connection."] : len <= 4 ? ["About right", "The short connection stands out clearly. Its duration is similar to the window."] : len < 24 ? ["Too long", "Each window mixes the connection with a lot of other signal. The peak gets low and wide."] : ["The whole recording at once", "One single value. The short connection is hidden."];
      Bio.caption(this.f, `<strong>Window of ${len} s: ${T[0].toLowerCase()}</strong>${T[1]} The dashed line is the value for the whole recording: ${f2(whole)}.`);
    },
  });
  if (wd) Bio.slider(wd, { key: "k", label: "Window length", min: 0, max: WL.length - 1, value: 3, fmt: (k) => WL[k] + " s" });

  /* ---------- 7. problems ---------- */
  const is = Bio.figure("n-issue", {
    height: 262,
    draw(P, s) {
      const { c, W } = P, cx = W / 2, d = Math.min(120, W * 0.32), box = (t, x, y, col) => { const w = Math.max(84, P.width(t, 14, true) + 18); P.rect(x - w / 2, y - 16, w, 32, c("bg"), c(col || "ink"), 8, 2); P.text(t, x, y + 1, { size: 14, bold: true, align: "center", base: "middle", halo: false }); };
      const bad = (y, x1, x2) => { P.line(x1, y, x2, y, c("c-false"), 3, [6, 5]); P.text("false connection", (x1 + x2) / 2, y + 33, { size: 14, bold: true, align: "center", color: c("c-false") }); };
      if (s.k === "ref") { P.arrow(cx - d, 48, cx - d, 176, c("c-link"), 2.5); P.arrow(cx + d, 48, cx + d, 176, c("c-link"), 2.5); P.arrow(cx, 100, cx - d + 28, 176, c("c-nerve"), 3); P.arrow(cx, 100, cx + d - 28, 176, c("c-nerve"), 3); bad(196, cx - d + 46, cx + d - 46); box("Source 1", cx - d, 34); box("Source 2", cx + d, 34); box("Reference", cx, 90, "c-nerve"); box("Data 1", cx - d, 196); box("Data 2", cx + d, 196); P.text("data = source − reference", cx, 252, { size: 14, align: "center" }); }
      if (s.k === "vol") { P.ctx.save(); P.ctx.beginPath(); P.ctx.arc(cx, 232, 190, Math.PI * 1.13, Math.PI * 1.87); P.ctx.strokeStyle = c("ink-2"); P.ctx.lineWidth = 3; P.ctx.stroke(); P.ctx.restore(); for (let i = 1; i < 5; i++) P.alpha(0.8 - i * 0.14, () => P.dot(cx, 172, i * 28, null, c("c-nerve"), 2)); const ex = d * 0.92; [-1, 1].forEach((g) => { P.arrow(cx + g * 20, 158, cx + g * (ex - 8), 78, c("c-link"), 2.5); }); P.line(cx - ex + 44, 50, cx + ex - 44, 50, c("c-false"), 3, [6, 5]); P.text("false connection", cx, 28, { size: 14, bold: true, align: "center", color: c("c-false") }); box("Electrode 1", cx - ex, 58); box("Electrode 2", cx + ex, 58); P.dot(cx, 172, 13, c("c-nerve")); P.text("one source", cx, 210, { size: 14, bold: true, align: "center" }); }
      if (s.k === "com") { const N = { 3: [cx, 52, c("c-nerve"), c("bg")], 1: [cx - d, 178], 2: [cx + d, 178] }; net(P, N, [["3", "1", { w: 3, arrow: 1 }], ["3", "2", { w: 3, arrow: 1 }], ["1", "2", { w: 3, arrow: 1, dash: true, color: c("c-false") }]], { r: 18 }); P.text(P.small ? "t = 1" : "arrives at t = 1", cx - d / 2 - 14, 112, { size: 14, align: "right" }); P.text(P.small ? "t = 2" : "arrives at t = 2", cx + d / 2 + 14, 112, { size: 14 }); P.text("false connection", cx, 202, { size: 14, bold: true, align: "center", color: c("c-false") }); }
      const T = { ref: ["Common reference", "The reference is in every channel. When it changes, all channels change at the same moment. This looks like a connection with <b>zero lag</b>."], vol: ["Volume conduction (field spread)", "The current of one source spreads through brain, skull and skin and reaches both electrodes at once. Again a false connection with <b>zero lag</b>."], com: ["Common input", "Node 3 sends to 1 and, a little later, to 2. So 1 seems to lead 2. Here the lag is <b>not</b> zero. Only a multivariate method that knows node 3 helps."] }[s.k];
      Bio.caption(this.f, `<strong>${T[0]}</strong>${T[1]}`);
    },
  });
  if (is) Bio.choice(is, { key: "k", label: "Problem", value: "ref", options: [["ref", "Common reference"], ["vol", "Volume conduction"], ["com", "Common input"]] });

  /* the two-channel model of slides 43 to 45 */
  const arPair = (seed, oneWay) => { const r = D.rng(seed), x = [0, 0], y = [0, 0]; for (let t = 2; t < 3100; t++) { x.push(0.5 * x[t - 1] - 0.8 * x[t - 2] + 0.2 * y[t - 1] - 0.1 * y[t - 2] + r.normal()); y.push(0.5 * y[t - 1] - 0.8 * y[t - 2] + (oneWay ? 0 : 0.2 * x[t - 1] - 0.1 * x[t - 2]) + r.normal()); } return [x.slice(100), y.slice(100)]; };
  let REV; const revOf = (Bio.reverseDemo = () => { if (REV) return REV; const r = D.rng(9), eq = arPair(4, false), noisy = [eq[0].map((v) => v + 2.6 * r.normal()), eq[1]], one = arPair(4, true), gc = (X) => [D.granger(X, 0, 1, 4), D.granger(X, 1, 0, 4)], both = (X) => [gc(X), gc(X.map((v) => v.slice().reverse()))]; return (REV = { eq: both(eq), noise: both(noisy), real: both(one) }); });
  const rv = Bio.figure("n-reverse", {
    height: 244, state: { rev: false },
    draw(P, s) {
      const { c, W } = P, V = revOf()[s.k], v = V[s.rev ? 1 : 0], cx = W / 2, N = { 1: [cx - 80, 46], 2: [cx + 80, 46] }, mx = 0.12, bw = W - 150; const E = [];
      const big = v[0] > v[1] ? 0 : 1, clear = Math.abs(v[0] - v[1]) > 0.012; if (!clear || big === 0) E.push(["1", "2", { arrow: 1, w: clear ? 4 : 3, bend: clear ? 0 : 12 }]); if (!clear || big === 1) E.push(["2", "1", { arrow: 1, w: clear ? 4 : 3, bend: clear ? 0 : 12, color: s.k === "noise" ? c("c-false") : undefined }]); net(P, N, E, { r: 18 }); if (s.k === "noise") P.text("+ noise", cx - 80, 86, { size: 14, align: "center", bold: true }); P.text(s.rev ? "time runs backward ←" : "time runs forward →", cx, 116, { size: 15, bold: true, align: "center" });
      ["GC 1 → 2", "GC 2 → 1"].forEach((t, i) => { const y = 140 + i * 40; P.text(t, 14, y + 17, { size: 15, bold: true }); P.rect(88, y, bw * clamp(v[i] / mx), 24, c(i === big && s.k === "noise" ? "c-false" : "c-link"), null, 3); P.text(v[i].toFixed(3), 94 + bw * clamp(v[i] / mx), y + 17, { size: 14 }); }); P.line(88, 134, 88, 208, c("ink-2"), 1.5);
      const T = { eq: ["Both directions are equally strong", "Channel 1 and 2 influence each other in the same way. No noise problem. Both values are about equal."], noise: s.rev ? ["Reversed: the direction stays, so it is false", "A true direction must turn around when time runs backward. This one stays 2 → 1. It comes only from the different noise."] : ["Noise in channel 1: it looks like 2 → 1", "The true influence is still equal. But noise hides the information in channel 1, so 1 predicts 2 worse. Now test it: reverse the time."], real: s.rev ? ["Reversed: the direction turns around, so it is real", "Now 1 → 2 is the strong one. This is what we expect from a true direction."] : ["A real direction: 2 → 1", "Only channel 2 influences channel 1. Now test it: reverse the time."] }[s.k];
      Bio.caption(this.f, `<strong>${T[0]}</strong>${T[1]}`);
    },
  });
  if (rv) { Bio.choice(rv, { key: "k", label: "Situation", value: "eq", options: [["eq", "Equal influence"], ["noise", "Equal, but noise in 1"], ["real", "Real direction 2 → 1"]] }); Bio.toggle(rv, { key: "rev", label: "Reverse the time" }); rv.redraw(); }

  /* ---------- 8. graph and matrix: the networks of slides 47 and 48 ---------- */
  const AB = "ABCDEFG".split(""), id = (e) => e.map(([a, b, w]) => [AB.indexOf(a), AB.indexOf(b), w || 1]);
  const EU = [["A", "B"], ["A", "C"], ["A", "D"], ["A", "E"], ["A", "F"], ["B", "F"], ["F", "G"]], ED = [["A", "B"], ["B", "C"], ["B", "D"], ["B", "F"], ["B", "G"], ["C", "D"], ["D", "E"]], EW = [["A", "B", 8], ["A", "C", 12], ["A", "D", 12], ["A", "E", 12], ["A", "F", 16], ["B", "F", 4], ["F", "G", 12]];
  const MX = (Bio.slideNets = { u: N$.from(7, id(EU)), d: N$.from(7, id(ED), true), w: N$.from(7, id(EW)) });
  const mt = Bio.figure("n-matrix", {
    height: (W) => (W < 560 ? 480 : 270), state: { i: 0 },
    draw(P, s) {
      const { c, W } = P, st = W < 560, gx = st ? W / 2 : W * 0.24, gy = 124, u = 1, N = s.k === "d" ? { A: [gx, gy + 96], B: [gx, gy + 40], C: [gx - 52, gy], D: [gx - 52, gy - 48], E: [gx - 52, gy - 98], F: [gx + 34, gy - 72], G: [gx + 88, gy - 60] } : { A: [gx - 6, gy + 8], B: [gx + 70, gy + 36], C: [gx - 34, gy + 94], D: [gx - 98, gy + 6], E: [gx - 60, gy - 52], F: [gx + 46, gy - 42], G: [gx + 82, gy - 98] };
      const k = AB[s.i], E = { u: EU, d: ED, w: EW }[s.k]; if (N[k]) N[k] = [...N[k], c("c-link"), c("bg")]; net(P, N, E.map(([a, b, w]) => { const on = a === k || (s.k !== "d" && b === k); return [a, b, { w: s.k === "w" ? 1 + w / 3 : on ? 4 : 2.2, arrow: s.k === "d", color: on ? c("c-link") : c("ink-2"), label: s.k === "w" ? w : null }]; }), { r: 15 * u });
      const cell = 28, x = st ? (W - 7 * cell) / 2 + 2 : W * 0.5 + 26, y = st ? 272 : 44, A = MX[s.k]; Bio.drawMatrix(P, x, y, cell, A, AB, { nums: true, heat: false, hi: (i, j) => i === s.i && A[i][j] > 0 }); if (!st || W > 330) P.text("from ↓  to →", x, y + 7 * cell + 22, { size: 14, color: c("ink-2") });
      const row = A[s.i].filter((v) => v), col = A.map((r) => r[s.i]).filter((v) => v), sum = row.reduce((a, v) => a + v, 0);
      const T = { u: [`Node ${k}: degree ${row.length}`, `Count the ones in row ${k}. The matrix is symmetric: above and below the diagonal are the same numbers, because a connection counts in both directions.`], d: [`Node ${k}: out-degree ${row.length}, in-degree ${col.length}`, `Row ${k} = connections that leave ${k}. Column ${k} = connections that arrive. The matrix is not symmetric.`], w: [`Node ${k}: degree ${row.length}, strength ${sum}`, `Degree: how many connections. Strength: the sum of the weights in the row, ${row.join(" + ")}${row.length > 1 ? " = " + sum : ""}.`] }[s.k];
      Bio.caption(this.f, `<strong>${T[0]}</strong>${T[1]}`);
    },
  });
  if (mt) { Bio.choice(mt, { key: "k", label: "Network", value: "u", options: [["u", "Non-directional"], ["d", "Directional"], ["w", "Weighted"]] }); Bio.slider(mt, { key: "i", label: "Node", min: 0, max: 6, value: 0, fmt: (i) => AB[i] }); mt.redraw(); }

  const ND = 70, rand = (() => { for (let s = 1; ; s++) { const A = N$.random(ND, 105, D.rng(s)), g = N$.degree(A); if (Math.max(...g) <= 7 && Math.min(...g) >= 1) return A; } })(), scale = (() => { const r = D.rng(8), e = [[0, 1], [1, 2], [0, 2]], ends = [0, 1, 1, 2, 0, 2]; for (let v = 3; v < ND; v++) { const t = new Set(); while (t.size < (v % 2 ? 2 : 1)) t.add(ends[Math.floor(r() * ends.length)]); t.forEach((u) => { e.push([u, v]); ends.push(u, v); }); } return N$.from(ND, e); })();
  Bio.distDemo = { rand, scale };
  const di = Bio.figure("n-dist", {
    height: (W) => (W < 520 ? 470 : 262),
    draw(P, s) {
      const { c, W } = P, A = s.k === "rnd" ? rand : scale, dg = N$.degree(A), sm = P.small, cx = sm ? W / 2 : 140, cy = 128, order = dg.map((d, i) => [d, i]).sort((a, b) => b[0] - a[0]), pos = []; order.forEach(([, i], q) => { const R = 114 * Math.sqrt((q + 0.4) / ND), a = q * 2.39996; pos[i] = [cx + R * Math.cos(a), cy + R * Math.sin(a)]; });
      N$.edges(A).forEach(([a, b]) => P.line(...pos[a], ...pos[b], c("line"), 1.2)); dg.forEach((d, i) => P.dot(...pos[i], 2.5 + d * 0.6, d >= 9 ? c("c-ach") : c("c-link"), c("bg"), 1));
      const mx = 24, h = Array(mx + 1).fill(0); dg.forEach((d) => h[Math.min(mx, d)]++); const top = Math.max(...h), b = sm ? { x: 30, y: 284, w: W - 46, h: 130 } : { x: 310, y: 40, w: W - 326, h: 164 }; P.axis(b, { frame: true, xt: [0, 5, 10, 15, 20].map((d) => [(d + 0.5) / (mx + 1), d]), yl: "number of nodes", xl: "degree" }); h.forEach((n, d) => n && P.rect(b.x + (d * b.w) / (mx + 1) + 1, b.y + b.h - (n / top) * (b.h - 16), b.w / (mx + 1) - 2, (n / top) * (b.h - 16), d >= 9 ? c("c-ach") : c("c-link")));
      Bio.caption(this.f, s.k === "rnd" ? `<strong>Random network: highest degree ${Math.max(...dg)}</strong>Every pair has the same chance to be connected. Most nodes have about the same degree. The distribution is binomial: one hill around the mean.` : `<strong>Network with hubs: highest degree ${Math.max(...dg)}</strong>The same number of nodes and about as many connections (${N$.edges(A).length} instead of 105). Most nodes have only one or two. A few hubs (pink) have very many. This is a power-law distribution.`);
    },
  });
  if (di) Bio.choice(di, { key: "k", label: "Network", value: "rnd", options: [["rnd", "Random"], ["hub", "With hubs"]] });

  /* ---------- 9. paths ---------- */
  const PN = "ABCDEFGH".split(""), PE = { a: [[0, 1], [0, 2], [1, 2], [2, 3], [3, 4], [4, 5], [4, 6], [5, 6], [6, 7]], b: [], c: [] }; PE.b = [...PE.a, [2, 6]]; PE.c = PE.a.slice(0, -1);
  const route = (A, s, t) => { const d = N$.dist(A)[t]; if (d[s] === Infinity) return []; const p = [s]; while (p.at(-1) !== t) { const u = p.at(-1); p.push(A[u].findIndex((v, w) => v && d[w] === d[u] - 1)); } return p; };
  Bio.pathDemo = {}; for (const k in PE) { const A = N$.from(8, PE[k]); Bio.pathDemo[k] = { L: N$.path(A), E: N$.efficiency(A), p: route(A, 0, 7).length - 1 }; }
  const pa = Bio.figure("n-path", {
    height: 232,
    draw(P, s) {
      const { c, W } = P, u = Math.min(1, (W - 40) / 480), cx = W / 2, xy = [[-220, 50], [-200, -52], [-120, 6], [-38, 48], [44, 62], [66, -14], [136, 26], [216, -34]], N = {}; const A = N$.from(8, PE[s.k]), r = route(A, 0, 7), on = (a, b) => r.some((v, i) => i && ((r[i - 1] === a && v === b) || (r[i - 1] === b && v === a)));
      PN.forEach((n, i) => (N[n] = [cx + xy[i][0] * u, 116 + xy[i][1] * 1.25, r.includes(i) ? c("c-link") : null, r.includes(i) ? c("bg") : null])); net(P, N, PE[s.k].map(([a, b]) => [PN[a], PN[b], { w: on(a, b) ? 5 : 2, color: on(a, b) ? c("c-link") : c("ink-2"), bend: a === 2 && b === 6 ? 50 * u : 0 }]), { r: 14 });
      const v = Bio.pathDemo[s.k]; Bio.caption(this.f, `<strong>From A to H: ${r.length ? r.length - 1 + " steps" : "no path"}. Characteristic path length ${inf(v.L)}, efficiency ${f2(v.E)}</strong>${{ a: "The thick line is the shortest path. L is the mean of the shortest paths of all pairs.", b: "One long connection makes many paths shorter. L falls, the efficiency rises: better communication.", c: "H has no connection. Its distance to all others is infinite, so L is infinite. The efficiency uses 1/distance. 1/∞ = 0, so it still gives a useful number." }[s.k]}`);
    },
  });
  if (pa) Bio.choice(pa, { key: "k", label: "Network", value: "a", options: [["a", "Start"], ["b", "Add C–G"], ["c", "Cut off H"]] });

  const lo = Bio.figure("n-local", {
    height: 236,
    draw(P, s) {
      const { c, W } = P, cx = W / 2, N = { you: [cx - 92, 118, c("c-link"), c("bg")], 1: [cx, 34], 2: [cx + 92, 118], 3: [cx, 202] }, F = [["1", "2"], ["2", "3"], ["1", "3"]]; net(P, N, [...["1", "2", "3"].map((k) => ["you", k, { w: 2.4, color: c("ink-2") }]), ...F.map(([a, b], i) => [a, b, i < s.n ? { w: 5, bend: i === 2 ? 14 : 0 } : { w: 2, dash: true, color: c("line"), bend: i === 2 ? 14 : 0 }])], { r: 19, size: 14 });
      Bio.caption(this.f, `<strong>${s.n} of 3 possible connections: C = ${["0", "1/3", "2/3", "1"][s.n]}</strong>${["Your three friends do not know each other. No group.", "One pair of friends knows each other.", "Two pairs know each other.", "All your friends know each other. You are in a closed group."][s.n]} Only the connections <b>between the friends</b> count, not your own three.`);
    },
  });
  if (lo) Bio.slider(lo, { key: "n", label: "Connections between the neighbors", min: 0, max: 3, value: 1 });

  const T4 = [["2", "1", "3"], ["1", "2", "3"], ["1", "3", "2"], ["1", "3", "4"], ["2", "3", "4"]];
  Bio.stepper("n-global", {
    height: 250,
    steps: [
      { t: "the network", c: "Four nodes, four connections. One closed triangle: 1, 2, 3." },
      { t: "the triplets of the triangle", c: "A connected triplet is a node in the middle with connections to two others. In a triangle each node can be the middle: <b>3 triplets</b>.", ms: 3600 },
      { t: "the open triplets", c: "Node 3 is also the middle of 1–3–4 and 2–3–4. There the third side is missing. They are open: <b>2 triplets</b>.", ms: 2600 },
      { t: "the coefficient", c: "C = 3 × triangles / connected triplets = 3 × 1 / 5 = <b>3/5</b>. In words: 3 of the 5 triplets are closed." },
    ],
    draw(P, k, p) {
      const { c, W } = P, cx = W / 2 - 36, N = { 1: [cx - 76, 36], 2: [cx + 60, 36], 3: [cx - 8, 130], 4: [cx + 98, 160] }, E = [["1", "2"], ["1", "3"], ["2", "3"], ["3", "4"]];
      if (k === 0 || k === 3) P.alpha(0.3, () => P.path(["1", "2", "3"].map((n) => N[n]), null, 0, true, c("c-link")));
      const n = k === 0 ? 0 : k === 1 ? Math.min(3, 1 + Math.floor(p * 2.99)) : k === 2 ? 3 + Math.min(2, 1 + Math.floor(p * 1.99)) : 5, cur = k === 1 || k === 2 ? T4[n - 1] : null, on = (a, b) => cur && cur[1] !== undefined && ((a === cur[1] && cur.includes(b)) || (b === cur[1] && cur.includes(a)));
      if (cur) N[cur[1]] = [...N[cur[1]], c("c-link"), c("bg")]; net(P, N, E.map(([a, b]) => [a, b, { w: on(a, b) ? 6 : 2.2, color: on(a, b) ? c("c-link") : c("ink-2") }]), { r: 17 });
      const w = Math.min(58, (W - 28) / 5), x0 = W / 2 - 2.5 * w; T4.forEach((t, i) => { if (i < n) { P.rect(x0 + i * w + 2, 204, w - 4, 30, i < 3 ? c("panel-2") : c("bg"), c(i === n - 1 && cur ? "c-link" : "ink-2"), 5, i === n - 1 && cur ? 3 : 1.4); P.text(t.join("–"), x0 + (i + 0.5) * w, 220, { size: 14, align: "center", base: "middle", halo: false, bold: i === n - 1 && !!cur }); } });
    },
  });

  /* ---------- 9. small world ---------- */
  const SN = 24, SQ = [0, 0.05, 0.1, 0.15, 0.25, 0.4, 0.6, 1]; let SW;
  const swOf = (Bio.smallWorld = () => {
    if (SW) return SW; const good = (mk, n) => { const o = []; for (let s = 1; o.length < n; s++) { const A = mk(D.rng(s * 13 + 1)); if (N$.path(A) < Infinity) o.push(A); } return o; };
    const R = good((r) => N$.random(SN, SN * 2, r), 30), CR = D.mean(R.map((A) => N$.meanLocal(A))), LR = D.mean(R.map((A) => N$.path(A)));
    return (SW = SQ.map((q) => { const G = good((r) => N$.ring(SN, 2, q, r), q ? 30 : 1), C = D.mean(G.map((A) => N$.meanLocal(A))) / CR, L = D.mean(G.map((A) => N$.path(A))) / LR; const near = G.reduce((m, A) => (Math.abs(N$.path(A) / LR - L) < Math.abs(N$.path(m) / LR - L) ? A : m), G[0]); return { A: near, C, L, sw: C / L }; }));
  });
  const sw = Bio.figure("n-small", {
    height: (W) => (W < 520 ? 408 : 262),
    draw(P, s) {
      const { c, W } = P, v = swOf()[s.k], sm = P.small, cx = sm ? W / 2 : 136, cy = 130, R = 108, X = (i) => [cx + R * Math.cos((TAU * i) / SN - Math.PI / 2), cy + R * Math.sin((TAU * i) / SN - Math.PI / 2)];
      N$.edges(v.A).forEach(([a, b]) => { const g = Math.min(Math.abs(a - b), SN - Math.abs(a - b)); if (g > 2) P.line(...X(a), ...X(b), c("ink"), 1.8); else { const [x1, y1] = X(a), [x2, y2] = X(b), k = g === 2 ? 0.62 : 1, mx = cx + ((x1 + x2) / 2 - cx) * k, my = cy + ((y1 + y2) / 2 - cy) * k; P.ctx.save(); P.ctx.strokeStyle = c("c-link"); P.ctx.lineWidth = 2; P.ctx.beginPath(); P.ctx.moveTo(x1, y1); P.ctx.quadraticCurveTo(mx, my, x2, y2); P.ctx.stroke(); P.ctx.restore(); } }); for (let i = 0; i < SN; i++) P.dot(...X(i), 6, c("bg"), c("ink"), 1.8);
      const b = sm ? { x: 14, y: 272, w: W - 28 } : { x: 300, y: 50, w: W - 316 }, mx = 4, lw = 60, bw = b.w - lw - 44; [["C / Cᵣ", v.C, "c-link"], ["L / Lᵣ", v.L, "ink-2"], ["sw", v.sw, "ink"]].forEach(([t, q, col], i) => { const y = b.y + i * 40; P.text(t, b.x, y + 17, { bold: true }); P.rect(b.x + lw, y, bw * clamp(q / mx), 24, c(col), null, 3); P.text(f2(q), b.x + lw + 8 + bw * clamp(Math.max(1, q) / mx), y + 17, { size: 14, bold: true }); }); const x1 = b.x + lw + bw / mx; P.line(x1, b.y - 8, x1, b.y + 112, c("ink"), 1.4, [5, 4]); P.text("1 = like random", x1, b.y + 130, { size: 14, align: "center", color: c("ink-2") });
      const T = s.k === 0 ? ["Regular: groups, but long ways", "Every node knows only its neighbors. High clustering, but a long way to the other side."] : s.k <= 4 ? ["Small world: groups and short ways", "A few long connections through the middle are enough to shorten the paths. The clustering stays high. Balance of segregation and integration."] : ["Almost random: short ways, no groups", "The paths are short, but the groups are gone. Both values are close to those of a random network."];
      Bio.caption(this.f, `<strong>${T[0]}. sw = ${f2(v.sw)}</strong>${T[1]}`);
    },
  });
  if (sw) Bio.slider(sw, { key: "k", label: "Connections moved to a random place", min: 0, max: SQ.length - 1, value: 0, fmt: (k) => Math.round(SQ[k] * 100) + "%" });

  /* ---------- 9. hubs and resilience ---------- */
  const HP = [[-196, -44], [-150, -84], [-96, -52], [-108, 6], [-172, 22], [-4, 58], [52, 92], [-50, 90], [22, 14], [152, -14], [92, -40], [126, -82], [208, -48], [212, 20], [156, 54], [102, 28]], HE = [[0, 1], [1, 2], [0, 4], [2, 3], [3, 4], [0, 3], [3, 8], [5, 6], [5, 7], [5, 8], [6, 8], [7, 8], [8, 15], [9, 10], [9, 11], [9, 12], [9, 13], [9, 14], [9, 15], [10, 11], [14, 15], [12, 13]];
  const HG = [[0, 1, 2, 3, 4], [5, 6, 7, 8], [9, 10, 11, 12, 13, 14, 15]], without = (k) => N$.from(16, HE.filter((e) => !e.includes(k))), sub = (k) => { const A = without(k), keep = A.map((_, i) => i).filter((i) => i !== k); return keep.map((i) => keep.map((j) => A[i][j])); }; Bio.hubDemo = { none: N$.efficiency(N$.from(16, HE)), 12: N$.efficiency(sub(12)), 9: N$.efficiency(sub(9)), 8: N$.efficiency(sub(8)), deg: N$.degree(N$.from(16, HE)) };
  const hb = Bio.figure("n-hub", {
    height: 262,
    draw(P, s) {
      const { c, W } = P, u = Math.min(1, (W - 36) / 440), cx = W / 2 - 4, X = HP.map(([x, y]) => [cx + x * u, 122 + y]), rm = s.k === "none" ? -1 : +s.k;
      [[-144, -34, 76, 74], [4, 62, 74, 66], [156, -14, 80, 92]].forEach(([x, y, a, b]) => P.ell(cx + x * u, 122 + y, a * u + 4, b, c("panel"), c("line"), 1.5)); HE.forEach(([a, b]) => { const gone = a === rm || b === rm; const g = HG.some((l) => l.includes(a) && l.includes(b)); P.line(...X[a], ...X[b], gone ? c("line") : g ? c("ink-2") : c("c-link"), gone ? 1.2 : g ? 2 : 4, gone ? [3, 4] : null); });
      X.forEach(([x, y], i) => { const h = i === 8 || i === 9; P.dot(x, y, h ? 11 : 7, i === rm ? c("bg") : h ? c("c-ach") : c("bg"), i === rm ? c("line") : c("ink"), 2); if (i === rm) { P.line(x - 6, y - 6, x + 6, y + 6, c("c-false"), 3); P.line(x + 6, y - 6, x - 6, y + 6, c("c-false"), 3); } });
      P.text("connector hub", X[8][0] - 10, X[8][1] - 20, { size: 14, bold: true, align: "center", color: c("c-ach") }); P.text("provincial hub", Math.min(X[9][0], W - 58), 16, { size: 14, bold: true, align: "center", color: c("c-ach") }); P.line(Math.min(X[9][0], W - 58), 21, X[9][0], X[9][1] - 13, c("c-ach"), 1.4);
      const e = Bio.hubDemo; Bio.caption(this.f, `<strong>Efficiency ${f2(e[s.k])}</strong>${{ none: "Three groups (modules). The provincial hub has many connections inside its group. The connector hub joins the groups.", 12: "An ordinary node is lost. Almost nothing changes. The network is resilient against this.", 9: "The provincial hub is lost. Its own group suffers. The other groups still work together.", 8: "The connector hub is lost. The three groups cannot reach each other anymore. The network falls apart." }[s.k]}`);
    },
  });
  if (hb) Bio.choice(hb, { key: "k", label: "Remove", value: "none", options: [["none", "Remove nothing"], ["12", "An ordinary node"], ["9", "The provincial hub"], ["8", "The connector hub"]] });

  /* ---------- 10. surrogate data ---------- */
  const NS = 256, SA = smooth(402, NS, 5), sn = smooth(403, NS, 5), SB = SA.map((v, i) => 0.6 * v + 0.8 * sn[i]); let SUR; const surOf = (Bio.surrogateDemo = () => { if (SUR) return SUR; const r = D.rng(77), g = Math.abs(D.corr(SA, SB)), first = D.surrogate(SB, r), l = [Math.abs(D.corr(SA, first))]; for (let i = 1; i < 400; i++) l.push(Math.abs(D.corr(SA, D.surrogate(SB, r)))); const so = l.slice().sort((a, b) => a - b); return (SUR = { g, first, l, lim: so[379], above: l.filter((v) => v >= g).length }); });
  const hist = (P, b, l, mx, bins, upto, col) => { const { c } = P, h = Array(bins).fill(0); l.slice(0, Math.max(1, Math.round(upto * l.length))).forEach((v) => h[Math.min(bins - 1, Math.floor((v / mx) * bins))]++); const full = Array(bins).fill(0); l.forEach((v) => full[Math.min(bins - 1, Math.floor((v / mx) * bins))]++); const top = Math.max(...full); h.forEach((n, i) => n && P.rect(b.x + (i * b.w) / bins + 0.5, b.y + b.h - (n / top) * b.h, b.w / bins - 1, (n / top) * b.h, c(col))); };
  Bio.stepper("n-surr", {
    height: 292,
    steps: [
      { t: "the initial data", c: "We measure two signals and calculate the connectivity. The value is about 0.6. Is this a real connection or only chance?" },
      { t: "make a new data set", c: "We change signal 2 at random: the same frequencies, but their phases are mixed (phase randomization). A true relation to signal 1 is now destroyed. We calculate the connectivity again." },
      { t: "repeat it many times", c: "Here 400 times. These are the <b>surrogate data</b>. The bars show which values appear by chance alone.", ms: 3200 },
      { t: "compare", c: "The initial value lies far outside the values of the surrogates. So the connection is <b>statistically significant</b>." },
    ],
    draw(P, k, p) {
      const { c, W } = P, V = surOf(), b = { x: 24, y: 152, w: W - 44, h: 90 }, X = (v) => b.x + v * b.w; P.text("signal 1", 14, 16, { bold: true, size: 14, color: c("c-xi") }); P.plot({ x: 14, y: 20, w: W - 28, h: 40 }, SA, [-3, 3], c("c-xi"), { w: 2 }); const orig = k === 0 || k === 3; P.text(orig ? "signal 2" : "signal 2, changed at random", 14, 78, { bold: true, size: 14, color: c("c-xj") }); P.plot({ x: 14, y: 82, w: W - 28, h: 40 }, orig ? SB : V.first, [-3, 3], c("c-xj"), { w: 2 });
      P.axis(b, { xt: [0, 0.2, 0.4, 0.6, 0.8, 1].map((v) => [v, v]), xl: "|correlation|" }); P.line(b.x, b.y + b.h, b.x + b.w, b.y + b.h, c("ink-2"), 1.5); if (k === 1) P.alpha(part(p, 0.4, 1), () => P.dot(X(V.first && V.l[0]), b.y + b.h - 7, 6, c("ink-2"))); if (k >= 2) hist(P, b, V.l, 1, 40, k === 2 ? p : 1, "ink-2");
      P.arrow(X(V.g), b.y + 12, X(V.g), b.y + b.h, c("c-link"), 4, 11); P.text("initial data " + f2(V.g), Math.min(X(V.g), W - 66), b.y + 4, { bold: true, size: 14, align: "center", color: c("c-link") }); if (k === 3) { P.line(X(V.lim), b.y + 14, X(V.lim), b.y + b.h, c("ink"), 2, [5, 4]); P.line(X(V.lim), b.y - 8, X(V.lim), b.y + 14, c("ink"), 2, [5, 4]); P.text("95% of them are below", X(V.lim), b.y - 13, { size: 14, align: "center", bold: true }); }
    },
  });

  /* ---------- 10. permutation ---------- */
  const GV = [0.82, 0.74, 0.88, 0.79, 0.52, 0.6, 0.47], CMB = []; for (let a = 0; a < 7; a++) for (let b = a + 1; b < 7; b++) for (let d = b + 1; d < 7; d++) for (let e = d + 1; e < 7; e++) CMB.push([a, b, d, e]); const dif = (g) => { const o = GV.map((_, i) => i).filter((i) => !g.includes(i)); return D.mean(g.map((i) => GV[i])) - D.mean(o.map((i) => GV[i])); }, DF = CMB.map(dif), D0 = dif([0, 1, 2, 3]); Bio.permDemo = { D0, DF, extreme: DF.filter((v) => Math.abs(v) >= D0 - 1e-9).length };
  Bio.stepper("n-perm", {
    height: 292,
    steps: [
      { t: "two groups", c: `Seven people, one network value each. The mean of group 1 is ${D0.toFixed(2)} higher. Is this more than chance?` },
      { t: "mix all people", c: "Forget the groups. If the groups do not matter, any division is as good as the first one.", ms: 1600 },
      { t: "make new random groups", c: "Draw new groups of the same size at random and compare them again. The difference is now much smaller.", ms: 1600 },
      { t: "do this many times", c: `With seven people there are only 35 ways to choose the first group. The original groups give the largest difference of all. ${Bio.permDemo.extreme} of 35 is ${((Bio.permDemo.extreme / 35) * 100).toFixed(0)}%, so it is hardly chance.`, ms: 2400 },
    ],
    draw(P, k, p) {
      const { c, W } = P, cx = W / 2, d = Math.min(92, W * 0.27), q = part(p, 0, 0.85), g0 = (i) => (i < 4 ? [cx - d + (i % 2 ? 19 : -19), 62 + (i > 1 ? 40 : 0)] : [cx + d + [-19, 19, 0][i - 4], 62 + (i === 6 ? 40 : 0)]), pool = (i) => [cx + ((i % 4) - 1.5 + (i > 3 ? 0.5 : 0)) * 40, 62 + (i > 3 ? 40 : 0)], NG = [0, 2, 4, 6], g1 = (i) => { const a = NG.indexOf(i); if (a >= 0) return [cx - d + (a % 2 ? 19 : -19), 62 + (a > 1 ? 40 : 0)]; const e = [1, 3, 5].indexOf(i); return [cx + d + [-19, 19, 0][e], 62 + (e === 2 ? 40 : 0)]; };
      const from = [g0, g0, pool, g1][k], to = [g0, pool, g1, g0][k]; GV.forEach((v, i) => { const a = from(i), b = to(i), x = a[0] + (b[0] - a[0]) * q, y = a[1] + (b[1] - a[1]) * q; P.dot(x, y, 18, c(i < 4 ? "c-xi" : "c-xj"), c("bg"), 1.5); P.text(v.toFixed(2).slice(1), x, y + 1, { size: 14, bold: true, align: "center", base: "middle", halo: false, color: c("bg") }); });
      const lab = k === 1 ? null : k === 2 ? ["New group A", "New group B"] : ["Group 1", "Group 2"]; if (lab) lab.forEach((t, i) => P.text(t, cx + (i ? d : -d), 28, { bold: true, align: "center" })); else P.text("all together", cx, 28, { bold: true, align: "center" });
      const b = { x: 24, y: 156, w: W - 48, h: 84 }, X = (v) => b.x + ((v + 0.36) / 0.72) * b.w; P.axis(b, { xt: [-0.3, -0.15, 0, 0.15, 0.3].map((v) => [(v + 0.36) / 0.72, neg(v)]), xl: "difference of the means" }); P.line(b.x, b.y + b.h, b.x + b.w, b.y + b.h, c("ink-2"), 1.5);
      if (k === 3) { const st = {}; DF.slice(0, Math.round(q * 35)).forEach((v) => { const u = Math.round(v / 0.03), n = (st[u] = (st[u] || 0) + 1); if (Math.abs(v - D0) > 1e-9) P.dot(X(u * 0.03), b.y + b.h - 6 - (n - 1) * 11, 4.6, c("ink-2")); }); } if (k === 2) { const v = dif(NG); P.alpha(part(p, 0.7, 1), () => { P.dot(X(v), b.y + b.h - 6, 5, c("ink-2")); P.text("new: " + f2(v), X(v), b.y + b.h - 18, { size: 14, align: "center" }); }); }
      P.arrow(X(D0), b.y + 26, X(D0), b.y + b.h, c("c-link"), 4, 11); P.text("original: " + f2(D0), Math.min(X(D0), W - 64), b.y + 16, { size: 14, bold: true, align: "center", color: c("c-link") });
    },
  });
})();
