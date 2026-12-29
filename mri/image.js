/* MRI figures for sections 4 to 6: gradients, encoding, k-space, scanner. */
(function () {
  "use strict";
  const { lerp, clamp, part } = Bio, D = DSP, PI = Math.PI, { wave } = Bio.mri;

  /* ---------- 4. slice selection, numbers of slide 22 ---------- */
  const slice = Bio.figure("m-slice", {
    height: (W) => (W < 480 ? 262 : 316),
    draw(P, s) {
      const { c, W } = P, small = W < 480, n = 10, y0 = 30, h = small ? 21 : 26, hx = small ? 62 : W * 0.24, hw = small ? W - 62 - 96 : W * 0.44, cx = hx + hw / 2, sel = Math.round((s.f - 64) * 1000), Y = (i) => y0 + (n - 1 - i) * h;
      /* head from the side, looking left */
      const r = Math.min(hw / 2, 88), hd = [[-0.1, 0], [0.5, 0.03], [0.93, 0.25], [1, 0.45], [0.88, 0.66], [0.62, 0.76], [0.6, 1], [-0.25, 1], [-0.27, 0.87], [-0.72, 0.87], [-0.76, 0.72], [-0.96, 0.62], [-0.78, 0.44], [-0.8, 0.22], [-0.5, 0.05]].map(([a, b]) => [cx + a * r, y0 + b * h * n]), soft = (q) => q.flatMap((a, i) => { const b = q[(i + 1) % q.length]; return [[a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]]; });
      P.path(soft(soft(soft(hd))), c("ink"), 2, true, c("panel-2")); P.ell(cx + r * 0.1, y0 + h * n * 0.36, r * 0.68, h * n * 0.27, c("panel"), c("control"), 1.5);
      for (let i = 0; i < n; i++) {
        const on = i === sel; P.line(hx, Y(i) + h / 2, hx + hw, Y(i) + h / 2, c("line"), 1); if (on) P.alpha(0.35, () => P.rect(hx, Y(i) + 2, hw, h - 4, c("c-rf"))); if (on) P.rect(hx, Y(i) + 2, hw, h - 4, null, c("c-rf"), 3, 2.5);
        const L = 9 + i * 1.6; P.arrow(hx - 24, Y(i) + h / 2 + L * 0.75, hx - 24, Y(i) + h / 2 - L * 0.75, c("c-b0"), 1.5 + i * 0.28, 5 + i * 0.5);
        P.text((64 + i / 1000).toFixed(3), hx + hw + 12, Y(i) + h / 2, { base: "middle", size: 15, bold: on, color: on ? c("c-rf") : c("ink-2") });
      }
      P.text("field", hx - 24, 20, { size: 14, align: "center", color: c("c-b0"), bold: true }); P.text("MHz", hx + hw + 12, 20, { size: 14, color: c("ink-2") });
      if (!small) { wave(P, 16, Y(sel) + h / 2, W * 0.24 - 76, 7, 4, c("c-rf"), 2.4); P.text("RF pulse", 16, Y(sel) - 2, { size: 14, bold: true, color: c("c-rf") }); }
      Bio.caption(this.f, `<strong>RF pulse with ${s.f.toFixed(3)} MHz</strong>Only the marked slice has this Larmor frequency. Its nuclei are tipped. All other slices do not react.`);
    },
  });
  if (slice) Bio.slider(slice, { key: "f", label: "Frequency of the RF pulse", min: 64, max: 64.009, step: 0.001, value: 64.006, fmt: (v) => v.toFixed(3) + " MHz" });

  /* ---------- 4. phase and frequency encoding with nine voxels ---------- */
  const TURN = 150; /* degrees that a normal voxel turns in one step of the drawing */
  Bio.stepper("m-clocks", {
    height: (W) => 356,
    steps: [
      { t: "after the slice selection", ms: 2200, c: "Nine voxels of one slice. The hand of each clock is the magnetization M of that voxel. All rotate with the same frequency ω₀ and in phase. The coil hears one tone and cannot tell them apart." },
      { t: "phase encoding gradient on", ms: 2600, c: "For a short time the field differs from left to right. The left column turns slower (ω₁), the right column faster (ω₂)." },
      { t: "phase encoding gradient off", ms: 2200, c: "The field is even again. All turn with ω₀ again. But the columns kept their head start or delay: a <b>phase difference</b> along x." },
      { t: "frequency encoding gradient on", ms: 2600, c: "Now the field differs from bottom to top, and it stays on while the coil listens. The rows turn with different <b>frequencies</b>." },
      { t: "every voxel has its own pair", ms: 1200, c: "The column gives the phase, the row gives the frequency. No two voxels have the same combination. So the position is hidden in the signal and can be calculated back." },
    ],
    draw(P, k, p) {
      const { c, W } = P, g = Math.min(82, (W - 90) / 3), x0 = (W - 3 * g) / 2 + 14, y0 = 50, r = g * 0.36;
      const pe = k === 1 ? p : k > 1 ? 1 : 0, fe = k === 3 ? p : k > 3 ? 1 : 0, base = TURN * (Math.min(k, 3) + (k > 3 ? 1 : p));
      for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
        const x = x0 + (j + 0.5) * g, y = y0 + (i + 0.5) * g + 3, w = k === 1 ? j - 1 : k >= 3 ? 1 - i : 0, a = ((base + (j - 1) * 55 * pe + (1 - i) * 40 * fe) * PI) / 180;
        P.rect(x - g / 2, y - 3 - g / 2, g, g, c("bg"), c("control"), 0, 1.2); P.dot(x, y, r, c("panel"), c("control"), 1.2);
        if (k === 4) { P.text(["late", "middle", "early"][j], x, y - 4, { size: 14, align: "center", halo: false }); P.text(["fast", "normal", "slow"][i], x, y + 14, { size: 14, align: "center", halo: false, bold: true }); continue; }
        P.arrow(x, y, x + r * Math.sin(a), y - r * Math.cos(a), c("c-mag"), 3.4, 10); P.text(["ω₁", "ω₀", "ω₂"][w + 1], x - g / 2 + 3, y - g / 2 + 10, { size: 14, bold: w !== 0, color: w ? c("c-b0") : c("ink-2"), halo: false });
      }
      const yb = y0 + 3 * g;
      if (k === 1) { P.path([[x0, 40], [x0 + 3 * g, 40], [x0 + 3 * g, 18]], null, 0, true, c("c-b0")); P.text("stronger field", x0 + 3 * g, 14, { size: 14, align: "right", color: c("c-b0"), bold: true }); }
      if (k === 3) { P.path([[x0 - 12, yb], [x0 - 12, y0], [x0 - 34, y0]], null, 0, true, c("c-b0")); P.text("stronger field", x0 - 34, y0 - 10, { size: 14, color: c("c-b0"), bold: true }); }
      P.arrow(x0, yb + 20, x0 + 60, yb + 20, c("ink"), 2, 8); P.text("x: phase encoding", x0 + 68, yb + 25, { size: 14 }); if (k !== 3) { P.arrow(x0 - 16, yb, x0 - 16, yb - 60, c("ink"), 2, 8); P.text("y", x0 - 20, yb - 68, { size: 14, align: "center" }); } P.text("y: frequency encoding", x0 + 68, yb + 43, { size: 14 });
    },
  });

  /* ---------- 5. k-space, calculated for real ---------- */
  const N = 64, IMG = Bio.phantom(N), Z = () => Array.from({ length: N }, () => new Array(N).fill(0)), K = D.fft2(IMG, Z()), H2 = N / 2, sh = (i) => (i + H2) % N;
  const LOGM = (() => { const m = K.re.map((r, i) => r.map((_, j) => Math.log(1 + Math.hypot(K.re[sh(i)][sh(j)], K.im[sh(i)][sh(j)])))), mx = Math.max(...m.flat()); return m.map((r) => r.map((v) => v / mx)); })();
  const keep = (part, lines) => (i, j) => { const u = i - H2, v = j - H2, r = Math.hypot(u, v); return i < lines && (part === "all" || (part === "mid" ? r < 9 : r >= 9)); };
  Bio.kspace = (part, lines) => { const f = keep(part, lines), re = Z(), im = Z(); for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) if (f(i, j)) { re[sh(i)][sh(j)] = K.re[sh(i)][sh(j)]; im[sh(i)][sh(j)] = K.im[sh(i)][sh(j)]; } const o = D.fft2(re, im, true); return o.re.map((r, i) => r.map((v, j) => Math.hypot(v, o.im[i][j]))); };
  let memo = {}; const ks = Bio.figure("m-kspace", {
    state: { n: 64 },
    height: (W) => Math.min(300, (W - 42) / 2) + 58,
    draw(P, s) {
      const { c, W } = P, S = Math.min(300, (W - 42) / 2), g = 14, x1 = (W - 2 * S - g) / 2, x2 = x1 + S + g, y = 34, key = s.p + s.n; memo = memo.key === key ? memo : { key, img: Bio.kspace(s.p, s.n) }; const f = keep(s.p, s.n);
      P.text(P.small ? "k-space" : "k-space: the raw data", x1, 22, { bold: true, size: 15 }); P.text(P.small ? "Image" : "Image: after the inverse Fourier transform", x2, 22, { bold: true, size: 15 });
      Bio.image(P, LOGM, x1, y, S, S, (v, i, j) => (f(i, j) ? [v * 255, v * 255, v * 255] : [38, 52, 74])); Bio.image(P, memo.img.map((r) => r.map((v) => v * (s.p === "rim" ? 1.6 : 1))), x2, y, S, S);
      P.text("blue: not measured", x1, y + S + 17, { size: 14, color: c("ink-2") });
      const n = s.n; Bio.caption(this.f, n < 64 ? `<strong>${n} of 64 lines measured</strong>${n === 0 ? "Without data there is no image." : n < 26 ? "Only the outer lines so far: a few edges, no real picture." : n < 40 ? "The middle lines arrive and the picture appears: they contain the strongest, slow changes." : "The rest adds detail. Every single line changes the whole image, not one row of it."}` : s.p === "all" ? "<strong>All lines measured</strong>The image is complete. No point of k-space belongs to one point of the image. Each one contributes to all of it." : s.p === "mid" ? "<strong>Only the center: low spatial frequencies</strong>You get the large shapes and the brightness, but everything is blurred." : "<strong>Only the edge: high spatial frequencies</strong>You get only the outlines and fine details. (Made brighter here.)");
    },
  });
  if (ks) { Bio.choice(ks, { key: "p", label: "Part of k-space", value: "all", options: [["all", "All of it"], ["mid", "Only the center"], ["rim", "Only the edge"]] }); Bio.slider(ks, { key: "n", label: "Lines measured", min: 0, max: 64, value: 64, fmt: (v) => v + " of 64" }); }

  const wv = Bio.figure("m-wave", {
    height: (W) => Math.min(250, (W - 42) / 2) + 44,
    draw(P, s) {
      const { c, W } = P, S = Math.min(250, (W - 42) / 2), x1 = (W - 2 * S - 14) / 2, x2 = x1 + S + 14, y = 34, cx = x1 + S / 2, cy = y + S / 2, u = S / 20;
      P.text(P.small ? "k-space" : "One point in k-space", x1, 22, { bold: true, size: 15 }); P.text(P.small ? "Its stripes" : "What it means in the image", x2, 22, { bold: true, size: 15 });
      P.rect(x1, y, S, S, c("panel")); P.line(x1, cy, x1 + S, cy, c("control"), 1.2); P.line(cx, y, cx, y + S, c("control"), 1.2); P.text("kx", x1 + S - 5, cy - 7, { size: 14, align: "right", halo: false }); P.text("ky", cx + 6, y + 14, { size: 14, halo: false }); P.dot(cx + s.x * u, cy - s.y * u, 7, c("c-signal"), c("bg"), 2);
      const n = 96; Bio.image(P, Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => 0.5 + 0.5 * Math.cos((2 * PI * (s.x * j - s.y * i)) / n))), x2, y, S, S);
      const r = Math.hypot(s.x, s.y); Bio.caption(this.f, `<strong>${r === 0 ? "Exactly the center" : r < 3.5 ? "Near the center: wide stripes" : "Far from the center: narrow stripes"}</strong>${r === 0 ? "No stripes at all: the average brightness of the image." : `${s.y === 0 ? "On the kx axis, so the brightness changes from left to right." : s.x === 0 ? "On the ky axis, so the brightness changes from top to bottom." : "Off both axes, so the stripes are diagonal."} The image is the sum of very many such patterns.`}`);
    },
  });
  if (wv) { Bio.slider(wv, { key: "x", label: "kx", min: -9, max: 9, value: 2, fmt: (v) => String(v).replace("-", "−") }); Bio.slider(wv, { key: "y", label: "ky", min: -9, max: 9, value: 0, fmt: (v) => String(v).replace("-", "−") }); }

  /* ---------- 6. the scanner, cut open from the side ---------- */
  const PARTS = {
    mag: ["Magnet", "Makes the strong, constant field B₀. It aligns the spins. Clinical systems: 1.5 T and 3 T."],
    grad: ["Gradient coils", "Make the field differ from place to place, along x, y and z. They are switched on and off again and again. This tells the scanner where a signal comes from."],
    rf: ["RF coils", "Send the RF pulse that tips M. The same coil or another one receives the signal."],
    cage: ["RF shielding (Faraday cage)", "A box of copper or aluminum around the room. Radio waves from outside cannot get in, and those of the scanner cannot get out."],
    pc: ["Computer", "Controls the pulses and gradients, collects the signals, and calculates the image."],
  };
  const sc = Bio.figure("m-scan", {
    height: 300,
    draw(P, s) {
      const { c, W } = P, w = Math.min(W - 24, 620), x = (W - w) / 2, pc = w * 0.2, rw = w - pc - 14, on = (k) => s.k === k, cy = 150, bw = rw * 0.62, bx = x + (rw - bw) / 2 + rw * 0.04;
      P.rect(x + 4, 26, rw - 8, 246, null, on("cage") ? c("ink") : c("control"), 4, on("cage") ? 7 : 2); if (on("cage")) { for (let i = 0; i < 2; i++) wave(P, x + rw * 0.06, 52 + i * 14, rw * 0.13, 4, 3, c("c-noise"), 1.8); }
      const band = (k, d, th, col) => { for (const g of [-1, 1]) P.rect(bx, g < 0 ? cy - d - th : cy + d, bw, th, on(k) ? c(col) : c("panel-2"), on(k) ? c("ink") : c("control"), 4, on(k) ? 2.2 : 1.2); };
      band("mag", 72, 36, "c-b0"); band("grad", 54, 14, "ink"); band("rf", 40, 10, "c-rf");
      if (on("mag")) for (let i = 0; i < 3; i++) P.arrow(bx + 14, cy - 26 + i * 26, bx + bw - 8, cy - 26 + i * 26, c("c-b0"), 2.4, 10);
      if (on("grad")) for (let i = 0; i < 6; i++) P.arrow(bx + 16 + (i * (bw - 60)) / 5, cy - 28, bx + 16 + (i * (bw - 60)) / 5 + 8 + i * 5, cy - 28, c("c-b0"), 1.5 + i * 0.6, 6 + i);
      if (on("rf")) for (const g of [-1, 1]) wave(P, bx + bw * 0.2, cy + g * 29, bw * 0.4, 5, 5, c("c-rf"), 2.2);
      /* person on the table, head in the middle of the bore */
      const px = bx + bw * 0.34; P.rect(px - 24, cy + 17, x + rw - 14 - px + 24, 6, c("control"), null, 3); P.dot(px, cy + 3, 13, c("bg"), c("ink"), 2); P.rect(px + 15, cy - 8, rw * 0.4, 24, c("bg"), c("ink"), 11, 2);
      const X = x + rw + 14; P.rect(X, 112, pc - 4, 52, on("pc") ? c("panel-2") : c("bg"), on("pc") ? c("ink") : c("control"), 5, on("pc") ? 3 : 1.5); const im = Math.min(42, pc - 14); Bio.image(P, Bio.phantom(24), X + (pc - 4) / 2 - im / 2, 138 - im / 2, im, im); P.line(X + pc / 2, 164, X + pc / 2, 182, c("control"), 4); P.rect(X + 6, 182, pc - 16, 8, c("control"), null, 3); P.line(x + rw - 4, 186, X + 6, 186, c("control"), 2);
      P.text(P.small ? "scanner room" : "shielded scanner room", x + 6, 18, { size: 14, color: c("ink-2") });
      Bio.caption(this.f, `<strong>${PARTS[s.k][0]}</strong>${PARTS[s.k][1]}`);
    },
  });
  if (sc) Bio.choice(sc, { key: "k", label: "Part of the scanner", value: "mag", options: [["mag", "Magnet"], ["grad", "Gradient coils"], ["rf", "RF coils"], ["cage", "Shielding"], ["pc", "Computer"]] });
})();
