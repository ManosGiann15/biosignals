/* ECG figures for sections 8 to 10: leads, equipment, noise, rhythms, uses. */
(function () {
  "use strict";
  const { lerp, clamp, part } = Bio, D = DSP;
  const sgn = (v, n = 1) => (v > 0.5 * 10 ** -n ? "+" : v < -0.5 * 10 ** -n ? "−" : "") + Math.abs(v).toFixed(n);
  /* a beat as seen by one limb lead, with the heart's main direction turned to `axis` */
  const leadBeat = (t, lead, axis) => { let v = 0; for (const k in D.WAVES) { const w = D.WAVES[k]; v += w.a * Math.exp(-0.5 * ((t - w.t) / w.sd) ** 2) * D.leadValue(lead, 1, w.dir + axis - 60); } return v; };

  /* ---------- 8. Einthoven's triangle ---------- */
  const eint = Bio.figure("e-eint", {
    height: (W) => (W < 600 ? 640 : 380),
    draw(P, s) {
      const { c, W } = P, small = W < 600, L = small ? Math.min(250, W - 90) : 280, h = L * 0.866, cx = small ? W / 2 : 190, y0 = 46, RA = [cx - L / 2, y0], LA = [cx + L / 2, y0], LL = [cx, y0 + h], O = [cx, y0 + h / 3];
      P.path([RA, LA, LL], c("ink"), 2, true, c("panel"));
      const R = h / 3 * 0.92, th = (s.a * Math.PI) / 180, tip = [O[0] + R * Math.cos(th), O[1] + R * Math.sin(th)];
      const SIDE = { I: [RA, LA], II: [RA, LL], III: [LA, LL] };
      for (const k in SIDE) {
        const [a, b] = SIDE[k], u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], foot = (p) => { const d = (p[0] - a[0]) * u[0] + (p[1] - a[1]) * u[1]; return [a[0] + d * u[0], a[1] + d * u[1]]; }, f0 = foot(O), f1 = foot(tip);
        P.line(...O, ...f0, c("line"), 1.2, [3, 4]); P.line(...tip, ...f1, c("ink-2"), 1.2, [3, 4]); if (Math.hypot(f1[0] - f0[0], f1[1] - f0[1]) > 3) P.arrow(...f0, ...f1, c("c-signal"), 6, 13); else P.dot(...f0, 4, c("c-signal"));
      }
      P.arrow(...O, ...tip, c("c-depol"), 6, 16); P.dot(...O, 5, c("c-depol"));
      P.text("RA", RA[0] - 6, RA[1] - 12, { align: "center", bold: true }); P.text("LA", LA[0] + 6, LA[1] - 12, { align: "center", bold: true }); P.text("LL", LL[0], LL[1] + 24, { align: "center", bold: true });
      const sg = (t, x, y) => P.text(t, x, y, { align: "center", base: "middle", bold: true, size: 20 });
      sg("−", RA[0] + 28, RA[1] - 13); sg("+", LA[0] - 28, LA[1] - 13); sg("−", RA[0] - 1, RA[1] + 28); sg("+", LL[0] - 28, LL[1] - 6); sg("−", LA[0] + 1, LA[1] + 28); sg("+", LL[0] + 28, LL[1] - 6);
      P.text("lead I", cx, y0 - 11, { align: "center" }); P.text("lead II", cx - L / 4 - 14, y0 + h * 0.56, { align: "right" }); P.text("lead III", cx + L / 4 + 14, y0 + h * 0.56, {});
      const v = (k) => D.leadValue(k, 1, s.a), x1 = small ? 14 : 400, w = small ? W - 28 : W - 414, y1 = small ? 340 : 26;
      ["I", "II", "III"].forEach((k, i) => {
        const b = { x: x1 + 62, y: y1 + i * 98, w: w - 62, h: 84 }, n = 400, d = Array.from({ length: n }, (_, j) => leadBeat(-0.3 + (j / (n - 1)) * 0.72, k, s.a));
        P.rect(b.x, b.y, b.w, b.h, c("panel"), null, 6); P.line(b.x, b.y + b.h * 0.5, b.x + b.w, b.y + b.h * 0.5, c("line"), 1); P.plot(b, d, [-1, 1], c("c-signal"), { w: 2.6 });
        P.text(k, x1, b.y + 36, { bold: true, size: 18 }); P.text(sgn(v(k)), x1, b.y + 58, { size: 15 });
      });
      const [a, b, d] = [v("I"), v("II"), v("III")].map((q) => +q.toFixed(2)), big = ["I", "II", "III"].reduce((m, k) => (Math.abs(v(k)) > Math.abs(v(m)) ? k : m));
      Bio.caption(this.f, `<strong>I + III = ${sgn(a, 2)} ${d < 0 ? "−" : "+"} ${Math.abs(d).toFixed(2)} = ${sgn(b, 2)} = II</strong>The arrow points most along lead ${big}, so lead ${big} shows the largest QRS. A lead that sees the arrow from the side shows almost nothing; one that sees it going away shows it upside down.`);
    },
  });
  if (eint) Bio.slider(eint, { key: "a", label: "Direction of the heart's electric field", min: -90, max: 180, step: 5, value: 60, fmt: (v) => String(v).replace("-", "−") + "° (0° = toward the left arm, 90° = down)" });

  /* ---------- 8. from three voltages to six leads ---------- */
  const limb = Bio.figure("e-limb", {
    height: (W) => (W < 560 ? 480 : 292),
    draw(P, s) {
      const { c, W } = P, small = W < 560, L = D.limbLeads(s.ra, s.la, s.ll), n2 = (v) => sgn(v, 2), f1 = (v) => sgn(v).replace("+", ""), f2 = (v) => (v < -0.004 ? `(${n2(v)})` : v.toFixed(2));
      const col = (x, y, w, title, rows) => { P.text(title, x, y, { bold: true, size: 16 }); rows.forEach(([n, f, v], i) => { const yy = y + 14 + i * 56; P.rect(x, yy, w, 48, c("panel"), null, 8); P.text(n, x + 12, yy + 30, { bold: true, size: 18, halo: false }); P.text(f, x + 58, yy + 29, { size: 14, halo: false, color: c("ink-2") }); P.text(`${n2(v)} mV`, x + w - 12, yy + 30, { bold: true, size: 17, align: "right", halo: false }); }); };
      const w = small ? W - 28 : (W - 44) / 2;
      col(14, 24, w, "Bipolar: one limb minus another", [["I", `LA − RA`, L.I], ["II", `LL − RA`, L.II], ["III", `LL − LA`, L.III]]);
      col(small ? 14 : 30 + w, small ? 236 : 24, w, "Augmented: 3/2 × (limb − Wilson)", [["aVR", P.small ? "" : `1.5 × (${f1(s.ra)} − ${f2(L.W)})`, L.aVR], ["aVL", P.small ? "" : `1.5 × (${f1(s.la)} − ${f2(L.W)})`, L.aVL], ["aVF", P.small ? "" : `1.5 × (${f1(s.ll)} − ${f2(L.W)})`, L.aVF]].map((r) => (small && !r[1] ? [r[0], "1.5 × (" + { aVR: "RA", aVL: "LA", aVF: "LL" }[r[0]] + " − W)", r[2]] : r)));
      const add = (a, b, n) => `${sgn(a, n)} ${b < 0 ? "−" : "+"} ${Math.abs(b).toFixed(n)}`; P.text(`${small ? "W" : "Wilson terminal W"} = (${add(s.ra, s.la, 1)} ${s.ll < 0 ? "−" : "+"} ${Math.abs(s.ll).toFixed(1)}) / 3 = ${n2(L.W)} mV`, 14, small ? 440 : 246, { bold: true });
      P.text(`I + III = ${add(L.I, L.III, 2)} = ${n2(L.II)} = II`, 14, small ? 466 : 276, { bold: true });
    },
  });
  if (limb) for (const [k, n, v] of [["ra", "Right arm (RA)", -0.2], ["la", "Left arm (LA)", 0.3], ["ll", "Left leg (LL)", 1]]) Bio.slider(limb, { key: k, label: n, min: -1, max: 1.5, step: 0.1, value: v, fmt: (q) => sgn(q) + " mV" });

  /* ---------- 8. chest leads ---------- */
  const CHG = { V1: [0.4, 0.17, 4.6, 0.05], V2: [0.6, 0.4, 5.2, 1], V3: [0.7, 0.7, 3, 1], V4: [0.9, 1.3, 1.1, 1.1], V5: [0.9, 1.1, 0.7, 1], V6: [0.8, 0.9, 0.5, 0.7] };
  const CHP = { V1: [-0.1, 0.0], V2: [0.11, 0.0], V3: [0.27, 0.12], V4: [0.44, 0.24], V5: [0.62, 0.25], V6: [0.77, 0.23] };
  const CHT = { V1: "It lies to the right of the breastbone. The pulse in the large left ventricle moves away from it, so QRS points mostly down.", V2: "It lies to the left of the breastbone. QRS still points mostly down.", V3: "Between V2 and V4. R and S are about equally large: the change from down to up.", V4: "Over the lower part of the heart. The R wave is tallest here.", V5: "Over the left ventricle. A tall R wave.", V6: "On the left side of the chest. Still a tall R wave, a bit smaller." };
  const chest = Bio.figure("e-chest", {
    height: (W) => (W < 600 ? 520 : 330),
    draw(P, s) {
      const { c, W } = P, small = W < 600, u = small ? 118 : 128, cx = small ? W / 2 - 14 : 160, cy = small ? 138 : 156, at = (a, b) => [cx + a * u, cy + b * u];
      P.path([[-0.42, -1.2], [-0.5, -0.98], [-1.12, -0.8], [-1.2, 0.2], [-1.0, 0.3], [-0.92, 1.12], [0.92, 1.12], [1.0, 0.3], [1.2, 0.2], [1.12, -0.8], [0.5, -0.98], [0.42, -1.2]].map(([a, b]) => at(a, b)), c("ink-2"), 2, false, c("panel"));
      for (let i = 0; i < 5; i++) for (const k of [-1, 1]) { const y = -0.52 + i * 0.2; P.path([[k * 0.05, y], [k * 0.4, y + 0.02], [k * 0.72, y + 0.12], [k * 0.86, y + 0.24]].map(([a, b]) => at(a, b)), c("line"), 5); }
      P.path([at(0, -0.72), at(0, 0.42)], c("line"), 9); Bio.heart(P, ...at(-0.27, -0.33), (0.8 * u) / 100, { noVessels: true, noValves: true });
      for (const k in CHP) { const [a, b] = at(...CHP[k]), on = k === s.k; P.dot(a, b, on ? 11 : 7, on ? c("c-signal") : c("ink"), c("bg"), 2.5); P.text(k, a, b + (k === "V5" ? 27 : -15), { align: "center", bold: true, size: on ? 17 : 14 }); }
      P.text("right side", cx - 0.9 * u, cy - 0.98 * u - 4, { size: 14, color: c("ink-2"), align: "center" }); P.text("left side", cx + 0.9 * u, cy - 0.98 * u - 4, { size: 14, color: c("ink-2"), align: "center" });
      const x0 = small ? 14 : 336, w = (small ? W - 28 : W - 350) / 3, y0 = small ? 292 : 14, h = small ? 98 : 140;
      Object.keys(CHG).forEach((k, i) => {
        const g = CHG[k], b = { x: x0 + (i % 3) * w + 3, y: y0 + Math.floor(i / 3) * (h + 14), w: w - 6, h }, on = k === s.k; P.rect(b.x, b.y, b.w, b.h, c("panel"), on ? c("ink") : c("line"), 6, on ? 2.5 : 1);
        const d = Array.from({ length: 300 }, (_, j) => D.ecgBeat(-0.26 + (j / 299) * 0.64, { gain: { P: g[0], Q: k > "V3" ? 0.7 : 0, R: g[1], S: g[2], T: g[3] } }));
        P.plot({ x: b.x + 4, y: b.y + 8, w: b.w - 8, h: b.h - 14 }, d, [-0.95, 1.2], on ? c("c-signal") : c("ink-2"), { w: on ? 3 : 2 }); P.text(k, b.x + 8, b.y + 20, { bold: true, size: 15, halo: false });
      });
      Bio.caption(this.f, `<strong>${s.k}</strong>${CHT[s.k]}`);
    },
  });
  if (chest) Bio.choice(chest, { key: "k", label: "Chest lead", value: "V1", options: Object.keys(CHG).map((k) => [k, k]) });

  /* ---------- 9. inside the ECG machine ---------- */
  const MAIN = ["Electrodes", "Amplifier protection circuit", "Lead selector", "Preamplifier", "Isolated circuit", "Drive amplifier", "Recorder"];
  const AUX = [["Lead fail detector", 0.52, -1], ["Right leg drive", 1.75, -1], ["Isolated supply", 3.4, -1], ["Auto calibration", 2.3, 1], ["Baseline restoration", 3.45, 1], ["Power supply", 4.75, -1]];
  const HOT = [[0, 1], [], [], [1, 3, 4], [2, 5], [], []];
  Bio.stepper("e-machine", {
    height: (W) => (W < 600 ? 470 : 300),
    steps: [
      { t: "electrodes", c: "Ten electrodes touch the skin: RA, LA, LL, RL and V1 to V6. The lead fail detector notices when one of them comes off." },
      { t: "amplifier protection circuit", c: "It protects the machine from high voltages, for example when a defibrillator is used on the patient." },
      { t: "lead selector", c: "It chooses which electrodes are compared, and so which lead is recorded." },
      { t: "preamplifier", c: "The first amplifier. It subtracts its two inputs, so noise that is common to both disappears. The right leg drive feeds this common noise back to the body, inverted, which makes it smaller. Auto calibration gives a known 1 mV pulse, and baseline restoration brings the line back to zero." },
      { t: "isolated circuit", c: "The signal passes, but there is no electrical connection between the patient side and the power line side. Its supply is isolated from the power supply too. This protects the patient from a shock." },
      { t: "drive amplifier", c: "It makes the signal strong enough to move the recorder." },
      { t: "recorder", c: "It writes the ECG on paper, normally at 25 mm per second and 10 mm per mV." },
    ].map((s) => ({ ...s, ms: 1200 })),
    draw(P, k, p) {
      const { c, W } = P, v = W < 600, n = 7, bw = v ? W * 0.5 - 20 : (W - 28) / n - 9, bh = v ? 44 : 70;
      const pos = (i) => (v ? [14, 14 + i * 64] : [14 + i * ((W - 28 + 9) / n), 112]);
      const box = (x, y, w, h, t, on, seen, dashed) => { P.ctx.save(); if (dashed) P.ctx.setLineDash([5, 4]); P.rect(x, y, w, h, on && !dashed ? c("ink") : c("panel"), on ? c("ink") : c("line"), 8, on ? 2.5 : 1.5); P.ctx.restore(); const o = { size: 14, bold: on, max: w - 8, align: "center", halo: false, color: on && !dashed ? c("bg") : seen ? c("ink") : c("ink-2") }; P.ctx.font = "700 14px sans-serif"; const words = t.split(" "); let lines = 1, cur = ""; for (const q of words) { const z = (cur + " " + q).trim(); if (cur && P.width(z, 14, on) > w - 8) { lines++; cur = q; } else cur = z; } P.text(t, x + w / 2, y + h / 2 + 5 - ((lines - 1) * 17.5) / 2, o); };
      if (v) { const [, y] = pos(4); P.line(6, y + bh / 2, W - 6, y + bh / 2, c("ink-2"), 2, [7, 5]); } else { const x = pos(4)[0] + bw / 2; P.line(x, 4, x, 296, c("ink-2"), 2, [7, 5]); }
      MAIN.forEach((t, i) => { const [x, y] = pos(i); if (i < 6) v ? P.arrow(x + bw / 2, y + bh + 1, x + bw / 2, y + 63, i < k ? c("ink") : c("line"), 2.5, 7) : P.arrow(x + bw + 1, y + bh / 2, x + bw + 9, y + bh / 2, i < k ? c("ink") : c("line"), 2.5, 7); box(x, y, bw, bh, t, i === k, i < k); });
      AUX.forEach(([t, i, d], j) => {
        const on = HOT[k].includes(j);
        if (v) { const y = 14 + [0, 1, 4, 2, 3, 5][j] * 64, m = [0, 3, 4, 3, 3, 4][j], x = W * 0.5 + 22, wire = (a) => P.line(...a, on ? c("ink") : c("line"), on ? 2.5 : 1.5); if (j === 1) wire([14 + bw + 2, pos(0)[1] + bh / 2 + 8, x - 2, y + bh / 2]); if (j === 5) wire([x + 14, y, x + 14, y - 20]); else P.line(14 + bw + 2, pos(m)[1] + bh / 2, x - 2, y + bh / 2, on ? c("ink") : c("line"), on ? 2.5 : 1.5); box(x, y, W - x - 14, bh, t, on, on, true); }
        else { const x = 14 + i * ((W - 28 + 9) / n), y = d < 0 ? 16 : 214, m = [0, 3, 4, 3, 3, 4][j], wire = (q) => P.path(q, on ? c("ink") : c("line"), on ? 2.5 : 1.5), mx = j === 0 ? x + bw / 2 : clamp(x + bw / 2, pos(m)[0] + 12, pos(m)[0] + bw - 12); wire(d < 0 ? [[x + bw / 2, y + 56], [x + bw / 2, 92], [mx, 92], [mx, j === 0 ? 146 : 111]] : [[x + bw / 2, y], [x + bw / 2, 198], [mx, 198], [mx, 183]]); if (j === 1) wire([[x + bw / 2, y], [x + bw / 2, 6], [26, 6], [26, 111]]); if (j === 5) wire([[x, 44], [14 + 3.4 * ((W - 28 + 9) / n) + bw, 44]]); box(x, y, bw, 56, t, on, on, true); }
      });
      if (v) { P.text("patient side", W - 14, pos(4)[1] - 4 - 0, { align: "right", size: 14, color: c("ink-2") }); P.text("power line side", W - 14, pos(4)[1] + bh + 16, { align: "right", size: 14, color: c("ink-2") }); }
      else { const x = pos(4)[0] + bw / 2; P.text("patient side", x - 10, 293, { align: "right", size: 14, color: c("ink-2") }); P.text("power line side", x + 10, 293, { size: 14, color: c("ink-2") }); }
      if (p < 1) { const [x, y] = pos(k); v ? P.dot(x + bw / 2, lerp(y - 18, y + 2, p), 6, c("c-signal"), c("bg"), 2) : P.dot(lerp(x - 14, x + 2, p), y + bh / 2, 6, c("c-signal"), c("bg"), 2); }
    },
  });

  /* ---------- 9. noise and filters ---------- */
  const F = 500, N = 5000, A = 1000, Z = 4000, r = D.rng(12);
  const clean = D.ecg(F, 10, Array.from({ length: 14 }, (_, i) => 0.3 + 0.82 * i)), T = clean.map((_, i) => i / F);
  const mus = D.bandpass(T.map(() => r.normal()), 20, 200, F), mk = 0.075 / D.rms(mus);
  const NS = {
    ac: ["Power line (50 Hz)", T.map((t) => 0.13 * Math.sin(2 * Math.PI * 50 * t)), "Power line: a thick, regular 50 Hz band on the whole curve."],
    bw: ["Baseline wander", T.map((t) => 0.42 * Math.sin(2 * Math.PI * 0.17 * t + 1) + 0.16 * Math.sin(2 * Math.PI * 0.29 * t)), "Baseline wander: the whole curve moves slowly up and down, from breathing or movement."],
    emg: ["Muscle noise (EMG)", mus.map((v) => v * mk), "Muscle noise: an irregular fuzz, because the patient tenses a muscle."],
  };
  const FL = { hp: ["High-pass 0.5 Hz", (x) => D.filter(x, "high", 0.5, F)], nt: ["Notch 50 Hz", (x) => D.notch(x, 50, F, 8)], lp: ["Low-pass 40 Hz", (x) => D.filter(x, "low", 40, F)] };
  const nz = Bio.figure("e-noise", {
    height: 370,
    draw(P, s) {
      const { c, W } = P, on = Object.keys(NS).filter((k) => s[k]), fl = Object.keys(FL).filter((k) => s[k]);
      const x = clean.map((v, i) => on.reduce((a, k) => a + NS[k][1][i], v)); let y = x; for (const k of fl) y = FL[k][1](y);
      const cut = (q) => q.slice(A, Z), b1 = { x: 14, y: 30, w: W - 28, h: 130 }, b2 = { x: 14, y: 200, w: W - 28, h: 130 }, R = [-0.95, 1.5];
      P.text(on.length ? "Recorded, with noise" : "Recorded: clean", 14, 20, { bold: true }); P.rect(b1.x, b1.y, b1.w, b1.h, c("panel"), null, 6); P.plot(b1, cut(x), R, on.length ? c("c-noise") : c("c-signal"), { w: 1.7 });
      P.text(fl.length ? "After filtering" : "After filtering: no filter on yet", 14, 190, { bold: true }); P.rect(b2.x, b2.y, b2.w, b2.h, c("panel"), null, 6); P.plot(b2, cut(y), R, c("c-signal"), { w: 1.7 });
      P.text("simulated, 6 s", W - 14, 352, { align: "right", size: 14, color: c("ink-2") });
      const left = on.filter((k) => ({ ac: !s.nt && !s.lp, bw: !s.hp, emg: true }[k])), ro = Math.max(...cut(y)) / Math.max(...cut(clean));
      const m = []; if (on.length) m.push(...on.map((k) => NS[k][2])); if (fl.length && on.length) m.push(left.length === 0 ? "The filters removed it." : left.length === 1 && left[0] === "emg" && s.lp ? "The low-pass removes only part of the muscle noise, because it overlaps with the ECG's own frequencies." : `Still there: ${left.map((k) => NS[k][0].toLowerCase()).join(", ")}.`); if (s.lp) m.push("The low-pass also makes the R peak a bit lower.");
      Bio.caption(this.f, `<strong>${on.length ? "What you see" : "Switch on one noise, then find its filter"}</strong>${m.join(" ") || "Compare the two curves."}`);
    },
  });
  if (nz) { for (const k in NS) Bio.toggle(nz, { key: k, label: "Noise: " + NS[k][0] }); for (const k in FL) Bio.toggle(nz, { key: k, label: "Filter: " + FL[k][0] }); }

  /* ---------- 10. rhythms ---------- */
  const DUR = 6, FR = 400, nn = DUR * FR, reg = (rr, t0 = 0.35) => { const o = []; for (let t = t0 - 2 * rr; t < DUR + 1; t += rr) o.push(t); return o; };
  const irr = [-0.5, 0.35, 1.5, 2.65, 3.45, 4.1, 4.75, 5.6, 6.5];
  const TT = Array.from({ length: nn }, (_, i) => i / FR);
  const vf = TT.map((t) => (0.28 + 0.14 * Math.sin(2 * Math.PI * 0.31 * t + 1)) * Math.sin(2 * Math.PI * 4.6 * t + 2.2 * Math.sin(2 * Math.PI * 0.43 * t)) + (0.2 + 0.12 * Math.sin(2 * Math.PI * 0.53 * t)) * Math.sin(2 * Math.PI * 6.3 * t + 1.7 * Math.sin(2 * Math.PI * 0.7 * t + 2)) + 0.09 * Math.sin(2 * Math.PI * 9.1 * t));
  const vt = TT.map((t) => { const q = 2 * Math.PI * 3 * t; return 0.62 * Math.sin(q) + 0.17 * Math.sin(2 * q + 0.7); });
  const RH = {
    norm: ["Normal sinus rhythm", () => D.ecg(FR, DUR, reg(0.8)), reg(0.8), "Regular. Every beat starts in the sinus node: a P wave before each QRS. Here 75 beats per minute."],
    tac: ["Sinus tachycardia", () => D.ecg(FR, DUR, reg(0.45), { rr: 0.45 }), reg(0.45), "Every beat still starts in the sinus node, but too fast. The R peaks are close together. Here 133 beats per minute."],
    bra: ["Sinus bradycardia", () => D.ecg(FR, DUR, reg(1.35), { rr: 1.35 }), reg(1.35), "Every beat still starts in the sinus node, but too slowly. The R peaks are far apart. Here 44 beats per minute."],
    arr: ["Sinus arrhythmia", () => D.ecg(FR, DUR, irr, { rr: 0.8 }), irr, "The beats look normal, but the distance between them changes."],
    vf: ["Ventricular fibrillation", () => vf, null, "Shockable. Chaos: no P, no QRS, no T. The ventricles only tremble and pump no blood."],
    vt: ["Pulseless ventricular tachycardia", () => vt, null, "Shockable. Wide, fast, regular waves from the ventricles. They beat so fast that almost no blood is pumped."],
    asy: ["Asystole", () => TT.map((t) => 0.015 * Math.sin(2 * Math.PI * 0.4 * t)), null, "Not shockable. No electrical activity: a flat line. There is nothing for a shock to stop."],
    pea: ["Pulseless electrical activity (PEA)", () => D.ecg(FR, DUR, reg(1), { rr: 1 }), null, "Not shockable. The ECG can look almost normal, but there is no pulse. This is the best proof that the ECG shows electricity, not pumping."],
  };
  const pw = (t) => (t < 0 ? 0 : (1 - Math.exp(-t / 0.05)) * Math.exp(-t / 0.32) + 0.12 * Math.exp(-(((t - 0.34) / 0.05) ** 2)));
  const rhy = Bio.figure("e-rhythm", {
    height: 350,
    draw(P, s) {
      const { c, W } = P, o = RH[s.k], mm = P.small ? 3.4 : 5.4, nx = Math.floor((W - 28) / mm / 5) * 5, w = nx * mm, x = (W - w) / 2, dur = Math.min(DUR, nx * 0.04), h = Math.round(150 / mm / 5) * 5 * mm, y = 34;
      const k = Math.floor(dur * FR), e = o[1]().slice(0, k); P.text("ECG", x, 24, { bold: true }); Bio.paper(P, x, y, w, h, mm); const amp = P.small ? 1.5 : 1;
      P.clip(x, y, w, h, () => P.path(e.map((v, i) => [x + ((i / FR) / 0.04) * mm, y + h * 0.68 - v * 10 * mm * amp]), c("c-signal"), 2.2));
      const b = { x, y: y + h + 46, w, h: 78 }, Y = (v) => b.y + b.h - (v / 130) * b.h; P.text("Blood pressure in an artery", x, b.y - 14, { bold: true }); P.rect(b.x, b.y, b.w, b.h, c("panel"), null, 6);
      const pr = Array.from({ length: k }, (_, i) => { const t = i / FR; if (!o[2]) return 18; const q = o[2].filter((z) => z + 0.18 <= t).pop(); return 78 + 46 * (q == null ? 0 : pw(t - q - 0.18)); });
      P.path(pr.map((v, i) => [b.x + (i / (k - 1)) * b.w, Y(v)]), c("c-o2"), 2.8); P.text(o[2] ? "a pulse after every QRS" : "NO PULSE", b.x + b.w - 8, b.y + (o[2] ? b.h - 8 : 24), { align: "right", bold: !o[2], size: o[2] ? 14 : 18, halo: false });
      P.text(`simulated, ${dur.toFixed(1)} s`, W - 14, b.y + b.h + 20, { align: "right", size: 14, color: c("ink-2") });
      Bio.caption(this.f, `<strong>${o[0]}</strong>${o[3]}`);
    },
  });
  if (rhy) Bio.choice(rhy, { key: "k", label: "Rhythm", value: "norm", options: Object.entries(RH).map(([k, v]) => [k, { pea: "PEA", vt: "Pulseless VT" }[k] || v[0]]) });

  /* ---------- 10. fetal ECG ---------- */
  const mom = D.ecg(FR, 5, Array.from({ length: 9 }, (_, i) => -0.3 + i * 0.75)), kid = D.ecg(FR, 5, Array.from({ length: 15 }, (_, i) => -0.2 + i * 0.42), { rr: 0.42, gain: { P: 0.6, T: 0.4 } });
  const r2 = D.rng(4), abd = mom.map((v, i) => 0.6 * v + 0.16 * kid[i] + 0.006 * r2.normal());
  const fet = Bio.figure("e-fetal", {
    height: 360,
    draw(P, s) {
      const { c, W } = P, q = s.q / 100, out = abd.map((v, i) => v - q * 0.6 * mom[i]);
      [["Thorax leads: only the mother", mom, c("c-o2")], ["Abdominal leads: mother and fetus", abd, c("ink")], [`Abdominal minus ${s.q}% of the mother's part`, out, c("c-signal")]].forEach(([n, d, col], i) => { const b = { x: 14, y: 30 + i * 114, w: W - 28, h: 78 }; P.text(n, 14, b.y - 9, { bold: true }); P.rect(b.x, b.y, b.w, b.h, c("panel"), null, 6); P.plot({ ...b, y: b.y + 4, h: b.h - 8 }, d, i === 0 ? [-0.25, 1] : [-0.14, 0.62], col, { w: 2 }); });
      P.text("simulated, 5 s", W - 14, 353, { align: "right", size: 14, color: c("ink-2") });
      Bio.caption(this.f, `<strong>${s.q === 100 ? "Only the fetus is left" : s.q ? "The mother's peaks get smaller" : "Look for the small extra peaks"}</strong>${s.q === 100 ? "The small peaks are faster: about 143 per minute against 80 for the mother." : "In the abdominal recording the baby's beats are hidden among the mother's larger ones."}`);
    },
  });
  if (fet) Bio.slider(fet, { key: "q", label: "Subtract the mother's ECG", min: 0, max: 100, step: 10, value: 0, fmt: (v) => v + "%" });
})();
