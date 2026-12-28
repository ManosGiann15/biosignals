/* EEG figures for sections 1 to 5: bioelectricity, membrane, brain, neurons, origin of the EEG. */
(function () {
  "use strict";
  const { lerp, clamp, part } = Bio, D = DSP;
  const mv = (v, n = 0) => (v < -0.5 * 10 ** -n ? "−" : v > 0.5 * 10 ** -n ? "+" : "") + Math.abs(v).toFixed(n) + " mV";

  /* smooth curve through points */
  const smooth = (Bio.smooth = function (q, closed) {
    const n = q.length, out = [], at = (i) => (closed ? q[(i + n) % n] : q[clamp(i, 0, n - 1)]);
    for (let i = 0; i < (closed ? n : n - 1); i++) {
      const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
      for (let k = 0; k < 8; k++) { const t = k / 8, u = [0, 1].map((j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t)); out.push(u); }
    }
    if (!closed) out.push(q[n - 1]);
    return out;
  });
  const ion = (P, x, y, s, col, r = 11) => { P.dot(x, y, r, col); P.text(s, x, y + 0.5, { align: "center", base: "middle", size: r > 10 ? 13 : 11, bold: true, color: P.c("bg"), halo: false }); };
  /* pyramidal neuron: body at (x, y), dendrite going up by len */
  const pyramid = (P, x, y, len, s, col, w = 2) => {
    P.line(x, y, x, y - len, col, w * 1.4);
    for (const [a, b, c] of [[0, -13, -12], [0, 13, -12], [0.12, -9, -8], [0.12, 9, -8]]) P.line(x, y - len * (1 - a), x + b * s, y - len * (1 - a) + c * s, col, w);
    for (const k of [-1, 1]) { P.line(x, y, x + k * 15 * s, y + 10 * s, col, w); P.line(x, y - 2, x + k * 14 * s, y - 5 * s, col, w * 0.8); }
    P.line(x, y, x, y + 24 * s, col, w * 0.8);
    P.path([[x, y - 13 * s], [x - 9 * s, y + 6 * s], [x + 9 * s, y + 6 * s]], null, 0, true, col);
  };

  /* ---------- 1. the whole chain ---------- */
  Bio.stepper("g-chain", {
    height: (W) => (W < 560 ? 500 : 340),
    steps: [
      { t: "neurons talk to each other", c: "Neurons pass messages at their contact points, the synapses. Each message changes the voltage of the receiving neuron a little." },
      { t: "many neurons do it together", c: "One neuron is far too weak to notice. When a thousand or more do the same thing at the same time, their electric fields add up." },
      { t: "the field spreads through the head", c: "It passes the meninges (the skins around the brain), the skull, the skin and the hair. On the way it gets much weaker. Many fields never reach the surface." },
      { t: "an electrode feels it", c: "An electrode is a small metal contact on the scalp, the skin of the head. It picks up a voltage of some millionths of a volt." },
      { t: "the amplifier makes it bigger", c: "The box between the head and the computer is called the headbox. It makes the signal about 100,000 times bigger." },
      { t: "the computer shows it", c: "The screen draws the voltage against time, one line for each channel. This is the electroencephalogram." },
    ],
    draw(P, k, p) {
      const { c, W } = P, small = W < 560, on = (i) => (k > i ? 1 : k === i ? p : 0);
      const b = { x: 14, y: 44, w: small ? W - 28 : W * 0.55, h: 270 };
      const lay = [["hair", 22], ["skin", 26], ["skull", 40], ["meninges", 24], ["cortex", 158]];
      let y = b.y; const Y = {};
      lay.forEach(([n, h], i) => { Y[n] = y; P.rect(b.x, y, b.w, h, i === 0 ? null : i % 2 ? c("panel") : c("panel-2")); P.line(b.x, y, b.x + b.w, y, c("line"), 1); P.text(n === "cortex" ? "cortex: the outer layer of the brain" : n, b.x + 8, n === "cortex" ? y + h - 8 : y + h / 2 + 1, { size: 14, base: n === "cortex" ? "alphabetic" : "middle", color: c("ink-2"), halo: false }); y += h; });
      const ex = b.x + b.w * 0.5;
      for (let i = 0; i < 22; i++) { const hx = b.x + 70 + i * ((b.w - 80) / 22); if (Math.abs(hx - ex) > 34) P.line(hx, Y.skin + 6, hx + 5, Y.hair + 3, c("line"), 1.5); }
      /* neurons */
      const N = 7, bx = (i) => b.x + b.w * (0.14 + i * 0.12), by = Y.cortex + 112;
      const pulse = k < 2 ? 0.5 + 0.5 * Math.sin(p * 12) : 1;
      for (let i = 0; i < N; i++) { const lit = i === 3 ? on(0) : on(1); if (lit) P.alpha(0.25 * lit * pulse + 0.1, () => P.ell(bx(i), by - 40, 17, 62, c("c-exc"))); pyramid(P, bx(i), by, 78, 0.8, c("c-nerve"), 1.6); if (lit) P.alpha(lit, () => { P.dot(bx(i) - 10, by - 92, 4, c("c-exc")); P.dot(bx(i) + 11, by - 91, 4, c("c-exc")); }); }
      /* field */
      for (let i = 0; i < 4; i++) { const r = on(2) * 1.25 - i * 0.12; if (r > 0) P.alpha(0.85 - i * 0.17, () => P.clip(b.x, Y.skin - 14, b.w, Y.cortex + 60 - Y.skin, () => { P.ctx.save(); P.ctx.setLineDash([6, 6]); P.ell(ex, Y.cortex + 34, 45 + i * 34, (30 + i * 36) * Math.min(1, r), null, c("c-signal"), 2.2 - i * 0.35); P.ctx.restore(); })); }
      /* electrode */
      const e = on(3); if (e) { P.alpha(e, () => { P.rect(ex - 24, Y.skin - 13, 48, 13, c("ink"), null, 4); P.text("electrode", ex, Y.hair - 14, { align: "center", bold: true }); }); }
      /* amplifier and screen */
      const A = small ? { x: 14, y: 372, w: W * 0.36, h: 92 } : { x: b.x + b.w + 34, y: 44, w: W - b.x - b.w - 48, h: 96 };
      const S = small ? { x: W * 0.36 + 44, y: 344, w: W - W * 0.36 - 58, h: 120 } : { x: A.x, y: 190, w: A.w, h: 124 };
      P.alpha(k < 4 ? 0.22 : k === 4 ? Math.max(0.22, part(p, 0, 0.4)) : 1, () => {
        const q = small ? [[ex + 24, Y.skin - 7], [b.x + b.w - 5, Y.skin - 7], [b.x + b.w - 5, 328], [A.x + A.w / 2, 328], [A.x + A.w / 2, A.y]] : [[ex + 24, Y.skin - 7], [A.x - 16, Y.skin - 7], [A.x - 16, A.y + 48], [A.x, A.y + 48]];
        P.path(q, c("ink"), 2.5); P.rect(A.x, A.y, A.w, A.h, c("panel"), c("ink"), 10, 2);
        P.text("amplifier", A.x + A.w / 2, A.y + 30, { align: "center", bold: true, halo: false }); P.text("× 100,000", A.x + A.w / 2, A.y + 62, { align: "center", bold: true, size: small ? 18 : 22, color: c("c-signal"), halo: false });
      });
      P.alpha(k < 5 ? 0.22 : Math.max(0.22, part(p, 0, 0.3)), () => {
        if (small) P.arrow(A.x + A.w + 4, A.y + 46, S.x - 4, A.y + 46, c("ink")); else P.arrow(A.x + A.w / 2, A.y + A.h + 5, A.x + A.w / 2, S.y - 5, c("ink"));
        P.rect(S.x, S.y, S.w, S.h, c("bg"), c("ink"), 8, 2.5);
        if (k === 5) for (let i = 0; i < 3; i++) P.plot({ x: S.x + 10, y: S.y + 8 + i * (S.h - 16) / 3, w: S.w - 20, h: (S.h - 16) / 3 }, CH[i], [-32, 32], c("c-signal"), { w: 1.7, upto: p }); else P.text("computer", S.x + S.w / 2, S.y + S.h / 2, { align: "center", base: "middle", bold: true, halo: false });
      });
    },
  });
  const CH = [1, 2, 3].map((s) => D.eeg(128, 2.4, s));

  /* ---------- 1. Galvani and Volta ---------- */
  const frog = Bio.figure("g-frog", {
    height: 292,
    draw(P, s) {
      const { c, W } = P, cx = W / 2, d = Math.min(150, W * 0.33), yT = 54, yB = 196, run = s.m === "two";
      const c2 = s.m === "two" ? c("c-nerve") : c("c-noise");
      P.path([[cx - d, yB], [cx - d, yT], [cx + d, yT], [cx + d, yB]], c("ink"), 3);
      P.rect(cx - d - 13, 92, 26, yB - 72, c("c-noise"), null, 4); P.rect(cx + d - 13, 92, 26, yB - 72, c2, null, 4);
      P.text("metal A", cx - d + (P.small ? 0 : -24), P.small ? 250 : 130, { align: P.small ? "center" : "right" }); P.text(run ? "metal B" : "metal A", cx + d + (P.small ? 0 : 24), P.small ? 250 : 130, { align: P.small ? "center" : "left" });
      if (s.o === "leg") {
        P.path(smooth([[cx - d + 4, 178], [cx - d * 0.55, 158], [cx - 6, 178], [cx + d * 0.42, 164], [cx + d * 0.74, 178], [cx + d - 6, 170], [cx + d - 4, 192], [cx + d * 0.7, 194], [cx + d * 0.4, 184], [cx, 204], [cx - d * 0.55, 214], [cx - d + 2, 200]], true), c("ink"), 2.5, true, c("panel"));
        P.text("frog leg", cx, 238, { align: "center", bold: true });
      } else { P.rect(cx - d + 12, 170, 2 * d - 24, 30, c("panel"), c("ink"), 3, 2.5); for (let i = 0; i < 9; i++) P.dot(cx - d + 30 + i * (2 * d - 60) / 8, 180 + (i % 2) * 10, 2.5, c("ink-2")); P.text("paper with salt water", cx, 226, { align: "center", bold: true }); }
      /* meter */
      P.dot(cx, yT + 6, 40, c("bg"), c("ink"), 2.5); const a = -Math.PI / 2 + (run ? 0.75 : 0); P.line(cx, yT + 22, cx + 34 * Math.cos(a), yT + 22 + 34 * Math.sin(a), c("ink"), 3); P.dot(cx, yT + 22, 4, c("ink"));
      if (run) for (const x of [-d + 46, d - 62]) P.arrow(cx + x * (P.small ? 1.02 : 1) - (P.small ? 6 : 0), yT, cx + x + 16, yT, c("ink"), 4, 13);
      P.text(run ? "current flows" : "no current", cx, 280, { align: "center", bold: true, size: 17 });
      Bio.caption(this.f, run ? (s.o === "leg" ? "<strong>Galvani's view: the electricity is in the animal</strong>The leg twitches and the meter moves. Galvani called this animal electricity: an electric liquid that the nerves carry to the muscles." : "<strong>Volta's answer: it also works without the frog</strong>Paper with salt water does the same job as the leg. So the leg only conducts and detects. The two different metals make the current.")
        : "<strong>The same metal on both sides: nothing happens</strong>Volta's point. This current needs two <b>different</b> metals.");
    },
  });
  if (frog) {
    Bio.choice(frog, { key: "o", label: "Between the metals", value: "leg", options: [["leg", "Frog leg"], ["paper", "Salty paper"]] });
    Bio.choice(frog, { key: "m", label: "Metals", value: "two", options: [["two", "Two different metals"], ["one", "The same metal twice"]] });
  }

  /* ---------- 2. membrane ---------- */
  const lipids = (P, x0, x1, y, holes, a = 1) => {
    const { c } = P;
    P.alpha(a, () => { for (let x = x0 + 8; x < x1; x += 15) { if (holes.some(([h, w]) => Math.abs(x - h) < w)) continue; for (const k of [-1, 1]) { for (const d of [-3, 3]) P.line(x + d, y + k * 22, x + d * 1.2, y + k * 4, c("c-noise"), 1.6); P.dot(x, y + k * 27, 6.5, c("c-muscle")); } } });
  };
  Bio.stepper("g-mem", {
    height: 330,
    steps: [
      { t: "a wall of two layers", c: "The wall is made of phospholipids. Each has a head that likes water and two tails that avoid water. So the tails hide in the middle and the heads face the water on both sides." },
      { t: "ions cannot pass", c: "Ions and amino acids cannot get through the fatty middle. Sodium (Na⁺) is mostly outside, potassium (K⁺) mostly inside." },
      { t: "channels are doors", c: "A channel is a protein with a hole for one kind of ion. At rest the K⁺ doors are open and the Na⁺ doors almost closed. So K⁺ leaks out and takes its positive charge with it." },
      { t: "pumps keep the difference", c: "The Na⁺/K⁺ pump is another protein. It carries Na⁺ back out and K⁺ back in. This costs the cell energy." },
      { t: "the resting potential", c: "The result: the inside is negative compared with the outside, about −70 mV in nerve and muscle cells. The cell is ready to react." },
    ],
    draw(P, k, p) {
      const { c, W } = P, y = 165, x0 = 14, x1 = W - 14, grid = (x) => x0 + 8 + 15 * Math.round((x - x0 - 8) / 15), kx = grid(W * 0.24), px = grid(W * 0.52), nx = grid(W * 0.8), on = (i) => (k > i ? 1 : k === i ? p : 0);
      P.rect(x0, 36, x1 - x0, y - 36, c("panel"), null, 8); P.rect(x0, y, x1 - x0, 129, c("panel-2"), null, 8);
      P.text("outside the cell", x0, 24, { bold: true }); P.text("inside the cell", x0, 318, { bold: true });
      const holes = []; if (k >= 2) holes.push([kx, 24], [nx, 14]); if (k >= 3) holes.push([px, 30]);
      lipids(P, x0, x1, y, holes);
      if (k === 0) { const hx = W * 0.5; P.rect(hx - 60, y - 118, 120, 82, c("bg"), c("ink"), 8, 1.5); P.dot(hx - 34, y - 94, 9, c("c-muscle")); for (const d of [-4, 4]) P.line(hx - 34 + d, y - 87, hx - 34 + d * 1.3, y - 48, c("c-noise"), 2.5); P.text("head", hx - 16, y - 89, { size: 14, halo: false }); P.text("tails", hx - 16, y - 58, { size: 14, halo: false }); }
      const r = D.rng(5), spots = (n, a, b) => Array.from({ length: n }, (_, i) => [x0 + 22 + ((i + 0.2 + 0.6 * r()) / n) * (x1 - x0 - 44), lerp(a, b, r())]);
      const n = W < 480 ? 7 : 10, col = { n: c("c-na"), k: c("c-k") };
      const near = (x, l) => l.every((q) => Math.abs(q - x) > 34);
      if (k >= 1) P.alpha(on(1), () => {
        spots(n, 56, 96).forEach(([x, yy]) => k < 2 || near(x, [kx, px, nx]) ? ion(P, x, yy, "Na", col.n) : 0);
        spots(n, 232, 276).forEach(([x, yy]) => k < 2 || near(x, [kx, px, nx]) ? ion(P, x, yy, "K", col.k) : 0);
        ion(P, x0 + 20, 106, "K", col.k); ion(P, x1 - 20, 238, "Na", col.n);
      });
      if (k === 1) { const q = Math.min(1, p * 2), z = p > 0.5 ? (p - 0.5) * 2 : 0, yy = lerp(lerp(70, y - 48, Bio.ease(q)), 88, Bio.ease(z)); ion(P, W * 0.5, yy, "Na", col.n, 12); if (p > 0.45) P.text("✕", W * 0.5 + 26, y - 40, { bold: true, size: 20, color: c("bad"), align: "center" }); }
      const door = (x, open, cc, t) => { const g = open ? 9 : 2.5; for (const d of [-1, 1]) P.rect(x + (d < 0 ? -g - 11 : g), y - 34, 11, 68, cc, null, 5); if (P.small) return; P.text(t, x, y - 46, { size: 14, align: "center", bold: true }); };
      if (k >= 2) P.alpha(on(2), () => { door(kx, true, col.k, "K⁺ channel"); door(nx, false, col.n, "Na⁺ channel"); });
      if (P.small && k >= 2) { P.text("K⁺ door\nopen", kx, 62, { size: 14, align: "center", bold: true }); P.text("Na⁺ door\nclosed", nx, 62, { size: 14, align: "center", bold: true }); }
      if (k >= 2) for (let i = 0; i < 2; i++) { const q = (p * 1.6 + i * 0.5) % 1; if (k === 4 && p === 1 && i) continue; ion(P, kx, lerp(y + 62, y - 74 + (P.small ? 22 : 0), k === 2 || k > 2 ? q : 0), "K", col.k, 8); }
      if (k >= 3) P.alpha(on(3), () => {
        P.path(smooth([[px - 26, y - 34], [px - 21, y], [px - 26, y + 34], [px + 26, y + 34], [px + 21, y], [px + 26, y - 34]], true), null, 0, true, c("c-tropo"));
        P.text("pump", px, y + 1, { size: 14, align: "center", base: "middle", bold: true, color: c("bg"), halo: false });
        P.arrow(px - 34, y + 30, px - 34, y - 34, col.n, 3.5, 10); P.arrow(px + 34, y - 30, px + 34, y + 34, col.k, 3.5, 10);
        P.text("Na⁺ out", px - 34, y - 46, { size: 14, align: "center", bold: true, color: col.n }); P.text("K⁺ in", px + 34, y + 56, { size: 14, align: "center", bold: true, color: col.k });
      });
      if (k === 4) P.alpha(on(4), () => { for (let x = x0 + 14; x < x1; x += 26) if (near(x, [kx, nx]) && Math.abs(x - px) > 66 && (P.small || near(x, [kx - 20, kx + 20, nx - 20, nx + 20]))) { P.text("+", x, y - 36, { bold: true, size: 18, align: "center" }); P.text("−", x, y + 50, { bold: true, size: 20, align: "center" }); } P.text("−70 mV", x1, 319, { bold: true, size: 22, align: "right" }); });
    },
  });

  /* ---------- 2. the circuit of slide 10 ---------- */
  const circ = Bio.figure("g-circ", {
    height: (W) => (W < 560 ? 396 : 316),
    draw(P, s) {
      const { c, W } = P, small = W < 560, f = s.na / 100, V = D.membrane(f), xl = 34, xr = small ? W - 40 : W * 0.6, y0 = 52, dy = 66;
      P.line(xl, 34, xl, y0 + 3 * dy + 14, c("ink"), 2.5); P.line(xr, 34, xr, y0 + 3 * dy + 14, c("ink"), 2.5);
      P.text("outside, 0 mV", xl - 20, 22, { bold: true, size: 14 }); P.text("inside", xr + (small ? 26 : 0), 22, { bold: true, size: 14, align: small ? "right" : "center" });
      [["other −", "1000", "", c("c-noise")], ["K⁺", "47", "89 mV", c("c-k")], ["Cl⁻", "25", "85 mV", c("c-tropo")], ["Na⁺", f ? (1.1 / f).toFixed(1) : "∞", "70 mV", c("c-na")]].forEach(([n, R, E, col], i) => {
        const y = y0 + i * dy, m = xl + (xr - xl) * 0.42, open = i < 3 || f > 0, bx = xl + (xr - xl) * 0.76;
        P.line(xl, y, m - 34, y, col, 2.5); P.path([[m - 34, y], [m - 28, y - 8], [m - 17, y + 8], [m - 6, y - 8], [m + 5, y + 8], [m + 16, y - 8], [m + 27, y + 8], [m + 34, y]], col, 2.5);
        if (E) { const up = i === 3 ? 1 : -1; P.line(m + 34, y, bx - 4, y, col, 2.5); P.line(bx - 4 * up, y - 7, bx - 4 * up, y + 7, col, 4); P.line(bx + 4 * up, y - 13, bx + 4 * up, y + 13, col, 2.5); P.line(bx + 4, y, xr, y, col, 2.5); P.text(E, bx, y - 18, { size: 14, align: "center" }); P.text("+", bx + 13 * up, y + 17, { size: 14, align: "center", bold: true }); } else P.line(m + 34, y, xr, y, col, 2.5);
        P.text("R = " + R, m, y - 15, { size: 14, align: "center" }); P.text(n, xl + 7, y - 9, { bold: true, color: col });
        if (i === 3) { const sx = xl + 18; P.line(sx, y, sx + 24, y, c("bg"), 6); P.line(sx, y, sx + 22, open ? y : y - 15, c("ink"), 3); P.dot(sx, y, 3.5, c("ink")); P.dot(sx + 24, y, 3.5, c("ink")); if (!open) P.text("switch open: no current", sx - 12, y + 24, { size: 14 }); }
        for (const x of [xl, xr]) P.dot(x, y, 4, c("ink"));
      });
      /* scale */
      if (small) { const X = (v) => lerp(20, W - 20, (v + 100) / 180), y = 352; P.line(20, y, W - 20, y, c("line"), 8); P.line(X(0), y, X(V), y, c("c-signal"), 8); P.dot(X(V), y, 9, c("c-signal"), c("bg"), 2); for (const v of [-85, 0, 60]) P.text(mv(v), X(v), y + 28, { size: 14, align: "center", color: c("ink-2") }); P.text(mv(V), clamp(X(V), 44, W - 44), y - 18, { bold: true, size: 20, align: "center" }); }
      else { const Y = (v) => lerp(290, 30, (v + 100) / 180), x = W * 0.74; P.line(x, Y(-100), x, Y(80), c("line"), 9); P.line(x, Y(0), x, Y(V), c("c-signal"), 9); P.dot(x, Y(V), 10, c("c-signal"), c("bg"), 2); for (const v of [-85, 0, 60]) P.text(mv(v), x - 16, Y(v), { size: 14, align: "right", base: "middle", color: c("ink-2") }); P.text(mv(V), x + 20, Y(V), { bold: true, size: 23, base: "middle" }); P.text("voltage inside", x + 20, Y(V) + 24, { size: 14 }); }
      Bio.caption(this.f, s.na === 0 ? "<strong>Rest: −85 mV</strong>The sodium switch is open, so no Na⁺ current flows. The K⁺ and Cl⁻ batteries decide, and both pull the inside negative." : s.na === 100 ? "<strong>Depolarized: +60 mV</strong>The switch is closed. The sodium path has by far the smallest resistance, so its battery wins and pulls the inside positive." : `<strong>${mv(V)}</strong>${s.na}% of the sodium channels are open. The more sodium channels open, the more the sodium battery decides.`);
    },
  });
  if (circ) Bio.slider(circ, { key: "na", label: "Open sodium channels", min: 0, max: 100, value: 0, fmt: (v) => v + "%" });

  /* ---------- 2. action potential ---------- */
  const apc = D.curve([[0, -70], [0.95, -70], [1.35, -62], [1.6, -55], [1.95, 18], [2.15, 40], [2.4, 22], [2.95, -48], [3.25, -73], [3.6, -80], [4.4, -73], [5, -70]]);
  Bio.stepper("g-ap", {
    height: (W) => (W < 560 ? 400 : 330),
    steps: [
      { t: "rest", c: "Nothing happens yet. The inside is at −70 mV. The membrane lets K⁺ through, but almost no Na⁺." },
      { t: "a stimulus", c: "Cold, light, pressure or another cell pushes the voltage up. If it stays below the threshold of −55 mV, it falls back: a failed attempt." },
      { t: "depolarization", c: "The threshold is reached. The Na⁺ channels open, Na⁺ rushes in and the inside jumps to about +40 mV." },
      { t: "repolarization", c: "The Na⁺ channels close and the K⁺ channels open wide. K⁺ flows out and the voltage falls again." },
      { t: "hyperpolarization", c: "K⁺ flows out a little too long. For a moment the inside is even more negative than at rest." },
      { t: "back to rest", c: "The voltage returns to −70 mV. The whole action potential took about 1 ms in a nerve, plus the recovery." },
    ],
    draw(P, k, p) {
      const { c, W } = P, small = W < 560, b = { x: 58, y: 26, w: small ? W - 88 : W * 0.6 - 58, h: small ? 210 : 250 }, X = (t) => b.x + (t / 5) * b.w, Y = (v) => b.y + b.h - ((v + 90) / 140) * b.h;
      P.axis(b, { frame: true, yt: [[Y(40), "+40"], [Y(0), "0"], [Y(-55), "−55"], [Y(-70), "−70"]], xt: [0, 1, 2, 3, 4, 5].map((t) => [t / 5, t + (t === 5 ? " ms" : "")]), yl: "mV" });
      P.line(b.x, Y(-55), b.x + b.w, Y(-55), c("ink-2"), 1.3, [5, 5]); P.text("threshold", b.x + b.w, Y(-55) - 7, { size: 14, align: "right", color: c("ink-2") });
      const T = [0, 0.9, 1.6, 2.15, 3.2, 4.0, 5], end = lerp(T[k], T[k + 1], k === 0 && p === 1 ? 1 : p), n = 260, pts = []; for (let i = 0; i <= n; i++) { const t = (i / n) * 5; if (t <= end) pts.push([X(t), Y(apc(t))]); }
      if (k >= 1) { const q = []; for (let i = 0; i <= 40; i++) { const t = 0.95 + i * 0.03; q.push([X(t), Y(-70 + 11 * Math.sin((Math.PI * i) / 40))]); } P.path(q, c("c-noise"), 2); if (!small) P.text("failed", X(2.2) + 2, Y(-68), { size: 14, color: c("c-noise") }); }
      P.path(pts, c("c-signal"), 3.4); if (pts.length) P.dot(...pts.at(-1), 6, c("c-signal"), c("bg"), 2);
      if (k >= 2) P.text("up", X(1.76) - 8, Y(0), { bold: true, align: "right" }); if (k >= 3) P.text("down", X(2.75) + 6, Y(0), { bold: true });
      /* the membrane */
      const m = small ? { x: 14, y: 284, w: W - 28, h: 104 } : { x: W * 0.65, y: 26, w: W * 0.35 - 14, h: 268 }, my = m.y + m.h / 2, na = k === 2, ko = k === 3 || k === 4;
      P.rect(m.x, m.y, m.w, m.h, c("panel"), null, 8); P.rect(m.x, my - 7, m.w, 14, c("c-muscle"), null); P.text("outside", m.x + 8, m.y + 19, { size: 14, halo: false }); P.text("inside", m.x + 8, m.y + m.h - 9, { size: 14, halo: false });
      const g = (x, open, col, t) => { P.rect(x - 9, my - 9, 18, 18, c("panel")); for (const d of [-1, 1]) P.rect(x + (d < 0 ? (open ? -17 : -11) : open ? 8 : 1), my - 17, 10, 34, col, null, 4); P.text(t, x + (small ? 22 : 0), m.y + (small ? 19 : 48), { size: 14, bold: true, align: small ? "left" : "center", color: col, halo: false }); };
      const nx = m.x + m.w * (small ? 0.42 : 0.3), kx = m.x + m.w * (small ? 0.75 : 0.7); g(nx, na, c("c-na"), "Na⁺ " + (na ? "in" : "")); g(kx, ko, c("c-k"), "K⁺ " + (ko ? "out" : ""));
      const amp = small ? 38 : 66;
      if (na) for (let i = 0; i < 3; i++) { const q = (p * 2 + i / 3) % 1; ion(P, nx, my - amp + 2 * amp * q, "Na", c("c-na"), small ? 8 : 11); }
      if (ko) for (let i = 0; i < 3; i++) { const q = (p * 2 + i / 3) % 1; ion(P, kx, my + amp - 2 * amp * q, "K", c("c-k"), small ? 8 : 11); }
    },
  });

  /* ---------- 2. three durations ---------- */
  const SH = [["Nerve", "about 1 ms", D.curve([[0, -90], [0.25, -75], [0.5, 15], [0.62, 20], [0.8, -10], [1.1, -78], [1.5, -90]])], ["Striated muscle", "a few ms", D.curve([[0, -90], [0.4, -70], [0.9, 18], [1.2, 15], [2.5, -40], [4.5, -70], [8, -82], [14, -90]])], ["Heart muscle", "150–300 ms", D.curve([[0, -90], [1, -60], [3, 20], [12, 8], [60, 2], [120, -12], [165, -45], [200, -78], [240, -90]])]];
  const dur = Bio.figure("g-dur", {
    height: 330,
    draw(P, s) {
      const { c, W } = P, x = P.small ? 14 : 176;
      SH.forEach(([n, d, f], i) => {
        const b = { x, y: 12 + i * 94 + (P.small ? 18 : 0), w: W - x - 14, h: P.small ? 66 : 82 }, st = s.w * 0.06, y = Array.from({ length: 900 }, (_, j) => f((j / 899) * s.w - st));
        P.rect(b.x, b.y, b.w, b.h, c("panel"), null, 6); P.plot(b, y, [-100, 30], c("c-signal"), { w: 2.8 });
        P.text(n, 14, b.y + (P.small ? -5 : 34), { bold: true, size: 16 }); P.text(d, P.small ? W - 14 : 14, b.y + (P.small ? -5 : 56), { size: 14, color: c("ink-2"), align: P.small ? "right" : "left" });
      });
      P.arrow(x, 304, W - 14, 304, c("ink-2"), 1.5); P.text(`whole width = ${s.w} ms`, W - 14, 324, { size: 14, align: "right" });
      Bio.caption(this.f, { 4: "<strong>4 ms: only the nerve is finished</strong>The nerve is already back at rest. The muscle is on its way. The heart muscle has just reached its top.", 20: "<strong>20 ms: nerve and striated muscle are finished</strong>The heart muscle is still at the top. Its voltage falls very slowly.", 300: "<strong>300 ms: now the heart muscle can finish</strong>On this scale the other two are only thin lines. The heart's action potential is more than 100 times longer than the nerve's." }[s.w]);
    },
  });
  if (dur) Bio.choice(dur, { key: "w", label: "Time shown", value: 300, options: [[4, "4 ms"], [20, "20 ms"], [300, "300 ms"]] });

  /* ---------- 3. the brain from the side ---------- */
  const OUT = smooth([[6, 40], [7, 25], [16, 12], [30, 4], [46, 1], [62, 2], [78, 9], [90, 21], [96, 36], [94, 48], [85, 54], [74, 55], [62, 60], [47, 66], [33, 66], [25, 59], [23, 53], [13, 50]], true);
  const REG = {
    frontal: { t: "Frontal lobe", poly: [[-5, -5], [45, -5], [40, 22], [37, 45], [23, 54], [-5, 60]], lab: [22, 28], d: "Thinking, planning, organizing and problem solving, emotions, control of behavior, personality." },
    motor: { t: "Motor cortex", poly: [[45, -5], [53, -5], [47, 22], [45, 42], [37, 45], [40, 22]], lab: null, d: "Movement. It is the strip at the back of the frontal lobe, directly in front of the sensory cortex." },
    sensory: { t: "Sensory cortex", poly: [[53, -5], [61, -5], [55, 22], [53, 39.5], [45, 42], [47, 22]], lab: null, d: "Sensations from the body, such as touch. It is the strip at the front of the parietal lobe." },
    parietal: { t: "Parietal lobe", poly: [[61, -5], [84, -5], [76, 44], [64, 36], [53, 39.5], [55, 22]], lab: [68, 21], d: "Perception, making sense of the world, arithmetic, spelling." },
    occipital: { t: "Occipital lobe", poly: [[84, -5], [105, -5], [105, 70], [76, 70], [76, 44]], lab: [86, 36], d: "Vision. It is at the back of the head, the farthest from the eyes." },
    temporal: { t: "Temporal lobe", poly: [[23, 54], [37, 45], [64, 36], [76, 44], [76, 80], [10, 80]], lab: [48, 53], d: "Memory, understanding, language. It lies behind the temple, near the ear." },
    cerebellum: { t: "Cerebellum", d: "The \"little brain\" at the back. Two hemispheres with many folds. It regulates fine movements, posture and balance." },
    brainstem: { t: "Brainstem", d: "The lowest and, in evolution, oldest part: midbrain, pons and medulla oblongata. It controls what runs by itself: heartbeat, breathing, bladder." },
  };
  const brain = (Bio.brain = function (P, x, y, u, sel) {
    const { c, ctx } = P, T = (q) => q.map(([a, b]) => [x + a * u, y + b * u]), hot = c("c-nerve");
    P.path(T(smooth([[57, 52], [60, 62], [62, 74], [63, 84], [74, 84], [73, 72], [72, 60], [70, 50]], false)), c("ink"), 2, true, sel === "brainstem" ? hot : c("panel"));
    const cb = T(smooth([[68, 57], [76, 52], [88, 51], [95, 56], [93, 65], [84, 71], [74, 70], [68, 64]], true)); P.path(cb, c("ink"), 2, true, sel === "cerebellum" ? hot : c("panel"));
    ctx.save(); ctx.beginPath(); cb.forEach(([a, b], i) => (i ? ctx.lineTo(a, b) : ctx.moveTo(a, b))); ctx.clip(); for (let i = 0; i < 6; i++) P.path(T(smooth([[66, 55 + i * 3.2], [80, 53 + i * 3.6], [97, 53 + i * 3]])), c(sel === "cerebellum" ? "bg" : "control"), 1.2); ctx.restore();
    const o = T(OUT); P.path(o, null, 0, true, c("panel"));
    ctx.save(); ctx.beginPath(); o.forEach(([a, b], i) => (i ? ctx.lineTo(a, b) : ctx.moveTo(a, b))); ctx.closePath(); ctx.clip();
    if (REG[sel]?.poly) P.path(T(REG[sel].poly), null, 0, true, hot);
    if (sel === "frontal") P.path(T(REG.motor.poly), null, 0, true, hot); if (sel === "parietal") P.path(T(REG.sensory.poly), null, 0, true, hot);
    for (const g of [[[14, 40], [20, 33], [17, 24], [25, 17]], [[26, 44], [31, 34], [27, 26], [34, 16], [33, 8]], [[62, 30], [68, 28], [66, 16], [72, 10]], [[84, 28], [90, 32], [87, 42]], [[36, 56], [46, 58], [56, 52], [66, 50]], [[32, 62], [42, 63], [52, 60]]]) P.path(T(smooth(g)), c("control"), 1.3);
    for (const k of Object.keys(REG)) if (REG[k].poly) P.path(T(REG[k].poly), c("ink"), k === sel ? 2.4 : 1.6, true);
    ctx.restore(); P.path(o, c("ink"), 2.4, true);
  });
  const bf = Bio.figure("g-brain", {
    height: (W) => Math.min(400, W * 0.82) + 24,
    draw(P, s) {
      const { c, W } = P, u = Math.min(400, W * 0.82) / 90, x = W / 2 - 50 * u, y = 26; brain(P, x, y, u, s.k);
      P.text("front", Math.max(8, x + 1 * u), y + 9 * u, { size: 14, color: c("ink-2") }); P.text("back", Math.min(W - 8, x + 99 * u), y + 9 * u, { size: 14, color: c("ink-2"), align: "right" });
      const L = { motor: [34, -2.4, 45, 7], sensory: [70, -2.4, 56, 7], cerebellum: [86, 81, 84, 66], brainstem: [44, 80, 64, 76] }[s.k], r = REG[s.k];
      if (L) { const [a, b, px, py] = [x + L[0] * u, y + L[1] * u, x + L[2] * u, y + L[3] * u]; P.line(a, b + (b < py ? 3 : -14), px, py, c("ink"), 1.6); P.dot(px, py, 4, c("ink"), c("bg"), 1.5); P.text(r.t, a, b, { align: "center", bold: true, size: 17 }); }
      else P.text(r.t, x + r.lab[0] * u, y + r.lab[1] * u, { align: "center", bold: true, size: P.small ? 15 : 18 });
      Bio.caption(this.f, `<strong>${r.t}</strong>${r.d}`);
    },
  });
  if (bf) Bio.choice(bf, { key: "k", label: "Part of the brain", value: "frontal", options: Object.keys(REG).map((k) => [k, REG[k].t]) });

  /* ---------- 4. neuron ---------- */
  const PART = { dendrites: ["Dendrites", "The branches that receive messages from other neurons. <i>Dendron</i> is Greek for tree."], soma: ["Soma, the cell body", "The center with the nucleus. Here all incoming messages come together."], axon: ["Axon", "The long cable that carries the action potential away from the cell body."], myelin: ["Myelin", "The fatty cover around the axon. It insulates it, so the pulse travels faster."], synapse: ["Synapse", "The contact point at the end of the axon. Here the message passes to the next neuron."] };
  const nf = Bio.figure("g-neuron", {
    height: (W) => (W < 560 ? 250 : 270),
    draw(P, s) {
      const { c, W } = P, small = W < 560, u = W / 720, cy = 130, sx = small ? 72 : 120, k = s.k, on = (n) => (k === n ? c("c-nerve") : c("control")), z = small ? 0.62 : 1;
      const dn = [[-20, -30, -58, -62, -74, -96], [-34, -8, -78, -16, -106, -40], [-34, 10, -76, 26, -104, 20], [-20, 30, -44, 68, -76, 88], [6, -34, 12, -74, 34, -98], [6, 34, 16, 72, 6, 100]];
      dn.forEach((d) => { const q = [[0, 0], [d[0], d[1]], [d[2], d[3]], [d[4], d[5]]].map(([a, b]) => [sx + a * z, cy + b * z]); P.path(smooth(q), on("dendrites"), k === "dendrites" ? 6 : 4); const m = q[2]; P.line(...m, m[0] + (d[2] > 0 ? 26 : -8) * z, m[1] + (d[3] < 0 ? -24 : 22) * z, on("dendrites"), k === "dendrites" ? 4 : 2.6); });
      const x1 = W - (small ? 78 : 170), ax = (t) => [lerp(sx + 20 * z, x1, t), cy + Math.sin(t * Math.PI * 2) * 16];
      P.path(Array.from({ length: 60 }, (_, i) => ax(i / 59)), on("axon"), k === "axon" ? 7 : 4);
      const M = small ? 5 : 7; for (let i = 0; i < M; i++) { const a = 0.12 + (i * 0.76) / M, q = Array.from({ length: 9 }, (_, j) => ax(a + (j / 8) * (0.76 / M - 0.025))); P.path(q, k === "myelin" ? c("c-nerve") : c("panel-2"), 17); if (k !== "myelin") P.path(q, c("control"), 2.5); }
      P.dot(sx, cy, 36 * z, k === "soma" ? c("c-nerve") : c("panel"), c("ink"), 2.5); P.dot(sx, cy, 13 * z, c("bg"), c("ink"), 2);
      /* terminals and the next cell */
      for (const d of [-1, 0, 1]) { const q = [x1 + 34 * (small ? 0.7 : 1), cy + d * 30]; P.line(x1, cy, ...q, on("axon"), k === "axon" ? 5 : 3); P.dot(...q, 8, k === "synapse" ? c("c-nerve") : c("panel"), c("ink"), 2); }
      const nx = x1 + (small ? 44 : 60); P.path(smooth([[nx + 4, cy - 62], [nx - 2, cy - 30], [nx + 3, cy], [nx - 2, cy + 30], [nx + 4, cy + 62]]), k === "synapse" ? c("c-nerve") : c("control"), 5); P.line(nx + 2, cy, nx + (small ? 30 : 60), cy, c("control"), 5); if (!small) P.dot(nx + 78, cy, 26, c("panel"), c("control"), 2.5);
      const LB = { dendrites: [sx + (small ? 0 : 10), 20], soma: [sx + 10, 20], axon: [W * 0.5, 84], myelin: [W * 0.5, 84], synapse: [W - (small ? 74 : 134), 46] }[k]; P.text(PART[k][0], Math.max(LB[0], 14 + P.width(PART[k][0], 17, true) / 2), LB[1], { bold: true, size: 17, align: "center" });
      P.text("next neuron", W - 14, small ? 226 : 214, { size: 14, align: "right", color: c("ink-2") }); P.arrow(W * 0.36, small ? 206 : 224, W * 0.6, small ? 206 : 224, c("ink-2"), 2); P.text("direction of the message", W * 0.48, small ? 236 : 248, { size: 14, align: "center", color: c("ink-2") });
      Bio.caption(this.f, `<strong>${PART[k][0]}</strong>${PART[k][1]}`);
    },
  });
  if (nf) Bio.choice(nf, { key: "k", label: "Part of the neuron", value: "dendrites", options: Object.keys(PART).map((k) => [k, PART[k][0].split(",")[0]]) });

  /* ---------- 4. synapse ---------- */
  Bio.stepper("g-syn", {
    height: 370,
    steps: [
      { t: "an action potential arrives", c: "It runs down the axon of the first neuron and reaches the end, called the terminal. This neuron is the <b>pre</b>synaptic one: it comes before the synapse." },
      { t: "the messenger is released", c: "The terminal releases neurotransmitters into the gap. They are chemical messengers, for example dopamine, epinephrine or acetylcholine." },
      { t: "the messenger docks", c: "The neurotransmitters cross the synaptic cleft, the narrow gap, and bind to receptors of the next neuron. This one is <b>post</b>synaptic: after the synapse." },
      { t: "the voltage changes", c: "Ion channels open and the voltage of the receiving membrane changes a little. This is the postsynaptic potential. Here the synapse is excitatory: the voltage moves up, toward the threshold." },
      { t: "at another synapse it goes down", c: "An inhibitory synapse does the opposite. The voltage moves away from the threshold, so the next neuron becomes less likely to fire." },
    ],
    draw(P, k, p) {
      const { c, W } = P, small = W < 560, cx = small ? W * 0.5 : W * 0.32, on = (i) => (k > i ? 1 : k === i ? p : 0), inh = k === 4, col = inh ? c("c-inh") : c("c-exc");
      const yC = 152, bot = small ? 236 : 330;
      P.path(smooth([[cx - 24, 0], [cx - 25, 34], [cx - 62, 72], [cx - 82, 116], [cx - 62, 140], [cx, 143], [cx + 62, 140], [cx + 82, 116], [cx + 62, 72], [cx + 25, 34], [cx + 24, 0]]), c("ink"), 2.5, true, c("panel"));
      P.path(smooth([[cx - 150, bot], [cx - 130, 206], [cx - 84, 184], [cx, 178], [cx + 84, 184], [cx + 130, 206], [cx + 150, bot]]), c("ink"), 2.5, true, c("panel-2"));
      P.text("first neuron", cx + 40, 26, { size: 14, bold: true }); P.text("next neuron", cx, small ? 226 : 268, { align: "center", size: 14, halo: false, bold: true });
      const lx = cx + 92; if (!small) { P.text("terminal", lx, 100, { size: 14 }); P.text("synaptic cleft", lx, yC + 8, { size: 14 }); }
      if (k === 0) { const y = lerp(-6, 82, p); P.arrow(cx, y - 30, cx, y + 16, c("c-signal"), 8, 20); }
      const r = D.rng(8), out = k === 1 ? p : k > 1 ? 1 : 0, dock = on(2);
      for (let i = 0; i < 5; i++) { const x = cx - 52 + i * 26, y = 124; if (k < 1 || (k === 1 && p < 0.25)) P.dot(x, y, 8, c("bg"), c("ink"), 1.5); for (let j = 0; j < 3; j++) { const a = (j * 2.1 + i) % 6.28, x0 = x + 4 * Math.cos(a), y0 = y + 4 * Math.sin(a), x2 = x + (r() - 0.5) * 22, y2 = yC + 2 + r() * 8, x3 = cx - 64 + (i * 3 + j) * 9.2, y3 = 173; const q = clamp((out - 0.25) / 0.75); P.dot(lerp(lerp(x0, x2, q), x3, dock), lerp(lerp(y0, y2, q), y3, dock), 3.4, c("c-ach")); } }
      for (let i = 0; i < 5; i++) { const x = cx - 52 + i * 26, op = k === 4 ? 1 : on(3), g = 2 + 4 * op; for (const d of [-1, 1]) P.rect(x + (d < 0 ? -g - 6 : g), 178, 6, 20, col, null, 2); if (k >= 3) { const q = (p * 1.5 + i * 0.2) % 1; P.dot(x, 184 + 26 * q, 4, col); } }
      if (!small) P.text("receptors", cx + 142, 200, { size: 14 });
      const b = small ? { x: 62, y: 262, w: W - 80, h: 88 } : { x: W * 0.68, y: 60, w: W * 0.32 - 18, h: 230 }, Y = (v) => b.y + b.h - ((v + 84) / 36) * b.h;
      P.axis(b, { frame: true, yt: [[Y(-55), "−55"], [Y(-70), "−70"]] }); P.line(b.x, Y(-55), b.x + b.w, Y(-55), c("ink-2"), 1.3, [5, 5]); P.text("threshold", b.x + b.w, Y(-55) - 6, { size: 14, align: "right", color: c("ink-2") }); P.text(small ? "mV, next neuron" : "voltage of the\nnext neuron (mV)", b.x - (small ? 48 : 10), b.y - (small ? 6 : 34), { size: 14, bold: true });
      const psp = (t, s) => -70 + s * 10 * (t > 0.2 ? ((t - 0.2) / 0.16) * Math.exp(1 - (t - 0.2) / 0.16) : 0), draw = (s, u, cc) => P.path(Array.from({ length: 90 }, (_, i) => i / 89).filter((t) => t <= u).map((t) => [b.x + t * b.w, Y(psp(t, s))]), cc, 3);
      if (k < 3) draw(0, 1, c("c-signal")); if (k >= 3) { draw(1, on(3), c("c-exc")); P.text("excitatory", b.x + b.w, Y(-60.5) - (small ? 0 : 6), { align: "right", bold: true, color: c("c-exc"), size: 14 }); } if (k === 4) { draw(-1, p, c("c-inh")); P.text("inhibitory", b.x + b.w, Y(-79) + 8, { align: "right", bold: true, color: c("c-inh"), size: 14 }); }
    },
  });

  /* ---------- 4. adding up inputs ---------- */
  const sum = Bio.figure("g-sum", {
    height: (W) => (W < 560 ? 420 : 270),
    draw(P, s) {
      const { c, W } = P, small = W < 560, V = -70 + 3 * (s.e - s.i), fire = V >= -55, cx = small ? W / 2 : 130, by = small ? 160 : 190;
      pyramid(P, cx, by, 130, 2.2, fire ? c("c-signal") : c("c-nerve"), 4);
      const spot = (n, i, k, col, t) => { const y = by - 24 - (i % 5) * 24, x = cx + k * (13 + 13 * Math.floor(i / 5)); P.dot(x, y, 7.5, col); P.text(t, x, y + 0.5, { size: 13, bold: true, align: "center", base: "middle", color: c("bg"), halo: false }); };
      for (let i = 0; i < s.e; i++) spot(s.e, i, -1, c("c-exc"), "+"); for (let i = 0; i < s.i; i++) spot(s.i, i, 1, c("c-inh"), "−");
      P.text("excitatory", cx - 44, by - 60, { align: "right", size: 14, bold: true, color: c("c-exc") }); P.text("inhibitory", cx + 44, by - 60, { size: 14, bold: true, color: c("c-inh") });
      const b = small ? { x: 58, y: 222, w: W - 74, h: 160 } : { x: 330, y: 24, w: W - 346, h: 204 }, Y = (v) => b.y + b.h - ((v + 105) / 150) * b.h, d = [];
      for (let i = 0; i < 500; i++) { const t = i / 50; let v = -70 + (V + 70) * (1 - Math.exp(-Math.max(0, t - 1) / 1.1)) * (t < 6 ? 1 : Math.exp(-(t - 6) / 1.5)); d.push(v); }
      if (fire) { const j = d.findIndex((v) => v >= -55); if (j > 0) for (let i = 0; j + i < 500; i++) d[j + i] = apc(1.6 + i * 0.05); }
      P.axis(b, { frame: true, yt: [[Y(40), "+40"], [Y(-55), "−55"], [Y(-70), "−70"]].concat(V < -79 ? [[Y(-100), "−100"]] : []), xl: "time" }); P.line(b.x, Y(-55), b.x + b.w, Y(-55), c("ink-2"), 1.3, [5, 5]); P.text("threshold", b.x + b.w, Y(-55) - 7, { size: 14, align: "right", color: c("ink-2") });
      P.plot({ ...b }, d, [-105, 45], c("c-signal"), { w: 3 });
      if (fire) P.text("action potential", b.x + b.w * 0.36, Y(28), { bold: true });
      Bio.caption(this.f, `<strong>−70 mV ${s.e >= s.i ? "+" : "−"} ${3 * Math.abs(s.e - s.i)} mV = −${Math.abs(V)} mV: ${fire ? "the neuron fires" : "no action potential"}</strong>${fire ? "The sum of all postsynaptic potentials reaches the threshold, so an action potential starts." : s.e > s.i ? "The voltage rises, but it stays below the threshold of −55 mV." : s.e === s.i ? "Excitation and inhibition cancel each other." : "Inhibition is stronger. The neuron is further away from firing than at rest."}`);
    },
  });
  if (sum) { Bio.slider(sum, { key: "e", label: "Excitatory inputs", min: 0, max: 10, value: 4 }); Bio.slider(sum, { key: "i", label: "Inhibitory inputs", min: 0, max: 10, value: 1 }); }

  /* ---------- 5. why postsynaptic potentials add up ---------- */
  const Q = D.rng(12), TIMES = Array.from({ length: 300 }, () => Q.normal());
  const apS = (t) => (Math.abs(t) < 4 ? (-2.33 * t) / 0.35 * Math.exp(-0.5 * (t / 0.35) ** 2) * 0.707 : 0), psS = (t) => (t > -8 ? ((t + 8) / 8) * Math.exp(1 - (t + 8) / 8) : 0);
  const tm = Bio.figure("g-time", {
    height: (W) => (W < 560 ? 474 : 262),
    draw(P, s) {
      const { c, W } = P, small = W < 560, R = {};
      [["Action potentials", "each about 1 ms long", apS, "ap"], ["Postsynaptic potentials", "each tens of ms long", psS, "ps"]].forEach(([n, d, f, key], j) => {
        const w = small ? W - 28 : (W - 44) / 2, x = small ? 14 : 14 + j * (w + 16), y = small ? 20 + j * 238 : 20, N = 320, X = (i) => -35 + (i / (N - 1)) * 90, one = [], all = new Array(N).fill(0);
        for (let i = 0; i < N; i++) for (const q of TIMES) all[i] += f(X(i) - q * s.j) / TIMES.length; for (let i = 0; i < N; i++) one.push(f(X(i)));
        R[key] = Math.max(...all.map(Math.abs));
        P.text(n, x, y, { bold: true, size: 16 }); P.text(d, x, y + 20, { size: 14, color: c("ink-2") });
        for (let i = 0; i < 5; i++) { const b = { x, y: y + 28 + i * 9, w, h: 26 }; P.alpha(0.75, () => P.plot(b, Array.from({ length: N }, (_, m) => f(X(m) - TIMES[i] * s.j)), [-1.1, 1.1], c("c-noise"), { w: 1.4 })); }
        const b = { x, y: y + 100, w, h: 80 }; P.rect(b.x, b.y, b.w, b.h, c("panel"), null, 6); P.line(b.x, b.y + 40, b.x + b.w, b.y + 40, c("line"), 1); P.plot(b, all, [-1.15, 1.15], c("c-signal"), { w: 3 });
        P.text("sum", x + 8, b.y + 20, { size: 14, bold: true, halo: false }); P.text(`${Math.round(R[key] * 100)}% of a perfect sum`, x, b.y + 102, { bold: true });
      });
      Bio.caption(this.f, `<strong>Action potentials ${Math.round(R.ap * 100)}%, postsynaptic potentials ${Math.round(R.ps * 100)}%</strong>${s.j === 0 ? "Exactly at the same time, both would add up. But real neurons are never that exact." : s.j < 3 ? "A delay of only one or two milliseconds is enough: the short action potentials miss each other. The long postsynaptic potentials still overlap." : "The action potentials have almost disappeared from the sum. The slow postsynaptic potentials still overlap for the most part."}`);
    },
  });
  if (tm) Bio.slider(tm, { key: "j", label: "How much the neurons differ in time", min: 0, max: 10, step: 0.5, value: 2, fmt: (v) => "± " + v + " ms" });

  /* ---------- 5. from one cell to the scalp ---------- */
  Bio.stepper("g-pyr", {
    height: 400,
    steps: [
      { t: "one pyramidal cell", c: "Its cell body looks like a small pyramid. One long dendrite goes straight up toward the surface of the cortex." },
      { t: "a message arrives at the top", c: "An excitatory synapse near the surface opens its channels. Positive ions flow <b>into</b> the cell there. So the outside becomes a little negative at the top." },
      { t: "a dipole", c: "The current flows down inside the cell and comes out near the body. So the outside is a little positive at the bottom. Two opposite poles close together are a dipole, like a tiny battery." },
      { t: "thousands side by side", c: "The neighbors stand in the same direction. When they are active at the same time, their small batteries add up to a big one." },
      { t: "up to the scalp", c: "The big field passes the skull and reaches the electrode. This is what the EEG records." },
    ],
    draw(P, k, p) {
      const { c, W } = P, on = (i) => (k > i ? 1 : k === i ? p : 0), y0 = 132, cx = W / 2, by = y0 + 208, L = 156, n = W < 560 ? 3 : 4, dx = W < 560 ? 40 : 46;
      P.rect(0, 92, W, 40, c("panel-2")); P.text("skull and skin", 12, 117, { size: 14, halo: false, color: c("ink-2") }); P.rect(0, y0, W, 268, c("panel")); if (!P.small || k < 3) P.text(P.small ? "surface of\nthe cortex" : "surface of the cortex", 12, y0 + (P.small ? 44 : 18), { size: 14, halo: false, color: c("ink-2") }); P.text("deeper", 12, 390, { size: 14, halo: false, color: c("ink-2") });
      const cell = (x, a) => P.alpha(a, () => {
        pyramid(P, x, by, L, 1.35, c("c-nerve"), 2.6);
        if (k >= 1) P.alpha(on(1), () => { for (const d of [-17, 17]) P.dot(x + d, by - L - 20, 5, c("c-exc")); });
      });
      if (k >= 3) for (let i = 1; i <= n; i++) for (const d of [-1, 1]) cell(cx + d * i * dx, on(3) * 0.75); cell(cx, 1);
      const signs = (x, a, z) => P.alpha(a, () => { if (k >= 1) for (const d of [-1, 0, 1]) P.text("−", x + d * z * 13 + (z > 1 ? 0 : 0), by - L - 32, { bold: true, size: 20, align: "center", halo: false }); if (k >= 2) P.alpha(on(2), () => { for (const d of [-1, 1]) P.text("+", x + d * 24 * (z > 1 ? 1.4 : 0.8), by + 22, { bold: true, size: 20, align: "center", halo: false }); }); });
      if (k >= 1) signs(cx, on(1), k < 3 ? 1.6 : 1); if (k >= 3) for (let i = 1; i <= n; i++) for (const d of [-1, 1]) signs(cx + d * i * dx, on(3), 1);
      if (k === 1) for (const d of [-1, 1]) P.arrow(cx + d * 60, by - L - 8, cx + d * lerp(58, 26, p), by - L - 14, c("c-exc"), 3);
      if (k === 1 && W > 480) P.text("positive ions flow in", cx + 68, by - L + 2, { size: 14, halo: false });
      if (k === 2) { P.arrow(cx - 34, by - L + 20, cx - 34, lerp(by - L + 24, by - 24, p), c("ink"), 3, 11); P.text("current inside\nthe cell", cx - 46, by - 84, { size: 14, align: "right", halo: false }); if (p > 0.6) P.text(P.small ? "dipole:\n− at the top,\n+ at the bottom" : "dipole: − at the top,\n+ at the bottom", cx + 54, by - 84, { size: 14, bold: true, halo: false }); }
      if (k === 0) { P.text("dendrite", cx + 16, by - 84, { bold: true, halo: false }); P.text("cell body", cx + 24, by + 4, { bold: true, halo: false }); }
      if (k === 4) for (let i = 0; i < 4; i++) P.alpha(clamp(p * 4 - i) * (1 - i * 0.16), () => P.clip(0, 60, W, 200, () => { P.ctx.save(); P.ctx.setLineDash([7, 6]); P.ell(cx, y0 + 40, 60 + i * 42, 34 + i * 22, null, c("c-signal"), 2.6 - i * 0.3); P.ctx.restore(); }));
      P.rect(cx - 28, 78, 56, 14, c("ink"), null, 4); P.line(cx, 78, cx, 40, c("ink"), 2.5); P.text("electrode", cx + 36, 88, { size: 14, bold: true });
      const b = { x: cx - (P.small ? 100 : 150), y: 2, w: P.small ? 200 : 300, h: 38 }; P.rect(b.x, b.y, b.w, b.h, c("bg"), c("ink"), 6, 1.5); P.plot({ x: b.x + 6, y: b.y + 2, w: b.w - 12, h: b.h - 4 }, CH[0].map((v) => v * (k === 4 ? Math.max(0.03, p) : 0.03)), [-30, 30], c("c-signal"), { w: 1.8 });
    },
  });

  /* ---------- 5. direction and timing ---------- */
  const R5 = D.rng(21), CELL = Array.from({ length: 72 }, () => ({ a: R5() * 2 * Math.PI, ph: (R5() - 0.5) * 2 * Math.PI, w: (R5() - 0.5) * 0.24 }));
  const or = Bio.figure("g-orient", {
    height: (W) => (W < 560 ? 416 : 292),
    draw(P, s) {
      const { c, W } = P, small = W < 560, w = small ? W - 28 : W * 0.6, nx = small ? 9 : 12, ny = 72 / nx, y0 = 34, h = small ? 226 : 226, deep = s.o === "deep";
      P.rect(14, y0, w, h, c("panel"), null, 8); P.text("one arrow = one neuron", 14, 22, { size: 14, color: c("ink-2") });
      let sx = 0, sy = 0;
      CELL.forEach((q, i) => { const x = 14 + ((i % nx) + 0.5) * (w / nx), y = y0 + (Math.floor(i / nx) + 0.5) * (h / ny), a = deep ? q.a : -Math.PI / 2 + q.w, m = Math.cos(q.ph * (1 - s.s / 100)), l = Math.min(w / nx, h / ny) * 0.42 * m; sx += Math.cos(a) * m; sy += Math.sin(a) * m; if (Math.abs(l) < 2.5) P.dot(x, y, 2.5, c("c-nerve")); else P.arrow(x - Math.cos(a) * l, y - Math.sin(a) * l, x + Math.cos(a) * l, y + Math.sin(a) * l, c("c-nerve"), 2.2, 7); });
      const tot = Math.hypot(sx, sy) / 72, pct = Math.round(tot * 100), g = small ? { x: 14, y: 290, w: W - 28 } : { x: w + 40, y: 34, w: W - w - 54 };
      P.text("All together", g.x, g.y + 14, { bold: true, size: 17 }); const L = 130 * tot;
      if (small) { const y = g.y + 62; P.line(g.x, y + 30, g.x + g.w, y + 30, c("line"), 10); P.line(g.x, y + 30, g.x + g.w * Math.max(0.005, tot), y + 30, c("c-signal"), 10); P.text(`${pct}% of the maximum`, g.x, y + 4, { bold: true, size: 20 }); }
      else { const ox = g.x + 40, oy = g.y + 196, a = Math.atan2(sy, sx); const yb = oy - 60; if (L > 4) P.arrow(ox - (Math.cos(a) * L) / 2, yb - (Math.sin(a) * L) / 2, ox + (Math.cos(a) * L) / 2, yb + (Math.sin(a) * L) / 2, c("c-signal"), 9, Math.min(24, L * 0.6)); else P.dot(ox, yb, 4, c("c-signal")); P.text(`${pct}%`, ox + 50, yb + 4, { bold: true, size: 26 }); P.text("of the\nmaximum", ox + 50, yb + 26, { size: 14 }); }
      Bio.caption(this.f, `<strong>${deep ? "Deep structures" : "Cortex"}, ${s.s}% in step: ${pct}%</strong>${deep ? "The cells point in all directions, so their fields cancel. Even perfect timing does not help. The EEG hardly sees the brainstem and the cerebellum." : s.s > 70 ? "Same direction and same time: the fields add up and can reach the scalp." : s.s > 30 ? "The direction is right, but some neurons are late. The sum gets smaller." : "The direction is right, but every neuron works at its own time. The fields cancel."}`);
    },
  });
  if (or) { Bio.choice(or, { key: "o", label: "Where the neurons are", value: "cortex", options: [["cortex", "Cortex: side by side"], ["deep", "Deep: all directions"]] }); Bio.slider(or, { key: "s", label: "Neurons working at the same time", min: 0, max: 100, step: 5, value: 100, fmt: (v) => v + "%" }); }
})();
