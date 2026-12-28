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
    ok(q.slides.length && q.slides.every((s) => s >= 1 && s <= S.slides), q.id + ": slides");
    ok(q.topic, q.id + ": topic");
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

/* ---- links: relative, and the target exists ---- */
for (const f of ["ecg/pump.html", "ecg/leads.html"]) idsOf[f] = [...read(f).matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]);
for (const f of ["index.html", ...Object.keys(idsOf)]) for (const m of read(f).matchAll(/(?:href|src)="([^"]+)"/g)) {
  const u = m[1]; if (u.startsWith("data:")) continue;
  if (u.startsWith("#")) { ok((idsOf[f] || []).includes(u.slice(1)), `${f}: ${u}`); continue; }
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
console.log(bad ? bad + " problem(s)" : "All content checks passed");
process.exitCode = bad ? 1 : 0;
