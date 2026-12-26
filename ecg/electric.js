/* ECG figures for sections 5 to 7: action potentials, the waves, reading the paper. */
(function () {
  "use strict";
  const { lerp, clamp, part } = Bio, D = DSP;
  const mv = (v) => (v > 0.5 ? "+" : v < -0.5 ? "−" : "") + Math.abs(Math.round(v));

  /* ---------- a membrane with channels ----------
     chans: [{x, col, name, open, ion, dir (1 in, -1 out), n}] */
  function membrane(P, top, th, chans, p, V) {
    const { c, W } = P, gap = 12;
    P.text("OUTSIDE the cell", 12, 20, { size: 14, color: c("ink-2") }); P.text("INSIDE the cell", 12, top + th + 84, { size: 14, color: c("ink-2") });
    P.rect(0, top, W, th, c("panel-2"));
    for (let x = 7; x < W; x += 14) { P.dot(x, top + 5, 4, c("ink-2")); P.dot(x, top + th - 5, 4, c("ink-2")); }
    for (const h of chans) {
      const x = h.x * W, col = c(h.col), ion = (a, b) => { P.dot(a, b, 11, col, c("bg"), 1.5); P.text(h.ion, a, b + 0.5, { align: "center", base: "middle", bold: true, size: 14, halo: false, color: c("bg") }); };
      P.rect(x - gap - 14, top - 7, 28 + 2 * gap, th + 14, c("bg"));
      for (const k of [x - gap - 12, x + gap]) P.rect(k, top - 7, 12, th + 14, col, null, 5);
      if (!h.open) P.rect(x - gap, top + th / 2 - 4, 2 * gap, 8, col);
      P.text(`${h.name}\n${h.open ? "OPEN" : "closed"}`, x, top + th + 26, { align: "center", bold: true, size: 14, color: h.open ? col : c("ink-2") });
      const from = h.dir > 0 ? top - 34 : top + th + 60, to = h.dir > 0 ? top + th + 62 : top - 36, side = h.dir > 0 ? top - 36 : top + th + 78;
      for (const d of h.dir > 0 ? [-26, 26] : [-52, 52]) ion(x + d * (P.small ? 0.85 : 1), h.dir > 0 ? side + (d > 0 ? -10 : -6) : side + (d > 0 ? -4 : 4));
      if (h.open) {
        if (p < 1) for (let i = 0; i < (h.n || 3); i++) { const q = p * 1.6 - i * 0.3; if (q > 0 && q < 1) ion(x, lerp(from, to, q)); }
        P.arrow(x, h.dir > 0 ? top - 18 : top + th + 9, x, h.dir > 0 ? top + th + 9 : top - 20, col, h.n === 1 ? 2 : 4, 12);
        P.text(h.dir > 0 ? "in" : "out", x + 11, top - 13, { bold: true, color: col });
      }
    }
    const sg = V > 0; for (const x of [16, W - 16]) { P.text(sg ? "−" : "+", x, top - 10, { bold: true, size: 20, align: "center" }); P.text(sg ? "+" : "−", x, top + th + 20, { bold: true, size: 20, align: "center" }); }
  }
  /* voltage graph with the part already played */
  function graph(P, y, h, f, T, t, win, o) {
    const { c, W } = P, b = { x: 46, y, w: W - 60, h }, X = (q) => b.x + (q / T) * b.w, Y = (v) => b.y + b.h - ((v - o.lo) / (o.hi - o.lo)) * b.h;
    P.rect(X(win[0]), b.y, X(win[1]) - X(win[0]), b.h, c("panel"));
    P.axis(b, { frame: 1, yt: o.yt.map((v) => [Y(v), mv(v)]), yl: P.small ? "Voltage (mV)" : "Voltage inside the cell (mV)", xl: o.xl });
    if (o.thr != null) { P.line(b.x, Y(o.thr), b.x + b.w, Y(o.thr), c("ink-2"), 1.25, [5, 4]); P.text("threshold", b.x + 8, Y(o.thr) - 6, { size: 14, color: c("ink-2") }); }
    const seg = (a, z) => { const r = []; for (let i = 0; i <= 300; i++) { const q = lerp(a, z, i / 300); r.push([X(q), Y(f(q))]); } return r; };
    P.path(seg(0, T), c("line"), 1.6); P.path(seg(0, t), c("ink"), 3.2); P.dot(X(t), Y(f(t)), 6.5, c("ink"), c("bg"), 2);
    P.text(`${mv(f(t))} mV`, b.x + b.w, b.y - 7, { align: "right", bold: true, size: 16 });
    return { X, Y, b };
  }

  /* ---------- 5. the pacemaker cell ---------- */
  const saV = D.curve([[0, -60], [0.2, -53], [0.45, -40], [0.5, -5], [0.55, 15], [0.62, -2], [0.7, -38], [0.76, -56], [0.8, -60]]);
  const SW = [[0, 0.45], [0.45, 0.55], [0.55, 0.72], [0.72, 0.8]];
  Bio.stepper("e-sa", {
    height: 470,
    steps: [
      { t: "slow depolarization (prepotential)", ms: 3000, c: "Leaky channels let more positive ions in than out, mostly Na⁺. The voltage creeps up by itself from −60 mV to the threshold, −40 mV." },
      { t: "full depolarization", ms: 1700, c: "At the threshold, Ca²⁺ channels open. Ca²⁺ rushes IN and the inside becomes positive." },
      { t: "repolarization", ms: 1900, c: "The Ca²⁺ channels close and K⁺ channels open. K⁺ flows OUT and the inside becomes negative again." },
      { t: "minimum potential", ms: 1500, c: "The K⁺ channels stay open a little longer, down to about −60 mV. This opens the leaky channels, and the cycle starts again. No nerve is needed." },
    ],
    draw(P, k, p) {
      const t = lerp(SW[k][0], SW[k][1], p), V = saV(t), sm = P.small;
      membrane(P, 92, 30, [
        { x: sm ? 0.18 : 0.2, col: "c-na", name: sm ? "leaky (Na⁺)" : "leaky channel (mostly Na⁺)", ion: "Na", dir: 1, open: k === 0, n: 3 },
        { x: 0.5, col: "c-ca", name: sm ? "Ca²⁺" : "Ca²⁺ channel", ion: "Ca", dir: 1, open: k === 1, n: 4 },
        { x: sm ? 0.82 : 0.8, col: "c-k", name: sm ? "K⁺" : "K⁺ channel", ion: "K", dir: -1, open: k >= 2, n: k === 2 ? 4 : 2 },
      ], p, V);
      graph(P, 260, 160, saV, 0.8, t, SW[k], { lo: -72, hi: 28, yt: [15, 0, -40, -60], thr: -40, xl: "time: one cycle, about 0.8 s" });
    },
  });

  /* ---------- 5. nerves change the rate ---------- */
  const NV = { rest: ["At rest", -60, 44, "The slow rise from −60 mV takes about half a second."], para: ["Parasympathetic", -70, 28, "The voltage starts lower (hyperpolarization) and rises more slowly, so it reaches the threshold later. The heart rate falls."], sym: ["Sympathetic", -50, 50, "The voltage does not fall as low (reduced repolarization) and rises quickly, so it reaches the threshold sooner. The heart rate rises."] };
  const rateOf = (k) => 60 / ((-40 - NV[k][1]) / NV[k][2] + 0.35);
  function train(k, dur) {
    const lo = NV[k][1], up = (-40 - lo) / NV[k][2], T = up + 0.35, f = D.curve([[0, lo], [up * 0.45, lerp(lo, -40, 0.38)], [up, -40], [up + 0.05, -5], [up + 0.1, 15], [up + 0.17, -2], [up + 0.25, -38], [up + 0.31, lo + 4], [T, lo]]);
    return Array.from({ length: 700 }, (_, i) => f(((i / 699) * dur) % T));
  }
  const nerve = Bio.figure("e-nerve", {
    height: 290,
    draw(P, s) {
      const { c, W } = P, b = { x: 46, y: 34, w: W - 60, h: 200 }, Y = (v) => b.y + b.h - ((v + 82) / 110) * b.h;
      P.axis(b, { frame: 1, xt: [[0, "0"], [1 / 3, "1 s"], [2 / 3, "2 s"], [1, "3 s"]].map(([a, n], i) => [i === 3 ? 0.985 : a, n]), yt: [[Y(0), "0"], [Y(-40), "−40"], [Y(NV[s.k][1]), mv(NV[s.k][1])]], yl: "Voltage of a sinus node cell (mV)" });
      if (s.k !== "rest") P.plot(b, train("rest", 3), [-82, 28], c("line"), { w: 2 });
      P.line(b.x, Y(-40), b.x + b.w, Y(-40), c("ink-2"), 1.25, [5, 4]);
      P.plot(b, train(s.k, 3), [-82, 28], c("ink"), { w: 3 }); P.text((s.k === "rest" ? "" : "pale: at rest   ") + "dashed: threshold", b.x + b.w, b.y + b.h + 40, { align: "right", size: 14, color: c("ink-2") });
      Bio.caption(this.f, `<strong>${NV[s.k][0]}: about ${Math.round(rateOf(s.k))} beats per minute</strong>${NV[s.k][3]}`);
    },
  });
  if (nerve) Bio.choice(nerve, { key: "k", label: "Which nerve is active", value: "rest", options: [["rest", "At rest"], ["para", "Parasympathetic (slows)"], ["sym", "Sympathetic (speeds up)"]] });

  /* ---------- 5. the ventricular muscle cell ---------- */
  const veV = D.curve([[0, -90], [59, -90], [60, -89], [63, 20], [85, 5], [105, -1], [170, -4], [250, -8], [285, -30], [335, -75], [355, -90], [440, -90]]);
  const VW = [[0, 59], [59, 63], [63, 105], [105, 250], [250, 355], [355, 440]];
  Bio.stepper("e-vent", {
    height: 480,
    steps: [
      { t: "phase 4, rest", ms: 1200, c: "The inside is stable at about −90 mV. The Na⁺ and Ca²⁺ channels are closed; only some K⁺ channels are open. Unlike a pacemaker cell, this cell waits for a pulse." },
      { t: "phase 0, rapid depolarization", ms: 1700, c: "A pulse arrives. Fast Na⁺ channels open and Na⁺ rushes IN. The voltage shoots up to about +20 mV." },
      { t: "phase 1, small drop", ms: 1500, c: "The Na⁺ channels close. Some K⁺ channels open for a moment, K⁺ flows OUT and the voltage falls to about 0 mV." },
      { t: "phase 2, plateau", ms: 2600, c: "Ca²⁺ flows IN and K⁺ flows OUT at the same time. They balance, so the voltage stays almost flat. This long plateau is special to heart muscle." },
      { t: "phase 3, repolarization", ms: 2000, c: "The Ca²⁺ channels close, but K⁺ still flows OUT. The voltage returns to −90 mV." },
      { t: "phase 4, rest again", ms: 1000, c: "The cell is at −90 mV and waits for the next pulse." },
    ],
    draw(P, k, p) {
      const t = lerp(VW[k][0], VW[k][1], p), V = veV(t), sm = P.small, { c } = P;
      membrane(P, 92, 30, [
        { x: 0.2, col: "c-na", name: sm ? "Na⁺" : "fast Na⁺ channel", ion: "Na", dir: 1, open: k === 1, n: 5 },
        { x: 0.5, col: "c-ca", name: sm ? "Ca²⁺" : "Ca²⁺ channel (L-type)", ion: "Ca", dir: 1, open: k === 3, n: 3 },
        { x: 0.8, col: "c-k", name: sm ? "K⁺" : "K⁺ channels", ion: "K", dir: -1, open: k !== 1, n: k === 0 || k === 5 ? 1 : 3 },
      ], p, V);
      const g = graph(P, 262, 168, veV, 440, t, VW[k], { lo: -100, hi: 32, yt: [20, 0, -50, -90], xl: "time (the pulse lasts about 0.3 s)" });
      [[30, "4", -90, -8], [55, "0", -35, -8], [88, "1", 5, -11], [180, "2", -4, -11], [322, "3", -50, -11], [400, "4", -90, -8]].forEach(([q, n, v, dy], i) => P.text(n, g.X(q) + (i === 1 ? -8 : i === 4 ? 12 : 0), g.Y(v) + dy, { bold: i === k, size: i === k ? 20 : 15, align: "center", color: i === k ? c("ink") : c("ink-2") }));
    },
  });

  /* ---------- 5. the two side by side ---------- */
  Bio.figure("e-two", {
    height: 270, label: "Sinus node cell and ventricular muscle cell on one voltage axis",
    draw(P) {
      const { c, W } = P, b = { x: 46, y: 50, w: W - 60, h: 176 }, Y = (v) => b.y + b.h - ((v + 100) / 130) * b.h, n = 900, dur = 2.4;
      const sa = Array.from({ length: n }, (_, i) => saV((((i / (n - 1)) * dur) + 0.2) % 0.8)), ve = Array.from({ length: n }, (_, i) => veV((((((i / (n - 1)) * dur) + 0.4) % 0.8) - 0.1) * 1000));
      P.axis(b, { frame: 1, xt: [[0, "0"], [1 / 2.4, "1 s"], [2 / 2.4, "2 s"]], yt: [[Y(20), "+20"], [Y(-40), "−40"], [Y(-90), "−90"]] });
      P.line(b.x, Y(-40), b.x + b.w, Y(-40), c("ink-2"), 1.25, [5, 4]);
      P.plot(b, ve, [-100, 30], c("c-muscle"), { w: 3 }); P.plot(b, sa, [-100, 30], c("c-nerve"), { w: 3 });
      P.line(14, 16, 34, 16, c("c-nerve"), 4); P.text("sinus node cell: never rests", 40, 21, { size: 14 }); const x = P.small ? 14 : 270, y = P.small ? 36 : 16; P.line(x, y, x + 20, y, c("c-muscle"), 4); P.text("ventricular muscle cell: rests, then a plateau", x + 26, y + 5, { size: 14 });
    },
  });

  /* ---------- 5. refractory period ---------- */
  const refr = Bio.figure("e-ref", {
    height: 380,
    draw(P, s) {
      const { c, W } = P, b = { x: 46, y: 34, w: W - 60, h: 170 }, T = 480, X = (t) => b.x + (t / T) * b.w, Y = (v) => b.y + b.h - ((v + 100) / 130) * b.h;
      const Z = [[60, 250, "ARP", "panel-2"], [60, 272, "ERP", "panel-2"], [272, 355, "RRP", "panel"], [355, 405, P.small ? "supra" : "supranormal", "panel-2"]];
      P.rect(X(60), b.y, X(272) - X(60), b.h + 130, c("panel-2")); P.rect(X(272), b.y, X(355) - X(272), b.h + 130, c("panel")); 
      P.axis(b, { frame: 1, yt: [[Y(20), "+20"], [Y(0), "0"], [Y(-90), "−90"]], yl: "Ventricular muscle cell (mV)" });
      const pts = []; for (let i = 0; i <= 400; i++) { const t = (i / 400) * T; pts.push([X(t), Y(veV(t))]); } P.path(pts, c("ink"), 3);
      P.line(X(s.t), b.y + 2, X(s.t), 350, c("c-ach"), 2.5); P.path([[X(s.t), b.y + 15], [X(s.t) - 7, b.y + 2], [X(s.t) + 7, b.y + 2]], null, 0, true, c("c-ach"));
      Z.forEach(([a, z, n], i) => { const y = b.y + b.h + [20, 44, 20, 44][i]; P.line(X(a) + 2, y, X(z) - 2, y, c("ink"), 3); for (const q of [X(a) + 2, X(z) - 2]) P.line(q, y - 5, q, y + 5, c("ink"), 2); P.text(n, (X(a) + X(z)) / 2, y - 6, { align: "center", size: 14, bold: true }); });
      const e = { x: b.x, w: b.w, y: 278, h: 66 }, ys = []; for (let i = 0; i <= 480; i++) ys.push(D.ecgBeat(i / 1000 - 0.095)); P.plot(e, ys, [-0.25, 0.95], c("c-signal"), { w: 2.2 }); P.text("ECG", 12, 318, { size: 14, bold: true, color: c("c-signal") });
      P.text("time: 0 to 0.48 s", W - 14, 372, { align: "right", size: 14, color: c("ink-2") });
      const z = s.t < 60 ? ["Rest", "The cell is at rest. A normal stimulus starts an action potential."] : s.t < 250 ? ["Absolute refractory period (ARP)", "Nothing can start a new action potential now, no matter how strong the stimulus is."] : s.t < 272 ? ["End of the effective refractory period (ERP)", "Still no new pulse that can spread to the neighbor cells."] : s.t < 355 ? ["Relative refractory period (RRP)", "Only a stimulus stronger than normal can start a new action potential. This is during the T wave."] : s.t < 405 ? ["Supranormal period", "For a short moment, even a weaker stimulus than normal is enough."] : ["Rest", "The cell is ready again. A normal stimulus works."];
      Bio.caption(this.f, `<strong>${z[0]}</strong>${z[1]}`);
    },
  });
  if (refr) Bio.slider(refr, { key: "t", label: "Second stimulus arrives at", min: 0, max: 475, step: 5, value: 160, fmt: (v) => v + " ms" });

  /* ---------- 6. a wave passes two electrodes ---------- */
  /* outside charge: negative where the strip is depolarized; a, b = fronts (0..1) */
  const near = (x, a, b, back) => { const w = 0.07, g = (u) => 1 / (1 + Math.exp(-u / w)); return back ? g(a - x) * g(b - x) : g(a - x) * (1 - g(b - x)); };
  const EL = [0.2, 0.8];
  const wv = (a, b, back) => near(EL[0], a, b, back) - near(EL[1], a, b, back);
  const FR = [[(p) => lerp(-0.4, 0.5, p), () => -0.6], [(p) => lerp(0.5, 1.5, p), () => -0.6], [() => 1.5, (p) => lerp(-0.6, 0.5, p)], [() => 1.5, (p) => lerp(0.5, 1.5, p)], [() => 1.5, (p) => lerp(1.6, -0.6, p)]];
  Bio.stepper("e-wave", {
    height: 370,
    steps: [
      { t: "depolarization on its way", ms: 2000, c: "Depolarized muscle is negative on the outside. The + electrode still lies on positive muscle, so the voltage is positive: the curve goes up." },
      { t: "all depolarized", ms: 1800, c: "The outside is negative everywhere. There is no difference between the electrodes, so the curve is back at zero." },
      { t: "repolarization, same direction", ms: 2000, c: "The left side recovers first and is positive again. Now the + electrode is on the negative part, so the curve goes down." },
      { t: "all repolarized", ms: 1800, c: "Everything is positive outside again. No difference, no voltage. One strip gives one wave up and one wave down." },
      { t: "in the real ventricles: the way back", ms: 2600, c: "In the ventricles, the cells that depolarized last recover first, so repolarization runs backwards. The wave points up again. This is why the T wave is normally positive." },
    ],
    draw(P, k, p) {
      const { c, W } = P, a = FR[k][0](p), b = FR[k][1](p), back = k === 4, x0 = 20, w = W - 40, y = 104, h = 52, n = P.small ? 13 : 22;
      const X = (u) => x0 + u * w, dep = (u) => (back ? u < a && u < b : u < a && u > b);
      P.rect(x0, y, w, h, c("panel"), c("ink"), 14, 2);
      for (let i = 0; i < 120; i++) { const u = (i + 0.5) / 120; if (dep(u)) P.rect(X(i / 120) + (i === 0 ? 3 : 0), y + 3, w / 120 + 0.6 - (i === 119 ? 3 : 0), h - 6, c("c-depol")); }
      for (let i = 0; i < n; i++) { const u = (i + 0.5) / n, d = dep(u); P.text(d ? "−" : "+", X(u), y - 7, { align: "center", bold: true, size: 17, color: d ? c("c-depol") : c("ink-2") }); }
      const front = k < 2 ? a : b, moving = front > 0.03 && front < 0.97 && p < 1 || (k === 0 || k === 2); if (moving) { const d = back ? -1 : 1; P.arrow(X(front) - d * 24, y + h / 2, X(front) + d * 24, y + h / 2, c("ink"), 4, 12); }
      EL.forEach((e, i) => { P.rect(X(e) - 17, y - 42, 34, 16, c("c-signal"), null, 3); P.path([[X(e), y - 42], [X(e), 30], [X(e) + (i ? -1 : 1) * (w * 0.3 - 26), 30]], c("c-signal"), 2.2); P.text(i ? "+" : "−", X(e) + (i ? 26 : -26), y - 29, { align: "center", bold: true, size: 20 }); });
      const V = wv(a, b, back); P.rect(W / 2 - 34, 12, 68, 36, c("bg"), c("ink"), 8, 2); P.text(V > 0.06 ? "+" : V < -0.06 ? "−" : "0", W / 2, 31, { align: "center", base: "middle", bold: true, size: 22, halo: false });
      P.text(k < 2 ? "colored: depolarized, negative outside" : k === 3 || (back && p === 1) ? "no color: all at rest again" : "colored: still depolarized", W / 2, y + h + 20, { align: "center", size: 14, color: c("ink-2") });
      /* the recording: steps 1 to 4 on the left, step 5 shown in place of the second wave */
      const bx = { x: 20, y: 212, w: w, h: 110 }, Y = (v) => bx.y + bx.h / 2 - v * 46, cols = 4, seq = back ? [0, 1, 4] : [0, 1, 2, 3], width = (i) => (back && i === 2 ? 2 : 1);
      P.line(bx.x, Y(0), bx.x + bx.w, Y(0), c("line"), 1.5); P.text("Recorded voltage", 20, 206, { bold: true });
      let acc = 0; const pts = []; for (let i = 0; i < seq.length; i++) { const m = seq[i]; if (m > k) break; const z = m === k ? p : 1; for (let q = 0; q <= 1.0001; q += 0.02) { if (q > z + 1e-6) break; pts.push([bx.x + ((acc + q * width(i)) / cols) * bx.w, Y(wv(FR[m][0](q), FR[m][1](q), m === 4))]); } acc += width(i); }
      P.path(pts, c("c-signal"), 3); const e = pts.at(-1); if (e) P.dot(e[0], e[1], 5.5, c("c-signal"), c("bg"), 2);
      P.text("depolarization", bx.x + bx.w * 0.25, 346, { align: "center", size: 14, bold: k < 2 }); if (k > 1) P.text(P.small ? "repolarization" : back ? "repolarization, backwards" : "repolarization, same direction", bx.x + bx.w * 0.75, 346, { align: "center", size: 14, bold: true });
    },
  });

  /* ---------- 6. the heart and the curve together ---------- */
  const PW = [[-0.27, -0.09], [-0.09, -0.038], [-0.038, 0.045], [0.045, 0.13], [0.13, 0.32], [0.32, 0.45]];
  Bio.stepper("e-pqrst", {
    height: (W) => (W < 620 ? 500 : 330),
    steps: [
      { t: "P wave", ms: 1900, c: "The SA node starts the pulse and the atria depolarize." },
      { t: "flat line after P", ms: 1700, c: "The atria are fully depolarized, and the pulse is delayed at the AV node. Nothing changes on a large scale, so the line is flat." },
      { t: "QRS complex", ms: 2300, c: "The ventricles depolarize, down the septum to the apex and then up the walls. At the same time the atria repolarize, but the big QRS hides it." },
      { t: "ST segment", ms: 1600, c: "The ventricles are fully depolarized. No difference between their parts, so the line is flat again." },
      { t: "T wave", ms: 2300, c: "The ventricles repolarize, beginning at the apex." },
      { t: "back to rest", ms: 1200, c: "The ventricles are fully repolarized. The line stays flat until the next P wave." },
    ],
    draw(P, k, p) {
      const { c, W } = P, small = W < 620, t = lerp(PW[k][0], PW[k][1], p), s = small ? 1.9 : 2.35, x = small ? (W - 100 * s) / 2 : 14, y = small ? -16 : 0;
      const at = Bio.heart(P, x, y, s, { noVessels: true, noValves: true, atria: k === 0 ? part(p, 0.35, 1) : 1, reA: k < 2 ? 0 : k === 2 ? part(p, 0.2, 1) : 1, sept: k === 2 ? part(p, 0, 0.4) : k > 2 ? 1 : 0, vent: k === 2 ? part(p, 0.35, 1) : k > 2 ? 1 : 0, reV: k === 4 ? part(p, 0, 1) : 0 });
      if (k === 5) Bio.heart(P, x, y, s, { noVessels: true, noValves: true });
      P.dot(...at(19, 27), 6, c("c-nerve"), c("bg"), 2); P.dot(...at(39, 50), 6, k === 1 ? c("c-nerve") : c("ink-2"), c("bg"), 2);
      if (k === 0) P.tag("SA node", at(19, 27)[0] + (small ? -24 : 22), at(0, small ? 15 : 13)[1], ...at(19, 27), { size: 14 }); if (k === 1) P.tag("AV node: delay", at(50, 0)[0], at(0, small ? 16 : 13)[1], ...at(39, 50), { size: 14, bold: true });
      const ky = y + 112 * s + 14; [["c-depol", "depolarized"], ["c-repol", "repolarizing"]].forEach(([col, n], i) => { const kx = small ? W / 2 - 126 + i * 132 : 14 + i * 128; P.rect(kx, ky, 13, 13, c(col), null, 3); P.text(n, kx + 18, ky + 11.5, { size: 14 }); });
      const b = small ? { x: 16, y: 268, w: W - 32, h: 190 } : { x: 300, y: 40, w: W - 316, h: 210 }, X = (q) => b.x + ((q + 0.27) / 0.72) * b.w, Y = (v) => b.y + b.h - ((v + 0.25) / 1.25) * b.h;
      P.rect(X(PW[k][0]), b.y, X(PW[k][1]) - X(PW[k][0]), b.h, c("panel-2"), null, 4);
      const seg = (z) => { const r = []; for (let i = 0; i <= 500; i++) { const q = lerp(-0.27, z, i / 500); r.push([X(q), Y(D.ecgBeat(q))]); } return r; };
      P.path(seg(0.45), c("line"), 2); P.path(seg(t), c("c-signal"), 3.6); P.dot(X(t), Y(D.ecgBeat(t)), 6.5, c("c-signal"), c("bg"), 2);
      [["P", -0.145, 0.2, 0], ["Q", -0.04, -0.17, 2], ["R", 0, 0.91, 2], ["S", 0.042, -0.23, 2], ["T", 0.225, 0.3, 4]].forEach(([n, q, v, w]) => P.text(n, X(q), Y(v), { align: "center", bold: true, size: w === k ? 21 : 16, color: w === k ? c("ink") : c("ink-2") }));
      P.text("simulated ECG, 0.72 s", b.x + b.w, b.y + b.h + 22, { align: "right", size: 14, color: c("ink-2") });
    },
  });

  /* ---------- ECG paper: 1 mm = 0.04 s and 0.1 mV ---------- */
  Bio.paper = function (P, x, y, w, h, mm) {
    const { c } = P; P.rect(x, y, w, h, c("bg"));
    P.clip(x, y, w, h, () => { for (let pass = 0; pass < 2; pass++) { for (let i = 0; i * mm <= w + 0.5; i++) if ((i % 5 === 0) === !!pass) P.line(x + i * mm, y, x + i * mm, y + h, pass ? c("line") : c("panel-2"), pass ? 1.3 : 1); for (let i = 0; i * mm <= h + 0.5; i++) if ((i % 5 === 0) === !!pass) P.line(x, y + i * mm, x + w, y + i * mm, pass ? c("line") : c("panel-2"), pass ? 1.3 : 1); } });
    P.rect(x, y, w, h, null, c("line"), 0, 1.5);
  };
  /* ---------- 7. waves, segments and intervals ---------- */
  const PARTS = {
    P: ["P wave", -0.195, -0.095, "Atria depolarize. Height 0.1 to 0.3 mV."],
    PR: ["PR interval", -0.195, -0.035, "From the start of P to the start of QRS: the time from atria to ventricles, with the delay at the AV node. Normal 0.16 s. That is 4 small squares."],
    PS: ["PR segment", -0.095, -0.035, "Only the flat part between P and QRS. The pulse waits at the AV node."],
    QRS: ["QRS complex", -0.035, 0.045, "Ventricles depolarize. From the bottom of S to the top of R: 1 mV, that is 10 mm. In the printed ECG on slide 75 it lasts 80 ms."],
    ST: ["ST segment", 0.045, 0.135, "The flat part between QRS and T. All of the ventricle is depolarized."],
    T: ["T wave", 0.135, 0.315, "Ventricles repolarize. Height 0.2 to 0.3 mV."],
    QT: ["QT interval", -0.035, 0.315, "From the start of QRS to the end of T: the whole electrical activity of the ventricles. Normal 0.35 s. That is almost 9 small squares."],
  };
  const read = Bio.figure("e-read", {
    height: (W) => Math.min(17, (W - 28) / 20) * 14 + 84,
    draw(P, s) {
      const { c, W } = P, mm = Math.min(17, (W - 28) / 20), nx = Math.floor((W - 28) / mm), w = nx * mm, x = (W - w) / 2, y = 14, h = 14 * mm, t0 = -0.04 * Math.round(nx * 0.44), X = (t) => x + ((t - t0) / 0.04) * mm, Y = (v) => y + (10.5 - v * 10) * mm;
      const [n, a, b] = PARTS[s.k]; Bio.paper(P, x, y, w, h, mm);
      P.alpha(0.22, () => P.rect(X(a), y, X(b) - X(a), h, c("c-signal")));
      const f = (z, q) => { const r = []; for (let i = 0; i <= 500; i++) { const t = lerp(z, q, i / 500); r.push([X(t), Y(D.ecgBeat(t))]); } return r; }, end = t0 + nx * 0.04;
      P.path(f(t0, end), c("ink"), 2.6); P.path(f(a, b), c("c-signal"), 5);
      [["P", -0.145, 0.22], ["Q", -0.048, -0.17], ["R", 0.022, 0.86], ["S", 0.048, -0.25], ["T", 0.225, 0.32]].forEach(([l, t, v]) => P.text(l, X(t), Y(v), { align: "center", bold: true, size: 18 }));
      const yy = y + h + 18; P.line(X(a), yy, X(b), yy, c("ink"), 3); for (const q of [a, b]) P.line(X(q), yy - 7, X(q), yy + 7, c("ink"), 3);
      const lab = `${n}: about ${(b - a).toFixed(2)} s here`, lw = P.width(lab, 16, true) / 2 + 14; P.text(lab, clamp((X(a) + X(b)) / 2, lw, W - lw), yy + 25, { align: "center", bold: true, size: 16 });
      P.text("1 small square = 0.04 s and 0.1 mV", W - 14, yy + 46, { align: "right", size: 14, color: c("ink-2") });
      Bio.caption(this.f, `<strong>${n}</strong>${PARTS[s.k][3]}`);
    },
  });
  if (read) Bio.choice(read, { key: "k", label: "Part of the ECG", value: "PR", options: Object.entries(PARTS).map(([k, v]) => [k, v[0]]) });

  /* ---------- 7. heart rate ---------- */
  const rr = Bio.figure("e-rr", {
    height: 210,
    draw(P, s) {
      const { c, W } = P, RR = 60 / s.hr, mm = P.small ? 5.2 : 8, nx = Math.floor((W - 28) / mm), w = nx * mm, x = (W - w) / 2, y = 44, h = 15 * mm < 120 ? 24 * mm : 15 * mm, dur = nx * 0.04, X = (t) => x + (t / 0.04) * mm, base = y + h * 0.78;
      const first = 0.32, beats = []; for (let t = first - 4 * RR; t < dur + 0.5; t += RR) beats.push(t);
      Bio.paper(P, x, y, w, h, mm); const e = D.ecg(500, dur, beats, { rr: RR });
      P.clip(x, y, w, h, () => P.path(e.map((v, i) => [X(i / 500), base - v * 10 * mm]), c("c-signal"), 2.4));
      const a = X(first), b = X(first + RR); P.line(a, 30, b, 30, c("ink"), 3); for (const q of [a, b]) P.line(q, 23, q, y + 12, c("ink"), 2); const lab = `RR = ${RR.toFixed(2)} s`; P.text(lab, clamp((a + b) / 2, 14 + P.width(lab, 16, true) / 2, W - 14 - P.width(lab, 16, true) / 2), 18, { align: "center", bold: true, size: 16 });
      Bio.caption(this.f, `<strong>60 / ${RR.toFixed(2)} s = ${s.hr} beats per minute</strong>${(RR / 0.2).toFixed(1)} large squares between two R peaks. ${s.hr > 100 ? "Short distance, fast heart." : s.hr < 60 ? "Long distance, slow heart." : ""}`);
    },
  });
  if (rr) Bio.slider(rr, { key: "hr", label: "Heart rate", min: 40, max: 180, step: 5, value: 75, fmt: (v) => v + " beats per minute" });

  /* ---------- 7. bandwidth and sampling ---------- */
  const FS = 1000, long = D.ecg(FS, 34, Array.from({ length: 42 }, (_, i) => 0.4 + i * 0.8 + 0.03 * Math.sin(i * 1.7))), S = D.psd(long, FS, 4096), ref = Math.max(...S.p);

  const smp = Bio.figure("e-samp", {
    height: 420,
    draw(P, s) {
      const { c, W } = P, b = { x: 46, y: 34, w: W - 60, h: 110 }, fm = 120, nq = s.fs / 2;
      P.axis(b, { frame: 1, xt: [[0, "0"], [50 / fm, "50"], [100 / fm, "100"]], yt: [[b.y, "0"], [b.y + b.h, "−80"]], yl: "Power of the ECG (dB)", xl: "frequency (Hz)" });
      const pts = []; S.f.forEach((f, i) => { if (f <= fm) pts.push([b.x + (f / fm) * b.w, b.y + clamp(-10 * Math.log10(S.p[i] / ref + 1e-12) / 80) * b.h]); });
      P.path([[b.x, b.y + b.h], ...pts, [b.x + b.w, b.y + b.h]], null, 0, true, c("panel-2")); P.path(pts, c("c-signal"), 2);
      if (nq < fm) { const x = b.x + (nq / fm) * b.w; P.rect(x, b.y, b.x + b.w - x, b.h, null); P.alpha(0.16, () => P.rect(x, b.y, b.x + b.w - x, b.h, c("bad"))); P.line(x, b.y, x, b.y + b.h, c("bad"), 2.5); P.text(`lost: above ${Math.round(nq)} Hz`, clamp(x + 6, b.x, b.x + b.w - 130), b.y + 16, { size: 14, bold: true }); }
      const g = { x: 14, y: 216, w: W - 28, h: 168 }, t0 = -0.26, T = 0.66, X = (t) => g.x + ((t - t0) / T) * g.w, Y = (v) => g.y + g.h - ((v + 0.25) / 1.2) * g.h, full = [], sm = []; let top = -1;
      for (let i = 0; i <= 600; i++) { const t = t0 + (i / 600) * T; full.push([X(t), Y(D.ecgBeat(t))]); }
      const off = 0.42 / s.fs; for (let t = off + Math.ceil((t0 - off) * s.fs) / s.fs; t <= t0 + T; t += 1 / s.fs) { const v = D.ecgBeat(t); top = Math.max(top, v); sm.push([X(t), Y(v)]); }
      P.text("One heartbeat, rebuilt from the samples", 14, 206, { bold: true }); P.line(g.x, Y(0), g.x + g.w, Y(0), c("line"), 1); P.path(full, c("c-noise"), 2); P.path(sm, c("c-signal"), 3); if (s.fs <= 300) sm.forEach(([x, y]) => P.dot(x, y, s.fs > 120 ? 2.6 : 5, c("ink"), c("bg"), 1));
      P.text("gray: real signal   color: from the samples", W - 14, 408, { align: "right", size: 14, color: c("ink-2") });
      Bio.caption(this.f, `<strong>${s.fs} samples per second: R peak ${Math.round((100 * top) / D.ecgBeat(0))}% of its real height</strong>${s.fs < 200 ? "Below 200 Hz. The narrow QRS is damaged first, because it contains the highest frequencies." : s.fs === 200 ? "Exactly 2 × 100 Hz: the minimum for the 0.05 to 100 Hz band." : "Above the minimum of 200 Hz. The samples follow the curve closely."}`);
    },
  });
  if (smp) Bio.slider(smp, { key: "fs", label: "Sampling rate", min: 25, max: 500, step: 25, value: 50, fmt: (v) => v + " Hz" });
})();
