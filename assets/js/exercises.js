/* Exam-style exercises. Each entry has make(R): R gives random numbers from one seed, so the same
   seed always gives the same exercise. Works in the browser (Bio.exercises) and in node (tests).
   The lectures without a page, and the plan of the mock tests, are in exercises-more.js.
   Parts of an exercise:
     num    f: [{ l: label, u: unit, v: right value, tol: allowed error (absolute), pct: percent }]
     mc     q, o: [{ h: text, ok: right?, why }]      one right option
     multi  q, o: [{ h: text, ok, why }]              several right options
     order  q, cards: [html], right: [card numbers in the right order], text: true for cards with words
     open   q, model, pts: [points to tick]
   w: weight of the part inside the exercise (1 if not given). d: the given numbers, for the tests. */
(function () {
"use strict";
const node = typeof module !== "undefined";
const D = node ? require("./dsp.js") : window.DSP, P = node ? require("./pictures.js") : window.Pics;

/* ---------- helpers ---------- */
const fmt = (v, d = 0) => { const s = Math.abs(v).toFixed(d), [a, b] = s.split("."); return (v < 0 && +s ? "−" : "") + a.replace(/\B(?=(\d{3})+$)/g, ",") + (b ? "." + b : ""); };
const sg = (v, d) => (+v.toFixed(d) > 0 ? "+" : "") + fmt(v, d); /* with a sign */
const br = (v, d) => (v < 0 ? `(${fmt(v, d)})` : fmt(v, d)); /* negative numbers in brackets */
const s3 = (v) => fmt(v, Math.max(0, 2 - Math.floor(Math.log10(v)))); /* three digits */
const rnd = (v, d) => Math.round(v * 10 ** d) / 10 ** d;
function dice(seed) {
  const r = D.rng(seed), R = { r, n: r.normal };
  R.int = (a, b) => a + Math.floor(r() * (b - a + 1));
  R.step = (a, b, s) => rnd(a + R.int(0, Math.round((b - a) / s)) * s, 6);
  R.pick = (a) => a[R.int(0, a.length - 1)];
  R.mix = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = R.int(0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  R.some = (a, n) => R.mix(a).slice(0, n);
  R.until = (f, ok) => { for (let i = 0; i < 5000; i++) { const x = f(); if (ok(x)) return x; } throw Error("no fitting numbers"); };
  return R;
}
/* one right option first, then [text, why it is wrong] */
const one = (R, q, right, why, wrong) => ({ t: "mc", q, o: R.mix([{ h: right, ok: true, why }, ...wrong.map(([h, w]) => ({ h, ok: false, why: w }))]) });
const G = (a) => `G<sub>${a}</sub>`, V = (a) => `V<sub>${a}</sub>`;
const L = [], add = (lec, id, title, kind, asked, link, slides, make) => L.push({ lec, id: lec + "-" + id, title, kind, asked, link, slides, make });
const CALC = "calculate", READ = "read a picture", ORDER = "put in order", PICK = "choose", WHY = "choose and explain", WRITE = "write it down";

/* a list of possible disturbances: which ones are noise? */
function noiseList(R, sig, noise, not) {
  const a = R.some(noise, R.int(3, 4)), b = R.some(not, 6 - a.length);
  return { q: `What can add <b>noise</b> to an ${sig} recording? Mark every right item. More than one is right.`, parts: [{ t: "multi", o: R.mix([...a.map(([h, why]) => ({ h, ok: true, why })), ...b.map(([h, why]) => ({ h, ok: false, why }))]) }], sol: [`Ask for each item: does it come from the thing I want to measure? Then it is <b>signal</b>.`, `Does it add a voltage from somewhere else? Then it is <b>noise</b>.`] };
}

/* ================= EMG ================= */
add("emg", "adc", "Resolution of an A/D converter", CALC, true, "#s7-adc", [], (R) => {
  const bits = R.pick([8, 10, 12, 14, 16]), U = R.pick([1, 2.5, 5, 10]), lev = 2 ** bits, v = (2 * U * 1000) / (lev - 1);
  return { d: { bits, U }, q: `An electrophysiological signal lies in the range ±${U} V. It is digitized with a ${bits}-bit A/D converter. How many levels does the converter have, and what is the resolution?`,
    parts: [{ t: "num", f: [{ l: "Levels", v: lev, tol: 0 }, { l: "Resolution", u: "mV", v, tol: v * 0.012 }] }],
    sol: [`Full range: from −${U} V to +${U} V is <b>${fmt(2 * U)} V</b>.`, `Levels: 2<sup>${bits}</sup> = <b>${fmt(lev)}</b>. Steps between them: ${fmt(lev - 1)}.`, `Resolution = ${fmt(2 * U)} V / ${fmt(lev - 1)} = <b>${s3(v)} mV</b> per LSB.`] };
});
add("emg", "gain", "The largest gain without cutting the signal", CALC, false, "#s7-gain", [26, 27, 28], (R) => {
  const A = R.pick([1, 2, 4, 5, 10]), U = R.pick([1, 2, 5, 10]), g = (U * 1000) / A, x = R.step(0.1, 0.9, 0.1), out = (x * g) / 1000;
  return { d: { A, U, x }, q: `The largest EMG you expect is ${A} mV. The recording device accepts at most ${U} V. What is the largest gain you can use? With this gain, how large does an EMG of ${x} mV become?`,
    parts: [{ t: "num", f: [{ l: "Largest gain", v: g, tol: g * 0.005 }, { l: `Output for ${x} mV`, u: "V", v: out, tol: Math.max(out * 0.015, 0.0006) }] }],
    sol: [`Gain = V<sub>out</sub> / V<sub>in</sub>. Use the same unit: ${U} V = ${fmt(U * 1000)} mV.`, `Largest gain = ${fmt(U * 1000)} mV / ${A} mV = <b>${fmt(g)}</b>. With more gain the peaks are cut off.`, `Output = ${x} mV × ${fmt(g)} = ${fmt(x * g, x * g < 10 ? 1 : 0)} mV = <b>${rnd(out, 4)} V</b>.`] };
});
add("emg", "rate", "Sampling rate and amount of data", CALC, false, "#s7-sample", [33], (R) => {
  const f = R.pick([400, 500, 800, 1000, 1500, 2000]), c = R.pick([2, 4, 6, 8, 16]), s = R.pick([10, 20, 30, 60]);
  return { d: { f, c, s }, q: `An EMG contains frequencies up to ${fmt(f)} Hz. You record ${c} channels for ${s} seconds. Find the lowest sampling rate for one channel, the total number of samples per second, and the number of samples in the whole recording.`,
    parts: [{ t: "num", f: [{ l: "Lowest rate for one channel", u: "Hz", v: 2 * f, tol: 0 }, { l: "All channels together", u: "samples per second", v: 2 * f * c, tol: 0 }, { l: "Whole recording", u: "samples", v: 2 * f * c * s, tol: 0 }] }],
    sol: [`The rate must be at least twice the highest frequency: 2 × ${fmt(f)} Hz = <b>${fmt(2 * f)} Hz</b>.`, `Total = rate × number of channels = ${fmt(2 * f)} × ${c} = <b>${fmt(2 * f * c)}</b> samples per second.`, `In ${s} s: ${fmt(2 * f * c)} × ${s} = <b>${fmt(2 * f * c * s)}</b> samples.`] };
});
add("emg", "speed", "Conduction speed of a nerve", CALC, false, "#s10-speed", [46], (R) => {
  const [dist, l1, dl] = R.until(() => [R.step(0.16, 0.32, 0.01), R.step(3, 4.4, 0.1), R.step(3, 6, 0.1)], ([a, , t]) => a / t > 0.042 && a / t < 0.068), l2 = rnd(l1 + dl, 1), v = (dist * 1000) / dl;
  return { d: { dist, l1, l2 }, q: `A motor nerve is stimulated at two points that are ${fmt(dist * 100)} cm apart. The muscle answers after ${fmt(l1, 1)} ms for the near point and after ${fmt(l2, 1)} ms for the far point. What is the conduction speed?`,
    parts: [{ t: "num", f: [{ l: "Speed", u: "m/s", v, tol: v * 0.012 }] }],
    sol: [`Difference of the latencies: ${fmt(l2, 1)} − ${fmt(l1, 1)} = <b>${fmt(dl, 1)} ms</b>. The time at the junction and in the muscle is in both, so it cancels.`, `Change the units: ${fmt(dist * 100)} cm = ${dist} m, ${fmt(dl, 1)} ms = ${rnd(dl / 1000, 5)} s.`, `Speed = distance / time = ${dist} / ${rnd(dl / 1000, 5)} = <b>${fmt(v, 1)} m/s</b>.`] };
});
add("emg", "rect", "Rectification, mean and RMS", CALC, false, "#s9-rect", [38, 39], (R) => {
  const x = R.until(() => Array.from({ length: 5 }, () => R.int(-6, 6)), (a) => a.every((v) => v) && a.filter((v) => v < 0).length >= 2 && a.filter((v) => v < 0).length <= 3 && Math.abs(a.reduce((s, v) => s + v, 0)) <= 3);
  const sum = (a) => a.reduce((s, v) => s + v, 0), f = x.map(Math.abs), h = x.map((v) => Math.max(0, v)), q = x.map((v) => v * v), rms = Math.sqrt(sum(q) / 5);
  return { d: { x }, q: `Five samples of an EMG, in mV: <b>${x.map((v) => fmt(v)).join(", ")}</b>. Calculate the mean of the raw signal, the mean after full-wave rectification, the mean after half-wave rectification, and the RMS.`,
    parts: [{ t: "num", f: [{ l: "Mean, raw", u: "mV", v: sum(x) / 5, tol: 0.011 }, { l: "Mean, full-wave", u: "mV", v: sum(f) / 5, tol: 0.011 }, { l: "Mean, half-wave", u: "mV", v: sum(h) / 5, tol: 0.011 }, { l: "RMS", u: "mV", v: rms, tol: 0.055 }] }],
    sol: [`Raw: the sum is ${fmt(sum(x))}, divided by 5 = <b>${fmt(sum(x) / 5, 1)} mV</b>. Positive and negative values cancel.`, `Full-wave: ${f.join(", ")}. Mean = ${sum(f)} / 5 = <b>${fmt(sum(f) / 5, 1)} mV</b>.`, `Half-wave: ${h.join(", ")}. Still divide by 5: ${sum(h)} / 5 = <b>${fmt(sum(h) / 5, 1)} mV</b>.`, `RMS: square (${q.join(", ")}), take the mean (${fmt(sum(q) / 5, 1)}), then the square root: <b>${fmt(rms, 2)} mV</b>.`] };
});
add("emg", "fatigue", "Which muscle is tired?", READ, false, "#s10-fat", [42, 43, 48], (R) => {
  const m = [R.int(82, 100), R.int(42, 54)], tired = R.int(0, 1), M = tired ? m : [m[1], m[0]], N = ["A", "B"], other = N[1 - tired];
  const fig = `<div class="svgs two">${M.map((q, i) => { const a = q === m[1] ? 1 : 0.62, p = []; for (let f = 0; f <= 300; f += 4) p.push([f, a * (f / q) ** 2 * Math.exp((-2.674 * f) / q) * 13]); return `<figure>${P.plot({ label: `Power spectrum ${N[i]}, highest near ${Math.round((q * 2) / 2.674 / 5) * 5} Hz`, w: 300, left: 24, name: N[i], x: [0, 300], y: [0, 1.05], xs: [0, 50, 100, 150, 200, 250].map((v) => [v]), gx: [50, 100, 150, 200, 250], xl: "frequency (Hz)", c: [{ p, col: "var(--c-signal)", fill: true }] })}</figure>`; }).join("")}</div>`;
  return { d: { tired: N[tired], M }, q: "The two power spectra come from the same muscle: once fresh, once tired. Which one belongs to the <b>tired</b> muscle, and why?", fig,
    parts: [one(R, "", `${N[tired]}, because its power lies at lower frequencies`, "In fatigue the spectrum moves to lower frequencies, so the median frequency falls. The amplitude rises.", [[`${N[tired]}, because a tired muscle sends fewer signals`, "The plot is right, but the reason is wrong. The amplitude of a tired muscle rises."], [`${other}, because its power lies at higher frequencies`, "Fatigue moves the spectrum to lower frequencies, not to higher ones."], [`${other}, because its total power is smaller`, "In fatigue the amplitude goes up, so the power is larger, not smaller."]])],
    sol: [`Compare where the hills lie. The hill of ${N[tired]} is further left, at lower frequencies.`, "Fatigue: the spectrum moves to lower frequencies, the <b>median frequency falls</b>.", `The area under the curve is the power. It is larger in ${N[tired]}: the <b>amplitude rises</b>.`] };
});
add("emg", "noise", "What is noise in the EMG?", PICK, true, "#s8-table", [34, 35, 37], (R) => noiseList(R, "EMG", [["Moving cables", "Cable movement adds sudden jumps."], ["The power line, 50 Hz", "It adds a regular wave of 50 Hz."], ["The electricity of the heart", "The ECG adds one spike for each heartbeat."], ["Activity of a neighboring muscle", "This is crosstalk: real EMG, but from the wrong muscle."], ["Bad contact between electrode and skin", "It makes the baseline wander."], ["Thermal noise of the amplifier", "The electronics add a thin random noise."]], [["Recruitment of more motor units", "This is how the muscle makes more force. It is signal."], ["A higher firing rate of the motor units", "This belongs to the muscle you study. It is signal."], ["Fatigue of the muscle you study", "It changes the EMG, but it is information about the muscle."], ["A stronger contraction of the muscle you study", "This is exactly what you want to record."]]));

/* ================= ECG ================= */
const PART = ["", "The P wave", "The PR segment", "The QRS complex", "The ST segment", "The T wave", "The flat line after the T wave"];
const NOW = ["", "The depolarization starts at the SA node and spreads over the atria.", "The atria are completely depolarized and the pulse waits at the AV node.", "The ventricles begin to depolarize while the atria repolarize.", "The ventricles are completely depolarized.", "The ventricles begin to repolarize, from the apex.", "The ventricles are completely repolarized."];
add("ecg", "six", "Six heart pictures in the right order", ORDER, true, "#s6-six", [43, 44], (R) => {
  const st = R.until(() => R.mix([1, 2, 3, 4, 5, 6]), (a) => a.some((v, i) => v !== i + 1)), right = [1, 2, 3, 4, 5, 6].map((k) => st.indexOf(k));
  return { d: { st }, q: "Put the six pictures of one heartbeat in the right order. Start with the P wave.", parts: [{ t: "order", cards: st.map((k, i) => P.heart(k, P.AZ[i])), note: P.key, right }], sol: right.map((c, i) => `<b>${P.AZ[c]}</b>: ${NOW[i + 1]} (${PART[i + 1].replace(/^The /, "")})`) };
});
add("ecg", "part", "Which part of the ECG is this?", READ, true, "#s6-six", [43, 44], (R) => {
  const k = R.int(1, 6), w = R.some([1, 2, 3, 4, 5, 6].filter((v) => v !== k), 3);
  return { d: { k }, q: "Which part of the ECG belongs to this picture of the heart?", fig: `<div class="svgs one small"><figure>${P.heart(k, "")}</figure></div>${P.key}`, parts: [one(R, "", PART[k], NOW[k], w.map((v) => [PART[v], "At this time: " + NOW[v][0].toLowerCase() + NOW[v].slice(1)]))], sol: [`What you see: ${NOW[k][0].toLowerCase() + NOW[k].slice(1)}`, `This is <b>${PART[k][0].toLowerCase() + PART[k].slice(1)}</b>.`] };
});
add("ecg", "strip", "Heart rate from millimeter paper", READ, true, "#s7-rate", [45, 46, 78], (R) => {
  const rr = R.int(15, 30), a = R.int(5, 9), h = R.int(8, 13), pos = []; for (let x = a; x < 55; x += rr) pos.push(x); const s = rr * 0.04, hr = 60 / s;
  return { d: { rr, h, pos }, q: "This ECG was recorded at 25 mm/s and 10 mm/mV. Count the small squares. Find the RR interval, the heart rate, and the height of the R wave above the baseline.", fig: P.strip(pos, h, `ECG on millimeter paper. The R peaks are ${rr} small squares apart and ${h} small squares high.`),
    parts: [{ t: "num", f: [{ l: "RR interval", u: "s", v: s, tol: 0.021 }, { l: "Heart rate", u: "beats per minute", v: hr, tol: hr * 0.035 }, { l: "R wave", u: "mV", v: h / 10, tol: 0.051 }] }],
    sol: [`Between two R peaks: ${rr} small squares. RR = ${rr} × 0.04 s = <b>${fmt(s, 2)} s</b>.`, `Heart rate = 60 / ${fmt(s, 2)} = <b>${fmt(hr)} beats per minute</b>.`, `The R wave is ${h} small squares high. One is 0.1 mV: <b>${fmt(h / 10, 1)} mV</b>.`] };
});
add("ecg", "leads", "Calculate the six limb leads", CALC, true, "#s8-aug", [49, 50, 53, 60], (R) => {
  const [ra, la, ll] = R.until(() => [R.step(-0.7, 0.1, 0.1), R.step(-0.3, 0.5, 0.1), R.step(0.2, 1.3, 0.1)], (a) => new Set(a).size === 3), w = (ra + la + ll) / 3, m = (l, v, tol = 0.011) => ({ l, u: "mV", v: rnd(v, 6), tol });
  const ok = (n, v) => `${n} = 3/2 (${fmt(v, 1)} − ${br(w, 3)}) = <b>${sg(1.5 * (v - w), 2)}</b>`;
  return { d: { ra, la, ll }, q: `At one moment: ${V("RA")} = ${sg(ra, 1)} mV, ${V("LA")} = ${sg(la, 1)} mV, ${V("LL")} = ${sg(ll, 1)} mV. Calculate the bipolar leads, the Wilson terminal and the augmented leads.`,
    parts: [{ t: "num", f: [m("Lead I", la - ra), m("Lead II", ll - ra), m("Lead III", ll - la), m("Wilson terminal", w, 0.0051), m("aVR", 1.5 * (ra - w), 0.016), m("aVL", 1.5 * (la - w), 0.016), m("aVF", 1.5 * (ll - w), 0.016)] }],
    sol: [`I = LA − RA = ${fmt(la, 1)} − ${br(ra, 1)} = <b>${sg(la - ra, 1)}</b>. II = LL − RA = ${fmt(ll, 1)} − ${br(ra, 1)} = <b>${sg(ll - ra, 1)}</b>. III = LL − LA = ${fmt(ll, 1)} − ${br(la, 1)} = <b>${sg(ll - la, 1)}</b>.`, `Check: I + III = ${sg(ll - ra, 1)} = II.`, `${V("W")} = (${fmt(ra, 1)} + ${br(la, 1)} + ${br(ll, 1)}) / 3 = <b>${sg(w, 3)}</b>.`, `${ok("aVR", ra)}. ${ok("aVL", la)}. ${ok("aVF", ll)}.`, "Check: aVR + aVL + aVF = 0. All values are in mV."] };
});
add("ecg", "back", "From the leads back to the limbs", CALC, false, "#s8-bip", [49, 50], (R) => {
  const [ra, la, ll] = R.until(() => [R.step(-0.6, 0, 0.1), R.step(-0.2, 0.5, 0.1), R.step(0.3, 1.2, 0.1)], (a) => new Set(a).size === 3), N = ["I", "II", "III"], v = [la - ra, ll - ra, ll - la].map((x) => rnd(x, 1)), k = R.int(0, 2), g = [0, 1, 2].filter((i) => i !== k);
  const how = [`I = II − III = ${fmt(v[1], 1)} − ${br(v[2], 1)}`, `II = I + III = ${fmt(v[0], 1)} + ${br(v[2], 1)}`, `III = II − I = ${fmt(v[1], 1)} − ${br(v[0], 1)}`][k];
  return { d: { ra, la, ll, k }, q: `At one moment, lead ${N[g[0]]} shows ${sg(v[g[0]], 1)} mV and lead ${N[g[1]]} shows ${sg(v[g[1]], 1)} mV. The left leg has ${V("LL")} = ${sg(ll, 1)} mV. Find lead ${N[k]} and the voltages of the two arms.`,
    parts: [{ t: "num", f: [{ l: "Lead " + N[k], u: "mV", v: v[k], tol: 0.011 }, { l: "Right arm", u: "mV", v: ra, tol: 0.011 }, { l: "Left arm", u: "mV", v: la, tol: 0.011 }] }],
    sol: [`Einthoven's law: I + III = II. So ${how} = <b>${sg(v[k], 1)} mV</b>.`, `II = LL − RA, so RA = LL − II = ${fmt(ll, 1)} − ${br(v[1], 1)} = <b>${sg(ra, 1)} mV</b>.`, `III = LL − LA, so LA = LL − III = ${fmt(ll, 1)} − ${br(v[2], 1)} = <b>${sg(la, 1)} mV</b>.`] };
});
add("ecg", "pump", "Stroke volume, ejection fraction, cardiac output", CALC, false, "#s3-vol", [11, 12, 13, 15], (R) => {
  const [full, left] = R.until(() => [R.step(100, 180, 5), R.step(30, 130, 5)], ([a, b]) => { const e = (100 * (a - b)) / a; return a - b >= 35 && a - b <= 110 && [40, 55, 70].every((z) => Math.abs(e - z) > 2) && e < 78; }), hr = R.step(50, 110, 5), sv = full - left, ef = (100 * sv) / full, co = (sv * hr) / 1000, C = ["High function", "Normal function", "Low function", "Possible heart failure"], k = ef > 70 ? 0 : ef > 55 ? 1 : ef > 40 ? 2 : 3, Z = ["above 70%", "55–70%", "40–55%", "below 40%"];
  return { d: { full, left, hr }, q: `A ventricle holds ${full} ml when it is full. After the beat, ${left} ml are left. The heart rate is ${hr} beats per minute. Calculate the stroke volume, the ejection fraction and the cardiac output.`,
    parts: [{ t: "num", w: 3, f: [{ l: "Stroke volume", u: "ml", v: sv, tol: 0 }, { l: "Ejection fraction", u: "%", v: ef, tol: 0.6, pct: true }, { l: "Cardiac output", u: "liters per minute", v: co, tol: 0.051 }] }, { t: "mc", q: "What do the slides call this ejection fraction?", o: C.map((h, i) => ({ h, ok: i === k, why: `${h}: ${Z[i]}.` })) }],
    sol: [`Stroke volume = full − left = ${full} − ${left} = <b>${sv} ml</b>.`, `Ejection fraction = ${sv} / ${full} × 100% = <b>${fmt(ef)}%</b>. Divide by the <b>full</b> volume.`, `Cardiac output = ${sv} ml × ${hr} = ${fmt(sv * hr)} ml = <b>${fmt(co, 1)} liters per minute</b>.`, `An ejection fraction of ${Z[k]} is called <b>${C[k][0].toLowerCase() + C[k].slice(1)}</b>.`] };
});
add("ecg", "dirty", "Recognize the noise on an ECG", READ, true, "#s9-noise", [79, 80, 81], (R) => {
  const k = R.int(0, 2), fs = 300, T = 3.4, a = R.step(0.25, 0.5, 0.05), rr = R.step(0.7, 0.95, 0.05), b = []; for (let t = a; t < T; t += rr) b.push(t); const ph = R.r() * 6, w = 0.22 + R.r() * 0.12, am = k === 1 ? 0.5 : 0;
  const y = D.ecg(fs, T, b).map((v, i) => v + (k === 0 ? 0.1 * Math.sin((2 * Math.PI * 50 * i) / fs) : k === 1 ? am * Math.sin((2 * Math.PI * w * i) / fs + ph) : 0.075 * R.n()));
  const N = ["The power line", "Movement and slow drift of the baseline", "The patient's muscles"], S = ["a regular band of the same width everywhere", "a slow up and down of the whole curve", "an irregular, fast fuzz"];
  const src = one(R, "Where does the noise come from?", N[k], `You see ${S[k]}.`, [...[0, 1, 2].filter((i) => i !== k).map((i) => [N[i], `Then you would see ${S[i]}.`]), ["The delay at the AV node", "This belongs to the heartbeat. It is not noise."]]);
  const fix = one(R, "Which filter removes it?", ["A notch filter at 50 Hz", "A high-pass filter with a low cutoff"][k], "", [["A high-pass filter with a low cutoff", "It removes slow drift. The 50 Hz stay."], ["A notch filter at 50 Hz", "It removes only 50 Hz. The slow drift stays."]].filter((_, i) => i === k).concat([["A low-pass filter at 1 Hz", "It would remove almost the whole ECG."], ["A higher sampling rate", "The noise is in the signal already. More samples do not remove it."]]));
  return { d: { k }, q: "Look at this ECG. It is disturbed by one kind of noise.", fig: P.trace(y, [-0.95, 1.6], `ECG with noise: ${S[k]}`, T), parts: k < 2 ? [src, fix] : [src], sol: [`You see ${S[k]}. This is ${["power line interference (AC interference)", "baseline wander, for example from movement or breathing", "electromyographic contamination: the EMG of tense muscles"][k]}.`, ["A notch filter cuts out one single frequency: 50 Hz.", "The drift is much slower than the ECG. A high-pass filter lets the ECG pass and stops the drift.", "The slides show no filter for it. EMG and ECG share the same frequencies. The patient should lie still and relaxed."][k]] };
});
add("ecg", "noise", "What is noise in the ECG?", PICK, true, "#s9-noise", [79, 80, 81], (R) => noiseList(R, "ECG", [["The power line, 50 Hz", "It adds a regular band to the curve."], ["Movement of the patient", "It makes the baseline wander."], ["Tense or shivering muscles", "Their EMG adds an irregular, fast fuzz."], ["Slow wandering of the baseline", "It is one of the three noise sources on the slides."]], [["The delay at the AV node", "It belongs to every normal heartbeat."], ["Repolarization of the ventricles", "This is the T wave. It is signal."], ["Repolarization of the atria", "It is hidden in the QRS, but it comes from the heart."], ["A fast heart rate", "It changes the ECG, but it is information about the heart."]]));

/* ================= EEG ================= */
add("eeg", "ep", "Averaging of evoked potentials", WRITE, true, "#s10-ep", [], (R) => {
  const M = R.pick([50, 80, 100, 150, 200]), what = R.pick(["a flash of light", "a short tone", "a picture"]);
  return { d: { M }, q: `A person gets the same stimulus, ${what}, ${M} times. Show with formulas how you calculate the evoked potential from the ${M} recordings. Name your assumptions.`,
    parts: [{ t: "open", model: `One recording: r<sub>i</sub>(t) = s<sub>i</sub>(t) + n<sub>i</sub>(t), i = 1 … ${M}. r<sub>i</sub> is the total potential, s<sub>i</sub> the wanted signal, n<sub>i</sub> the noise (the normal EEG). Average: E(r<sub>i</sub>(t)) = (1/${M}) Σ r<sub>i</sub>(t) = (1/${M}) [Σ s<sub>i</sub>(t) + Σ n<sub>i</sub>(t)]. The evoked potential is the same each time: s<sub>i</sub>(t) = s(t). The noise is random, independent of the stimulus and uncorrelated between the repetitions, with mean 0. So its average goes to 0 and E(r<sub>i</sub>(t)) = s(t).`,
      pts: [`r<sub>i</sub>(t) = s<sub>i</sub>(t) + n<sub>i</sub>(t), with the meaning of the symbols`, `The average: (1/M) times the sum, with M = ${M}`, "Assumption: the evoked potential is identical each time", "Assumption: the noise is random and independent of the stimulus, with mean 0", "Result: E(r<sub>i</sub>(t)) = s(t)"] }],
    sol: ["Model of one recording → average → assumption for the signal → assumption for the noise → result.", "If you forget the formula: the whisper is always the same, the noise of the room is not."] };
});
add("eeg", "avg", "Averaging with numbers", CALC, false, "#s10-ep", [], (R) => {
  const M = R.pick([4, 5]), s = [-R.int(3, 9), R.int(2, 8)], T = ["100 ms", "200 ms"], k = R.int(0, M - 1);
  /* the noise adds up to 0, so that the average is exactly the evoked potential */
  const n = s.map((v) => R.until(() => { const a = Array.from({ length: M - 1 }, () => R.int(-15, 15)); return [...a, -a.reduce((x, y) => x + y, 0)]; }, (a) => new Set(a).size === M && a.every((x) => Math.abs(x) >= 2 && Math.abs(x) <= 15 && x + v) && Math.max(...a.map(Math.abs)) > Math.abs(v)));
  const r = n.map((a, j) => a.map((x) => x + s[j])), sum = r.map((a) => a.reduce((x, y) => x + y, 0)), list = (a) => a.map((v, i) => (i ? br(v) : fmt(v))).join(" + ");
  return { d: { r, k }, q: `A person hears the same tone ${M} times. The table shows the recorded potential r after each tone. Calculate the evoked potential at both times.`,
    fig: `<div class="table"><table><thead><tr><th>Recording</th>${T.map((t) => `<th>r at ${t}</th>`).join("")}</tr></thead><tbody>${r[0].map((v, i) => `<tr><th scope="row">${i + 1}</th><td>${fmt(v)} µV</td><td>${fmt(r[1][i])} µV</td></tr>`).join("")}</tbody></table></div>`,
    parts: [{ t: "num", w: 2, f: T.map((t, j) => ({ l: `Evoked potential at ${t}`, u: "µV", v: s[j], tol: 0 })) },
      { t: "num", w: 1, q: `Take your average as the evoked potential s. What was the noise n (with its sign) in recording ${k + 1} at 100 ms?`, f: [{ l: `Noise in recording ${k + 1}`, u: "µV", v: n[0][k], tol: 0 }] },
      { ...one(R, "Why does the average show the evoked potential and not the noise?", "The evoked potential is the same each time, the noise is random with mean 0", "Equal values stay in the average. Random plus and minus values cancel.", [["The noise is smaller than the evoked potential", "It is the other way round. That is why you cannot see the evoked potential in one recording."], ["The noise is the same each time, so it can be subtracted", "If it were the same each time, it would stay in the average."], ["The average is a filter that removes all high frequencies", "Averaging does not look at the frequency. It keeps what is the same after each stimulus."]]), w: 1 }],
    sol: [...T.map((t, j) => `At ${t}: ${list(r[j])} = ${fmt(sum[j])}. Divided by ${M}: <b>${fmt(s[j])} µV</b>.`), `Noise: r = s + n, so n = r − s = ${fmt(r[0][k])} − ${br(s[0])} = <b>${fmt(n[0][k])} µV</b>.`, `Check: all the noise values at 100 ms are ${n[0].map((v) => fmt(v)).join(", ")}. Their sum is 0. Here this is exact, in a real recording a small rest stays.`] };
});
add("eeg", "adc", "The smallest EEG change you can record", CALC, true, "#s7-adc", [], (R) => {
  const bits = R.pick([10, 12, 14, 16]), U = R.pick([1, 2.5, 5, 10]), g = R.pick([1000, 10000, 100000]), st = (2 * U * 1000) / (2 ** bits - 1), x = (st * 1000) / g;
  return { d: { bits, U, g }, q: `An EEG is amplified ${fmt(g)} times. Then a ${bits}-bit A/D converter with the range ±${U} V digitizes it. How large is one step of the converter? Which change of the EEG at the scalp does it stand for?`,
    parts: [{ t: "num", f: [{ l: "One step", u: "mV", v: st, tol: st * 0.012 }, { l: "Change at the scalp", u: "µV", v: x, tol: x * 0.03 }] }],
    sol: [`Full range ${fmt(2 * U)} V, steps 2<sup>${bits}</sup> − 1 = ${fmt(2 ** bits - 1)}. One step = <b>${s3(st)} mV</b>.`, `This is the signal <b>after</b> the amplifier. At the scalp it is ${fmt(g)} times smaller.`, `${s3(st)} mV = ${s3(st * 1000)} µV. Divided by ${fmt(g)}: <b>${s3(x)} µV</b>.`] };
});
add("eeg", "amp", "What comes out of the differential amplifier?", CALC, false, "#s7-diff", [26, 32], (R) => {
  const hum = R.step(1000, 9000, 500), e = R.step(-90, 90, 10) || 40, b = R.step(-40, 40, 10), g = R.pick([10000, 20000, 50000, 100000]), a1 = hum + e + b, a2 = hum + b, out = (e * g) / 1e6;
  return { d: { a1, a2, g }, q: `At one moment, input 1 of a differential amplifier gets ${fmt(a1)} µV and input 2 gets ${fmt(a2)} µV. Most of it is hum from the power line, equal at both inputs. The gain is ${fmt(g)}. What is the output? How large would it be if input 1 alone were amplified?`,
    parts: [{ t: "num", f: [{ l: "Output", u: "V", v: out, tol: Math.max(Math.abs(out) * 0.01, 0.002) }, { l: "Input 1 alone", u: "V", v: (a1 * g) / 1e6, tol: Math.abs(a1 * g) / 1e8 }] }],
    sol: [`The amplifier amplifies the <b>difference</b>: ${fmt(a1)} − ${fmt(a2)} = <b>${fmt(e)} µV</b>. The hum cancels.`, `Output = ${fmt(e)} µV × ${fmt(g)} = <b>${rnd(out, 3).toString().replace("-", "−")} V</b>.`, `Input 1 alone: ${fmt(a1)} µV × ${fmt(g)} = <b>${fmt((a1 * g) / 1e6, 1)} V</b>. Almost all of it would be hum.`] };
});
add("eeg", "rate", "Nyquist, in both directions", CALC, false, "#s9-res", [45], (R) => {
  const f = R.pick([30, 35, 40, 45, 60, 70, 80, 100]), s = R.pick([128, 200, 250, 256, 500, 512, 1000]), a = R.pick([1000, 2000, 5000]), b = R.pick([100, 200, 250, 500]);
  return { d: { f, s, a, b }, q: `1. You want to analyze EEG frequencies up to ${f} Hz. What is the lowest sampling frequency? 2. Another EEG was sampled with ${s} Hz. What is the highest frequency you can analyze? 3. A recording with ${fmt(a)} Hz is resampled to ${b} Hz. How many times less data is it?`,
    parts: [{ t: "num", f: [{ l: "1. Lowest sampling frequency", u: "Hz", v: 2 * f, tol: 0 }, { l: "2. Highest frequency", u: "Hz", v: s / 2, tol: 0 }, { l: "3. Less data by a factor of", v: a / b, tol: 0 }] }],
    sol: [`At least twice the highest frequency: 2 × ${f} = <b>${2 * f} Hz</b>.`, `The other way round, divide by two: ${s} / 2 = <b>${s / 2} Hz</b>.`, `${fmt(a)} / ${b} = <b>${a / b}</b> times less.`] };
});
add("eeg", "montage", "Calculate three montages", CALC, false, "#s7-mont", [26, 31], (R) => {
  const N = ["Fp1", "F3", "C3", "P3"], x = R.until(() => N.map(() => R.step(-40, 60, 5)), (a) => new Set(a).size === 4 && a.reduce((s, v) => s + v, 0) % 4 === 0), m = x.reduce((s, v) => s + v, 0) / 4, k = R.int(0, 3), u = (l, v) => ({ l, u: "µV", v, tol: 0 });
  return { d: { x, k }, q: `Four electrodes are measured against the same reference electrode. ${N.map((n, i) => `${n}: ${fmt(x[i])} µV`).join(", ")}. Calculate the bipolar chain (each electrode minus the next one), and ${N[k]} with the average reference of these four.`,
    parts: [{ t: "num", f: [u("Fp1 − F3", x[0] - x[1]), u("F3 − C3", x[1] - x[2]), u("C3 − P3", x[2] - x[3]), u(`${N[k]}, average reference`, x[k] - m)] }],
    sol: [`Bipolar: ${[0, 1, 2].map((i) => `${N[i]} − ${N[i + 1]} = ${fmt(x[i])} − ${br(x[i + 1])} = <b>${fmt(x[i] - x[i + 1])}</b>`).join(". ")} µV.`, `Mean of the four: ${x.map((v, i) => (i ? br(v) : fmt(v))).join(" + ")} = ${fmt(4 * m)}, divided by 4 = <b>${fmt(m)} µV</b>.`, `${N[k]} with the average reference: ${fmt(x[k])} − ${br(m)} = <b>${fmt(x[k] - m)} µV</b>.`] };
});
const AREA = { Fp: "frontal, at the front pole", F: "frontal", C: "central", P: "parietal", T: "temporal", O: "occipital" };
add("eeg", "name", "Name the electrode", READ, false, "#s6-names", [25, 30], (R) => {
  const all = Object.keys(P.HEAD), k = R.pick(all), let_ = k.replace(/[\dz]+$/, ""), n = k.slice(let_.length), side = n === "z" ? "on the midline" : +n % 2 ? "on the left" : "on the right";
  const mir = n === "z" ? null : let_ + (+n % 2 ? +n + 1 : +n - 1), w = [...new Set([mir, ...R.mix(all)])].filter((q) => q && q !== k).slice(0, 3), sd = (q) => (/z$/.test(q) ? "on the midline" : +q.slice(-1) % 2 ? "on the left" : "on the right");
  return { d: { k }, q: "The head is seen from above. What is the name of the marked electrode?", fig: P.headMap(k), parts: [one(R, "", k, `${let_} = ${AREA[let_]}. ${n === "z" ? "z = midline" : (+n % 2 ? "Odd" : "Even") + " number = " + side.slice(7)}.`, w.map((q) => [q, `${q} is ${AREA[q.replace(/[\dz]+$/, "")]}, ${sd(q)}.`]))], sol: ["First the letter, from front to back: Fp, F, C, P, O. T is at the side.", `Then the number: odd = left, even = right, z = midline. The marked one is <b>${k}</b>, ${side}.`] };
});
add("eeg", "dirty", "Recognize the noise on an EEG", READ, true, "#s8-four", [36, 37, 38, 40, 41], (R) => {
  const k = R.int(0, 3), fs = 200, T = 4, a = 0.3 + R.r() * 0.4, ph = R.r() * 6, B = [R.step(0.5, 1, 0.1), R.step(2, 2.6, 0.1), R.step(3.2, 3.6, 0.1)], bell = (t, m, s) => Math.exp(-0.5 * ((t - m) / s) ** 2);
  const y = D.eeg(fs, T, R.int(1, 9999), { delta: 4, theta: 4, alpha: 7, beta: 3 }).map((v, i) => { const t = i / fs; return v + (k === 0 ? 150 * B.reduce((s, m) => s + bell(t, m, 0.09), 0) : k === 1 ? 55 * [0, 1, 2, 3, 4].reduce((s, j) => s + bell(t, a + 0.8 * j, 0.013), 0) : k === 2 ? 32 * Math.sin(2 * Math.PI * 50 * t + 0.6) : 75 * Math.sin(2 * Math.PI * 0.3 * t + ph)); });
  const N = ["Blinking", "The heart", "The power line", "Sweat under the electrodes"], S = ["single large, wide waves at irregular times", "sharp, narrow peaks about every 0.8 s", "a dense, regular 50 Hz wave all the time", "a slow up and down of the whole curve"];
  const X = ["The eye is a dipole: the cornea is positive, the retina negative. When it moves, the voltage at the front changes by a lot.", "The electricity of the heart reaches the head. The peaks have the rhythm of the pulse.", "Cables in the room act on the person like a capacitor. Shielding, grounding and a differential amplifier help.", "Sweat changes the electrochemical balance between electrode and skin. This shifts the baseline."];
  const lim = [[-60, 200], [-60, 90], [-65, 65], [-115, 115]][k];
  return { d: { k }, q: "This EEG is disturbed. What is the most likely cause?", fig: P.trace(y, lim, `EEG with noise: ${S[k]}`, T), parts: [one(R, "", N[k], `You see ${S[k]}.`, [0, 1, 2, 3].filter((i) => i !== k).map((i) => [N[i], `Then you would see ${S[i]}.`]))], sol: [`You see ${S[k]}.`, X[k]] };
});
add("eeg", "noise", "What is noise in the EEG?", PICK, true, "#s8-four", [35, 36, 37, 38, 41], (R) => noiseList(R, "EEG", [["Movement of the electrode cables", "Movement disturbs the balance between electrode and skin."], ["Sweat under the electrodes", "It shifts the baseline slowly."], ["The electricity of the heart", "It adds a sharp peak about every 0.8 s."], ["Eye movements and blinks", "The eye is a dipole and makes large waves."], ["Power cables in the room", "They add 50 Hz through electric and magnetic fields."], ["Radio waves", "High-frequency fields are the fourth group on the slides."]], [["Synchronous activity of pyramidal neurons", "This is the source of the EEG itself."], ["Postsynaptic potentials in the cortex", "These are what the EEG measures."], ["An alpha rhythm", "A rhythm of the brain is signal."], ["The answer of the brain to a tone", "This is an evoked potential. It is signal."]]));

/* ================= MRI ================= */
add("mri", "glm", "The GLM with matrices", WRITE, true, "#s9-matrix", [66, 67, 71, 74], (R) => {
  const k = R.pick([3, 4, 5, 5, 6]), n = R.pick([100, 120, 150, 180, 200, 240, 300]);
  return { d: { k, n }, q: `A voxel is measured at ${n} time points. Write the equation of a General Linear Model with <b>${k} independent variables</b> and a constant, using matrices. Explain every quantity.`,
    parts: [{ t: "num", w: 1, f: [{ l: "Rows of X", v: n, tol: 0 }, { l: "Columns of X", v: k + 1, tol: 0 }, { l: "Rows of β", v: k + 1, tol: 0 }] }, { t: "open", w: 2, q: "Equation and explanation. Draw the matrices on paper and describe them here.", model: `y = Xβ + ε. <b>y</b> (${n} × 1): the data, the measured time series of the voxel, the dependent variable. <b>X</b> (${n} × ${k + 1}): the design matrix, a column of ones and the ${k} explanatory variables, the phenomena that we assume to affect the voxel intensity. <b>β</b> (${k + 1} × 1): β₀ is the constant, β₁ … β<sub>${k}</sub> show the contribution of each EV. <b>Xβ</b>: the estimate of the model. <b>ε</b> (${n} × 1): the residual, the noise that the EVs cannot explain.`,
      pts: ["y = Xβ + ε, drawn or described with columns and a matrix", "y: measured time series of the voxel, dependent variable", `X: design matrix with a column of ones and ${k} EVs`, "β: the contribution of each EV, with β₀ as the constant", "ε: residual, what the EVs cannot explain"] }],
    sol: [`One row for each time point: <b>${n} rows</b>.`, `One column for each variable and one column of ones: ${k} + 1 = <b>${k + 1} columns</b>. β needs one row for each column of X.`], solFig: P.glm(k) };
});
add("mri", "grad", "Which gradients, in which order?", WHY, true, "#s4-order", [20, 21, 22, 24, 25], (R) => {
  const s = R.pick(["z", "x", "y"]), [a, b] = R.mix(["x", "y", "z"].filter((v) => v !== s)), g = { [s]: R.pick(["&gt;", "&lt;"]), [a]: "&gt;", [b]: "&gt;" }, z = (v) => `${G(v)} ${g[v]} 0`, seq = (p, q, r) => `${z(p)}, then briefly ${z(q)}, then ${z(r)}`;
  const part = one(R, "Which combination can be right?", seq(s, a, b), `${G(s)} selects the slice first. Then ${G(a)} encodes the phase and ${G(b)} the frequency.`, [[`All three at the same time: ${["y", "x", "z"].map(z).join(", ")}`, "The gradients have different jobs. They are not applied at the same time."], [seq(b, a, s), `The slice must be selected first, and this needs ${G(s)}. Here it comes last.`], [seq(a, s, b), `${G(a)} comes first. This selects a slice at a right angle to ${a}, not plane E.`]]);
  return { d: { s, a, b }, q: "You want an image of the part of the body that is cut by plane E. The three gradients are used for slice, phase and frequency encoding.", fig: P.scene(s),
    parts: [part, { t: "open", q: "Give the reason for your choice.", model: `Plane E is at a right angle to the ${s} axis. So ${G(s)} is the slice-selection gradient. It is applied first, together with the RF pulse, and only the nuclei of plane E have the Larmor frequency of the pulse. Then the position inside the plane is encoded: ${G(a)} for a short time (phase encoding), then ${G(b)} during the measurement (frequency encoding). The three are not applied at the same time.`, pts: [`Plane E is at a right angle to ${s}, so ${G(s)} selects the slice`, "Slice selection comes first, together with the RF pulse", `${G(a)} for a short time: phase encoding`, `${G(b)} during the measurement: frequency encoding`] }],
    sol: [`Which axis goes straight through plane E? The <b>${s}</b> axis. So ${G(s)} comes first.`, `The plane contains ${a} and ${b}. One gets the short gradient (phase), the other the gradient during the measurement (frequency).`, `The sign of ${G(s)} does not decide anything. It only says in which direction the field grows.`] };
});
const KT = [["Its points show how strong each spatial frequency is in the slice", "k-space represents spatial frequency information."], ["The inverse 2-D Fourier transform turns it into the image", "This is how the slice is reconstructed."], ["Its center holds the low spatial frequencies, the large shapes", "The edge holds the high ones, the details."], ["Each phase-encoding step fills one line of it", "The signal is acquired again and again with different phase-encoding gradients."], ["Each of its points affects the whole image", "There is no 1-1 correspondence between points of k-space and image."]];
const KF = [["It is the image of the slice before the contrast is set", "It is not an image. It becomes one only through the Fourier transform."], ["Each of its points belongs to exactly one voxel", "There is no 1-1 correspondence. Each point affects the whole image."], ["It is the space inside the magnet with an even field", "It is not a place. It is a matrix of data."], ["Its center holds the fine details and sharp borders", "The details are at the edge. The center holds the large shapes."], ["It is a map of the T1 and T2 values of the tissue", "It holds measured signals, ordered by spatial frequency."], ["It is filled during one single phase-encoding step", "One step gives one line. Many steps are needed."]];
add("mri", "kspace", "What is k-space?", PICK, true, "#s5-k", [28, 29], (R) => {
  const t = R.pick(KT), f = R.some(KF, 3);
  return { d: { t: t[0] }, q: "Which statement about <b>k-space</b> is right?", parts: [one(R, "", t[0], t[1], f)], sol: ["k-space is the matrix in which the measured signals are stored line by line. It shows spatial frequencies, not the image.", "Center: low frequencies, large shapes. Edge: high frequencies, details. Inverse 2-D Fourier transform → image."] };
});
add("mri", "recall", "Sensitivity, precision and the others", CALC, true, "#s10-sens", [79, 80], (R) => {
  const W = R.pick([{ a: "active voxels", b: "inactive voxels", t: "A statistical test", c: "calls active" }, { a: "ill people", b: "healthy people", t: "A medical test", c: "calls ill" }, { a: "heartbeats", b: "other peaks", t: "A program that finds R peaks", c: "marks as heartbeats" }]), k = R.int(0, 2), pc = (l, v) => ({ l, u: "%", v, tol: 0.6, pct: true }), nn = (l, v) => ({ l, v, tol: 0.4 });
  if (k === 0) {
    const TP = R.step(40, 95, 5), FN = 100 - TP, neg = R.pick([200, 300, 400, 500]), FP = R.step(10, neg * 0.2, 10), TN = neg - FP;
    return { d: { k, TP, FN, FP, TN }, q: `${W.t} looks at 100 ${W.a} and ${neg} ${W.b}. It finds ${TP} of the ${W.a}. It also ${W.c} ${FP} of the ${W.b}. Calculate sensitivity, specificity, precision and accuracy.`, parts: [{ t: "num", f: [pc("Sensitivity (recall)", TP), pc("Specificity", (100 * TN) / neg), pc("Precision", (100 * TP) / (TP + FP)), pc("Accuracy", (100 * (TP + TN)) / (100 + neg))] }],
      sol: [`TP = ${TP}, FN = 100 − ${TP} = ${FN}, FP = ${FP}, TN = ${neg} − ${FP} = ${TN}.`, `Sensitivity = TP / (TP + FN) = ${TP} / 100 = <b>${TP}%</b>. Specificity = TN / (TN + FP) = ${TN} / ${neg} = <b>${fmt((100 * TN) / neg, 1)}%</b>.`, `Precision = TP / (TP + FP) = ${TP} / ${TP + FP} = <b>${fmt((100 * TP) / (TP + FP), 1)}%</b>.`, `Accuracy = (TP + TN) / all = ${TP + TN} / ${100 + neg} = <b>${fmt((100 * (TP + TN)) / (100 + neg), 1)}%</b>.`] };
  }
  const [pos, rec, pre] = R.until(() => [R.pick([50, 100, 150, 200, 300, 400]), R.pick([60, 70, 75, 80, 90, 95]), R.pick([50, 60, 75, 80, 90])], ([p, r, q]) => (p * r) % 100 === 0 && (p * r) % q === 0), TP = (pos * rec) / 100, all = (TP * 100) / pre, FP = all - TP;
  if (k === 1) return { d: { k, pos, rec, pre }, q: `In truth there are ${pos} ${W.a}. ${W.t} finds ${rec}% of them. Of everything that it ${W.c}, ${pre}% is right. How many true positives, false negatives and false positives are there?`, parts: [{ t: "num", f: [nn("True positives", TP), nn("False negatives", pos - TP), nn("False positives", FP)] }],
    sol: [`Translate the words: "finds ${rec}% of them" is the <b>sensitivity (recall)</b>. "Of everything that it ${W.c}, ${pre}% is right" is the <b>precision</b>.`, `TP = ${rec / 100} × ${pos} = <b>${TP}</b>. FN = ${pos} − ${TP} = <b>${pos - TP}</b>.`, `TP + FP = TP / precision = ${TP} / ${pre / 100} = ${all}. FP = ${all} − ${TP} = <b>${FP}</b>.`] };
  return { d: { k, pos, rec, pre }, q: `${W.t} gives ${all} positive answers. ${TP} of them are ${W.a}, the others are ${W.b}. It misses ${pos - TP} ${W.a}. Which share of the ${W.a} did it find? Which share of its positive answers is right?`, parts: [{ t: "num", f: [pc(`Share of the ${W.a} that it found`, rec), pc("Share of its positive answers that is right", pre)] }],
    sol: [`TP = ${TP}, FN = ${pos - TP}, FP = ${all} − ${TP} = ${FP}.`, `The first share starts from the truth: <b>sensitivity (recall)</b> = ${TP} / (${TP} + ${pos - TP}) = <b>${rec}%</b>.`, `The second starts from the answers of the test: <b>precision</b> = ${TP} / ${all} = <b>${pre}%</b>.`] };
});
add("mri", "many", "Many voxels and Bonferroni", CALC, false, "#s10-multi", [84, 85], (R) => {
  const n = R.pick([1000, 2000, 5000, 10000, 20000, 50000, 100000]), a = R.pick([0.05, 0.01]), c = (a / n) * 1e6;
  return { d: { n, a }, q: `A test is done separately for ${fmt(n)} voxels with α = ${a}. None of the voxels is really active. How many false positives do you expect? Which level α must each single test have after the Bonferroni correction?`,
    parts: [{ t: "num", f: [{ l: "Expected false positives", v: n * a, tol: n * a * 0.001 }, { l: "Corrected α", u: "× 10⁻⁶", v: c, tol: c * 0.01 }] }],
    sol: [`Each test is wrong with probability α. Expected: ${fmt(n)} × ${a} = <b>${fmt(n * a)}</b> false positives.`, `Bonferroni: divide α by the number of tests. ${a} / ${fmt(n)} = <b>${rnd(c, 3)} × 10⁻⁶</b>.`, "This controls the probability of at least one false positive in the whole brain."] };
});
add("mri", "relax", "Read T1 or T2 from a curve", READ, false, "#s3-relax", [16, 17, 18], (R) => {
  const two = R.r() < 0.5, T = two ? R.step(40, 120, 10) : R.step(400, 1200, 100), mx = two ? 300 : 3000, p = []; for (let i = 0; i <= 60; i++) { const t = (i / 60) * mx; p.push([t, 100 * (two ? D.t2(t, T) : D.t1(t, T))]); }
  const st = mx / 6, fig = P.plot({ label: two ? `Decay of the transverse magnetization. It reaches 37 percent at ${T} milliseconds` : `Recovery of the longitudinal magnetization. It reaches 63 percent at ${T} milliseconds`, h: 240, x: [0, mx], y: [0, 105], xs: Array.from({ length: 7 }, (_, i) => [i * st, fmt(i * st)]), ys: [0, 20, 40, 60, 80, 100].map((v) => [v, v + "%"]), gx: Array.from({ length: 31 }, (_, i) => (i * mx) / 30), gy: [10, 20, 30, 40, 50, 60, 70, 80, 90, 100], xl: "time after the pulse (ms)", c: [{ p, col: "var(--c-mag)" }] });
  return { d: { two, T }, q: two ? "The curve shows the transverse magnetization M<sub>xy</sub> after the RF pulse, in percent of its first value. Read the time constant." : "The curve shows the longitudinal magnetization M<sub>z</sub> after a 90° pulse, in percent of its equilibrium value. Read the time constant.", fig,
    parts: [{ t: "num", f: [{ l: "Time constant", u: "ms", v: T, tol: two ? 8 : 80 }] }, one(R, "Which constant is it, and what is behind it?", two ? "T2: neighboring spins lose their common phase" : "T1: the spins give energy to their surroundings", two ? "Transverse, spin-spin relaxation." : "Longitudinal, spin-lattice relaxation.", [[two ? "T1: the spins give energy to their surroundings" : "T2: neighboring spins lose their common phase", two ? "T1 describes M<sub>z</sub>, which grows back." : "T2 describes M<sub>xy</sub>, which decays."], [two ? "T2: the spins give energy to their surroundings" : "T1: neighboring spins lose their common phase", "The constant is right, but the reason belongs to the other one."]])],
    sol: [two ? "T2 is the time until M<sub>xy</sub> has fallen to about <b>37%</b>." : "T1 is the time until M<sub>z</sub> is back to about <b>63%</b>.", `Go from ${two ? 37 : 63}% across to the curve and then down: about <b>${fmt(T)} ms</b>.`, two ? "Transverse relaxation is spin-spin relaxation. The spins lose their phase coherence." : "Longitudinal relaxation is spin-lattice relaxation. The spins give energy to the surrounding molecules."] };
});
add("mri", "beta", "Read β from three voxels", READ, false, "#s9-glm", [66, 72, 74], (R) => {
  const dt = 0.5, n = 200, box = Array.from({ length: n }, (_, i) => { const t = i * dt; return (t >= 10 && t < 30) || (t >= 55 && t < 75) ? 1 : 0; }), ev = D.convolve(box, Array.from({ length: 60 }, (_, i) => D.hrf(i * dt)), dt), mx = Math.max(...ev), be = R.mix([1, -1, 0]), N = ["A", "B", "C"];
  const fig = `<div class="svgs one tight">${be.map((q, k) => { const p = ev.map((v, i) => [i * dt, (q * v) / mx + 0.13 * R.n()]); return `<figure>${P.plot({ label: `Voxel ${N[k]}: the signal ${q > 0 ? "goes up" : q < 0 ? "goes down" : "does not change"} during the two stimulus blocks`, h: k === 2 ? 122 : 88, left: 26, name: N[k], outside: true, x: [0, 100], y: [-1.6, 1.6], zero: true, gx: [], xs: k === 2 ? [0, 25, 50, 75, 100].map((v) => [v, v + " s"]) : [], c: [{ p: [[10, -1.6], [10, 1.6], [30, 1.6], [30, -1.6]], col: "var(--c-nerve)", sw: 1.4 }, { p: [[55, -1.6], [55, 1.6], [75, 1.6], [75, -1.6]], col: "var(--c-nerve)", sw: 1.4 }, { p, col: "var(--c-signal)", sw: 2 }] })}</figure>`; }).join("")}</div>`;
  const at = (v) => N[be.indexOf(v)], ask = (q, v, why) => ({ t: "mc", q, o: N.map((h, i) => ({ h: "Voxel " + h, ok: be[i] === v, why: be[i] === v ? why : `β is ${be[i] > 0 ? "positive" : be[i] < 0 ? "negative" : "near zero"} here.` })) });
  return { d: { be }, q: "The signal of three voxels during an experiment. The stimulus is on inside the two boxes.", fig, parts: [ask("Which voxel has a clearly <b>negative</b> β?", -1, "The signal falls during the stimulus: deactivation."), ask("In which voxel is β near <b>zero</b>?", 0, "The signal does not follow the stimulus.")],
    sol: ["Compare each curve with the boxes. The response comes some seconds later, because the blood reacts slowly.", `Voxel ${at(1)} goes up: β &gt; 0, <b>activation</b>. Voxel ${at(-1)} goes down: β &lt; 0, <b>deactivation</b>.`, `Voxel ${at(0)} shows only noise: β ≈ 0. The stimulus has no effect there.`] };
});

/* ================= Connectivity ================= */
const xi = "x<sub>i</sub>", xj = "x<sub>j</sub>";
add("connectivity", "lag", "Which signal comes first?", READ, true, "#s4-dir", [26, 27], (R) => {
  const c = R.pick([-60, -50, -40, -30, -20, -10, 0, 10, 20, 30, 40, 50, 60]), ph = R.r() * 6, p = []; for (let t = -100; t <= 100; t += 2) { const g = Math.exp(-(((t - c) / 15) ** 2)); p.push([t, 0.85 * g + 0.13 * Math.sin(t * 0.11 + ph) * (1 - g)]); }
  const fig = P.plot({ label: `Cross-correlation over the lag. The highest peak is at ${c} milliseconds`, h: 220, x: [-100, 100], y: [-0.4, 1], xs: [-100, -50, 0, 50, 100].map((v) => [v, fmt(v)]), ys: [[0, "0"], [0.5, "0.5"], [1, "1"]], gx: Array.from({ length: 21 }, (_, i) => i * 10 - 100), gy: [0.5], zero: true, xl: "lag τ (ms)", c: [{ p, col: "var(--c-link)" }] });
  const T = [`${xi} precedes`, `${xj} precedes`, "They are synchronized"], k = c > 0 ? 0 : c < 0 ? 1 : 2, Y = [`This is right for τ<sub>c</sub> &gt; 0.`, `This is right for τ<sub>c</sub> &lt; 0.`, "This is right for τ<sub>c</sub> ≈ 0."];
  return { d: { c }, q: `The curve shows C<sub>ij</sub>(τ), the cross-correlation of ${xi}(t) and ${xj}(t + τ). At which lag τ<sub>c</sub> is the correlation strongest? Which signal comes first?`, fig, parts: [{ t: "num", f: [{ l: "Lag τ<sub>c</sub>", u: "ms", v: c, tol: 4 }] }, { t: "mc", q: "", o: R.mix(T.map((h, i) => ({ h, ok: i === k, why: Y[i] }))) }],
    sol: [`The highest peak is at τ<sub>c</sub> = <b>${fmt(c)} ms</b>.`, ["Positive lag: the signals fit when we read x<sub>j</sub> <b>later</b>. So x<sub>j</sub> follows, and <b>x<sub>i</sub> precedes</b>.", "Negative lag: the signals fit when we read x<sub>j</sub> <b>earlier</b>. So <b>x<sub>j</sub> precedes</b>.", "Lag 0: neither comes first. The value at lag 0 is the Pearson correlation. It can also come from volume conduction."][k]] };
});
add("connectivity", "granger", "Weak or strong asymmetry?", READ, true, "#s7-read", [43, 44, 45], (R) => {
  const k = R.pick(["weak", "strong"]), fl = R.r() < 0.5, [a, b] = fl ? ["A", "B"] : ["B", "A"], st = k === "strong", d = `${a} → ${b}`, o = `${b} → ${a}`;
  const part = one(R, "What is their relation?", st ? `Strong asymmetry: the true direction is ${d}` : "Weak asymmetry: in truth A ↔ B, with unequal noise", st ? "The higher curve changes after time reversal. So the direction of the forward plot is true." : "The higher curve stays after time reversal. So the direction is false.", [[st ? "Weak asymmetry: in truth A ↔ B, with unequal noise" : `Strong asymmetry: the true direction is ${d}`, st ? "For weak asymmetry, the higher curve must stay the same. Here it changes." : "For a true direction, the higher curve must change. Here it stays."], [`Strong asymmetry: the true direction is ${o}`, st ? "Read the true direction from the forward plot, not from the reversed one." : "This is the lower curve in both plots, and nothing changes."], ["Weak asymmetry: A and B have no connection at all", "There are clear peaks near 40 Hz, so there is a connection."]]);
  return { d: { k, d }, q: "The plots show the Granger causality of two electrodes A and B, for forward and for reversed time.", fig: `<div class="svgs two"><figure>${P.granger(k, false, ["A", "B"], fl)}</figure><figure>${P.granger(k, true, ["A", "B"], fl)}</figure></div>`,
    parts: [part, { t: "open", q: "Describe what you see and what it means.", model: st ? `In forward time ${d} is large and ${o} almost zero. In reversed time ${o} is large. Time reversal turns the direction around: strong asymmetry. The direction is true and does not come from noise. ${a} influences ${b}.` : `${d} is larger than ${o} in forward time and also in reversed time. The direction stays: weak asymmetry. The estimated direction is false. It comes from a difference in noise between the channels. In truth both influence each other, A ↔ B.`, pts: [`Forward plot: ${d} is larger`, `Reversed plot: ${st ? o + " is larger, the direction turns around" : d + " is still larger, the direction stays"}`, `${st ? "Strong" : "Weak"} asymmetry`, st ? `The direction ${d} is true` : "The direction is false, caused by unequal noise: A ↔ B"] }],
    sol: ["Ask one question: is the higher curve the same in both plots?", st ? `No, it changes. Strong asymmetry, true direction. Read it from the <b>forward</b> plot: ${d}.` : "Yes, it stays. Weak asymmetry, false direction. In truth A ↔ B."] };
});
add("connectivity", "phase", "From a delay to a phase", CALC, false, "#s5-dt", [28], (R) => {
  const [f, t] = R.until(() => [R.pick([4, 5, 8, 10, 12, 20, 25, 40, 50, 100, 200, 500]), R.pick([0.25, 0.5, 1, 2, 2.5, 5, 10, 12.5, 20, 25])], ([a, b]) => { const g = (360 * a * b) / 1000; return g >= 15 && g <= 180 && g === Math.round(g); }), g = (360 * f * t) / 1000;
  return { d: { f, t }, q: `Two signals of ${f} Hz have a constant time difference of ${t} ms. What is the phase difference in degrees? What would it be at ${2 * f} Hz with the same time difference?`, parts: [{ t: "num", f: [{ l: `At ${f} Hz`, u: "degrees", v: g, tol: 0.6 }, { l: `At ${2 * f} Hz`, u: "degrees", v: 2 * g, tol: 1.1 }] }],
    sol: [`One wave of ${f} Hz lasts 1 / ${f} s = ${rnd(1000 / f, 2)} ms. This is 360°.`, `Δφ = 360° × f × Δt = 360° × ${f} × ${rnd(t / 1000, 6)} = <b>${g}°</b>. (With 2π instead of 360° you get radians.)`, `The phase difference grows linearly with the frequency. Twice the frequency: <b>${2 * g}°</b>.`] };
});
add("connectivity", "window", "How long must the window be?", CALC, false, "#s7-win", [38, 39], (R) => {
  const fs = R.pick([200, 250, 500, 1000]), f = R.pick([2, 4, 5, 10, 20, 25].filter((v) => fs % v === 0)), w = fs / f;
  return { d: { fs, f }, q: `A signal is sampled with F<sub>s</sub> = ${fmt(fs)} Hz. You want to study a process of ${f} Hz with a sliding window. How long must the window be at least, in samples and in milliseconds?`, parts: [{ t: "num", f: [{ l: "Samples", v: w, tol: 0 }, { l: "Duration", u: "ms", v: 1000 / f, tol: 0.5 }] }],
    sol: [`W ≥ F<sub>s</sub> / f<sub>d</sub> = ${fmt(fs)} / ${f} = <b>${w} samples</b>.`, `${w} samples / ${fmt(fs)} Hz = <b>${1000 / f} ms</b>. This is exactly one full wave of ${f} Hz.`] };
});
add("connectivity", "gc", "Calculate Granger causality", CALC, false, "#s6-idea", [35], (R) => {
  const [a, b, c, e] = R.until(() => [R.step(1.2, 4, 0.1), R.step(0.6, 2, 0.1), R.step(1, 3, 0.1), R.step(0.9, 3, 0.1)], ([w, x, y, z]) => { const g = Math.log(w / x), h = Math.log(y / z); return g > 0.3 && g < 1.4 && h >= 0 && h < 0.12; }), sw = R.r() < 0.5, g = Math.log(a / b), h = Math.log(c / e), [gj, gi] = sw ? [h, g] : [g, h], A = sw ? [c, e, a, b] : [a, b, c, e];
  return { d: { A }, q: `The error of a prediction for channel i has the variance ${fmt(A[0], 1)} without channel j, and ${fmt(A[1], 1)} with channel j. For channel j the variance is ${fmt(A[2], 1)} without channel i, and ${fmt(A[3], 1)} with channel i. Calculate both Granger values. Which influence is stronger?`,
    parts: [{ t: "num", w: 2, f: [{ l: "GC from j to i", v: gj, tol: 0.011 }, { l: "GC from i to j", v: gi, tol: 0.011 }] }, one(R, "", gj > gi ? "Mainly j influences i" : "Mainly i influences j", "This Granger value is clearly larger.", [[gj > gi ? "Mainly i influences j" : "Mainly j influences i", "This Granger value is almost zero."], ["Neither has an influence", "One of the two values is clearly above zero."]])],
    sol: [`GC = ln(variance <b>without</b> the other channel / variance <b>with</b> it).`, `j → i: ln(${fmt(A[0], 1)} / ${fmt(A[1], 1)}) = <b>${fmt(gj, 2)}</b>. i → j: ln(${fmt(A[2], 1)} / ${fmt(A[3], 1)}) = <b>${fmt(gi, 2)}</b>.`, `${gj > gi ? "Channel j helps to predict i" : "Channel i helps to predict j"} much more than the other way round.`] };
});
add("connectivity", "graph", "Degree, density, clustering, path", READ, false, "#s9-local", [50, 52, 53, 55], (R) => {
  const n = 6, A = R.until(() => D.net.random(n, R.int(7, 9), R.r), (M) => D.net.path(M) < Infinity && Math.max(...D.net.dist(M).flat()) >= 2 && D.net.degree(M).some((k) => k >= 3)), dg = D.net.degree(A), v = R.pick(dg.map((k, i) => (k >= 3 ? i : -1)).filter((i) => i >= 0)), ds = D.net.dist(A), far = []; ds.forEach((r, i) => r.forEach((x, j) => { if (i < j && x >= 2) far.push([i, j]); })); const [s, t] = R.pick(far), E = D.net.edges(A), k = dg[v], nb = A[v].map((x, i) => (x ? i : -1)).filter((i) => i >= 0), poss = (k * (k - 1)) / 2, real = E.filter(([a, b]) => nb.includes(a) && nb.includes(b)), Z = P.AZ, C = real.length / poss, dens = E.length / 15;
  return { d: { A, v, s, t }, q: `Look at this binary, non-directional network. Find the degree of node ${Z[v]}, the density of the network, the local clustering coefficient of node ${Z[v]}, and the length of the shortest path from ${Z[s]} to ${Z[t]}. You may write fractions such as 2/3.`, fig: P.graph(n, E.map(([a, b]) => [a, b])),
    parts: [{ t: "num", f: [{ l: `Degree of ${Z[v]}`, v: k, tol: 0 }, { l: "Density", v: dens, tol: 0.006 }, { l: `Clustering of ${Z[v]}`, v: C, tol: 0.006 }, { l: `Path from ${Z[s]} to ${Z[t]}`, v: ds[s][t], tol: 0 }] }],
    sol: [`${Z[v]} is connected with ${nb.map((i) => Z[i]).join(", ")}. Degree = <b>${k}</b>.`, `${E.length} connections. Possible: 6 × 5 / 2 = 15. Density = ${E.length}/15 = <b>${fmt(dens, 2)}</b>.`, `Among the ${k} neighbors, ${k} × ${k - 1} / 2 = ${poss} connections are possible. Real ones: ${real.length ? real.map(([a, b]) => Z[a] + "–" + Z[b]).join(", ") : "none"}. Clustering = ${real.length}/${poss} = <b>${fmt(C, 2)}</b>.`, `The shortest way from ${Z[s]} to ${Z[t]} has <b>${ds[s][t]}</b> connections.`] };
});
add("connectivity", "matrix", "Read an adjacency matrix", READ, false, "#s8-dens", [47, 50, 52], (R) => {
  const n = 5, m = R.int(5, 7), B = R.until(() => D.net.random(n, m, R.r), (M) => D.net.degree(M).every((k) => k >= 1)), A = D.net.from(n, D.net.edges(B).map(([a, b]) => [a, b, R.int(1, 9)])), dg = D.net.degree(A), v = R.pick(dg.map((k, i) => (k >= 2 ? i : -1)).filter((i) => i >= 0)), row = A[v].filter((x) => x), s = row.reduce((a, x) => a + x, 0), Z = P.AZ;
  return { d: { A, v }, q: `This is the matrix of a weighted, non-directional network with 5 nodes. Find the degree and the strength of node ${Z[v]}, and the density of the network.`, fig: P.matrix(A), parts: [{ t: "num", f: [{ l: `Degree of ${Z[v]}`, v: dg[v], tol: 0 }, { l: `Strength of ${Z[v]}`, v: s, tol: 0 }, { l: "Density", v: m / 10, tol: 0.006 }] }],
    sol: [`Row ${Z[v]} has ${row.length} numbers that are not zero. Degree = <b>${row.length}</b>.`, `Strength = sum of the weights = ${row.join(" + ")} = <b>${s}</b>.`, `Each connection is in the matrix twice. Above the diagonal there are ${m}. Possible: 5 × 4 / 2 = 10. Density = ${m}/10 = <b>${fmt(m / 10, 1)}</b>.`] };
});

/* ---------- reading a typed number ---------- */
/* returns every possible meaning: "2,44" is 2.44, "4,095" can be 4095 or 4.095, "2/3" is a fraction */
function readings(s) {
  s = String(s).trim().replace(/[−–]/g, "-").replace(/\s+/g, "");
  const fr = s.match(/^([-+]?\d+(?:[.,]\d+)?)\/(\d+(?:[.,]\d+)?)$/); if (fr) { const v = +fr[1].replace(",", ".") / +fr[2].replace(",", "."); return Number.isFinite(v) ? [v] : []; }
  const m = s.match(/^[-+]?[\d.,]*\d(?:e[-+]?\d+)?/i); if (!m) return [];
  const t = m[0], out = new Set(), n = (x) => { const v = Number(x); if (Number.isFinite(v)) out.add(v); };
  n(t); n(t.replace(/,/g, ".")); if (/^[-+]?\d{1,3}(,\d{3})+(\.\d+)?$/.test(t)) n(t.replace(/,/g, "")); if (/^[-+]?\d{1,3}(\.\d{3})+(,\d+)?$/.test(t)) n(t.replace(/\./g, "").replace(",", "."));
  return [...out];
}
const right = (f, s) => readings(s).some((v) => Math.abs(v - f.v) <= f.tol + 1e-9 || (f.pct && !/%/.test(s) && Math.abs(v * 100 - f.v) <= f.tol + 1e-9 && v <= 1));

/* ---------- score of one part, 0 … 1 ---------- */
function score(p, a) {
  if (!a) return 0;
  if (p.t === "num") return p.f.filter((f, i) => right(f, (a.v || [])[i] ?? "")).length / p.f.length;
  if (p.t === "mc") return p.o[a.pick]?.ok ? 1 : 0;
  if (p.t === "multi") { const s = a.set || [], good = p.o.filter((o) => o.ok).length; return Math.max(0, s.reduce((x, i) => x + (p.o[i].ok ? 1 : -1), 0)) / good; }
  if (p.t === "order") return p.right.filter((c, i) => (a.seq || [])[i] === c).length / p.right.length;
  return (a.ticks || []).filter(Boolean).length / p.pts.length;
}
const total = (x, ans) => x.parts.reduce((s, p, i) => s + (p.w || 1) * score(p, ans[i]), 0) / x.parts.reduce((s, p) => s + (p.w || 1), 0);

const byId = Object.fromEntries(L.map((e) => [e.id, e]));
/* close to a question of last year: label "Similar to last year" */
for (const id of "emg-gain emg-rate emg-speed ecg-back eeg-avg eeg-amp eeg-rate eeg-montage mri-beta mri-many connectivity-phase connectivity-gc".split(" ")) byId[id].near = true;
const X = { list: L, byId, make: (id, seed) => byId[id].make(dice(seed)), dice, readings, right, score, total, fmt, kit: { one, fmt, sg, br, s3, rnd, dice, CALC, READ, ORDER, PICK, WHY, WRITE }, names: { emg: "EMG", ecg: "ECG", eeg: "EEG", mri: "MRI", connectivity: "Connectivity" } };
if (node) module.exports = X; else window.Bio.exercises = X;
})();
