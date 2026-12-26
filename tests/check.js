/* Content checks. Run from the project folder: node tests/check.js */
const fs = require("fs"), path = require("path");
const root = path.join(__dirname, ".."), read = (p) => fs.readFileSync(path.join(root, p), "utf8");
const D = require("../assets/js/dsp.js");
let bad = 0;
const ok = (c, m) => { if (!c) { bad++; console.log("FAIL " + m); } };

/* ---- questions ---- */
const page = read("emg/index.html"), data = JSON.parse(read("data/emg-questions.json"));
const ids = [...page.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]);
ok(new Set(ids).size === ids.length, "duplicate ids in the page: " + ids.filter((x, i) => ids.indexOf(x) !== i));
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
    ok(q.slides.length && q.slides.every((s) => s >= 1 && s <= 50), q.id + ": slides");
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
console.log(`${mcs} multiple choice; the right option is the longest in ${longest} (chance level is about ${Math.round(mcs / 4)})`);

/* ---- slide coverage: every slide with content is referenced on the page ---- */
const cited = new Set();
for (const m of page.matchAll(/class="ref">slides? ([^<]+)</g))
  for (const part of m[1].split(",")) { const [a, b] = part.split("–").map((x) => parseInt(x)); for (let s = a; s <= (b || a); s++) cited.add(s); }
const missing = []; for (let s = 1; s <= 50; s++) if (![3, 14, 36, 44].includes(s) && !cited.has(s)) missing.push(s);
ok(!missing.length, "slides never cited: " + missing);

/* ---- links: relative, and the target exists ---- */
for (const f of ["index.html", "emg/index.html"]) for (const m of read(f).matchAll(/(?:href|src)="([^"]+)"/g)) {
  const u = m[1]; if (u.startsWith("data:")) continue;
  if (u.startsWith("#")) { ok(ids.includes(u.slice(1)), `${f}: ${u}`); continue; }
  ok(!/^(\/|https?:)/.test(u), `${f}: not relative: ${u}`);
  ok(fs.existsSync(path.join(root, path.dirname(f), u)), `${f}: missing ${u}`);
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
console.log(bad ? bad + " problem(s)" : "All content checks passed");
process.exitCode = bad ? 1 : 0;
