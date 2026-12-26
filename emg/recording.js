/* EMG figures for sections 6 to 8: recording the signal. */
(function () {
  "use strict";
  const { lerp, clamp, part } = Bio, D = DSP;
  const burst = (a, b, r = 0.08) => (t) => clamp((t - a) / r) * clamp((b - t) / r);

  /* ---------- 6. distance between electrodes ---------- */
  const NEAR = 8, FAR = 25; /* depth in mm of a target fiber and of a neighbor's fiber */
  const size = (ied, depth) => D.p2p(Array.from({ length: 240 }, (_, i) => D.sfap(i * 0.12, 72 - ied / 2, 72 + ied / 2, depth, { nmj: 40, len: 120, v: 4 })));
  const reach = (ied) => { const ref = size(ied, 5) * 0.012; let d = 5; while (size(ied, d) > ref) d += 0.25; return d; };
  const ied = Bio.figure("a-ied", {
    height: (W) => 170 + 34 * Math.min((W - 24) / 90, 5.4),
    draw(P, s) {
      const { c, W } = P, mm = Math.min((W - 24) / 90, 5.4), cx = W / 2, y0 = 74, d = s.d * 10, R = reach(d), x = 100 * size(d, FAR) / size(d, NEAR);
      P.rect(0, y0, W, 4 * mm, c("panel-2")); P.text("skin and fat", 10, y0 + 2 * mm, { size: 14, base: "middle", halo: false, color: c("ink-2") });
      const band = (a, b, name) => { P.rect(0, y0 + a * mm, W, (b - a) * mm, c("panel"), c("c-muscle"), 0, 1.5); for (let k = a + 2.2; k < b; k += 2.6) P.line(0, y0 + k * mm, W, y0 + k * mm, c("panel-2"), 3); P.text(name, 10, y0 + b * mm - 9, { bold: true, size: 14, color: c("c-muscle") }); };
      band(4.6, 17, "Target muscle"); band(19, 34, "Neighbor muscle");
      P.alpha(0.3, () => { P.ctx.save(); P.ctx.beginPath(); P.ctx.rect(0, y0, W, 260); P.ctx.clip(); P.ell(cx, y0, (d / 2 + R * 0.55) * mm, R * mm, c("c-signal")); P.ctx.restore(); });
      P.ctx.save(); P.ctx.beginPath(); P.ctx.rect(0, y0, W, 260); P.ctx.clip(); P.ell(cx, y0, (d / 2 + R * 0.55) * mm, R * mm, null, c("c-signal"), 2.5); P.ctx.restore();
      P.text("monitored volume", cx, y0 + 11 * mm, { align: "center", bold: true, color: c("c-signal") });
      for (const k of [-1, 1]) P.rect(cx + k * (d / 2) * mm - 5 * mm, y0 - 9, 10 * mm, 9, c("c-signal"), c("bg"), 3);
      const ya = y0 - 24; P.line(cx - (d / 2) * mm, ya, cx + (d / 2) * mm, ya, c("ink"), 2); for (const k of [-1, 1]) P.line(cx + k * (d / 2) * mm, ya - 5, cx + k * (d / 2) * mm, ya + 5, c("ink"), 2);
      P.text(`${s.d} cm, center to center`, cx, ya - 11, { align: "center", bold: true });
      const yb = y0 + 34 * mm + 34, w = W - 24;
      P.text(`Crosstalk: a fiber in the neighbor gives ${x.toFixed(1)}% of a target fiber's signal`, 12, yb, { size: 15, bold: true, max: w });
      const bh = yb + (P.width(`Crosstalk: a fiber in the neighbor gives ${x.toFixed(1)}% of a target fiber's signal`, 15, true) > w ? 32 : 12);
      P.rect(12, bh, w, 14, c("panel-2"), null, 4); P.rect(12, bh, (w * x) / 8, 14, c("c-noise"), null, 4);
      Bio.caption(this.f, `<strong>${s.d} cm between electrode centers</strong>${s.d <= 1 ? "Smallest volume, least crosstalk. The adhesive discs of the electrodes overlap at this distance (slide 23)." : s.d < 3 ? "A larger volume is monitored, and some signal from the neighbor gets in." : "The largest volume is monitored, but crosstalk is also the largest."}`);
    },
  });
  if (ied) Bio.slider(ied, { key: "d", label: "Distance between electrodes", min: 1, max: 4, step: 0.5, value: 2, fmt: (v) => v + " cm" });

  /* ---------- 7. the recording chain ---------- */
  const FS = 4000, N = 1200, r0 = D.rng(5);
  const emg1 = D.simulateEmg({ fs: FS, dur: 0.6, seed: 8, units: 16, drive: () => 0.55 }).slice(600, 600 + N);
  const k0 = 1 / Math.max(...emg1.map(Math.abs)), pure = emg1.map((v) => v * k0);
  const hum = pure.map((_, i) => 1.1 * Math.sin((2 * Math.PI * 50 * i) / FS + 0.6)), drift = pure.map((_, i) => 0.8 * Math.sin((2 * Math.PI * 1.7 * i) / FS + 0.4)), hiss = pure.map(() => 0.16 * r0.normal());
  const add = (...a) => a[0].map((_, i) => a.reduce((s, x) => s + x[i], 0));
  const st1 = add(pure, drift, hiss), st0 = add(st1, hum), st2 = D.filter(st1, "high", 20, FS), st3 = D.filter(D.filter(st2, "low", 450, FS), "low", 450, FS);
  const BOX = ["Electrodes", "Differential amplifier", "High-pass filter", "Low-pass filter", "A/D converter"];
  Bio.stepper("a-equip", {
    height: (W) => (W < 600 ? 430 : 350),
    steps: [
      { t: "electrodes", c: "Two active electrodes and a reference pick up the voltage. It is tiny (a few mV) and mixed with noise." },
      { t: "differential amplifier", c: "It subtracts the two inputs, which removes noise common to both, and makes the difference much larger." },
      { t: "high-pass filter", c: "It lets high frequencies pass and removes the very slow ones, such as the baseline drifting up and down." },
      { t: "low-pass filter", c: "It lets low frequencies pass and removes those above the signal band, such as electronic hiss." },
      { t: "A/D converter", c: "It measures the voltage at regular moments and turns it into numbers. A computer stores them." },
    ].map((s) => ({ ...s, ms: 1300 })),
    draw(P, k, p) {
      const { c, W } = P, vert = W < 600, bw = vert ? W - 28 : (W - 28) / 5 - 14;
      BOX.forEach((n, i) => {
        const x = vert ? 14 : 14 + i * ((W - 28 + 14) / 5), y = vert ? 10 + i * 40 : 20, h = vert ? 32 : 62, on = i === k;
        P.rect(x, y, bw, h, on ? c("ink") : c("panel"), on ? c("ink") : c("line"), 8);
        if (vert) P.text(n, x + 12, y + h / 2 + 1, { bold: on, base: "middle", color: on ? c("bg") : i < k ? c("ink") : c("ink-2"), halo: false });
        else { const two = P.width(n, 15, true) > bw - 10; P.text(n, x + bw / 2, y + (two ? 28 : 36), { bold: on, align: "center", max: bw - 8, color: on ? c("bg") : i < k ? c("ink") : c("ink-2"), halo: false }); if (i < 4) P.arrow(x + bw + 1, y + h / 2, x + bw + 13, y + h / 2, c("ink-2"), 2, 6); }
      });
      const b = { x: 14, y: vert ? 244 : 130, w: W - 28, h: 150 }, sig = [st0, st1, st2, st3, st3][k], Y = (v) => b.y + b.h / 2 - (v / 2.6) * (b.h / 2);
      P.text(["At the electrodes: a few mV, noisy", "After the amplifier: 50 Hz gone, larger", "After the high-pass filter: no slow drift", "After the low-pass filter: no hiss", "After the A/D converter: a list of numbers"][k], b.x, b.y - 10, { bold: true });
      P.line(b.x, Y(0), b.x + b.w, Y(0), c("line"), 1);
      const amp = k === 0 ? 0.55 : 1;
      if (k === 4) {
        const n = 170, cut = st3.slice(1010, 1010 + n), up = part(p, 0, 1);
        P.plot(b, cut, [-2.6, 2.6], c("line"), { w: 2 });
        for (let i = 0; i <= n * up; i += 4) { const x = b.x + (i / (n - 1)) * b.w; P.line(x, Y(0), x, Y(cut[i]), c("c-signal"), 1.2); P.dot(x, Y(cut[i]), 3.4, c("c-signal")); }
      } else {
        const prev = [null, st0, st1, st2][k];
        if (prev) P.plot(b, prev.map((v) => v * (k === 1 ? 0.55 : 1)), [-2.6, 2.6], c("line"), { w: 1.4 });
        P.plot(b, sig.map((v) => v * amp), [-2.6, 2.6], c("c-signal"), { w: 2, upto: part(p, 0, 1) });
      }
      P.text(k === 4 ? "simulated, zoomed in to 43 ms" : k ? "simulated, 0.3 s (pale line: before this stage)" : "simulated, 0.3 s", W - 14, b.y + b.h + 20, { align: "right", size: 14, color: c("ink-2") });
    },
  });

  /* ---------- 7. differential amplifier ---------- */
  const diff = Bio.figure("a-diff", {
    height: 390,
    draw(P, s) {
      const { c, W } = P, m = s.m / 100, hm = pure.map((_, i) => (s.n / 100) * 2 * Math.sin((2 * Math.PI * 50 * i) / FS));
      const A = pure.map((v, i) => v / 2 + hm[i]), B = pure.map((v, i) => -v / 2 + hm[i] * (1 - m)), out = A.map((v, i) => v - B[i]);
      [["Input 1 = half of the EMG + noise", A, "ink-2"], ["Input 2 = opposite half of the EMG + noise", B, "ink-2"], ["Output = input 1 minus input 2", out, "c-signal"]].forEach(([n, d, col], i) => {
        const b = { x: 14, y: 30 + i * 126, w: W - 28, h: 92 };
        P.text(n, b.x, b.y - 10, { bold: true }); P.line(b.x, b.y + b.h / 2, b.x + b.w, b.y + b.h / 2, c("line"), 1);
        P.plot(b, d, [-2.9, 2.9], c(col), { w: 2 });
      });
      const left = s.n ? Math.round(m * 100) : 0;
      Bio.caption(this.f, `<strong>${left}% of the 50 Hz noise is left in the output</strong>${s.n === 0 ? "No noise yet. Add some." : m === 0 ? "The noise is identical at both inputs, so subtracting removes all of it. The EMG differs between the inputs, so it stays." : "The noise is no longer equal at the two inputs, for example because one electrode has poor skin contact. The part that differs cannot be cancelled."}`);
    },
  });
  if (diff) {
    Bio.slider(diff, { key: "n", label: "50 Hz noise on both inputs", min: 0, max: 100, step: 5, value: 60, fmt: (v) => v + "%" });
    Bio.slider(diff, { key: "m", label: "How unequal the noise is", min: 0, max: 50, step: 5, value: 0, fmt: (v) => v + "%" });
  }

  /* ---------- 7. sampling ---------- */
  const samp = Bio.figure("a-sample", {
    height: 270,
    draw(P, s) {
      const { c, W } = P, f = 1000, T = 0.006, ph = 0.9, b = { x: 14, y: 44, w: W - 28, h: 180 }, X = (t) => b.x + (t / T) * b.w, Y = (v) => b.y + b.h / 2 - v * 78;
      const fa = f - Math.ceil(f / s.fs - 0.5) * s.fs, curve = (fr) => Array.from({ length: 500 }, (_, i) => { const t = (i / 499) * T; return [X(t), Y(Math.sin(2 * Math.PI * fr * t + ph))]; });
      P.line(b.x, Y(0), b.x + b.w, Y(0), c("line"), 1);
      P.path(curve(f), c("c-noise"), 1.8); P.path(curve(fa), c("c-signal"), 3.4);
      for (let i = 0; i / s.fs <= T + 1e-9; i++) P.dot(X(i / s.fs), Y(Math.sin((2 * Math.PI * f * i) / s.fs + ph)), 6, c("ink"), c("bg"), 1.5);
      P.line(14, 18, 34, 18, c("c-noise"), 2); P.text("real signal", 40, 23, { size: 14 });
      P.line(P.small ? 122 : 150, 18, P.small ? 142 : 170, 18, c("c-signal"), 4); P.text(P.small ? "from samples" : "signal rebuilt from the samples", P.small ? 148 : 176, 23, { size: 14 });
      P.dot(P.small ? 252 : 410, 18, 5, c("ink")); P.text("samples", P.small ? 262 : 420, 23, { size: 14 });
      P.text("time: 6 ms", W - 14, 256, { align: "right", size: 14, color: c("ink-2") });
      const a = Math.round(Math.abs(fa));
      Bio.caption(this.f, s.fs < 2000 ? `<strong>${s.fs.toLocaleString("en-US")} Hz is too slow: the rebuilt signal is wrong</strong>The samples fit a ${a === 0 ? "flat line" : `false ${a} Hz wave`}, not the real 1,000 Hz wave. This error is called aliasing, and it cannot be repaired afterwards.`
        : s.fs === 2000 ? "<strong>2,000 Hz is exactly 2 × f<sub>max</sub>: the minimum</strong>There are just two samples per wave. In practice people choose a higher rate to be safe."
        : `<strong>${s.fs.toLocaleString("en-US")} Hz is fast enough</strong>The samples follow the real wave. The cost of a higher rate is more numbers to store.`);
    },
  });
  if (samp) Bio.slider(samp, { key: "fs", label: "Sampling rate", min: 500, max: 6000, step: 250, value: 1250, fmt: (v) => v.toLocaleString("en-US") + " samples per second" });

  /* ---------- 8. noise ---------- */
  const F8 = 2000, N8 = 5000, on1 = burst(0.35, 0.95), on2 = burst(1.5, 2.15), rn = D.rng(21);
  const scale = (x, p) => { const m = Math.max(...x.map(Math.abs)); return x.map((v) => (v / m) * p); };
  const clean8 = scale(D.simulateEmg({ fs: F8, dur: 2.5, seed: 14, units: 26, drive: (t) => 0.75 * Math.max(on1(t), on2(t)) }), 1);
  const T8 = Array.from({ length: N8 }, (_, i) => i / F8);
  const bump = (t, m, w, a) => a * Math.exp(-(((t - m) / w) ** 2));
  const NOISE = {
    inst: ["Instrumentation (hiss, cable movement)", T8.map((t) => 0.07 * rn.normal() + bump(t, 1.22, 0.012, 1.1) - bump(t, 1.25, 0.016, 0.8)), "a thin fuzz everywhere, plus a sudden jump at 1.2 s when a cable moves"],
    skin: ["Electrode-skin contact", T8.map((t) => 0.55 * Math.sin(2 * Math.PI * 0.55 * t + 0.5) + 0.22 * Math.sin(2 * Math.PI * 1.3 * t)), "a slowly wandering baseline"],
    line: ["Powerline 50 Hz", T8.map((t) => 0.33 * Math.sin(2 * Math.PI * 50 * t)), "a steady, regular 50 Hz wave, also when the muscle rests"],
    ecg: ["ECG (heart)", T8.map((t) => { const q = (t + 0.63) % 0.85; return bump(q, 0.2, 0.009, 1.15) - bump(q, 0.182, 0.008, 0.2) - bump(q, 0.222, 0.01, 0.35) + bump(q, 0.42, 0.04, 0.22); }), "one tall spike per heartbeat, at a regular rhythm"],
    xt: ["Crosstalk (nearby muscle)", scale(D.simulateEmg({ fs: F8, dur: 2.5, seed: 77, units: 14, drive: (t) => 0.7 * burst(0.98, 1.45)(t) }), 0.45), "real-looking EMG while this muscle is off (1.0 to 1.4 s)"],
  };
  const nz = Bio.figure("a-noise", {
    height: 340,
    draw(P, s) {
      const { c, W } = P, on = Object.keys(NOISE).filter((k) => s[k]), y = on.length ? add(clean8, ...on.map((k) => NOISE[k][1])) : clean8;
      const b1 = { x: 14, y: 30, w: W - 28, h: 90 }, b2 = { x: 14, y: 158, w: W - 28, h: 140 };
      P.text("Clean signal", 14, 20, { bold: true }); P.line(14, 75, W - 14, 75, c("line"), 1); P.plot(b1, clean8, [-1.15, 1.15], c("c-signal"), { w: 1.3 });
      P.text(on.length ? "Recorded signal, with noise" : "Recorded signal: no noise yet", 14, 148, { bold: true }); P.line(14, 228, W - 14, 228, c("line"), 1);
      P.plot(b2, y, [-2.3, 2.3], on.length ? c("c-noise") : c("c-signal"), { w: 1.3 });
      P.axis(b2, { xt: [[0, "0"], [0.4, "1 s"], [0.8, "2 s"]] });
      Bio.caption(this.f, `<strong>${on.length ? "What to look for" : "Switch on one noise at a time"}</strong>${on.length ? on.map((k) => `${NOISE[k][0].replace(/ \(.*/, "")}: ${NOISE[k][2]}.`).join(" ") : "Compare the lower trace with the clean one above."}`);
    },
  });
  if (nz) Object.entries(NOISE).forEach(([k, v]) => Bio.toggle(nz, { key: k, label: v[0] }));
})();
