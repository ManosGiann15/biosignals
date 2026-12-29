/* EEG figures for sections 9 and 10: pre-processing, ICA, cleaning, features. */
(function () {
  "use strict";
  const { lerp, clamp, part } = Bio, D = DSP, E = Bio.E1020;
  const neg = (s) => String(s).replace("-", "−");

  /* ---------- 9. sampling ---------- */
  const rate = Bio.figure("g-rate", {
    height: 236,
    draw(P, s) {
      const { c, W } = P, b = { x: 14, y: 40, w: W - 28, h: 160 }, F = 10, T = 0.6, X = (t) => b.x + (t / T) * b.w, Y = (v) => b.y + b.h / 2 - v * 62, f = (t) => Math.sin(2 * Math.PI * F * t + 0.7);
      P.rect(b.x, b.y, b.w, b.h, c("panel"), null, 6); P.path(Array.from({ length: 400 }, (_, i) => [X((i / 399) * T), Y(f((i / 399) * T))]), c("c-noise"), 2);
      const al = Math.abs(F - Math.round(F / s.f) * s.f), n = Math.floor(T * s.f + 1e-9), ok = s.f > 2 * F;
      /* the slowest wave that fits the samples */
      P.path(Array.from({ length: 400 }, (_, i) => { const t = (i / 399) * T, k = Math.round(F / s.f), v = Math.sin(2 * Math.PI * (F - k * s.f) * t + 0.7); return [X(t), Y(v)]; }), ok ? c("c-signal") : c("bad"), 3);
      for (let i = 0; i <= n; i++) P.dot(X(i / s.f), Y(f(i / s.f)), 6, c("ink"), c("bg"), 2);
      P.text("gray: the real 10 Hz wave", 14, 22, { size: 14, color: c("ink-2") }); P.text(P.small ? "dots: samples" : "dots: samples; colored line: what the computer sees", W - 14, 22, { size: 14, align: "right" }); P.text(T + " s", W - 14, 220, { size: 14, align: "right", color: c("ink-2") });
      Bio.caption(this.f, ok ? `<strong>${s.f} Hz is more than 2 × 10 Hz: correct</strong>The computer sees the right wave, 10 Hz.` : s.f === 20 ? "<strong>Exactly 20 Hz: the limit</strong>Only two samples per wave. It can go wrong: the samples may hit the wave at bad moments. In practice you take more." : `<strong>${s.f} Hz is less than 2 × 10 Hz: wrong</strong>The computer sees a wave of ${al} Hz that does not exist. This error is called aliasing.`);
    },
  });
  if (rate) Bio.slider(rate, { key: "f", label: "Sampling frequency", min: 8, max: 80, value: 50, fmt: (v) => v + " Hz" });

  /* ---------- 9. filter ---------- */
  const FS = 256, SEC = 8, base = D.eeg(FS, SEC, 24, { delta: 4, theta: 4, alpha: 8, beta: 3 }), RAW = base.map((v, i) => { const t = i / FS; return v + 26 * Math.sin(2 * Math.PI * 0.25 * t) + 15 * Math.sin(2 * Math.PI * 50 * t); });
  const band = (x, lo, hi) => { let y = x; if (lo > 0) y = D.filter(D.filter(y, "high", lo, FS), "high", lo, FS); if (hi < 100) y = D.filter(D.filter(y, "low", hi, FS), "low", hi, FS); return y; };
  const filt = Bio.figure("g-filt", {
    height: (W) => (W < 560 ? 430 : 400),
    draw(P, s) {
      const { c, W } = P, y = band(RAW, s.lo, s.hi), cut = (d) => d.slice(FS * 2, FS * 5), w = W - 28;
      [["Before", RAW, c("c-noise")], ["After the filter", y, c("c-signal")]].forEach(([n, d, col], i) => { const b = { x: 14, y: 28 + i * 122, w, h: 88 }; P.rect(b.x, b.y, b.w, b.h, c("panel"), null, 6); P.plot(b, cut(d), [-62, 62], col, { w: 1.7 }); P.text(n, 14, b.y - 8, { bold: true, size: 15 }); });
      const b = { x: 14, y: 290, w, h: P.small ? 84 : 66 }, X = (f) => b.x + (f / 60) * w, sp = (d) => { const q = D.psd(d, FS, 512); return q.p.slice(0, 121).map((v) => Math.log10(v + 1e-3)); };
      P.text("Frequencies in the signal", 14, b.y - 10, { bold: true, size: 15 }); const lo = X(s.lo), hi = X(Math.min(60, s.hi)); P.rect(b.x, b.y, w, b.h, c("panel"), null, 0); P.rect(lo, b.y, hi - lo, b.h, c("panel-2"), null, 0); P.text(P.small ? "kept" : "passband: kept", (lo + hi) / 2, b.y + 16, { size: 14, align: "center", halo: false });
      P.plot(b, sp(RAW), [-3, 3.4], c("c-noise"), { w: 1.8 }); P.plot(b, sp(y), [-3, 3.4], c("c-signal"), { w: 2.4 }); for (const f of P.small ? [0, 20, 40, 60] : [0, 10, 20, 30, 40, 50, 60]) P.text(f + (f === 60 ? " Hz" : ""), X(f), b.y + b.h + 18, { size: 14, align: f === 0 ? "left" : f === 60 ? "right" : "center", color: c("ink-2") });
      const dr = s.lo >= 0.5, hu = s.hi <= 45; Bio.caption(this.f, `<strong>Passband ${s.lo}–${s.hi} Hz${s.lo === 1 && s.hi === 35 ? ", as on slide 50" : ""}</strong>${dr ? "The slow wave is gone. " : "The slow wave is still there: it is below 0.5 Hz. "}${hu ? "The 50 Hz hum is gone or much smaller." : "The 50 Hz hum is still there."}${s.lo > 7 || s.hi < 13 ? " But now a part of the brain signal is cut away too." : ""}`);
    },
  });
  if (filt) { Bio.slider(filt, { key: "lo", label: "Lower cut-off", min: 0, max: 10, step: 0.5, value: 1, fmt: (v) => (v ? v + " Hz" : "none") }); Bio.slider(filt, { key: "hi", label: "Upper cut-off", min: 10, max: 70, step: 5, value: 35, fmt: (v) => v + " Hz" }); }

  /* ---------- 9. FIR and IIR ---------- */
  Bio.figure("g-fir", {
    height: (W) => (W < 560 ? 420 : 200),
    draw(P) {
      const { c, W } = P, small = W < 560, w = small ? W - 28 : (W - 60) / 3;
      const N = 24, imp = Array.from({ length: N }, (_, i) => (i === 3 ? 1 : 0)), fir = Array.from({ length: N }, (_, i) => (i >= 3 && i < 10 ? [0.12, 0.3, 0.5, 0.6, 0.5, 0.3, 0.12][i - 3] : 0)), iir = Array.from({ length: N }, (_, i) => (i >= 3 ? 0.66 * Math.pow(0.82, i - 3) : 0));
      [["In: one short pulse", imp, "ink"], ["Out of a FIR filter", fir, "c-signal"], ["Out of an IIR filter", iir, "c-signal"]].forEach(([n, d, col], i) => {
        const b = { x: small ? 14 : 14 + i * (w + 16), y: 34 + (small ? i * 136 : 0), w, h: 80 }; P.text(n, b.x, b.y - 10, { bold: true, size: 15 }); P.rect(b.x, b.y, b.w, b.h, c("panel"), null, 6);
        d.forEach((v, j) => { const x = b.x + 10 + (j / (N - 1)) * (w - 20); P.line(x, b.y + b.h - 10, x, b.y + b.h - 10 - v * 58, c(col), 2.5); P.dot(x, b.y + b.h - 10 - v * 58, 3, c(col)); });
        P.text(["", "stops: exactly zero after a while", "fades, but never exactly zero"][i], b.x, b.y + b.h + 20, { size: 14, color: c("ink-2") });
      });
    },
  });

  /* ---------- 9. detrending ---------- */
  const TB = D.eeg(128, 6, 31, { delta: 5, theta: 4, alpha: 8, beta: 3 });
  const tr = Bio.figure("g-trend", {
    height: 330,
    draw(P, s) {
      const { c, W } = P, d = TB.map((v, i) => v + 20 + (s.b * i) / 128 - s.b * 3), l = D.line(d), out = D.detrend(d), w = W - 28;
      const b = { x: 14, y: 30, w, h: 150 }, R = [-85, 125]; P.rect(b.x, b.y, w, b.h, c("panel"), null, 6); const q = P.plot(b, d, R, c("c-noise"), { w: 1.8 }); P.line(b.x, q.Y(l.a), b.x + w, q.Y(l.a + l.b * (d.length - 1)), c("ink"), 3, [8, 6]); P.text("Before, with the least-squares line", 14, 20, { bold: true, size: 15 });
      const b2 = { x: 14, y: 218, w, h: 78 }; P.text("After: signal − line", 14, 208, { bold: true, size: 15 }); P.rect(b2.x, b2.y, w, b2.h, c("panel"), null, 6); P.line(14, b2.y + 39, 14 + w, b2.y + 39, c("line"), 1); P.plot(b2, out, [-42, 42], c("c-signal"), { w: 1.8 }); P.text("6 s", W - 14, 318, { size: 14, align: "right", color: c("ink-2") });
      const sl = l.b * 128; Bio.caption(this.f, `<strong>Line found: ${Math.abs(sl) < 0.05 ? "0.0" : neg(sl.toFixed(1))} µV per second</strong>${s.b === 0 ? "There is almost no trend, so the line is flat. Only the constant part is removed." : "The line follows the slow drift, not the fast waves. After the subtraction the signal swings around zero again."}`);
    },
  });
  if (tr) Bio.slider(tr, { key: "b", label: "Drift", min: -25, max: 25, value: 18, fmt: (v) => neg(v) + " µV per second" });

  /* ---------- 9. the pipeline of slides 49 and 50 ---------- */
  const PF = 1024, PS = 4, PC = ["Fp1", "F3", "C3", "P3", "O1", "O2"];
  const pr = D.rng(7), REFN = D.eeg(PF, PS, 77, { delta: 14, theta: 8, beta: 8 }), pipe0 = PC.map((n, j) => {
    const own = D.eeg(PF, PS, 60 + j, { delta: 3, theta: 4, alpha: n[0] === "O" ? 9 : 4, beta: 3 }), slope = [7, -6, 9, -8, 5, -7][j], blink = Math.exp(-((E[n][1] + 0.76) ** 2) / 0.18);
    return own.map((v, i) => { const t = i / PF; return v + slope * (t - PS / 2) + 10 * Math.sin(2 * Math.PI * 50 * t + j) + REFN[i] + 60 * blink * Math.exp(-0.5 * ((t - 2.1) / 0.09) ** 2); });
  });
  const cut = (X) => X.map((x) => x.filter((_, i) => i % 4 === 0)), p1 = cut(pipe0.map((x) => D.filter(D.filter(x, "low", 100, PF), "low", 100, PF))), p2 = D.averageReference(p1), p3 = p2.map(D.detrend), p4 = p3.map((x) => D.bandpass(x, 1, 35, 256)), PIPE = [pipe0, p1, p2, p3, p4];
  Bio.stepper("g-pipe", {
    height: 384,
    steps: [
      { t: "the raw signal", c: "Everything is in it: brain, power line hum, drift, a noisy reference and a blink. You cannot read it yet." },
      { t: "resample to 256 Hz", c: "Fewer points per second. The picture looks almost the same, but there are four times fewer numbers here, so everything after it is faster." },
      { t: "re-reference to the average", c: "The noise that all channels had in common disappears." },
      { t: "detrend", c: "Each channel's straight drift is subtracted. All lines now swing around zero." },
      { t: "filter, 1–35 Hz (FIR)", c: "Slow waves and the 50 Hz hum are gone. Now you can see the waves at the back of the head (O1, O2). The blink at the front is still there: its frequencies are inside the passband. That is the job of ICA." },
    ],
    draw(P, k, p) {
      const { c, W } = P, x0 = 48, w = W - x0 - 14, h = 340 / 6, a = PIPE[Math.max(0, k - 1)], b = PIPE[k], q = k ? p : 1;
      P.rect(x0, 6, w, 346, c("panel"), null, 6);
      PC.forEach((n, i) => { const bx = { x: x0, y: 9 + i * h - 16, w, h: h + 32 }; P.text(n, 10, 9 + (i + 0.5) * h, { bold: true, size: 15, base: "middle" }); P.clip(x0, 6, w, 346, () => { if (q < 1) P.alpha(1 - q, () => P.plot(bx, a[i], [-60, 60], c("c-noise"), { w: 1.3 })); P.alpha(q, () => P.plot(bx, b[i], [-60, 60], k === 4 ? c("c-signal") : c("c-noise"), { w: k === 4 ? 1.8 : 1.3 })); }); });
      P.text(`${b[0].length.toLocaleString("en-US")} numbers per channel`, x0, 374, { size: 14, color: c("ink-2") }); P.text(PS + " s", W - 14, 374, { size: 14, align: "right", color: c("ink-2") });
    },
  });

  /* ---------- 10. ICA, computed for real ---------- */
  const IF = 128, IS = 6, IN = IF * IS, tt = Array.from({ length: IN }, (_, i) => i / IF), z = (x) => { const m = D.mean(x), r = D.rms(x.map((v) => v - m)); return x.map((v) => (v - m) / r); };
  const S0 = [z(D.eeg(IF, IS, 5, { alpha: 8, theta: 1 }).map((v, i) => v * (0.12 + Math.exp(-0.5 * ((tt[i] - 1.7) / 0.5) ** 2) + 1.1 * Math.exp(-0.5 * ((tt[i] - 4.4) / 0.45) ** 2)))), z(tt.map((t) => [0.9, 2.9, 4.1, 5.3].reduce((s, m) => s + Math.exp(-0.5 * ((t - m) / 0.09) ** 2), 0))), z(tt.map((t) => { let v = 0; for (let m = 0.35; m < IS; m += 0.8) v += Math.exp(-0.5 * ((t - m) / 0.016) ** 2); return v; }))];
  const MIX = [[4, 20, 4], [9, 9, 5], [15, 3, 4]], X0 = MIX.map((r) => tt.map((_, i) => r.reduce((s, a, j) => s + a * S0[j][i], 0))), ICA = D.ica(X0, 2);
  /* put the found components in the order of the sources, with the same sign, only to make them easy to compare */
  const ORD = S0.map((s) => { let best = 0, r = 0; ICA.S.forEach((q, j) => { const k = D.corr(s, q); if (Math.abs(k) > Math.abs(r)) { r = k; best = j; } }); return { j: best, sg: Math.sign(r), r: Math.abs(r) }; });
  const U = ORD.map((o) => ICA.S[o.j].map((v) => v * o.sg)), Ah = X0.map((_, m) => ORD.map((o) => ICA.A[m][o.j] * o.sg)), CLN = Ah.map((r) => tt.map((_, i) => r[0] * U[0][i] + r[2] * U[2][i]));
  Bio.icaCheck = ORD.map((o) => o.r);
  Bio.stepper("g-ica", {
    height: (W) => (W < 560 ? 540 : 330),
    steps: [
      { t: "the sources, s", c: "Three independent things happen at the same time: brain waves, eye blinks and the heartbeat. Normally you cannot see them separately." },
      { t: "they mix: x = A · s", c: "Every electrode picks up all three, each in a different amount. A is the mixing matrix: the table of these amounts. The signals x are all that we have." },
      { t: "ICA separates: u = W · x", c: "ICA looks for the unmixing matrix W. It assumes that the sources are statistically independent: one tells you nothing about the other. The components u look like the sources again." },
      { t: "remove the eye component", c: "The second component looks like the eye signal (EOG). So we set it to zero." },
      { t: "mix back", c: "The other components are put together again. The electrodes show the same brain waves, but without the blinks. No piece of the recording had to be thrown away." },
    ],
    draw(P, k, p) {
      const { c, W } = P, small = W < 560, col = ["c-nerve", "c-noise", "c-noise"].map(c), w = small ? W - 28 : (W - 28 - 2 * 74) / 3, y0 = 58;
      const box = (cx, cy, name, sub, L, on, extra = {}) => {
        P.alpha(on, () => {
          P.text(name, cx, cy - 26, { bold: true, size: 15 }); P.text(sub, cx, cy - 8, { size: 14, color: c("ink-2") });
          L.forEach(([n, d, cc, sc], i) => { const h = small ? 40 : 76, b = { x: cx, y: cy + i * (h + (small ? 4 : 9)), w, h }; P.rect(b.x, b.y, b.w, b.h, c("panel"), null, 5); P.plot(b, d, sc, cc, { w: 1.7 }); P.text(n, b.x + 6, b.y + 15, { size: 13, bold: true }); if (extra.cross === i) P.alpha(extra.a, () => { P.rect(b.x, b.y, b.w, b.h, c("panel")); P.line(b.x + 8, b.y + 8, b.x + b.w - 8, b.y + b.h - 8, c("bad"), 3.5); P.line(b.x + b.w - 8, b.y + 8, b.x + 8, b.y + b.h - 8, c("bad"), 3.5); P.text("eye: removed", b.x + b.w / 2, b.y + h / 2, { bold: true, align: "center", base: "middle", size: 15 }); }); });
        });
      };
      const pos = (i) => (small ? [14, y0 - 8 + i * 172] : [14 + i * (w + 74), y0]), R = [-4.5, 4.5], RX = [-75, 75], cl = (d) => d.map((v) => clamp(v, -4.4, 4.4));
      const srcN = ["brain", "eyes", "heart"], elN = ["Fp1", "C3", "O1"];
      box(...pos(0), "Sources s", "unknown in real life", S0.map((d, i) => [srcN[i], cl(d), col[i], R]), 1);
      if (k >= 1) box(...pos(1), k === 4 ? "Electrodes, cleaned" : "Electrodes x", k === 4 ? "without the eye component" : "what we record", (k === 4 ? CLN : X0).map((d, i) => [elN[i], d, c("c-signal"), RX]), k === 1 || k === 4 ? part(p, 0, 0.6) : 1);
      if (k >= 2) box(...pos(2), "Components u", "found by ICA", U.map((d, i) => [String(i + 1), cl(d), col[i], R]), k === 2 ? part(p, 0, 0.6) : 1, { cross: k >= 3 ? 1 : -1, a: k === 3 ? part(p, 0.1, 0.6) : 1 });
      if (!small) { const y = y0 + 122; const ar = (i, t, back) => { const x = 14 + i * (w + 74) + w; if (back) P.arrow(x + 66, y, x + 8, y, c("ink"), 3); else P.arrow(x + 8, y, x + 66, y, c("ink"), 3); P.text(t, x + 37, y - 14, { bold: true, align: "center", size: 17 }); }; if (k >= 1) ar(0, "A"); if (k >= 2) ar(1, k === 4 ? "back" : "W", k === 4); }
    },
  });

  /* ---------- 10. other cleaning steps ---------- */
  const CF = 128, CS = 5, CN = ["F3", "C3", "P3", "O1"], cr = D.rng(9), common = D.eeg(CF, CS, 90, { theta: 5, alpha: 7, beta: 2 }), CB = CN.map((n, j) => D.eeg(CF, CS, 91 + j, { theta: 3, alpha: 3, beta: 2 }).map((v, i) => v + common[i]));
  const BADN = Array.from({ length: CF * CS }, () => cr.normal() * 26), MUS = CB.map(() => Array.from({ length: CF * CS }, (_, i) => (i > 2 * CF && i < 3.2 * CF ? cr.normal() * 24 * Math.sin((Math.PI * (i / CF - 2)) / 1.2) : 0)));
  const TXT = {
    bad: ["Bad channel", "One electrode (C3) lost its contact. Its line shows only noise. Do not throw the whole recording away.", "The line of C3 is calculated from its neighbors, here the mean of F3 and P3. This is called interpolation. It is an estimate, not a measurement."],
    win: ["Noisy time window", "Between 2 and 3.2 s the person clenched the jaw. Muscle activity (EMG) covers all channels.", "The noisy window is cut out. Here the brain signal of that time is lost. That is the price."],
    bas: ["Baseline", "Before the stimulus (dashed line) the channels already sit above or below zero. So their heights cannot be compared.", "The mean of the time before the stimulus is subtracted from each channel. Now all of them start at zero."],
  };
  const cln = Bio.figure("g-clean", {
    height: 306,
    draw(P, s) {
      const { c, W } = P, x0 = 44, w = W - x0 - 14, h = 66, off = [16, -14, 20, -18], n = CF * CS;
      const evo = (i) => { const t = i / CF - 1; return t > 0 ? 24 * Math.exp(-0.5 * ((t - 0.35) / 0.1) ** 2) : 0; };
      let d = CB.map((x) => x.slice());
      if (s.k === "bad") d[1] = s.on ? d[0].map((v, i) => (v + d[2][i]) / 2) : BADN; if (s.k === "win") d = d.map((x, j) => x.map((v, i) => v + MUS[j][i])); if (s.k === "bas") d = d.map((x, j) => { const y = x.map((v, i) => 0.45 * v + evo(i) + off[j]), m = s.on ? D.mean(y.slice(0, CF)) : 0; return y.map((v) => v - m); });
      const wx = x0 + (2 / CS) * w, ww = (1.2 / CS) * w;
      CN.forEach((nm, i) => { const b = { x: x0, y: 8 + i * h, w, h: h - 5 }, hot = s.k === "bad" && i === 1; P.rect(b.x, b.y, b.w, b.h, c("panel"), hot ? c("ink") : null, 5, 2); if (s.k === "bas") P.line(b.x, b.y + b.h / 2, b.x + w, b.y + b.h / 2, c("control"), 1.2); P.clip(b.x, b.y, b.w, b.h, () => P.plot(b, d[i], [-52, 52], hot && !s.on ? c("bad") : c("c-signal"), { w: 1.8 })); P.text(nm, 10, b.y + b.h / 2, { bold: true, size: 15, base: "middle" }); });
      if (s.k === "win") { if (s.on) { P.rect(wx, 6, ww, 4 * h, c("bg")); P.text("removed", wx + ww / 2, 8 + 2 * h, { bold: true, align: "center", size: 15 }); } else P.rect(wx, 6, ww, 4 * h - 3, null, c("bad"), 4, 3); }
      if (s.k === "bas") { const x = x0 + w / CS; P.line(x, 6, x, 4 * h + 6, c("ink"), 2, [6, 5]); P.text("stimulus", x + 6, 4 * h + 24, { size: 14, bold: true }); }
      P.text(CS + " s", W - 14, 4 * h + 24, { size: 14, align: "right", color: c("ink-2") });
      Bio.caption(this.f, `<strong>${TXT[s.k][0]}: ${s.on ? "after" : "before"}</strong>${TXT[s.k][s.on ? 2 : 1]}`);
    },
  });
  if (cln) { Bio.choice(cln, { key: "k", label: "Step", value: "bad", options: [["bad", "Bad channel"], ["win", "Noisy window"], ["bas", "Baseline"]] }); Bio.toggle(cln, { key: "on", label: "Repair it", value: false }); }

  /* ---------- 10. a signal and its frequencies ---------- */
  const HF = [[3, 0.3], [10, 1.4], [20, 2.2]];
  const har = Bio.figure("g-harm", {
    height: (W) => (W < 560 ? 440 : 330),
    draw(P, s) {
      const { c, W } = P, small = W < 560, A = [s.a, s.b, s.d], w = small ? W - 28 : W * 0.6 - 20, T = 1;
      HF.forEach(([f, ph], i) => { const b = { x: 14, y: 24 + i * 52, w, h: 42 }; P.rect(b.x, b.y, b.w, b.h, c("panel"), null, 5); P.plot(b, Array.from({ length: 400 }, (_, j) => A[i] * Math.sin((2 * Math.PI * f * j) / 400 + ph)), [-21, 21], c("c-noise"), { w: 2 }); P.text(f + " Hz", b.x + 6, b.y + 15, { size: 14, bold: true }); });
      P.text("Three simple waves …", 14, 16, { bold: true, size: 15 }); P.text("… added together", 14, 202, { bold: true, size: 15 });
      const b = { x: 14, y: 210, w, h: 92 }; P.rect(b.x, b.y, b.w, b.h, c("panel"), null, 5); P.plot(b, Array.from({ length: 500 }, (_, j) => HF.reduce((v, [f, ph], i) => v + A[i] * Math.sin((2 * Math.PI * f * j) / 500 + ph), 0)), [-50, 50], c("c-signal"), { w: 2.4 }); P.text("1 s", 14 + w, 320, { size: 14, align: "right", color: c("ink-2") });
      const q = small ? { x: 14, y: 350, w, h: 60 } : { x: W * 0.6 + 26, y: 60, w: W * 0.4 - 42, h: 214 }; P.text(small ? "Its spectrum" : "Its spectrum:\nhow much of each frequency", q.x, q.y - (small ? 8 : 34), { bold: true, size: 15 }); P.line(q.x, q.y + q.h, q.x + q.w, q.y + q.h, c("ink"), 2);
      HF.forEach(([f], i) => { const x = q.x + (f / 24) * q.w, hh = (A[i] / 20) * (q.h - 6); P.rect(x - 9, q.y + q.h - hh, 18, hh, c("c-signal"), null, 3); P.text(f + (i === 2 ? " Hz" : ""), x, q.y + q.h + 18, { size: 14, align: "center" }); });
      const m = Math.max(...A), n = A.filter((v) => v === m).length; Bio.caption(this.f, m === 0 ? "<strong>All waves are zero</strong>No waves, no signal." : `<strong>${n > 1 ? "Several waves are equally strong" : `The ${HF[A.indexOf(m)][0]} Hz wave is the strongest`}</strong>In the sum it is hard to see which waves are inside. The spectrum shows it at once. A <b>rhythm</b> is a waveform in which certain frequencies dominate.`);
    },
  });
  if (har) for (const [k, i, v] of [["a", 0, 6], ["b", 1, 16], ["d", 2, 4]]) Bio.slider(har, { key: k, label: `Size of the ${HF[i][0]} Hz wave`, min: 0, max: 20, value: v, fmt: (q) => q + " µV" });

  /* ---------- 10. averaging of evoked potentials ---------- */
  const EP = Array.from({ length: 128 }, (_, i) => { const t = i / 128, b = (m, w) => Math.exp(-0.5 * ((t - m) / w) ** 2); return -11 * b(0.12, 0.025) + 14 * b(0.32, 0.055); });
  const TRY = [1, 2, 4, 9, 16, 36, 64, 100, 200], TRIAL = Array.from({ length: 200 }, (_, k) => D.eeg(128, 1, 300 + k, { delta: 4, theta: 4, alpha: 8, beta: 3 }).map((v, i) => v + EP[i]));
  const MEAN = TRY.map((M) => EP.map((_, i) => TRIAL.slice(0, M).reduce((a, r) => a + r[i], 0) / M));
  const avg = Bio.figure("g-avg", {
    height: 366,
    draw(P, s) {
      const { c, W } = P, M = TRY[s.m], w = W - 28, R = [-36, 36];
      P.text(P.small ? "Three single recordings" : "Three single recordings r₁, r₂, r₃", 14, 20, { bold: true, size: 15 });
      [0, 1, 2].forEach((k) => { const b = { x: 14, y: 30 + k * 50, w, h: 44 }; P.rect(b.x, b.y, b.w, b.h, c("panel"), null, 5); P.clip(b.x, b.y, b.w, b.h, () => P.plot(b, TRIAL[k], R, c("c-noise"), { w: 1.8 })); });
      const b = { x: 14, y: 218, w, h: 116 }; P.text(`Mean of ${M} recording${M > 1 ? "s" : ""}`, 14, 206, { bold: true, size: 15 }); P.rect(b.x, b.y, b.w, b.h, c("panel"), null, 5);
      let q; P.clip(b.x, b.y, b.w, b.h, () => { q = P.plot(b, MEAN[s.m], [-32, 32], c("c-signal"), { w: 2.8 }); }); const E1 = EP.map((v, i) => [b.x + (i / 127) * w, q.Y(v)]); for (let i = 0; i < 126; i += 4) P.path(E1.slice(i, i + 3), c("ink"), 2);
      P.text("dashed: the true evoked potential", W - 22, b.y + b.h - 8, { size: 14, align: "right" }); P.text("stimulus", 14, 354, { size: 14, color: c("ink-2") }); P.text("1 s", W - 14, 354, { size: 14, align: "right", color: c("ink-2") });
      const e = D.rms(MEAN[s.m].map((v, i) => v - EP[i]));
      Bio.caption(this.f, `<strong>M = ${M}: ${e.toFixed(1)} µV of noise ${e < 1.5 ? "are left" : "are still in the mean"}</strong>${M === 1 ? "One recording is mostly background EEG. You cannot see the answer to the stimulus." : e > 1.5 ? "The random part gets smaller. The answer to the stimulus begins to show." : "The random part has almost gone. The mean is nearly equal to s(t)."}`);
    },
  });
  if (avg) Bio.slider(avg, { key: "m", label: "Repetitions M", min: 0, max: TRY.length - 1, value: 0, fmt: (i) => String(TRY[i]) });

  /* ---------- 10. three ways to look ---------- */
  const ERP = D.curve([[-100, 0.32], [-70, -0.2], [-20, 0.1], [25, -0.22], [50, 0.16], [64, 0], [88, 0.42], [110, 0.14], [138, 0.3], [150, -0.1], [168, -1.05], [186, -0.4], [200, 0.2], [225, 1], [255, 1.92], [285, 0.9], [300, 0.36], [330, 0.32], [365, 0.52], [395, 0.26], [440, 0.4], [475, 0.2], [520, 0.55], [560, 0.6], [600, 0.55]]);
  const fea = Bio.figure("g-feat", {
    height: (W) => (W < 560 ? 420 : 330),
    draw(P, s) {
      const { c, W } = P, small = W < 560, b = { x: 46, y: 30, w: small ? W - 80 : W * 0.62 - 46, h: small ? 190 : 250 }, X = (t) => b.x + ((t + 100) / 700) * b.w, sg = s.up ? 1 : -1, Y = (v) => b.y + b.h * 0.5 + (sg * v * b.h) / 4.6, v = ERP(s.t);
      P.axis(b, { frame: true, xt: [0, 200, 400, 600].map((t) => [(t + 100) / 700, t + (t === 600 ? " ms" : "")]), yt: [-2, -1, 0, 1, 2].map((q) => [Y(q), neg(q)]), yl: "µV" }); P.line(b.x, Y(0), b.x + b.w, Y(0), c("line"), 1.2); P.line(X(0), b.y, X(0), b.y + b.h, c("ink"), 1.8, [6, 5]); P.text("stimulus", X(0) + 5, b.y + (s.up ? b.h - 8 : 14), { size: 14 });
      P.path(Array.from({ length: 351 }, (_, i) => [X(-100 + i * 2), Y(ERP(-100 + i * 2))]), c("c-signal"), 3); P.line(X(s.t), b.y, X(s.t), b.y + b.h, c("c-nerve"), 2); P.dot(X(s.t), Y(v), 7, c("c-nerve"), c("bg"), 2);
      /* scalp map: positive and negative field that follow the curve */
      const R = small ? 66 : 92, x = small ? W * 0.3 : W * 0.82, y = small ? 338 : 160; Bio.headTop(P, x, y, R, c("bg")); const f1 = (a, d) => Math.exp(-((a - 0.15) ** 2 + (d + 0.35) ** 2) / 0.22) - 0.55 * Math.exp(-((a + 0.4) ** 2 + (d - 0.55) ** 2) / 0.16), st = R / 15;
      for (let a = -R; a < R; a += st) for (let d = -R; d < R; d += st) { const m = [a + st / 2, d + st / 2]; if (Math.hypot(...m) > R - st * 0.6) continue; const q = clamp((f1(m[0] / R, m[1] / R) * v) / 1.9, -1, 1); if (Math.abs(q) > 0.02) P.alpha(Math.abs(q) * 0.85, () => P.rect(x + a, y + d, st + 0.6, st + 0.6, q > 0 ? c("c-myosin") : c("c-inh"))); }
      for (const n in E) if (n[0] !== "A") P.dot(x + E[n][0] * R, y + E[n][1] * R, 2.6, c("ink"));
      if (small) { P.text(`Scalp map\nat ${neg(s.t)} ms`, W * 0.58, 312, { bold: true, size: 15 }); P.text("red +, blue −", W * 0.58, 362, { size: 14 }); } else { P.text(`Scalp map at ${neg(s.t)} ms`, x, 34, { bold: true, size: 15, align: "center" }); P.text("red +, blue −", x, 280, { size: 14, align: "center" }); }
      const a = Math.abs(v) < 0.005 ? "0.0" : (v > 0 ? "+" : "−") + Math.abs(v).toFixed(1); Bio.caption(this.f, `<strong>${neg(s.t)} ms: ${a} µV</strong>${s.t < 0 ? "Before the stimulus there is no reaction, only small random waves." : s.t >= 150 && s.t <= 186 ? "A clear negative wave, about 170 ms after the stimulus." : s.t >= 215 && s.t <= 290 ? "The largest wave: positive, about 250 ms after the stimulus." : "No large wave at this moment."} ${s.up ? "Here negative is drawn <b>upward</b>, as on slide 55." : "Here positive is drawn upward."}`);
    },
  });
  if (fea) { Bio.slider(fea, { key: "t", label: "Time after the stimulus", min: -100, max: 600, step: 5, value: 170, fmt: (v) => neg(v) + " ms" }); Bio.toggle(fea, { key: "up", label: "Negative upward, as on the slide", value: true }); }
})();
