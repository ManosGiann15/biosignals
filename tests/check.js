/* Content checks. Run from the project folder: node tests/check.js */
const fs = require("fs"), path = require("path");
const root = path.join(__dirname, ".."), read = (p) => fs.readFileSync(path.join(root, p), "utf8");
const D = require("../assets/js/dsp.js");
let bad = 0;
const ok = (c, m) => { if (!c) { bad++; console.log("FAIL " + m); } };

/* ---- questions ---- */
/* slides: number of slides; empty: title slides and slides without content of their own */
const SIGNALS = [
  { dir: "emg", slides: 50, empty: [3, 14, 36, 44] },
  { dir: "ecg", slides: 86, empty: [3, 38] },
  { dir: "eeg", slides: 55, empty: [2, 13, 34] },
  /* exam: the slides that slide 93 lists for the exam; the tests may use only these */
  { dir: "mri", slides: 93, empty: [1, 2, 3, 6, 19, 31, 37, 42, 49, 55, 86, 92], exam: [[1, 25], [28, 36], [45, 48], [55, 74], [77, 85]] },
  { dir: "connectivity", slides: 76, empty: [1, 2, 3, 16, 37, 40, 46, 64, 68, 74, 76] },
];
const idsOf = {};
for (const S of SIGNALS) {
const page = read(S.dir + "/index.html"), data = JSON.parse(read(`data/${S.dir}-questions.json`));
ok(data.signal === S.dir, S.dir + ": signal name in the question file");
const ids = [...page.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]);
ok(new Set(ids).size === ids.length, "duplicate ids in the page: " + ids.filter((x, i) => ids.indexOf(x) !== i));
idsOf[S.dir + "/index.html"] = ids;
const seen = new Set();
let longest = 0, mcs = 0;
for (const t of data.tests) {
  const mc = t.questions.filter((q) => q.type === "mc").length, op = t.questions.length - mc;
  if (t.id === "exam") {
    ok(mc === 20 && op === 6, `exam has ${mc} mc and ${op} open`);
    const per = {}; t.questions.forEach((q) => (per[q.section] = (per[q.section] || 0) + 1));
    ok(Object.keys(per).length === 10 && Object.values(per).every((n) => n >= 2 && n <= 3), "exam coverage " + JSON.stringify(per));
  } else ok(t.questions.length >= 4 && t.questions.length <= 6 && op >= 1, `${t.id}: ${mc} mc, ${op} open`);
  for (const q of t.questions) {
    ok(!seen.has(q.q), "repeated question " + q.id); seen.add(q.q);
    ok(ids.includes(q.link.slice(1)), `${q.id}: link ${q.link} not on the page`);
    ok((q.slides.length || q.asked) && q.slides.every((s) => s >= 1 && s <= S.slides), q.id + ": slides");
    ok(!S.exam || q.slides.every((s) => S.exam.some(([a, b]) => s >= a && s <= b)), q.id + ": asks about a slide that is not on the exam list");
    ok(q.topic, q.id + ": topic");
    ok(!q.fig || /<svg[^>]+aria-label="[^"]+"/.test(q.fig), q.id + ": the picture needs a description");
    if (q.type === "mc") {
      mcs++;
      ok(q.options.length === 4 && new Set(q.options.map((o) => o.t)).size === 4, q.id + ": 4 different options");
      ok(q.options.slice(1).every((o) => o.why) && q.why, q.id + ": explanations");
      ok(!/all of the above|none of the above/i.test(JSON.stringify(q.options)), q.id + ": all of the above");
      const L = q.options.map((o) => o.t.length), w = L.slice(1);
      if (L[0] > Math.max(...w)) longest++;
      if (Math.max(...L) > 30) ok(Math.max(...L) / Math.min(...L) < 2.1, `${q.id}: option lengths ${L}`);
    } else ok(q.points.length >= 3 && q.model, q.id + ": model answer");
  }
}
console.log(`${S.dir}: ${mcs} multiple choice; the right option is the longest in ${longest} (chance level is about ${Math.round(mcs / 4)})`);

/* ---- slide coverage: every slide with content is referenced on the page ---- */
const cited = new Set();
for (const m of page.matchAll(/class="ref">slides? ([^<]+)</g))
  for (const part of m[1].split(",")) { const [a, b] = part.split("–").map((x) => parseInt(x)); for (let s = a; s <= (b || a); s++) cited.add(s); }
const missing = []; for (let s = 1; s <= S.slides; s++) if (!S.empty.includes(s) && !cited.has(s)) missing.push(s);
ok(!missing.length, S.dir + ": slides never cited: " + missing);
}

/* pages outside the site that we link to on purpose */
const OUTSIDE = ["https://claude.ai/artifact/Hsy5PxVuv3nSCncbpbe4x4"];
/* ---- links: relative, and the target exists ---- */
for (const f of ["ecg/pump.html", "ecg/leads.html", "mock/index.html", "mock/more.html"]) idsOf[f] = [...read(f).matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]);
/* practice.js gives each exercise the id x-… */
for (const e of require("../assets/js/exercises-more.js").list) idsOf[e.lec + "/index.html"]?.push("x-" + e.id);
for (const f of ["index.html", ...Object.keys(idsOf)]) for (const m of read(f).matchAll(/(?:href|src)="([^"]+)"/g)) {
  const u = m[1]; if (u.startsWith("data:")) continue;
  if (u.startsWith("#")) { ok((idsOf[f] || []).includes(u.slice(1)), `${f}: ${u}`); continue; }
  if (OUTSIDE.includes(u)) continue;
  ok(!/^(\/|https?:)/.test(u), `${f}: not relative: ${u}`);
  const [file, id] = u.split("#"), to = path.posix.join(path.posix.dirname(f), file);
  ok(fs.existsSync(path.join(root, to)), `${f}: missing ${u}`);
  if (id) ok((idsOf[to] || []).includes(id), `${f}: ${u}`);
}

/* ---- signal processing against known answers ---- */
const near = (a, b, tol, m) => ok(Math.abs(a - b) <= tol, `${m}: got ${a}, expected ${b}`);
const fs_ = 2000, sine = (f, n = 4096) => Array.from({ length: n }, (_, i) => Math.sin((2 * Math.PI * f * i) / fs_));
near(D.meanFreq(D.psd(sine(100), fs_)), 100, 1, "mean frequency of a 100 Hz sine");
near(D.medianFreq(D.psd(sine(100), fs_)), 100, 2, "median frequency of a 100 Hz sine");
near(D.rms(sine(100, 4000)), Math.SQRT1_2, 1e-3, "RMS of a sine");
near(D.mean(D.fullWave(sine(7, 4000))), 2 / Math.PI, 2e-3, "mean of a rectified sine");
near(D.mean(D.halfWave(sine(7, 4000))), 1 / Math.PI, 2e-3, "mean of a half-wave rectified sine");
near(D.integrate(new Array(2000).fill(3), 2000).at(-1), 3, 1e-9, "integral of 3 over 1 s");
near(D.rms(D.filter(sine(5), "high", 100, fs_)), 0, 0.01, "high-pass removes 5 Hz");
near(D.rms(D.filter(sine(5), "low", 100, fs_)), Math.SQRT1_2, 0.01, "low-pass keeps 5 Hz");
const L = D.limbLeads(-0.2, 0.3, 1); /* the example on ECG slide 50 */
near(L.I, 0.5, 1e-9, "lead I"); near(L.II, 1.2, 1e-9, "lead II"); near(L.III, 0.7, 1e-9, "lead III"); near(L.aVR, -0.2 - 0.65, 1e-9, "aVR");
for (const a of [-60, 10, 77]) near(D.leadValue("I", 1, a) + D.leadValue("III", 1, a), D.leadValue("II", 1, a), 1e-9, "Einthoven's law at " + a);
near(D.p2p(D.ecg(2000, 1, [0.5])), 1, 0.03, "ECG model: R to S in mV");
near(D.rms(D.notch(sine(50, 8000), 50, fs_).slice(2000, 6000)), 0, 0.01, "notch removes 50 Hz"); near(D.rms(D.notch(sine(10, 8000), 50, fs_)), Math.SQRT1_2, 0.01, "notch keeps 10 Hz");
near(D.membrane(0), -85, 0.1, "membrane circuit at rest (EEG slide 10)"); near(D.membrane(1), 60, 0.1, "membrane circuit, sodium open");
near(D.rms(D.eeg(256, 4, 1, { alpha: 7 })), 7, 1e-9, "EEG model: size"); near(D.meanFreq(D.psd(D.eeg(256, 16, 1, { alpha: 7 }), 256)), 10, 1.5, "EEG model: alpha is near 10 Hz");
near(D.line([3, 5, 7, 9]).b, 2, 1e-9, "least-squares slope"); near(D.rms(D.detrend([3, 5, 7, 9])), 0, 1e-9, "detrend removes a line");
{ /* ICA must find three known independent sources again */
  const n = 768, t = Array.from({ length: n }, (_, i) => i / 128), bell = (x, c, w) => Math.exp(-0.5 * ((x - c) / w) ** 2);
  const S = [t.map((x) => Math.sin(2 * Math.PI * 10 * x) * bell(x, 3, 0.6)), t.map((x) => bell(x, 1, 0.09) + bell(x, 4.5, 0.09)), t.map((x) => bell((x + 0.2) % 0.8, 0.4, 0.016))];
  const r = D.ica([[1, 3, 0.4], [2, 1, 0.5], [3, 0.4, 0.4]].map((m) => t.map((_, i) => m.reduce((a, q, j) => a + q * S[j][i], 0))));
  S.forEach((s, j) => near(Math.max(...r.S.map((q) => Math.abs(D.corr(s, q)))), 1, 0.05, "ICA source " + (j + 1)));
}
/* MRI: known values */
near(D.larmor(1.5), 63.87, 0.01, "Larmor frequency at 1.5 T"); near(D.flip(5.8717, 1), 90, 0.01, "90 degree pulse"); near(D.t1(900, 900), 0.632, 0.001, "T1: 63%"); near(D.t2(80, 80), 0.368, 0.001, "T2: 37%");
{ const r = D.rng(3), M = Array.from({ length: 8 }, () => Array.from({ length: 8 }, () => r())), Z = M.map((x) => x.map(() => 0)), f = D.fft2(M, Z), b = D.fft2(f.re, f.im, true);
  near(Math.max(...M.flatMap((x, i) => x.map((v, j) => Math.abs(v - b.re[i][j])))), 0, 1e-9, "2-D Fourier transform and back"); near(f.re[0][0], M.flat().reduce((a, v) => a + v, 0), 1e-9, "center of k-space is the sum of the image"); }
{ let m = 0, at = 0; for (let t = 0; t < 30; t += 0.01) if (D.hrf(t) > m) { m = D.hrf(t); at = t; } near(m, 1, 1e-3, "hemodynamic response: peak"); near(at, 5, 0.1, "hemodynamic response: time of the peak"); }
{ const b = D.lsq([[1, 1, 1, 1], [0, 1, 2, 3]], [1, 3, 5, 7]); near(b[0], 1, 1e-9, "GLM constant"); near(b[1], 2, 1e-9, "GLM slope"); }
near(D.tail(1.96) * 2, 0.05, 1e-4, "two-tailed p at 1.96"); near(D.tail(1.6449), 0.05, 1e-4, "one-tailed p at 1.645"); near(D.tail(4.4172) * 1e6, 5, 0.05, "Bonferroni for 10,000 voxels");
/* connectivity: the worked examples of the slides and signals with a known answer */
{ const N = D.net, s55 = N.from(5, [[0, 1], [0, 2], [0, 3], [1, 2], [3, 4]]), s57 = N.from(4, [[0, 1], [0, 2], [1, 2], [2, 3]]);
  near(N.local(s55, 0), 1 / 3, 1e-9, "slide 55: local clustering"); near(N.triplets(s57), 5, 0, "slide 57: connected triplets"); near(N.global(s57), 0.6, 1e-9, "slide 57: global clustering"); near(N.local(s57, 2), 1 / 3, 1e-9, "exam: local clustering of node 3");
  near(N.strength(N.from(6, [[1, 3, 4], [1, 0, 4], [1, 2, 1], [1, 4, 2], [0, 2, 2], [4, 5, 1]]))[1], 11, 0, "slide 52: strength of node B");
  ok(N.path(N.from(3, [[0, 1]])) === Infinity, "path length of an unconnected graph"); near(N.efficiency(N.from(3, [[0, 1]])), 1 / 3, 1e-9, "efficiency of an unconnected graph"); }
{ const r = D.rng(5), x = Array.from({ length: 300 }, () => r.normal()), i = x.slice(20, 270), j = x.slice(13, 263); let best = 0; for (let q = -20; q <= 20; q++) if (D.xcorr(i, j, q) > D.xcorr(i, j, best)) best = q; near(best, 7, 0, "slide 27: x_j comes 7 samples later, so the best lag is positive"); near(D.xcorr(i, i, 0), 1, 1e-9, "correlation of a signal with itself"); }
{ const n = 256, w = (d) => D.analytic(Array.from({ length: n }, (_, t) => Math.cos((2 * Math.PI * 8 * t) / n - d))).phase, a = w(0), b = w(Math.PI / 2); near(D.mean(a.map((v, t) => D.wrap(v - b[t]))), Math.PI / 2, 1e-6, "phase difference from the Hilbert transform"); near(D.pli(a.map((v, t) => v - b[t])), 1, 1e-9, "PLI of a constant delay"); near(D.pli(a.map(() => 0)), 0, 0, "PLI without delay"); }
{ const r = D.rng(4), x = [0, 0], y = [0, 0]; for (let t = 2; t < 2000; t++) { x.push(0.5 * x[t - 1] - 0.8 * x[t - 2] + 0.2 * y[t - 1] - 0.1 * y[t - 2] + r.normal()); y.push(0.5 * y[t - 1] - 0.8 * y[t - 2] + r.normal()); } const X = [x, y], B = X.map((v) => v.slice().reverse());
  ok(D.granger(X, 1, 0, 2) > 10 * D.granger(X, 0, 1, 2), "slide 45: channel 2 drives channel 1"); ok(D.granger(B, 0, 1, 2) > 10 * D.granger(B, 1, 0, 2), "slide 45: the direction turns around with time reversal"); }
{ const r = D.rng(6), x = Array.from({ length: 128 }, () => r.normal()), s = D.surrogate(x, r), P = (z) => { const re = z.slice(), im = z.map(() => 0); D.fft(re, im); return re.map((v, k) => Math.hypot(v, im[k])); }, a = P(x), b = P(s); near(Math.max(...a.map((v, k) => Math.abs(v - b[k]))), 0, 1e-9, "surrogate data: same spectrum"); ok(Math.abs(D.corr(x, s)) < 0.3, "surrogate data: relation destroyed"); }
/* the exercises like last year's exam */
{ const w = D.limbLeads(-0.3, 0.1, 0.5); near(w.I, 0.4, 1e-9, "ECG s8-6: I"); near(w.II, 0.8, 1e-9, "ECG s8-6: II"); near(w.III, 0.4, 1e-9, "ECG s8-6: III"); near(w.aVR, -0.6, 1e-9, "ECG s8-6: aVR"); near(w.aVL, 0, 1e-9, "ECG s8-6: aVL"); near(w.aVF, 0.6, 1e-9, "ECG s8-6: aVF");
  near(L.aVL, -0.1, 1e-9, "slide 50: aVL"); near(L.aVF, 0.95, 1e-9, "slide 50: aVF"); }
{ const step = (range, bits) => range / (2 ** bits - 1); near(step(10, 12) * 1e3, 2.44, 0.005, "12 bits, ±5 V: mV"); near(step(10, 10) * 1e3, 9.8, 0.05, "10 bits, ±5 V: mV"); near(step(5, 16) * 1e6, 76, 0.5, "16 bits, ±2.5 V: µV"); near(60 / (18 * 0.04), 83, 0.5, "18 squares"); near(60 / (22 * 0.04), 68, 0.5, "22 squares"); near(60 / (24 * 0.04), 63, 0.51, "24 squares"); near(80 / 170, 0.47, 0.001, "precision"); near(180 / 0.75 - 180, 60, 1e-9, "false positives"); }
/* ---- exercises (practice parts and mock exam): many versions of each, solved again from the given numbers ---- */
const X = require("../assets/js/exercises-more.js"), sum = (a) => a.reduce((x, v) => x + v, 0);
/* the right values of the number fields, calculated in another way than in exercises.js where possible */
const SOLVE = {
  "emg-adc": (d) => [1 << d.bits, (d.U + d.U) / ((1 << d.bits) - 1) * 1e3],
  "emg-gain": (d) => [d.U / (d.A * 1e-3), d.x * 1e-3 * d.U / (d.A * 1e-3)],
  "emg-rate": (d) => [d.f + d.f, (d.f + d.f) * d.c, (d.f + d.f) * d.c * d.s],
  "emg-speed": (d) => [d.dist / ((d.l2 - d.l1) * 1e-3)],
  "emg-rect": (d) => [D.mean(d.x), D.mean(D.fullWave(d.x)), D.mean(D.halfWave(d.x)), D.rms(d.x)],
  "ecg-strip": (d) => [(d.pos[1] - d.pos[0]) / 25, 1500 / (d.pos[1] - d.pos[0]), d.h / 10],
  "ecg-leads": (d) => { const w = D.limbLeads(d.ra, d.la, d.ll); return [w.I, w.II, w.III, w.W, w.aVR, w.aVL, w.aVF]; },
  "ecg-back": (d) => { const w = D.limbLeads(d.ra, d.la, d.ll); return [[w.I, w.II, w.III][d.k], d.ll - w.II, d.ll - w.III]; },
  "ecg-pump": (d) => [d.full - d.left, 100 - (100 * d.left) / d.full, ((d.full - d.left) / 1000) * d.hr],
  "eeg-avg": (d) => [D.mean(d.r[0]), D.mean(d.r[1]), d.r[0][d.k] - D.mean(d.r[0])],
  "eeg-adc": (d) => { const v = (2 * d.U) / (2 ** d.bits - 1); return [v * 1e3, (v / d.g) * 1e6]; },
  "eeg-amp": (d) => [(d.a1 - d.a2) * 1e-6 * d.g, d.a1 * 1e-6 * d.g],
  "eeg-rate": (d) => [d.f / 0.5, d.s * 0.5, d.a / d.b],
  "eeg-montage": (d) => [d.x[0] - d.x[1], d.x[1] - d.x[2], d.x[2] - d.x[3], d.x[d.k] - D.mean(d.x)],
  "mri-glm": (d) => [d.n, d.k + 1, d.k + 1],
  "mri-recall": (d) => d.k === 0 ? [100 * d.TP / (d.TP + d.FN), 100 * d.TN / (d.TN + d.FP), 100 * d.TP / (d.TP + d.FP), 100 * (d.TP + d.TN) / (d.TP + d.TN + d.FP + d.FN)] : d.k === 1 ? [d.pos * d.rec / 100, d.pos * (1 - d.rec / 100), d.pos * d.rec / d.pre - d.pos * d.rec / 100] : [d.rec, d.pre],
  "mri-many": (d) => [d.n * d.a, d.a / d.n * 1e6],
  "mri-relax": (d) => [d.T],
  "connectivity-lag": (d) => [d.c],
  "connectivity-phase": (d) => [1, 2].map((m) => (2 * Math.PI * m * d.f * d.t * 1e-3 * 180) / Math.PI),
  "connectivity-window": (d) => [d.fs / d.f, 1000 / d.f],
  "connectivity-gc": (d) => [Math.log(d.A[0]) - Math.log(d.A[1]), Math.log(d.A[2]) - Math.log(d.A[3])],
  "connectivity-graph": (d) => [D.net.degree(d.A)[d.v], D.net.density(d.A), D.net.local(d.A, d.v), D.net.dist(d.A)[d.s][d.t]],
  "intro-xray": (d) => [100 * Math.exp(-d.m) ** d.a, 100 * Math.exp(-d.m) ** d.a * Math.exp(-d.n) ** d.b, Math.log(0.5) / -d.m],
  "intro-echo": (d) => [d.a, d.b, d.b - d.a].map((t) => (d.c / 20000) * t),
  "background-smooth": (d) => { const c = (h, n) => h.reduce((s, v, k) => s + v * d.x[n + 1 - k], 0); return [c([1 / 3, 1 / 3, 1 / 3], d.i), c([1 / 3, 1 / 3, 1 / 3], d.k), c([-1 / 3, 2 / 3, -1 / 3], d.i), c([-1 / 3, 2 / 3, -1 / 3], d.k), c([0, 1, -1], 3)]; },
  "background-conv": (d) => { const y = [0, 0, 0, 0, 0]; d.x.forEach((a, i) => d.h.forEach((b, j) => (y[i + j] += a * b))); return [y.length, ...y]; },
  "background-echo": (d) => [d.dl, d.g],
  "background-wave": (d) => [d.T, 1 / (d.T * 1e-3), d.A, d.fs / (1 / (d.T * 1e-3))],
  "background-highpass": (d) => { const m = (d.h.length - 1) / 2; return [d.h.reduce((a, v) => a + v, 0) - d.h[m], -d.h[m + 1], 0]; },
  "ml-matrix": (d) => { const p = d.TP / (d.TP + d.FP), r = d.TP / (d.TP + d.FN); return [p, r, d.TP / (d.TP + (d.FP + d.FN) / 2), 1 - d.FP / (d.FP + d.TN), d.FP / (d.FP + d.TN)].map((v) => 100 * v); },
  "ml-skew": (d) => [1 - d.p / d.n, 0, 1 - (d.p - d.TP + d.FP) / d.n, d.TP / d.p, d.TP / (d.TP + d.FP)].map((v) => 100 * v),
  "ml-neuron": (d) => { const v = [...d.x, -1].reduce((s, q, i) => s + q * [...d.w, d.T][i], 0); return [v + d.T, v, 0.5 * (1 + Math.tanh(v / 2))]; },
  "ml-perceptron": (d) => { const v = d.x[0] * d.w[0] + d.x[1] * d.w[1] + d.x[2] * d.w[2]; return [v, Math.sign(v), ...d.w.map((q, i) => q + d.e * (d.d - Math.sign(v)) * d.x[i])]; },
  "ml-backprop": (d) => { const out = (a) => 0.5 * (1 + Math.tanh((a * d.x[0] + d.w[1] * d.x[1]) / 2)), E = (a) => 0.5 * (out(a) - d.d) ** 2, h = 1e-4, g = (E(d.w[0] - 2 * h) - 8 * E(d.w[0] - h) + 8 * E(d.w[0] + h) - E(d.w[0] + 2 * h)) / (12 * h); return [d.x[0] * d.w[0] + d.x[1] * d.w[1], out(d.w[0]), g, d.w[0] - d.e * g]; },
  "ml-valid": (d) => d.k === 0 ? [(d.n * 3) / 5, d.n / 5] : d.k === 1 ? [d.f, (d.n * (d.f - 1)) / d.f] : [d.n, d.n - 1],
  "ml-svm": (d) => { const f = d.a * d.x + d.b * d.z + d.c, l = Math.hypot(d.a, d.b); return [f, Math.abs(f / l), 2 / l]; },
  "ml-kmeans": (d) => { const g = [[], []]; d.x.forEach((v) => g[+(Math.abs(v - d.c[1]) < Math.abs(v - d.c[0]))].push(v)); return [g[0].length, D.mean(g[0]), D.mean(g[1]), g.reduce((s, a) => s + a.reduce((q, v) => q + v * v, 0) - a.length * D.mean(a) ** 2, 0)]; },
  "ml-entropy": (d) => { const n = d.a + d.b + d.c + d.e, H = (...k) => { const t = k.reduce((x, v) => x + v, 0); return Math.log2(t) - k.reduce((x, v) => x + (v ? v * Math.log2(v) : 0), 0) / t; }, a = H(d.a + d.c, d.b + d.e), s = ((d.a + d.b) * H(d.a, d.b) + (d.c + d.e) * H(d.c, d.e)) / n; return [a, H(d.a, d.b), s, a - s]; },
  "ml-bayes": (d) => { const N = d.n + d.m, s = (d.a * d.b) / d.n / N, t = (d.c * d.e) / d.m / N; return [s, t, 100 / (1 + t / s)]; },
  "ml-knn": (d) => { const p = [...d.p].sort((a, b) => (a[0] - 160) ** 2 + (a[1] - 110) ** 2 - (b[0] - 160) ** 2 - (b[1] - 110) ** 2); return [3, 5].map((k) => D.mean(p.slice(0, k).map((q) => q[2]))); },
  "ml-roc": (d) => [d.y[d.q], 1 - d.x],
  "ml-dendro": (d) => [d.nm.length - d.gap.filter((g) => g < d.cut).length, Math.max(...d.gap)],
  "connectivity-matrix": (d) => [D.net.degree(d.A)[d.v], D.net.strength(d.A)[d.v], D.net.density(d.A)],
};
ok(new Set(X.list.map((e) => e.id)).size === X.list.length, "exercise ids are unique");
for (const S of SIGNALS) ok(X.list.filter((e) => e.lec === S.dir).length >= 6, S.dir + ": at least six exercises");
for (const e of X.list) {
  const S = SIGNALS.find((s) => s.dir === e.lec), versions = new Set(), fail = new Set(), chk = (c, m) => { if (!c) fail.add(m); };
  if (e.src) chk(/(slides?|PDF)/.test(e.src) && !S, "where it is in the slides"); else {
  chk(idsOf[e.lec + "/index.html"].includes(e.link.slice(1)), "link " + e.link);
  chk(e.slides.length || e.asked || e.id === "eeg-avg", "slides"); chk(e.slides.every((n) => n <= S.slides && (!S.exam || S.exam.some(([a, b]) => n >= a && n <= b))), "slide numbers"); }
  for (let seed = 1; seed <= 400; seed++) {
    const x = X.make(e.id, seed), text = JSON.stringify(x), at = ` (seed ${seed})`; versions.add(text);
    if (seed < 9) chk(text === JSON.stringify(X.make(e.id, seed)), "same seed, same exercise" + at);
    chk(!/NaN|undefined|Infinity|\[object|--|−−|- −/.test(text.replace(/<svg.*?<\/svg>|style=\\"[^"]*"/g, "")) && !/NaN|undefined|Infinity/.test(text), "text" + at);
    for (const m of text.matchAll(/<svg[^>]*>/g)) chk(/aria-label=/.test(m[0]), "picture description");
    const nums = x.parts.filter((p) => p.t === "num").flatMap((p) => p.f);
    if (nums.length) {
      const want = SOLVE[e.id]?.(x.d); chk(want && want.length === nums.length, "no second calculation");
      const bold = [...x.sol.join(" ").matchAll(/<b>([^<]*)<\/b>/g)].map((m) => m[1]);
      nums.forEach((f, i) => {
        chk(want && Math.abs(want[i] - f.v) <= 1e-6 * Math.max(1, Math.abs(f.v)), `${f.l}: ${f.v}, second calculation ${want?.[i]}` + at);
        const r3 = Number.isInteger(+f.v.toFixed(6)) ? +f.v.toFixed(6) : +f.v.toPrecision(3), typed = String(r3);
        chk(X.right(f, typed) && X.right(f, typed.replace(".", ",")) && X.right(f, typed.replace("-", "−") + " " + (f.u || "")), `${f.l}: ${typed} is not accepted` + at);
        chk(e.id === "mri-glm" || bold.some((b) => X.right(f, b)), `${f.l}: ${f.v} is not in the solution` + at);
        chk(!X.right(f, "") && !X.right(f, "abc") && (Math.abs(f.v) < 1e-9 || (!X.right(f, String(f.v * 1.25 + (f.v > 0 ? 1 : -1) * f.tol)) && !X.right(f, String(-f.v)))), `${f.l}: a wrong number is accepted` + at);
      });
    }
    const best = x.parts.map((p) => {
      if (p.t === "mc") { chk(p.o.filter((o) => o.ok).length === 1 && new Set(p.o.map((o) => o.h)).size === p.o.length && p.o.length >= 3, "options" + at); chk(p.o.every((o) => o.ok || o.why), "explanations" + at); return { pick: p.o.findIndex((o) => o.ok) }; }
      if (p.t === "multi") { chk(p.o.length === 6 && p.o.some((o) => !o.ok) && p.o.every((o) => o.why), "list" + at); return { set: p.o.map((o, i) => (o.ok ? i : -1)).filter((i) => i >= 0) }; }
      if (p.t === "order") { chk([...p.right].sort().join() === p.cards.map((_, i) => i).join(), "order" + at); return { seq: p.right }; }
      if (p.t === "open") { chk(p.model && p.pts.length >= 3, "model answer" + at); return { ticks: p.pts.map(() => true) }; }
      return { v: p.f.map((f) => String(f.v)) };
    });
    chk(Math.abs(X.total(x, best) - 1) < 1e-9, "the right answers do not give 100%" + at); chk(X.total(x, []) === 0, "no answer gives points" + at);
    const all = x.parts.find((p) => p.t === "multi"); if (all) chk(X.score(all, { set: [0, 1, 2, 3, 4, 5] }) < 0.7, "ticking everything" + at);
  }
  chk(versions.size >= (e.id === "eeg-ep" || e.id === "ecg-part" ? 4 : 10), "only " + versions.size + " versions");
  [...fail].slice(0, 4).forEach((m) => ok(false, `exercise ${e.id}: ${m}`));
}
/* what is right in the choices, checked against the given data */
for (let s = 1; s <= 300; s++) {
  const good = (x, i = 0) => x.parts.filter((p) => p.t === "mc")[i].o.find((o) => o.ok).h;
  let x = X.make("mri-grad", s); ok(good(x).startsWith(`G<sub>${x.d.s}</sub>`) && good(x).split("then").length === 3, "gradients, seed " + s);
  x = X.make("connectivity-lag", s); ok(good(x) === (x.d.c > 0 ? "x<sub>i</sub> precedes" : x.d.c < 0 ? "x<sub>j</sub> precedes" : "They are synchronized"), "lag, seed " + s);
  x = X.make("connectivity-granger", s); ok(good(x).startsWith(x.d.k === "strong" ? "Strong" : "Weak") && (x.d.k === "weak" || good(x).endsWith(x.d.d)), "Granger, seed " + s);
  x = X.make("connectivity-gc", s); ok(good(x) === (x.d.A[0] / x.d.A[1] > x.d.A[2] / x.d.A[3] ? "Mainly j influences i" : "Mainly i influences j"), "GC, seed " + s);
  x = X.make("mri-beta", s); ok(good(x, 0) === "Voxel " + "ABC"[x.d.be.indexOf(-1)] && good(x, 1) === "Voxel " + "ABC"[x.d.be.indexOf(0)], "beta, seed " + s);
  x = X.make("emg-fatigue", s); ok(good(x)[0] === (x.d.M[0] < x.d.M[1] ? "A" : "B"), "fatigue, seed " + s);
  x = X.make("ecg-six", s); ok(x.parts[0].right.map((c) => x.d.st[c]).join("") === "123456", "hearts, seed " + s);
  x = X.make("ecg-pump", s); { const f = (100 * (x.d.full - x.d.left)) / x.d.full; ok(good(x) === (f > 70 ? "High function" : f >= 55 ? "Normal function" : f >= 40 ? "Low function" : "Possible heart failure"), "ejection fraction, seed " + s); }
  x = X.make("background-filter", s); { const k = x.d.keep, n = k.filter((v) => !v).length, w = n === 1 && k[0] && k[4] ? "Notch" : k[0] ? "Low" : k[4] ? "High" : "Band"; ok(good(x).startsWith(w), "filter, seed " + s); }
  x = X.make("background-ideal", s); ok(good(x)[0] === (x.d.ask ? x.d.b : x.d.b === "A" ? "B" : "A") && good(x).includes(x.d.ask ? "flat" : "waves"), "Butterworth, seed " + s);
  x = X.make("ml-svm", s); ok(good(x) === (x.d.a * x.d.x + x.d.b * x.d.z + x.d.c > 0 ? "Positive" : "Negative"), "SVM, seed " + s);
  x = X.make("ml-bayes", s); ok(good(x) === (x.d.a * x.d.b * x.d.m > x.d.c * x.d.e * x.d.n ? "Apnea" : "No apnea"), "Bayes, seed " + s);
  x = X.make("ml-roc", s); ok(good(x)[0] === (x.d.y[0] > x.d.y[1] ? "A" : "B"), "ROC, seed " + s);
  x = X.make("ml-knn", s); { const [a, b] = SOLVE["ml-knn"](x.d).map((v) => (v > 0.5 ? "triangle" : "circle")); ok(good(x).toLowerCase() === `${a} with k = 3, ${b} with k = 5`, "kNN, seed " + s); }
  x = X.make("ml-dendro", s); { const i = x.d.gap.indexOf(Math.min(...x.d.gap)); ok(good(x) === [x.d.nm[i], x.d.nm[i + 1]].sort().join(" and "), "dendrogram, seed " + s); }
  for (const mode of [...X.TESTS.map((_, i) => String(i + 1)), "mix"]) { const q = X.plan(mode, s), l = new Set(q.map((v) => X.byId[v.id].lec)); near(sum(q.map((v) => v.pts)), 10, 1e-9, "mock test: points"); ok(q.length === 12 && new Set(q.map((v) => v.id)).size === 12 && l.size >= 5 && (mode !== "mix" || l.size === 8), `mock test ${mode}, seed ${s}: ${q.length} exercises, ${l.size} lectures`); }
}
/* a box "Similar to last year" needs the label in the heading above it, and the other way around */
for (const S of SIGNALS) for (const p of read(S.dir + "/index.html").split(/(?=<h3|<h2|<header)/).filter((v) => v.startsWith("<h3 id"))) ok(p.includes("tag-near") === p.includes('<div class="near">'), `${S.dir}: label and box "Similar" do not match: ${p.slice(0, 40)}`);
/* the plan of the mock tests */
X.TESTS.forEach((t, i) => { ok(t.length === X.TYPES.length && t.every((id, k) => X.TYPES[k].use.includes(id)), `test ${i + 1}: each exercise fits its question type`); ok(SIGNALS.every((S) => t.some((id) => X.byId[id].lec === S.dir)), `test ${i + 1}: all five signals`); });
ok(X.TESTS[0].every((id) => X.byId[id].asked), "test 1 has only topics of last year");
/* eeg-avg only teaches the averaging, it stands in the notes; the mock tests use eeg-ep */
for (const e of X.list) ok(e.id === "eeg-avg" || X.TYPES.some((t) => t.use.includes(e.id)), e.id + " is in no question type");
for (const e of X.list.filter((v) => v.src)) ok(X.TESTS.flat().includes(e.id), e.id + " is in no fixed test");
console.log(`exercises: ${X.list.length}, 400 versions of each; ${X.TESTS.length} mock tests and the random test: 300 versions of each`);
console.log(bad ? bad + " problem(s)" : "All content checks passed");
process.exitCode = bad ? 1 : 0;
