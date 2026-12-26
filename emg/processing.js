/* EMG figures for sections 9 and 10: processing the signal and using it. */
(function () {
  "use strict";
  const { lerp, clamp, part } = Bio, D = DSP;
  const FS = 2000, DUR = 4, n = FS * DUR, rn = D.rng(9), ramp = (t, a, b) => clamp((t - a) / 0.12) * clamp((b - t) / 0.12);

  /* ---------- 9. one signal, every step ---------- */
  const T = Array.from({ length: n }, (_, i) => i / FS);
  const emg0 = D.simulateEmg({ fs: FS, dur: DUR, seed: 41, units: 30, drive: (t) => 0.45 * ramp(t, 0.6, 1.5) + 0.85 * ramp(t, 2.3, 3.4) });
  const g = 1 / Math.max(...emg0.map(Math.abs));
  const raw = emg0.map((v, i) => v * g + 0.16 * Math.sin(2 * Math.PI * 0.6 * T[i]) + 0.035 * rn.normal());
  const S = { raw };
  S.filt = D.bandpass(raw, 20, 450, FS);
  S.full = D.fullWave(S.filt); S.half = D.halfWave(S.filt);
  S.env = D.filter(S.full, "low", 5, FS).map((v) => Math.max(0, v));
  S.ma = D.movingAverage(S.full, 300); S.rms = D.movingRms(S.filt, 300);
  S.int = D.integrate(S.env, FS);
  const base = S.env.slice(200, 1000), bm = D.mean(base), bsd = Math.sqrt(D.mean(base.map((v) => (v - bm) ** 2)));
  const THR = Math.max(bm + 3 * bsd, 0.045);
  S.on = S.env.map((v) => (v > THR ? 1 : 0));
  const act = [Math.round(2.45 * FS), Math.round(3.25 * FS)], mv = (v) => (Math.abs(v) < 0.0005 ? "0.000" : v.toFixed(3)).replace("-", "−") + " mV";
  const seg = (x) => D.mean(x.slice(...act));
  const PIPE = {
    filt: ["Filter", "raw", "filt", "Raw signal", "Filtered (20 to 450 Hz)", "removes frequencies outside the EMG band.", "slow drift and high-frequency hiss are not muscle activity.", "what is the signal without the noise?"],
    full: ["Full-wave", "filt", "full", "Filtered signal", "Full-wave rectified", "takes the absolute value: negative parts are flipped up.", () => `the plus and minus parts cancel in an average. During the second contraction the average is ${mv(seg(S.filt))} before and ${mv(seg(S.full))} after.`, "how large is the activity, whatever its sign?"],
    half: ["Half-wave", "filt", "half", "Filtered signal", "Half-wave rectified", "keeps the positive parts and removes the negative ones.", "it also gives a signal with one polarity, but half of the information is thrown away.", "how large are the positive parts?"],
    env: ["Linear envelope", "full", "env", "Full-wave rectified", "Linear envelope (5 Hz low-pass)", "smooths the rectified signal with a low-pass filter.", "single spikes are random; the outline shows the effort.", "how does muscle activity rise and fall over time?"],
    ma: ["Moving average", "full", "ma", "Full-wave rectified", "Moving average (150 ms window)", "replaces each point by the average of a short window that slides along the rectified signal.", "averaging suppresses fast changes, so the curve becomes smooth.", "what is the average activity around each moment?"],
    rms: ["RMS", "filt", "rms", "Filtered signal", "RMS (150 ms window)", "squares the values, averages them in a window, then takes the square root.", "squaring already makes everything positive, and the result reflects the power of the signal.", "how strong is the signal around each moment?"],
    int: ["Integration", "env", "int", "Linear envelope", "Integrated EMG (running area)", "adds up the area under the curve from the start.", "it turns a whole period into one number. The line is steep when the muscle is active and nearly flat when it rests.", "how much activity was there in total?"],
    on: ["Threshold", "env", "on", "Linear envelope, with the threshold", "Muscle on or off", "compares the smooth signal with a fixed limit.", "we often need the timing, not the size.", "when is the muscle on, and when is it off?"],
  };
  const pipe = Bio.figure("a-pipe", {
    height: 400,
    draw(P, s) {
      const { c, W } = P, q = PIPE[s.step], a = S[q[1]], b = S[q[2]];
      const R = { raw: [-1.15, 1.15], filt: [-1.05, 1.05], full: [-0.04, 1.05], half: [-0.04, 1.05], env: [-0.01, 0.42], ma: [-0.01, 0.42], rms: [-0.01, 0.42], int: [-0.005, S.int[n - 1] * 1.08], on: [-0.05, 1.15] };
      [[a, q[1], "Before: " + q[3], 34], [b, q[2], "After: " + q[4], 214]].forEach(([d, k, name, y], i) => {
        const B = { x: 46, y, w: W - 60, h: 130 }, r = R[k], Y = (v) => B.y + B.h - ((v - r[0]) / (r[1] - r[0])) * B.h;
        P.text(name, 14, y - 12, { bold: true });
        const tick = { raw: 1, filt: 1, full: 1, half: 1, env: 0.4, ma: 0.4, rms: 0.4, int: 0.2 }[k];
        P.axis(B, { zero: Y(0), yt: k === "on" ? [[Y(1), "on"], [Y(0), "off"]] : [[Y(tick), String(tick)], [Y(0), "0"]].concat(r[0] < -0.5 ? [[Y(-1), "−1"]] : []), xt: i ? [[0, "0"], [0.25, "1"], [0.5, "2"], [0.75, "3"], [1, "4 s"]] : null });
        P.plot(B, d, r, i ? c("c-signal") : c("c-noise"), { w: ["env", "ma", "rms", "int", "on"].includes(k) ? 3 : 1.2, fill: k === "on" ? c("panel-2") : null });
        if (s.step === "on" && !i) { P.line(B.x, Y(THR), B.x + B.w, Y(THR), c("ink"), 1.8, [6, 4]); P.text("threshold", B.x + B.w, Y(THR) - 7, { align: "right", size: 14 }); }
      });
      P.text({ int: "mV·s", on: "" }[s.step] ?? "mV", W - 14, 202, { align: "right", size: 14, color: c("ink-2") });
      const why = typeof q[6] === "function" ? q[6]() : q[6];
      Bio.caption(this.f, `<strong>${q[4]}</strong><b>What it does:</b> ${q[5]}<br><b>Why:</b> ${why}<br><b>Question it answers:</b> ${q[7]}`);
    },
  });
  if (pipe) Bio.choice(pipe, { key: "step", label: "Processing step", value: "filt", options: Object.entries(PIPE).map(([k, v]) => [k, v[0]]) });

  /* ---------- 9. Fourier: a sum of sines ---------- */
  const four = Bio.figure("a-four", {
    height: 330,
    draw(P, s) {
      const { c, W } = P, comp = [[20, 1, s.a], [60, 0.7, s.b], [120, 0.45, s.d]], N = 512, y = Array.from({ length: N }, (_, i) => comp.reduce((v, [f, a, on]) => v + (on ? a * Math.sin((2 * Math.PI * f * i) / 2048) : 0), 0));
      P.text("In time: the sum of the chosen sine waves", 14, 20, { bold: true });
      const b = { x: 14, y: 30, w: W - 28, h: 110 }; P.line(b.x, 85, b.x + b.w, 85, c("line"), 1); P.plot(b, y, [-2.2, 2.2], c("c-signal"), { w: 2.6 }); P.text("0.25 s", W - 14, 158, { align: "right", size: 14, color: c("ink-2") });
      /* spectrum computed from the summed signal, not from the switches */
      const re = Array.from({ length: 2048 }, (_, i) => comp.reduce((v, [f, a, on]) => v + (on ? a * Math.sin((2 * Math.PI * f * i) / 2048) : 0), 0)), im = new Array(2048).fill(0); D.fft(re, im);
      const p = re.slice(0, 161).map((v, i) => (4 * (v * v + im[i] * im[i])) / 2048 ** 2);
      P.text("In frequency: the power of each wave", 14, 192, { bold: true });
      const B = { x: 14, y: 204, w: W - 28, h: 84 }; P.axis(B, { frame: 1, xt: [[0, "0"], [20 / 160, "20"], [60 / 160, "60"], [120 / 160, "120"], [1, "160 Hz"]].map(([a, t]) => [a > 0.97 ? 0.96 : a, t]) });
      p.forEach((v, f) => { if (v > 0.01) P.line(B.x + (f / 160) * B.w, B.y + B.h, B.x + (f / 160) * B.w, B.y + B.h - v * 78, c("c-signal"), 7); });
    },
  });
  if (four) [["a", "20 Hz wave", 1], ["b", "60 Hz wave", 1], ["d", "120 Hz wave", 0]].forEach(([key, label, value]) => Bio.toggle(four, { key, label, value }));

  /* ---------- 9. spectrum, mean and median frequency ---------- */
  const steady = D.simulateEmg({ fs: FS, dur: 4, seed: 52, units: 30, drive: () => 0.7 }), sr = D.rms(steady), hiss = steady.map(() => rn.normal());
  function spectrum(P, b, sp, max, fMax, o = {}) {
    const { c } = P, k = sp.f.filter((f) => f <= fMax).length, pts = sp.p.slice(0, k).map((v, i) => [b.x + (sp.f[i] / fMax) * b.w, b.y + b.h - clamp(v / max, 0, 1) * b.h]);
    P.path([[b.x, b.y + b.h], ...pts, [pts.at(-1)[0], b.y + b.h]], null, 0, true, o.fill); P.path(pts, o.color || c("c-signal"), o.w || 2.4, false, null);
  }
  const psd = Bio.figure("a-psd", {
    height: 320,
    draw(P, s) {
      const { c, W } = P, sp = D.psd(steady.map((v, i) => v / sr + (s.n / 100) * 0.8 * hiss[i]), FS, 256), mnf = D.meanFreq(sp), mdf = D.medianFreq(sp), F = 1000, max = Math.max(...sp.p) * 1.1;
      const b = { x: 14, y: 78, w: W - 28, h: 190 }, X = (f) => b.x + (f / F) * b.w;
      P.axis(b, { frame: 1, xt: [[0.2, "200"], [0.4, "400"], [0.6, "600"], [0.8, "800"]], xl: "frequency (Hz)" });
      P.text("Power spectral density of a simulated EMG", 14, 20, { bold: true });
      spectrum(P, b, sp, max, F, { fill: c("panel-2") });
      P.line(X(mdf), b.y - 14, X(mdf), b.y + b.h, c("ink"), 3); P.line(X(mnf), b.y - 14, X(mnf), b.y + b.h, c("c-noise"), 3, [7, 5]);
      const L = Math.max(X(mnf) + 12, 160);
      P.text(`median ${Math.round(mdf)} Hz (solid)`, L, b.y + 4, { bold: true }); P.text(`mean ${Math.round(mnf)} Hz (dashed)`, L, b.y + 26, { bold: true, color: c("ink-2") });
      Bio.caption(this.f, `<strong>${s.n ? "With noise added" : "No noise added"}</strong>Half of the power lies left of the median (${Math.round(mdf)} Hz) and half lies right of it. The mean (${Math.round(mnf)} Hz) ${s.n ? "is pulled up more by the noise far to the right." : "is the average frequency, weighted by power."}`);
    },
  });
  if (psd) Bio.slider(psd, { key: "n", label: "Add high-frequency noise", min: 0, max: 100, step: 10, value: 0, fmt: (v) => v + "%" });

  /* ---------- 9. wavelets ---------- */
  const WF = 1000, WN = 1000, wsig = (swap) => Array.from({ length: WN }, (_, i) => { const t = i / WF, a = swap ? 120 : 30, b = swap ? 30 : 120; return Math.sin(2 * Math.PI * a * t) * bell(t, 0.27) + Math.sin(2 * Math.PI * b * t) * bell(t, 0.73); });
  const bell = (t, m) => Math.exp(-(((t - m) / 0.12) ** 2)), cache = {};
  function wmap(sw) {
    if (cache[sw]) return cache[sw];
    const x = wsig(sw), re = [...x, ...new Array(24).fill(0)], im = new Array(1024).fill(0); D.fft(re, im);
    const spec = re.slice(0, 165).map((v, i) => v * v + im[i] * im[i]), rows = [];
    for (let f = 160; f >= 10; f -= 5) { const w = D.wavelet(x, WF, f, 5); rows.push(Array.from({ length: 80 }, (_, i) => w(Math.round((i + 0.5) * 12.5)))); }
    return (cache[sw] = { x, spec, rows });
  }
  Bio._wave = Bio.figure("a-wave", {
    height: 480,
    draw(P, s) {
      const { c, W } = P, m = wmap(!!s.swap), b = { x: 46, y: 30, w: W - 60, h: 80 };
      P.text("Signal", 14, 20, { bold: true }); P.plot(b, m.x, [-1.1, 1.1], c("c-signal"), { w: 1.8 });
      P.text(P.small ? "Fourier: which frequencies, not when" : "Fourier spectrum: which frequencies, but not when", 14, 146, { bold: true });
      const B = { x: 46, y: 156, w: W - 60, h: 84 }; P.axis(B, { frame: 1, xt: [[30 / 164, "30"], [120 / 164, "120"], [0.97, "Hz"]] }); P.plot(B, m.spec, [0, Math.max(...m.spec) * 1.1], c("c-signal"), { w: 2.4 });
      P.text("Wavelet map: which frequencies, and when", 14, 290, { bold: true });
      const M = { x: 46, y: 300, w: W - 60, h: 136 }, rh = M.h / m.rows.length, cw = M.w / 80;
      P.rect(M.x, M.y, M.w, M.h, c("panel"));
      m.rows.forEach((r, i) => r.forEach((v, j) => { if (v > 0.04) P.alpha(v, () => {
        const x = Math.round(M.x + j * cw), y = Math.round(M.y + i * rh);
        P.rect(x, y, Math.round(M.x + (j + 1) * cw) - x, Math.round(M.y + (i + 1) * rh) - y, c("c-signal"));
      }); }));
      const Y = (f) => M.y + ((160 - f) / 155) * M.h;
      P.axis(M, { frame: 1, yt: [[Y(30), "30"], [Y(120), "120"]], xt: [[0, "0"], [0.5, "0.5"], [0.96, "1 s"]] }); P.text("Hz", 14, 316, { size: 14, color: c("ink-2") });
    },
  });
  if (Bio._wave) Bio.toggle(Bio._wave, { key: "swap", label: "Swap the order of the two bursts: the Fourier spectrum hardly notices, the wavelet map does" });

  /* ---------- 10. evoked waves ---------- */
  Bio.stepper("a-evoked", {
    height: 390,
    steps: [
      { t: "stimulate the nerve", ms: 900, c: "A short electrical pulse through the skin starts action potentials in the nerve. They run in both directions." },
      { t: "M-wave", ms: 2000, c: "The direct way: motor fiber to muscle. It is the shortest path, so the M-wave comes first." },
      { t: "H-wave", ms: 3000, c: "The reflex way: a sensory (Ia) fiber carries the pulse to the spinal cord, and a motor neuron sends one back to the muscle." },
      { t: "F-wave", ms: 3000, c: "The backwards way: the pulse runs up the motor fiber itself, makes the motor neuron fire again, and returns. It is late and small." },
    ],
    draw(P, k, p) {
      const { c, W } = P, xs = 62, xm = W - 50, xst = lerp(xs, xm, 0.58), ys = 82, yM = 118;
      P.ell(xs, 100, 46, 58, c("panel-2"), c("ink"), 2); P.text("spinal\ncord", xs, 178, { align: "center", size: 14 });
      const pMot = [[xs + 6, yM], [xm - 16, yM]], pIa = [[xs + 6, ys - 6], [xm - 16, ys - 6]];
      P.line(...pMot[0], ...pMot[1], c("c-nerve"), 5); P.line(...pIa[0], ...pIa[1], c("ink-2"), 4); P.line(xs + 6, ys - 6, xs + 6, yM, c("ink-2"), 2, [4, 4]);
      P.dot(xs + 6, yM, 9, c("c-nerve"), c("ink"));
      P.text(P.small ? "sensory" : "sensory (Ia) fiber", xs + 56, ys - 16, { size: 14, bold: true, color: c("ink-2") }); P.text(P.small ? "motor" : "motor fiber", xs + 56, yM + 22, { size: 14, bold: true, color: c("c-nerve") });
      P.ell(xm, 100, 18, 50, c("c-muscle"), c("ink")); P.text("muscle", xm, 172, { align: "center", size: 14, bold: true, color: c("c-muscle") });
      P.arrow(xst, 34, xst, yM - 6, c("ink"), 3, 11); P.text("stimulus", xst, 26, { align: "center", bold: true });
      const go = (pts, q) => { let L = 0; const d = pts.slice(1).map((a, i) => Math.hypot(a[0] - pts[i][0], a[1] - pts[i][1])); const tot = d.reduce((a, b) => a + b, 0); let s = q * tot; for (let i = 0; i < d.length; i++) { if (s <= d[i] || i === d.length - 1) { const f = d[i] ? Math.min(1, s / d[i]) : 1; P.dot(lerp(pts[i][0], pts[i + 1][0], f), lerp(pts[i][1], pts[i + 1][1], f), 9, c("ink"), c("bg"), 2); return; } s -= d[i]; } };
      const st = [xst, yM], sI = [xst, ys - 6], end = [xm - 18, yM], mot = [xs + 6, yM];
      const PATH = [null, [st, end], [sI, [xs + 6, ys - 6], mot, end], [st, mot, end]];
      if (k === 0) { const q = p === 1 ? 0.4 : p * 0.6; P.dot(lerp(xst, xm, q), yM, 9, c("ink"), c("bg"), 2); P.dot(lerp(xst, xs, q), yM, 9, c("ink"), c("bg"), 2); P.dot(lerp(xst, xs, q), ys - 6, 9, c("ink"), c("bg"), 2); }
      else if (p < 1) go(PATH[k], part(p, 0, 1)); else P.path(PATH[k].map(([a, b]) => [a, b + 0]), c("ink"), 2.5);
      if (k === 3 || k === 1) P.arrow(k === 1 ? xst + 16 : xst - 14, yM + 36, k === 1 ? xst + 56 : xst - 54, yM + 36, c("ink"));
      const b = { x: 30, y: 240, w: W - 50, h: 100 }, w = (t, m, a) => a * ((t - m) / 1.6) * Math.exp(-(((t - m) / 2.2) ** 2)) * -2;
      const M = [[6, 1.1, "M"], [30, 0.6, "H"], [31, 0.24, "F"]];
      P.line(b.x, b.y + 50, b.x + b.w, b.y + 50, c("line"), 1);
      const X = (t) => b.x + (t / 45) * b.w; P.line(X(0), b.y + 20, X(0), b.y + 80, c("ink"), 2); P.text("stimulus", X(0), b.y + 112, { size: 14 });
      if (k) { const [m, a, nme] = M[k - 1]; P.plot(b, Array.from({ length: 300 }, (_, i) => w((i / 299) * 45, m, a)), [-1.4, 1.4], c("c-signal"), { w: 3, upto: p }); if (p > 0.85) P.text(nme + "-wave", X(m) + 8, b.y + (k === 1 ? 4 : 14), { bold: true, color: c("c-signal"), align: k > 1 ? "center" : "left" }); }
      P.text("time after the stimulus", W - 20, 378, { align: "right", size: 14, color: c("ink-2") });
      P.text("Recorded at the muscle", 14, 228, { bold: true });
    },
  });

  /* ---------- 10. conduction speed ---------- */
  Bio.stepper("a-ncv", {
    height: 440,
    steps: [
      { t: "stimulate near the hand", ms: 2000, c: "Stimulus 1 is given at the wrist. The muscle answers after a delay called latency 1, here 3.5 ms." },
      { t: "stimulate further away", ms: 2600, c: "Stimulus 2 is given at the elbow, 0.25 m higher. The pulse has further to go, so latency 2 is longer, here 7.5 ms." },
      { t: "subtract the latencies", ms: 1200, c: "Both latencies include the same last part (wrist to muscle, and the junction). Subtracting removes it: 7.5 − 3.5 = 4 ms." },
      { t: "divide", ms: 900, c: "Speed = distance / time difference = 0.25 m / 0.004 s = 62.5 m/s." },
    ],
    draw(P, k, p) {
      const { c, W } = P, xE = 66, xWr = W * 0.66, xH = W - 60, y = 92, e = part(p, 0, 1);
      P.path([[14, y - 30], [xWr, y - 20], [xWr + 26, y - 26], [W - 14, y - 22], [W - 14, y + 24], [xWr + 20, y + 24], [14, y + 32]], c("ink-2"), 2, true, c("panel"));
      P.line(14, y, xH, y, c("c-nerve"), 4); P.text("motor nerve", 20, y + 20, { size: 14, bold: true, color: c("c-nerve"), halo: false });
      const stimAt = (x, s, on) => { P.arrow(x, y - 56, x, y - 6, on ? c("ink") : c("control"), 3, 10); P.text(s, x, y - 63, { align: "center", bold: on, size: 14, color: on ? c("ink") : c("ink-2") }); };
      stimAt(xE, P.small ? "stim. 2: elbow" : "stimulus 2: elbow", k !== 0); stimAt(xWr, P.small ? "stim. 1: wrist" : "stimulus 1: wrist", k !== 1);
      P.rect(xH - 14, y - 9, 28, 16, c("c-signal"), c("bg"), 3); P.text("recording", xH + 38, y + 44, { align: "right", size: 14, bold: true, color: c("c-signal") });
      P.line(xE, y + 58, xWr, y + 58, c("ink"), 2); for (const x of [xE, xWr]) P.line(x, y + 52, x, y + 64, c("ink"), 2);
      P.text("distance 0.25 m", (xE + xWr) / 2, y + 78, { align: "center", bold: true });
      if (k === 0 && p < 1) P.dot(lerp(xWr, xH, clamp(p * 1.4)), y, 8, c("ink"), c("bg"), 2);
      if (k === 1 && p < 1) P.dot(lerp(xE, xH, clamp(p * 1.25)), y, 8, c("ink"), c("bg"), 2);
      const X = (t) => 26 + (t / 14) * (W - 46), w = (t, m) => (t < m ? 0 : Math.sin(((t - m) / 3.2) * 2 * Math.PI) * Math.exp(-(t - m) / 2.4) * 1.5 * clamp((t - m) * 2));
      [[3.5, 218, "after stimulus 1", 0], [7.5, 306, "after stimulus 2", 1]].forEach(([m, y0, s, kk]) => {
        const b = { x: 26, y: y0, w: W - 46, h: 56 }; P.line(b.x, y0 + 28, b.x + b.w, y0 + 28, c("line"), 1); P.text(s, W - 20, y0 + 2, { size: 14, align: "right", color: c("ink-2") });
        P.line(X(0), y0 + 8, X(0), y0 + 48, c("ink"), 2);
        if (k < kk) return;
        P.plot(b, Array.from({ length: 280 }, (_, i) => w((i / 279) * 14, m)), [-1, 1], c("c-signal"), { w: 3, upto: k === kk ? p : 1 });
        if (k > kk || p === 1) { P.line(X(0), y0 + 58, X(m), y0 + 58, c("ink"), 2); P.line(X(m), y0 + 52, X(m), y0 + 64, c("ink"), 2); P.text(`latency ${kk + 1} = ${m} ms`, X(0) + 4, y0 + 75, { size: 14, bold: true }); }
      });
      if (k >= 2) { P.alpha(0.18, () => P.rect(X(3.5), 214, (X(7.5) - X(3.5)) * e || 0, 152, c("c-signal"))); P.text("4 ms", X(5.5), 357, { align: "center", bold: true, size: 17 }); }
      P.text(k === 3 ? "0.25 m / 0.004 s = 62.5 m/s" : k === 2 ? "7.5 ms − 3.5 ms = 4 ms" : "", W / 2, 424, { align: "center", bold: true, size: 19 });
    },
  });
  const ans = document.getElementById("ncv-form");
  if (ans) ans.addEventListener("submit", (e) => {
    e.preventDefault();
    const v = parseFloat(ans.elements.v.value.replace(",", ".")), out = document.getElementById("ncv-out");
    out.innerHTML = Number.isNaN(v) ? "Type a number first." : Math.abs(v - 50) < 0.6 ? "<b>Correct.</b> 8.0 − 3.6 = 4.4 ms = 0.0044 s, and 0.22 m / 0.0044 s = 50 m/s."
      : `<b>Not yet.</b> ${Math.abs(v - 27.5) < 0.5 ? "You used latency 2 alone. Subtract latency 1 first." : Math.abs(v - 61.1) < 0.5 ? "You used latency 1 alone. Use latency 2 minus latency 1." : Math.abs(v - 0.05) < 0.002 ? "You divided by milliseconds. Change ms to s first." : "Subtract the latencies, change ms to s, then divide the distance by that time."}`;
  });

  /* ---------- 10. disorders ---------- */
  const dn = FS, tr = (units, gain, rate, seed) => { const y = new Array(dn).fill(0); for (let u = 0; u < units; u++) D.addTrain(y, D.muap(D.makeUnit(seed + u, 6, 7 + (u % 4), 1.4), FS, 26).map((v) => v * (u % 2 ? -1 : 1)), D.firing(rate + (u % 5), 1, seed + 50 + u), FS, gain * (0.6 + 0.8 * ((u * 7) % 10) / 10)); return y; };
  const DIS = [["Normal: many units, full trace", tr(24, 1, 12, 500)], ["Neuropathic (nerve problem): few units, tall spikes, gaps", tr(2, 3.4, 11, 640)], ["Myopathic (muscle problem): many units, small spikes", tr(24, 0.4, 12, 700)]];
  Bio.figure("a-dis", {
    height: 360,
    draw(P) { DIS.forEach(([name, y], i) => { const b = { x: 14, y: 30 + i * 118, w: P.W - 28, h: 78 }; P.text(P.small ? name.replace(/ \(.*?\)/, "").replace(", gaps", "") : name, 14, b.y - 9, { bold: true }); P.line(b.x, b.y + 39, b.x + b.w, b.y + 39, P.c("line"), 1); P.plot(b, y, [-9, 9], P.c("c-signal"), { w: 1.3 }); }); },
  });

  /* ---------- 10. fatigue ---------- */
  const SLOW = [1, 0.86, 0.73, 0.62], FAT = SLOW.map((s) => { const x = D.simulateEmg({ fs: FS, dur: 4, seed: 63, units: 28, drive: () => 0.7, slow: s }), sp = D.psd(x, FS, 512); return { x, sp, rms: D.rms(x), mdf: D.medianFreq(sp) }; });
  const fmax = Math.max(...FAT.flatMap((f) => f.sp.p)) * 1.1;
  Bio.stepper("a-fatigue", {
    height: 460,
    steps: [
      { t: "start of the contraction", c: `The muscle is fresh. The median frequency is ${Math.round(FAT[0].mdf)} Hz.` },
      { t: "a little tired", c: `The waves are getting wider. The median frequency has fallen to ${Math.round(FAT[1].mdf)} Hz.` },
      { t: "more tired", c: `Amplitude keeps rising. The spectrum keeps moving left, to a median of ${Math.round(FAT[2].mdf)} Hz.` },
      { t: "fatigued", c: `Compared with the start, RMS is ${Math.round((FAT[3].rms / FAT[0].rms - 1) * 100)}% higher and the median frequency is down from ${Math.round(FAT[0].mdf)} to ${Math.round(FAT[3].mdf)} Hz.` },
    ].map((s) => ({ ...s, ms: 1500 })),
    draw(P, k, p) {
      const { c, W } = P, e = k ? part(p, 0, 1) : 1, A = FAT[Math.max(0, k - 1)], B = FAT[k];
      P.text("Simulated EMG (0.4 s)", 14, 20, { bold: true });
      const b = { x: 14, y: 30, w: W - 28, h: 110 }; P.line(14, 85, W - 14, 85, c("line"), 1);
      if (e < 1) P.alpha(1 - e, () => P.plot(b, A.x.slice(2000, 2800), [-7.5, 7.5], c("c-signal"), { w: 1.8 }));
      P.alpha(e, () => P.plot(b, B.x.slice(2000, 2800), [-7.5, 7.5], c("c-signal"), { w: 1.8 }));
      const rms = lerp(A.rms, B.rms, e), mdf = lerp(A.mdf, B.mdf, e);
      P.text(`Amplitude (RMS): ${rms.toFixed(2)}`, 14, 164, { bold: true }); P.rect(14, 172, ((W - 28) * rms) / 3, 11, c("c-signal"), null, 4);
      P.text("Its power spectrum", 14, 222, { bold: true });
      const G = { x: 14, y: 236, w: W - 28, h: 170 }, F = 350, sp = { f: A.sp.f, p: A.sp.p.map((v, i) => lerp(v, B.sp.p[i], e)) };
      P.axis(G, { frame: 1, xt: [[50 / F, "50"], [100 / F, "100"], [200 / F, "200"], [300 / F, "300"]], xl: "frequency (Hz)" });
      if (k) spectrum(P, G, FAT[0].sp, fmax, F, { color: c("c-noise"), w: 1.6, fill: null });
      spectrum(P, G, sp, fmax, F, { fill: c("panel-2") });
      const X = (f) => G.x + (f / F) * G.w;
      if (k) { P.line(X(FAT[0].mdf), G.y + 26, X(FAT[0].mdf), G.y + G.h, c("c-noise"), 2, [5, 4]); P.text("start", X(FAT[0].mdf) + 6, G.y + 40, { size: 14, color: c("ink-2") }); }
      P.line(X(mdf), G.y - 6, X(mdf), G.y + G.h, c("ink"), 3); P.text(`median ${Math.round(mdf)} Hz`, X(mdf) + 8, G.y + 6, { bold: true });
    },
  });

  /* ---------- 10. gait ---------- */
  const GP = [0, 0.11, 0.5, 0.61, 1];
  Bio.stepper("a-gait", {
    height: 330,
    steps: [
      { t: "load response", c: "The heel strikes the ground (heel-strike). Both feet are down while the body's weight moves onto this leg." },
      { t: "single support", c: "Only this leg carries the body. The other leg swings forward." },
      { t: "pre-swing", c: "The other foot lands. Both feet are down again, until this leg's toes leave the ground (toe-off)." },
      { t: "swing phase", c: "This leg swings forward through the air until its heel strikes again. Then a new cycle starts." },
    ].map((s) => ({ ...s, ms: 1900 })),
    draw(P, k, p) {
      const { c, W } = P, g0 = lerp(GP[k], GP[k + 1], p === 1 ? 0.55 : p), gy = 172, hx = W / 2, L = 40;
      /* hip and knee angles (degrees) at a few moments of the cycle, joined smoothly */
      const key = (tab, x) => { x = ((x % 1) + 1) % 1; for (let i = 1; i < tab.length; i++) if (x <= tab[i][0]) return lerp(tab[i - 1][1], tab[i][1], Bio.ease((x - tab[i - 1][0]) / (tab[i][0] - tab[i - 1][0]))); };
      const hip = [[0, 26], [0.11, 22], [0.5, -20], [0.61, -10], [0.82, 28], [1, 26]], knee = [[0, 2], [0.11, 12], [0.4, 3], [0.5, 9], [0.61, 40], [0.73, 58], [0.95, 4], [1, 2]];
      const bend = (x) => { const a = (key(hip, x) * Math.PI) / 180; return [a, a - (key(knee, x) * Math.PI) / 180]; };
      const drop = (x) => { const [a, b] = bend(x); return L * (Math.cos(a) + Math.cos(b)); };
      const hy = gy - 3 - Math.max(drop(g0), drop(g0 + 0.5)); /* the lower foot stands on the ground */
      const leg = (x, col, w) => {
        x %= 1;
        const [a, b] = bend(x), kx = hx + L * Math.sin(a), ky = hy + L * Math.cos(a), fx = kx + L * Math.sin(b), fy = ky + L * Math.cos(b);
        const toe = x > 0.04 && x < 0.615 ? [fx + 13, gy - 2] : [fx + 13, fy - 4]; /* foot on the ground in stance */
        P.path([[hx, hy], [kx, ky], [fx, fy], toe], col, w);
      };
      P.line(20, gy + 3, W - 20, gy + 3, c("ink-2"), 2);
      leg(g0 + 0.5, c("c-noise"), 7); P.line(hx, hy, hx + 3, hy - 46, c("ink"), 9); P.dot(hx + 5, hy - 64, 13, c("ink")); leg(g0, c("c-muscle"), 9);
      P.text("this leg", 16, 30, { bold: true, size: 14, color: c("c-muscle") }); P.text("other leg", 16, 50, { bold: true, size: 14, color: c("c-noise") });
      P.text("walking direction", W - 16, 30, { size: 14, align: "right" }); P.arrow(W - 70, 42, W - 20, 42, c("ink"));
      const b = { x: 16, w: W - 32 }, X = (f) => b.x + f * b.w;
      const names = P.small ? ["load", "single support", "pre", "swing phase"] : ["load resp.", "single support", "pre-swing", "swing phase"];
      names.forEach((s, i) => { P.rect(X(GP[i]) + 1, 200, X(GP[i + 1]) - X(GP[i]) - 2, 34, i === k ? c("ink") : c("panel-2"), null, 4); P.text(s, (X(GP[i]) + X(GP[i + 1])) / 2, 217, { align: "center", base: "middle", size: W > 640 ? 14 : 12, bold: i === k, halo: false, color: i === k ? c("bg") : c("ink") }); });
      P.line(X(0), 254, X(0.61) - 4, 254, c("c-muscle"), 8); P.text("stance phase: foot on the ground", X(0), 278, { size: 14, bold: true });
      P.text("heel-strike", X(0), 312, { size: 14 }); P.text("toe-off", X(0.61), 312, { size: 14, align: "center" }); P.text("heel-strike", X(1), 312, { size: 14, align: "right" });
      for (const f of [0, 0.61, 1]) P.line(X(f), 288, X(f), 298, c("ink"), 2);
      P.path([[X(g0), 236], [X(g0) - 7, 247], [X(g0) + 7, 247]], null, 0, true, c("ink"));
    },
  });
})();
