/* EEG figures for sections 6 to 8: electrodes, amplifier, montages, noise. */
(function () {
  "use strict";
  const { lerp, clamp, part, smooth } = Bio, D = DSP;
  const neg = (s) => String(s).replace("-", "−");

  /* 10/20 positions seen from above, nose up. 1 = edge of the head (nasion, inion, ears). */
  const ring = (deg) => [0.8 * Math.sin((deg * Math.PI) / 180), -0.8 * Math.cos((deg * Math.PI) / 180)];
  const E = (Bio.E1020 = { Fz: [0, -0.4], Cz: [0, 0], Pz: [0, 0.4], C3: [-0.4, 0], C4: [0.4, 0], F3: [-0.37, -0.43], F4: [0.37, -0.43], P3: [-0.37, 0.43], P4: [0.37, 0.43], Fp1: ring(-18), Fp2: ring(18), F7: ring(-54), F8: ring(54), T3: ring(-90), T4: ring(90), T5: ring(-126), T6: ring(126), O1: ring(-162), O2: ring(162), A1: [-1.1, 0.06], A2: [1.1, 0.06] });
  const head = (Bio.headTop = function (P, x, y, R, fill) {
    const { c } = P; P.path([[x - R * 0.13, y - R * 0.98], [x, y - R * 1.13], [x + R * 0.13, y - R * 0.98]], c("ink"), 2.2, false, fill || c("panel"));
    for (const d of [-1, 1]) P.ell(x + d * R * 1.04, y + R * 0.02, R * 0.07, R * 0.17, c("panel"), c("ink"), 2);
    P.dot(x, y, R, fill || c("panel"), c("ink"), 2.2);
  });
  const spot = (P, x, y, R, n, on, o = {}) => { const { c } = P, [a, b] = E[n], X = x + a * R, Y = y + b * R; P.dot(X, Y, on ? R * 0.105 + 3 : R * 0.1 + 1, on ? c("c-signal") : c("bg"), c("ink"), 1.6); P.text(n, X, Y + 0.5, { size: o.size || (R > 130 ? 14 : 12), bold: true, align: "center", base: "middle", color: on ? c("bg") : c("ink"), halo: false }); return [X, Y]; };

  /* ---------- 6. measuring the head ---------- */
  Bio.stepper("g-1020", {
    height: (W) => (W < 560 ? 2 * Math.min(140, W * 0.36) + 158 : 400),
    steps: [
      { t: "find four fixed points", c: "Nasion: the dip between nose and forehead. Inion: the bump at the back of the skull. And the two preauricular points, just in front of the ears. Everybody has them, so they are a good start for measuring." },
      { t: "measure from front to back", c: "Take the tape from nasion to inion. The electrodes come at 10%, then every 20%, and 10% is left at the end. The middle point is Cz, the vertex." },
      { t: "measure from ear to ear", c: "The same again across the head: 10%, 20%, 20%, 20%, 20%, 10%. This gives T3, C3, Cz, C4 and T4." },
      { t: "go around the head", c: "The next electrodes lie on a ring through the outer points, again in steps of 10% and 20%." },
      { t: "fill the gaps", c: "F3, F4, P3 and P4 lie in the middle between their neighbors. A1 and A2 are at the ears and often serve as reference. That makes 21 electrodes." },
    ],
    draw(P, k, p) {
      const { c, W } = P, small = W < 560, R = small ? Math.min(140, W * 0.36) : 158, x = small ? W / 2 : R + 62, y = R + 46, on = (i) => (k > i ? 1 : k === i ? p : 0);
      head(P, x, y, R);
      const lm = [["nasion", 0, -1], ["inion", 0, 1], ["", -1, 0], ["", 1, 0]];
      if (k >= 1) P.line(x, y - R, x, y - R + 2 * R * on(1), c("c-nerve"), 3);
      if (k >= 2) P.line(x - R, y, x - R + 2 * R * on(2), y, c("c-nerve"), 3);
      if (k >= 3) { P.ctx.save(); P.ctx.beginPath(); P.ctx.arc(x, y, 0.8 * R, -Math.PI / 2, -Math.PI / 2 + 2 * Math.PI * on(3)); P.ctx.strokeStyle = c("c-nerve"); P.ctx.lineWidth = 3; P.ctx.stroke(); P.ctx.restore(); }
      lm.forEach(([n, a, b], i) => { P.dot(x + a * R, y + b * R, 6.5, c("c-myosin"), c("bg"), 2); if (n) P.text(n, x + 16, y + b * R + (b < 0 ? -12 : 22), { bold: true, size: 15 }); });
      if (k === 0) { P.text("preauricular\npoints", x, y - 4, { bold: true, size: 15, align: "center", halo: false }); for (const d of [-1, 1]) P.arrow(x + d * 52, y, x + d * (R - 12), y, c("ink-2"), 1.8); }
      const G = [[], [["Fz", 0.3], ["Cz", 0.5], ["Pz", 0.7]], [["T3", 0.1], ["C3", 0.3], ["C4", 0.7], ["T4", 0.9]], [["Fp2", 0.05], ["F8", 0.15], ["T6", 0.35], ["O2", 0.45], ["O1", 0.55], ["T5", 0.65], ["F7", 0.85], ["Fp1", 0.95]], ["F3", "F4", "P3", "P4", "A1", "A2"].map((n) => [n, 0.2])];
      G.forEach((g, i) => g.forEach(([n, a]) => { if (k > i || (k === i && p >= a)) spot(P, x, y, R, n, k === i); }));
      if (k === 1 && p > 0.1) for (const b of [-0.8, 0.8]) if (p > (b + 1) / 2) P.dot(x, y + b * R, 4, c("c-nerve"));
      /* the tape as a ruler */
      const S = [10, 20, 20, 20, 20, 10], T = k === 2 ? ["", "T3", "C3", "Cz", "C4", "T4", ""] : ["nasion", "", "Fz", "Cz", "Pz", "", "inion"];
      if (small) { if (k === 1 || k === 2) { let a = 0; const x0 = 20, w = W - 40, yy = 2 * R + 116; S.forEach((q, i) => { P.rect(x0 + (a / 100) * w, yy, (q / 100) * w, 26, i % 2 ? c("panel-2") : c("panel"), c("line")); P.text(q + "%", x0 + ((a + q / 2) / 100) * w, yy + 18, { size: 14, align: "center", halo: false }); P.text(T[i], x0 + (a / 100) * w, yy - 8, { size: 14, bold: true, align: i ? "center" : "left" }); a += q; }); P.text(T[6], x0 + w, yy - 8, { size: 14, bold: true, align: "right" }); } }
      else {
        const rx = x + R + 90, ry = 48, rh = 300;
        if (k === 1 || k === 2) { let a = 0; P.text(k === 1 ? "The tape, front to back" : "The tape, ear to ear", rx, 26, { bold: true }); S.forEach((q, i) => { P.rect(rx, ry + (a / 100) * rh, 46, (q / 100) * rh, i % 2 ? c("panel-2") : c("panel"), c("line")); P.text(q + "%", rx + 23, ry + ((a + q / 2) / 100) * rh + 1, { size: 14, align: "center", base: "middle", halo: false }); P.text(T[i] || (k === 1 ? "between " + (i < 3 ? "Fp1 and Fp2" : "O1 and O2") : i ? "" : "left ear"), rx + 58, ry + (a / 100) * rh + 5, { size: 15, bold: !!T[i] }); a += q; }); P.text(T[6] || "right ear", rx + 58, ry + rh + 5, { size: 15, bold: !!T[6] }); }
        if (k === 3) P.text("Fp = front pole\nF = frontal\nC = central\nT = temporal\nP = parietal\nO = occipital\nA = ear\nz = midline", rx, 90, { size: 17 });
        if (k === 4) P.text("left side: odd numbers\nright side: even numbers\nmidline: z", rx, 120, { size: 17 });
      }
    },
  });

  /* ---------- 6. reading a name ---------- */
  const AREA = { Fp: ["Fp = front pole", "the very front of the frontal lobe, above the eyes"], F: ["F = frontal", "the frontal lobe"], C: ["C = central", "the middle strip, near the motor cortex"], T: ["T = temporal", "the temporal lobe"], P: ["P = parietal", "the parietal lobe"], O: ["O = occipital", "the occipital lobe, at the back"], A: ["A = ear (auricular)", "not on the brain: a reference point at the ear"] };
  const nm = Bio.figure("g-name", {
    height: (W) => (W < 560 ? 2 * Math.min(140, W * 0.36) + 126 : 330),
    draw(P, s) {
      const { c, W } = P, small = W < 560, R = small ? Math.min(140, W * 0.36) : 140, x = small ? W / 2 : R + 40, y = R + 28; head(P, x, y, R);
      for (const n in E) spot(P, x, y, R, n, n === s.k);
      const L = s.k.match(/^[A-Z]p?/)[0], r = s.k.slice(L.length), side = r === "z" ? ["z = zero", "on the midline"] : +r % 2 ? [r + " is odd", "left side"] : [r + " is even", "right side"];
      const bx = small ? 20 : x + R + 60, by = small ? 2 * R + 64 : 80, w = small ? W * 0.5 - 24 : 0;
      P.text(L, bx, by + 34, { bold: true, size: 46, color: c("c-signal") }); P.text(r, bx + P.width(L, 46, true) + 8, by + 34, { bold: true, size: 46, color: c("c-nerve") });
      if (small) { P.text(AREA[L][0], bx + 104, by + 12, { bold: true, size: 15 }); P.text(side[0] + ": " + side[1], bx + 104, by + 34, { bold: true, size: 15 }); }
      else { P.text(AREA[L][0], bx, by + 78, { bold: true, size: 18, color: c("c-signal") }); P.text(AREA[L][1], bx, by + 102, { size: 15, max: W - bx - 14 }); P.text(side[0], bx, by + 150, { bold: true, size: 18, color: c("c-nerve") }); P.text(side[1], bx, by + 174, { size: 15 }); }
      Bio.caption(this.f, `<strong>${s.k}: ${AREA[L][0].split(" = ")[1]}, ${side[1]}</strong>The letter says where: ${AREA[L][1]}. ${r === "z" ? "The z stands for zero, the line in the middle." : `The number says which side: ${side[0]}, so it is the ${side[1]}.`}`);
    },
  });
  if (nm) Bio.choice(nm, { key: "k", label: "Electrode", value: "F4", options: ["Fp1", "F4", "F7", "C3", "Cz", "T4", "P3", "O2", "A1"].map((k) => [k, k]) });

  /* ---------- 7. differential amplifier ---------- */
  const BR = D.eeg(250, 1.2, 6, { delta: 4, theta: 4, alpha: 9, beta: 3 });
  const amp = Bio.figure("g-amp", {
    height: (W) => (W < 560 ? 470 : 316),
    draw(P, s) {
      const { c, W } = P, small = W < 560, m = BR.map((_, i) => s.n * Math.sin(2 * Math.PI * 50 * (i / 250) + 0.4) * 0.999), left = (s.n * 1000) / 10 ** (s.cm / 20), out = BR.map((v, i) => v + (left * Math.sin(2 * Math.PI * 50 * (i / 250) + 0.4)));
      /* 50 Hz needs more points than the brain signal to look like a wave */
      const N = 1200, hum = Array.from({ length: N }, (_, i) => Math.sin(2 * Math.PI * 50 * (i / 1000) + 0.4)), up = (d) => Array.from({ length: N }, (_, i) => { const t = (i / N) * (d.length - 1), j = Math.floor(t); return lerp(d[j], d[Math.min(j + 1, d.length - 1)], t - j); }), B = up(BR);
      const w = small ? W - 28 : W * 0.34, b1 = { x: small ? 36 : 14, y: 36, w: small ? w - 22 : w, h: 76 }, b2 = small ? { x: 36, y: 146, w: w - 22, h: 76 } : { x: 14, y: 198, w, h: 76 }, b3 = small ? { x: 14, y: 366, w, h: 90 } : { x: W * 0.63, y: 100, w: W * 0.37 - 14, h: 110 };
      const lim = Math.max(1, s.n) * 1.15;
      for (const [b, t, d] of [[b1, "Input 1: electrode = brain + hum", hum.map((v, i) => v * s.n + B[i] / 1000)], [b2, "Input 2: reference = hum only", hum.map((v) => v * s.n)]]) { P.rect(b.x, b.y, b.w, b.h, c("panel"), null, 6); P.plot(b, d, [-lim, lim], c("c-noise"), { w: 1.6 }); P.text(small ? t : t.replace(": ", ":\n").split("\n")[0], b.x, b.y - 8, { bold: true, size: 15 }); if (!small) P.text(t.split(": ")[1], b.x, b.y + b.h + 18, { size: 14, color: c("ink-2") }); }
      const tx = small ? W / 2 - 40 : W * 0.44, ty = small ? 286 : 155, th = small ? 40 : 58, tw = small ? 80 : 92;
      if (small) { P.path([[36, 74], [12, 74], [12, ty + 18], [tx, ty + 18]], c("ink"), 2); P.path([[36, 184], [24, 184], [24, ty - 18], [tx, ty - 18]], c("ink"), 2); P.arrow(tx + tw, ty, W - 40, ty, c("ink")); }
      else { P.path([[b1.x + b1.w, 74], [tx - 22, 74], [tx - 22, ty - 26], [tx, ty - 26]], c("ink"), 2); P.path([[b2.x + b2.w, 236], [tx - 22, 236], [tx - 22, ty + 26], [tx, ty + 26]], c("ink"), 2); P.arrow(tx + tw, ty, b3.x - 4, ty, c("ink")); }
      P.path([[tx, ty - th], [tx + tw, ty], [tx, ty + th]], c("ink"), 2.5, true, c("panel-2")); P.text(small ? "−" : "+", tx + 14, ty - th * 0.42, { bold: true, size: 20, base: "middle", halo: false }); P.text(small ? "+" : "−", tx + 14, ty + th * 0.46, { bold: true, size: 22, base: "middle", halo: false });
      const L3 = Math.max(45, Math.min(left, 400) * 1.2 + 25); P.rect(b3.x, b3.y, b3.w, b3.h, c("bg"), c("ink"), 6, 1.5); P.plot(b3, B.map((v, i) => clamp(v + left * hum[i], -L3, L3)), [-L3, L3], c("c-signal"), { w: small ? 1.6 : 1.8 });
      P.text("Output: input 1 − input 2", b3.x, b3.y - 10, { bold: true, size: 15 }); const lt = left < 0.1 ? left.toFixed(2) : left < 10 ? left.toFixed(1) : left >= 1000 ? (left / 1000).toFixed(1) : Math.round(left);
      if (!small) P.text(`brain: about 20 µV\nhum left: ${lt} ${left >= 1000 ? "mV" : "µV"}`, b3.x, b3.y + b3.h + 22, { size: 15 });
      Bio.caption(this.f, `<strong>Hum left in the output: ${lt} ${left >= 1000 ? "mV" : "µV"}</strong>${s.n === 0 ? "No hum at all: a room that exists only in theory." : left < 1 ? "The hum is the same at both inputs, so subtraction removes it. Only the brain signal is left." : left < 15 ? "The hum is small, but you can already see it as fuzz." : "The hum is as big as the brain signal or bigger. This amplifier is not good enough for an EEG."}`);
    },
  });
  if (amp) { Bio.choice(amp, { key: "cm", label: "CMRR", value: 120, options: [[60, "CMRR 60 dB"], [80, "80 dB"], [120, "120 dB"]] }); Bio.slider(amp, { key: "n", label: "Hum on the body", min: 0, max: 50, step: 5, value: 20, fmt: (v) => v + " mV" }); }

  /* ---------- 7. montages ---------- */
  const FS = 128, SEC = 3, NAMES = Object.keys(E).filter((n) => n[0] !== "A");
  const SRC = [[0.1, 0.7, 0.5, D.eeg(FS, SEC, 11, { alpha: 14, theta: 2 })], [-0.3, -0.5, 0.45, D.eeg(FS, SEC, 12, { theta: 7, beta: 4 })], [-0.2, 0.05, 0.4, D.eeg(FS, SEC, 13, { delta: 5, beta: 6 })]];
  const POT = Object.fromEntries(NAMES.map((n, j) => { const own = D.eeg(FS, SEC, 40 + j, { theta: 1.5, beta: 1.5 }); return [n, own.map((v, i) => v + SRC.reduce((s, [x, y, r, d]) => s + d[i] * Math.exp(-((E[n][0] - x) ** 2 + (E[n][1] - y) ** 2) / (2 * r * r)), 0))]; }));
  const BUMP = POT.Cz.map((_, i) => { let v = 0; for (const t of [0.35, 1.15, 1.95, 2.75]) v += 48 * Math.exp(-0.5 * ((i / FS - t) / 0.022) ** 2); return v; });
  const CHAIN = ["Fp1", "F3", "C3", "P3", "O1"];
  const mont = Bio.figure("g-mont", {
    height: (W) => (W < 560 ? 560 : 350),
    draw(P, s) {
      const { c, W } = P, small = W < 560, R = small ? 100 : 122, x = small ? W / 2 : R + 34, y = R + 26, sel = s.m; head(P, x, y, R);
      const A = s.r ? BUMP : BUMP.map(() => 0), at = (n) => [x + E[n][0] * R, y + E[n][1] * R], col = c("c-signal");
      if (sel === "uni") CHAIN.forEach((n) => P.line(...at(n), ...at("A1"), col, 2.2));
      if (sel === "bi") for (let i = 0; i < 4; i++) P.line(...at(CHAIN[i]), ...at(CHAIN[i + 1]), col, 4);
      NAMES.forEach((n) => { const [a, b] = at(n), on = CHAIN.includes(n) || sel === "avg"; P.dot(a, b, CHAIN.includes(n) ? 12 : 6, CHAIN.includes(n) ? c("bg") : sel === "avg" ? col : c("panel-2"), on ? col : c("control"), 2); if (CHAIN.includes(n)) P.text(n, a, b + 0.5, { size: 12, bold: true, align: "center", base: "middle", halo: false }); });
      const [ax, ay] = at("A1"); if (sel !== "avg") { P.dot(ax, ay, 12, sel === "uni" ? col : c("bg"), c("ink"), 2); P.text("A1", ax, ay + 0.5, { size: 12, bold: true, align: "center", base: "middle", color: sel === "uni" ? c("bg") : c("ink"), halo: false }); }
      P.text({ uni: "every electrode − A1", bi: "electrode − its neighbor", avg: "every electrode − mean of all" }[sel], x, y + R + 32, { align: "center", bold: true, size: 15 });
      const raw = NAMES.map((n) => POT[n].map((v, i) => v - A[i])), I = (n) => NAMES.indexOf(n); let tr;
      if (sel === "uni") tr = CHAIN.map((n) => [n + " − A1", raw[I(n)]]); if (sel === "bi") tr = CHAIN.slice(0, 4).map((n, i) => [n + " − " + CHAIN[i + 1], raw[I(n)].map((v, j) => v - raw[I(CHAIN[i + 1])][j])]); if (sel === "avg") { const q = D.averageReference(raw); tr = CHAIN.map((n) => [n + " − mean", q[I(n)]]); }
      const x0 = small ? 14 : 2 * R + 92, w = W - x0 - 14, y0 = small ? 292 : 14, h = (small ? 258 : 322) / tr.length;
      tr.forEach(([n, d], i) => { const b = { x: x0 + 88, y: y0 + i * h + 2, w: w - 88, h: h - 5 }; P.rect(b.x, b.y, b.w, b.h, c("panel"), null, 5); P.plot(b, d, [-62, 50], col, { w: 1.9 }); P.text(n, x0, b.y + b.h / 2, { size: 14, bold: true, base: "middle" }); });
      Bio.caption(this.f, `<strong>${{ uni: "Unipolar (common reference)", bi: "Bipolar", avg: "Average reference" }[sel]}</strong>` + { uni: s.r ? "The reference picks up the heart. Because it is subtracted from every channel, the same peaks appear in <b>all</b> channels, upside down." : "All channels use the same reference electrode, here A1 at the ear. Each line shows one place against the same point.", bi: s.r ? "The peaks are gone. Both neighbors had the same reference, so the subtraction cancels it." : "Each channel is the difference of two neighbors. It shows what is local. What both have in common disappears.", avg: s.r ? "The peaks are gone here too. They were the same in all channels, so they were part of the average." : "The mean of all electrodes is subtracted from every channel. No single electrode decides." }[sel]);
    },
  });
  if (mont) { Bio.choice(mont, { key: "m", label: "Montage", value: "uni", options: [["uni", "Unipolar"], ["bi", "Bipolar"], ["avg", "Average reference"]] }); Bio.toggle(mont, { key: "r", label: "The reference electrode also picks up the heartbeat", value: false }); }

  /* ---------- 7. the set-up ---------- */
  Bio.stepper("g-setup", {
    height: (W) => (W < 560 ? 400 : 330),
    steps: [
      { t: "the monitor shows a stimulus", c: "A stimulus is something the person reacts to, for example a picture or a sound. The first monitor shows it." },
      { t: "the brain reacts", c: "The person sees it. The electrodes on the head pick up the reaction." },
      { t: "the amplifier", c: "It makes the signals bigger and passes them on." },
      { t: "the computer records", c: "The PC with the EEG software stores and shows the channels. It also controls the first monitor, so it knows exactly when each stimulus came. Then the loop starts again." },
    ],
    draw(P, k, p) {
      const { c, W } = P, small = W < 560, xs = small ? [W * 0.74, W * 0.24] : [W * 0.72, W * 0.26], yT = 92, yB = small ? 288 : 236, on = (i) => k === i, B = [[xs[0], yB], [xs[1], yB], [xs[1], yT], [xs[0], yT]], bw = small ? 118 : 150, bh = 90;
      const name = ["1. monitor for stimuli", "2. patient", "3. EEG amplifier", "4. PC with software"];
      B.forEach(([x, y], i) => {
        const hot = on(i), ln = hot ? c("c-signal") : c("ink"), lw = hot ? 4 : 2;
        if (i === 1) { P.path(smooth([[x - 30, y + 44], [x - 26, y + 18], [x - 38, y - 2], [x - 30, y - 34], [x, y - 46], [x + 32, y - 34], [x + 36, y - 8], [x + 46, y + 8], [x + 36, y + 14], [x + 34, y + 32], [x + 16, y + 36], [x + 16, y + 46]]), ln, lw, false, c("panel")); for (const [a, b] of [[-28, -28], [-12, -42], [8, -44], [26, -36], [-36, -10]]) P.dot(x + a, y + b, 5, c("c-signal"), c("bg"), 1.5); P.dot(x + 26, y - 8, 2.6, c("ink")); }
        else { P.rect(x - bw / 2, y - bh / 2, bw, bh, c("panel"), ln, 8, lw); if (i === 0) { P.dot(x + (hot ? Math.sin(p * 9) * 34 : 0), y, 13, c("ink-2")); P.text("+", x, y - 24, { bold: true, size: 18, align: "center", halo: false }); } if (i === 2) for (let q = 0; q < 10; q++) P.dot(x - 48 + (q % 5) * 24, y - 10 + Math.floor(q / 5) * 22, 5.5, c("bg"), c("ink"), 1.5); if (i === 3) for (let q = 0; q < 3; q++) P.plot({ x: x - bw / 2 + 8, y: y - 40 + q * 26, w: bw - 16, h: 28 }, POT[["Fz", "Cz", "O1"][q]].slice(0, 200), [-34, 34], c("c-signal"), { w: 1.5, upto: hot ? Math.max(0.02, p) : 1 }); }
        P.text(small ? name[i].replace("monitor for stimuli", "monitor for\nstimuli").replace("EEG amplifier", "EEG\namplifier").replace("PC with software", "PC with\nsoftware") : name[i], x, i < 2 ? y + 70 : small ? y - 78 : y - 60, { align: "center", bold: true, size: 15 });
      });
      const A = [[[xs[0] - bw / 2 - 8, yB], [xs[1] + 58, yB]], [[xs[1], yB - 56], [xs[1], yT + bh / 2 + 6]], [[xs[1] + bw / 2 + 6, yT], [xs[0] - bw / 2 - 6, yT]], [[xs[0], yT + bh / 2 + 6], [xs[0], yB - bh / 2 - 6]]];
      A.forEach(([a, b], i) => { P.arrow(...a, ...b, on(i) ? c("c-signal") : c("control"), on(i) ? 4 : 2.2, 11); if (on(i) && p < 1) P.dot(lerp(a[0], b[0], p), lerp(a[1], b[1], p), 7, c("c-signal"), c("bg"), 2); });
      if (!small) { const m = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; let q = m(...A[0]); P.text("eyes and ears", q[0], q[1] - 12, { size: 14, align: "center" }); q = m(...A[1]); P.text("electrode\ncables", q[0] + 14, q[1], { size: 14 }); q = m(...A[2]); P.text("bigger signal", q[0], q[1] - 12, { size: 14, align: "center" }); q = m(...A[3]); P.text("next\nstimulus", q[0] + 14, q[1], { size: 14 }); }
    },
  });

  /* ---------- 8. noise gallery ---------- */
  const NF = 250, NS = 4, CLEAN = D.eeg(NF, NS, 17, { delta: 3, theta: 4, alpha: 9, beta: 3 }), nr = D.rng(3);
  const g = (t, m, s) => Math.exp(-0.5 * ((t - m) / s) ** 2);
  const ART = {
    none: ["Clean EEG", "Small, irregular waves. Remember this picture; everything else is compared with it.", () => 0],
    move: ["Electrode or cable movement", "A sudden jump, then a slow return. The movement disturbs the balance between metal, gel and skin, and this makes its own voltage.", (t) => (t < 1.2 ? 0 : 95 * Math.exp(-(t - 1.2) / 0.32)) - (t < 2.7 ? 0 : 75 * Math.exp(-(t - 2.7) / 0.25))],
    sweat: ["Sweat", "The whole line sways slowly up and down. Sweat changes the balance under the electrode, and this moves the baseline.", (t) => 48 * Math.sin(2 * Math.PI * 0.3 * t + 0.6) + 14 * Math.sin(2 * Math.PI * 0.55 * t)],
    heart: ["Heart", "A sharp peak that comes back about every 0.8 s, with the heartbeat. Here it is drawn larger than usual: the heart is far away, so the real one is very small.", (t) => [0.3, 1.1, 1.9, 2.7, 3.5].reduce((a, m) => a + 62 * g(t, m, 0.013) - 16 * g(t, m + 0.03, 0.012), 0)],
    eye: ["Eye blink", "A big, smooth bump. It is largest at the front of the head, near the eyes.", (t) => 105 * g(t, 0.9, 0.09) + 95 * g(t, 2.6, 0.1)],
    mains: ["Power line", "Fast, even fuzz at 50 Hz over the whole recording. It comes from cables and lamps.", (t) => 26 * Math.sin(2 * Math.PI * 50 * t)],
  };
  const noi = Bio.figure("g-noise", {
    height: (W) => (W < 560 ? 236 : 250),
    draw(P, s) {
      const { c, W } = P, b = { x: 14, y: 34, w: W - 28, h: 176 }, N = NF * NS * 4, f = ART[s.k][2], d = Array.from({ length: N }, (_, i) => { const t = (i / N) * NS, u = t * NF, j = Math.floor(u); return lerp(CLEAN[j] || 0, CLEAN[j + 1] || 0, u - j) + f(t); });
      P.text(ART[s.k][0], 14, 22, { bold: true, size: 17 }); P.rect(b.x, b.y, b.w, b.h, c("panel"), null, 6); P.plot(b, d, [-105, 125], c("c-signal"), { w: 1.7 });
      const px = b.w / NS, uy = (50 / 230) * b.h, X = W - 34; P.line(X, b.y + b.h - 12, X, b.y + b.h - 12 - uy, c("ink"), 2.5); P.text("50 µV", X - 8, b.y + b.h - 12 - uy / 2, { size: 14, align: "right", base: "middle" }); P.line(b.x, b.y + b.h + 10, b.x + px, b.y + b.h + 10, c("ink"), 2.5); P.text("1 s", b.x + px + 8, b.y + b.h + 15, { size: 14 });
      Bio.caption(this.f, `<strong>${ART[s.k][0]}</strong>${ART[s.k][1]}`);
    },
  });
  if (noi) Bio.choice(noi, { key: "k", label: "Type of noise", value: "none", options: [["none", "Clean"], ["move", "Movement"], ["sweat", "Sweat"], ["heart", "Heart"], ["eye", "Eye blink"], ["mains", "Power line"]] });

  /* ---------- 8. the eye as a battery ---------- */
  const eye = Bio.figure("g-eye", {
    height: (W) => (W < 560 ? 420 : 300),
    draw(P, s) {
      const { c, W } = P, small = W < 560, x = small ? W * 0.44 : 200, y = small ? 186 : 178, R = 74, a = (-s.a * Math.PI) / 180, V = Math.round(110 * Math.sin((s.a * Math.PI) / 180));
      /* forehead with electrode, seen from the side; the person looks to the right */
      P.path(smooth([[x - 30, 14], [x + 44, 24], [x + 84, 62], [x + 96, 96], [x + 88, 116]]), c("ink"), 2.5);
      const ex = x + 72, ey = 44; P.ctx.save(); P.ctx.translate(ex, ey); P.ctx.rotate(0.85); P.rect(-17, -13, 34, 12, c("ink"), null, 3); P.ctx.restore(); P.text(small ? "electrode\nFp1" : "electrode Fp1", ex + 22, ey - 12, { bold: true, size: 15 });
      const at = (r, t) => [x + r * Math.cos(a + t), y + r * Math.sin(a + t)];
      P.dot(x, y, R, c("bg"), c("ink"), 2.5); P.ctx.save(); P.ctx.translate(x, y); P.ctx.rotate(a); P.ctx.beginPath(); P.ctx.ellipse(R * 0.86, 0, 20, 34, 0, -Math.PI / 2, Math.PI / 2); P.ctx.fillStyle = c("panel-2"); P.ctx.fill(); P.ctx.strokeStyle = c("ink"); P.ctx.lineWidth = 2.5; P.ctx.stroke(); P.ell(R * 0.66, 0, 10, 22, c("panel-2"), c("ink"), 2); P.path([[-R + 2, -9], [-R - 24, -9], [-R - 24, 9], [-R + 2, 9]], c("ink"), 2, false, c("panel")); P.ctx.restore();
      for (const t of [-0.42, -0.14, 0.14, 0.42]) P.text("+", ...at(R + 34 - Math.abs(t) * 20, t), { bold: true, size: 20, align: "center", base: "middle" }); for (const t of [-0.7, -0.35, 0.35, 0.7]) P.text("−", ...at(R - 14, Math.PI + t), { bold: true, size: 20, align: "center", base: "middle" });
      if (small) P.text("back (retina): −     front (cornea): +", 14, 300, { size: 14 }); else { P.text("retina\n(back): −", 14, 74, { size: 14 }); P.text("cornea\n(front): +", x + 118, y + 62, { size: 14 }); }
      const gx = small ? 20 : W * 0.58, gw = small ? W - 40 : W * 0.42 - 20, gy = small ? 372 : 182, X = (v) => gx + gw / 2 + (v / 110) * (gw / 2); P.text(`At Fp1: ${V > 0 ? "+" : ""}${neg(V)} µV`, small ? 20 : gx, gy - 36, { bold: true, size: small ? 18 : 22 }); P.line(gx, gy, gx + gw, gy, c("line"), 10); P.line(X(0), gy, X(V) + (V === 0 ? 0.1 : 0), gy, c("c-signal"), 10); P.line(X(0), gy - 12, X(0), gy + 12, c("ink"), 2); P.text("−", gx, gy + 28, { size: 16 }); P.text("0", X(0), gy + 28, { size: 14, align: "center" }); P.text("+", gx + gw, gy + 28, { size: 16, align: "right" });
      Bio.caption(this.f, `<strong>${s.a === 0 ? "Looking straight ahead" : s.a > 0 ? "Eye turned up" : "Eye turned down"}</strong>${s.a === 0 ? "This is the starting point. The battery is there, but it does not move." : s.a > 0 ? "The positive front comes closer to the forehead, so Fp1 becomes positive. This also happens when you close your eyes: the eyeball rolls up (Bell's phenomenon)." : "The positive front moves away from the forehead, so Fp1 becomes negative."}`);
    },
  });
  if (eye) Bio.slider(eye, { key: "a", label: "Direction of the eye", min: -40, max: 60, step: 5, value: 0, fmt: (v) => (v === 0 ? "straight" : v > 0 ? v + "° up" : -v + "° down") });

  /* ---------- 8. hum from a cable ---------- */
  const mains = Bio.figure("g-mains", {
    height: (W) => (W < 560 ? 400 : 320),
    draw(P, s) {
      const { c, W } = P, small = W < 560, x = small ? W * 0.5 : W * 0.34, y = 150, C1 = s.c, Z = 1 / (2 * Math.PI * 50 * C1 * 1e-12), V = s.g ? (220 * 1000) / Math.hypot(1000, Z) : (220 * C1) / (C1 + 20), lx = small ? 30 : 54, wx = small ? W - 24 : W * 0.6;
      /* person */
      P.dot(x, 60, 21, c("panel"), c("ink"), 2.5); P.path(smooth([[x - 9, 82], [x - 34, 92], [x - 42, 118], [x - 50, 186], [x - 38, 188], [x - 25, 128], [x - 22, 190], [x - 24, 276], [x - 5, 276], [x, 200], [x + 5, 276], [x + 24, 276], [x + 22, 190], [x + 25, 128], [x + 38, 188], [x + 50, 186], [x + 42, 118], [x + 34, 92], [x + 9, 82]]), c("ink"), 2.5, false, c("panel"));
      P.line(small ? 6 : 14, 280, wx + 6, 280, c("ink"), 3); P.line(wx, 20, wx, 280, c("ink"), 3); P.text("wall, floor", wx - 8, 270, { size: 14, align: "right", color: c("ink-2") });
      P.line(lx, 40, lx, 240, c("c-noise"), 8); P.text("220 V", lx - (small ? 22 : 24), 28, { bold: true, size: 15 });
      const cap = (a, b, yy, t, col, tx) => { const m = (a + b) / 2; P.line(a, yy, m - 5, yy, col, 2.2); P.line(m + 5, yy, b, yy, col, 2.2); P.line(m - 5, yy - 15, m - 5, yy + 15, col, 3.5); P.line(m + 5, yy - 15, m + 5, yy + 15, col, 3.5); P.text(t, tx ?? m, yy - 23, { size: 14, bold: true, align: "center" }); };
      cap(lx + 5, x - 40, y, C1 + " pF", c("c-noise")); if (!s.g) cap(x + 40, wx, y, "20 pF", c("ink"));
      else { const gx = x + (wx - x) * 0.62; P.path([[x + 18, 48], [gx, 48], [gx, 96]], c("ink"), 2.5); P.path([[gx, 96], [gx - 8, 101], [gx + 8, 110], [gx - 8, 119], [gx + 8, 128], [gx, 133]], c("ink"), 2.5); P.line(gx, 133, gx, 180, c("ink"), 2.5); for (let i = 0; i < 3; i++) P.line(gx - 15 + i * 5, 180 + i * 6, gx + 15 - i * 5, 180 + i * 6, c("ink"), 3); P.text("ground\nelectrode", gx, 212, { size: 14, align: "center", bold: true }); P.text("1 kΩ", gx + 13, 119, { size: 14 }); }
      const t = V >= 1 ? V.toFixed(0) + " V" : V >= 0.001 ? (V * 1000).toFixed(1) + " mV" : (V * 1e6).toFixed(0) + " µV", r = V / 20e-6, rt = r >= 1e5 ? (r / 1e6).toFixed(1) + " million" : r < 10 ? r.toFixed(1) : String(Math.round(r));
      if (small) { P.text(`Hum on the body: ${t}`, 14, 322, { bold: true, size: 19 }); P.text(`${rt} times an EEG of 20 µV`, 14, 350, { size: 15 }); } else { const tx = W * 0.65; P.text("Hum on the body", tx, 92, { bold: true, size: 17 }); P.text(t, tx, 138, { bold: true, size: 38, color: c("c-noise") }); P.text(`${rt} times\nan EEG of 20 µV`, tx, 172, { size: 16 }); }
      Bio.caption(this.f, s.g ? `<strong>With a ground electrode: ${t}</strong>The hum now has an easy way to the ground. It is far smaller, but still larger than the EEG. The differential amplifier removes the rest.` : `<strong>220 V × ${C1} / (${C1} + 20) = ${t}</strong>The person stands between the cable and the ground like the middle of two capacitors in a row. ${C1 === 2 ? "This is the example of the slide: 1 m from the cable." : C1 < 2 ? "Farther from the cable the coupling is weaker." : "Closer to the cable the coupling is stronger."}`);
    },
  });
  if (mains) { Bio.slider(mains, { key: "c", label: "Coupling to the cable", min: 0.5, max: 6, step: 0.5, value: 2, fmt: (v) => v + " pF" + (v === 2 ? " (1 m away)" : v < 2 ? " (farther)" : " (closer)") }); Bio.toggle(mains, { key: "g", label: "Ground electrode on the person", value: false }); }
})();
