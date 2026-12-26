/* EMG figures for sections 1 to 5: where the signal comes from. */
(function () {
  "use strict";
  const { lerp, clamp, part } = Bio, D = DSP;

  /* ---------- 1. the whole chain ---------- */
  const CHAIN = ["Brain command", "Motor neuron", "Neuromuscular junction", "Muscle fiber action potential", "Contraction", "Electrode", "Processed signal"];
  function chainIcon(P, i, x, y) {
    const { c } = P;
    if (i === 0) {
      P.ell(x, y, 24, 19, c("panel-2"), c("ink"));
      for (const k of [-10, 0, 10]) P.path([[x + k - 4, y - 9], [x + k + 3, y - 4], [x + k - 3, y + 2], [x + k + 4, y + 8]], c("ink"), 1.5);
    } else if (i === 1) {
      for (let a = 0; a < 6; a++) P.line(x - 14, y - 8, x - 14 + 13 * Math.cos(a * 1.05), y - 8 + 13 * Math.sin(a * 1.05), c("c-nerve"), 3);
      P.dot(x - 14, y - 8, 7, c("c-nerve"));
      P.path([[x - 14, y - 8], [x, y + 4], [x + 24, y + 12]], c("c-nerve"), 3);
    } else if (i === 2) {
      P.path([[x, y - 22], [x, y - 8]], c("c-nerve"), 6);
      P.ell(x, y - 5, 15, 9, c("c-nerve"));
      for (const k of [-9, -3, 3, 9]) P.dot(x + k, y + 9, 2.2, c("c-ach"));
      P.rect(x - 25, y + 14, 50, 9, c("c-muscle"), null, 3);
    } else if (i === 3) {
      P.rect(x - 26, y + 6, 52, 13, c("c-muscle"), null, 6);
      P.path([[x - 24, y - 2], [x - 8, y - 2], [x - 2, y - 22], [x + 5, y + 2], [x + 11, y - 2], [x + 24, y - 2]], c("ink"), 2.2);
    } else if (i === 4) {
      P.ell(x, y, 15, 13, c("c-muscle"));
      P.arrow(x - 30, y, x - 17, y, c("ink")); P.arrow(x + 30, y, x + 17, y, c("ink"));
    } else if (i === 5) {
      P.line(x - 27, y + 8, x + 27, y + 8, c("ink-2"), 3);
      for (const k of [-11, 11]) { P.rect(x + k - 8, y - 1, 16, 8, c("c-signal"), null, 2); P.path([[x + k, y - 1], [x + k, y - 14], [x + k + 6, y - 20]], c("c-signal"), 2); }
    } else {
      const pts = [];
      for (let k = 0; k <= 50; k++) { const e = Math.exp(-(((k - 25) / 11) ** 2)); pts.push([x - 25 + k, y + e * 17 * Math.sin(k * 2.1)]); }
      P.path(pts, c("c-noise"), 1);
      P.path(pts.map((_, k) => [x - 25 + k, y - 19 * Math.exp(-(((k - 25) / 11) ** 2))]), c("c-signal"), 3);
    }
  }
  Bio.stepper("a-chain", {
    height: (W) => (W < 600 ? 7 * 62 + 16 : 190),
    steps: [
      { t: "brain command", c: "You decide to move. The brain sends a command down the spinal cord." },
      { t: "motor neuron", c: "A motor neuron (a nerve cell that controls muscle) carries the command as an action potential, a short electrical pulse." },
      { t: "neuromuscular junction", c: "The pulse reaches the junction, the contact point between nerve and muscle. Here the message crosses as a chemical." },
      { t: "muscle fiber action potential", c: "A new action potential starts in the muscle fiber. This is the electricity that EMG detects." },
      { t: "contraction", c: "The action potential makes the fiber contract, so the muscle produces force." },
      { t: "electrode", c: "Metal contacts in the muscle or on the skin pick up the small voltages." },
      { t: "processed signal", c: "The voltage is amplified, filtered and turned into numbers we can interpret." },
    ].map((s) => ({ ...s, ms: 1100 })),
    draw(P, k, p) {
      const { c, W, H } = P, vert = W < 600;
      const pos = (i) => (vert ? [44, 38 + i * 62] : [W / 14 + (i * W) / 7, 62]);
      for (let i = 0; i < 6; i++) {
        const [x1, y1] = pos(i), [x2, y2] = pos(i + 1), on = i < k;
        if (vert) P.line(x1, y1 + 24, x2, y2 - 24, on ? c("ink") : c("line"), on ? 3 : 2);
        else P.line(x1 + 32, y1, x2 - 32, y2, on ? c("ink") : c("line"), on ? 3 : 2);
      }
      CHAIN.forEach((n, i) => {
        const [x, y] = pos(i), now = i === k;
        if (now) P.rect(x - 34, y - 28, 68, 56, c("panel-2"), c("ink"), 10, 2);
        P.alpha(i <= k ? 1 : 0.35, () => chainIcon(P, i, x, y));
        if (vert) P.text(n, 96, y, { bold: now, size: 16, base: "middle", color: i <= k ? c("ink") : c("ink-2") });
        else P.text(n, x, y + 52, { bold: now, align: "center", max: W / 7 - 4, size: 14, color: i <= k ? c("ink") : c("ink-2") });
      });
      if (k > 0 && p < 1) { const a = pos(k - 1), b = pos(k); P.dot(lerp(a[0], b[0], part(p, 0, 1)), lerp(a[1], b[1], part(p, 0, 1)), 8, c("c-signal"), c("bg"), 2); }
      if (!vert) P.text(k < 5 ? "Sections 2 to 5: where the signal comes from" : k === 5 ? "Sections 6 to 8: recording it" : "Sections 9 and 10: reading it", W / 2, H - 14, { align: "center", color: c("ink-2") });
    },
  });

  /* ---------- 2. zoom into a muscle ---------- */
  function tube(P, x, y, len, r, fill, stroke, lw = 2) {
    P.rect(x, y - r, len, 2 * r, fill); P.line(x, y - r, x + len, y - r, stroke, lw); P.line(x, y + r, x + len, y + r, stroke, lw);
    P.ell(x, y, r * 0.35, r, fill, stroke, lw); P.rect(x + 1, y - r + lw, r * 0.4, 2 * r - 2 * lw, fill);
    P.ell(x + len, y, r * 0.55, r, P.c("bg"), stroke, lw);
  }
  const packs = [[0, 0], [0, -0.58], [0, 0.58], [-0.5, -0.29], [0.5, -0.29], [-0.5, 0.29], [0.5, 0.29]];
  const ZOOM = [
    (P, cx, cy, u) => { /* muscle */
      const { c } = P, L = 1.55 * u, r = 0.5 * u, x0 = cx - L * 0.45;
      P.path([[x0 - 0.62 * u, cy], [x0 - 0.1 * u, cy]], c("ink-2"), 9);
      P.path([[x0 - 0.15 * u, cy - 5], [x0 + 0.35 * u, cy - r * 0.8], [x0 + 0.8 * u, cy - r], [x0 + 1.05 * u, cy - r], [x0 + 1.05 * u, cy + r], [x0 + 0.8 * u, cy + r], [x0 + 0.35 * u, cy + r * 0.8], [x0 - 0.15 * u, cy + 5]], c("ink"), 3, true, c("c-muscle"));
      const fx = x0 + 1.05 * u;
      P.ell(fx, cy, r * 0.62, r, c("bg"), c("ink"), 3.5);
      packs.forEach(([a, b]) => P.ell(fx + a * r * 0.58, cy + b * r * 1.02, r * 0.15, r * 0.24, c("c-muscle"), c("ink-2"), 1.5));
      P.tag("Tendon (to bone)", Math.max(68, x0 - 0.3 * u), cy - 0.32 * u, x0 - 0.35 * u, cy - 5);
      P.tag("Epimysium (outer wrapper)", cx - 0.05 * u, cy - r - 26, x0 + 0.75 * u, cy - r);
      P.tag("One fascicle", fx - 4, cy + r + 34, fx, cy + 0.58 * r * 1.02);
      return [fx, cy];
    },
    (P, cx, cy, u) => { /* fascicle */
      const { c } = P, r = 0.52 * u, x0 = cx - 0.85 * u, L = 1.35 * u, fx = x0 + L;
      tube(P, x0, cy, L, r, c("c-muscle"), c("ink"), 3.5);
      packs.forEach(([a, b]) => P.ell(fx + a * r * 0.52, cy + b * r, r * 0.13, r * 0.22, c("c-muscle"), c("ink"), 2.5));
      P.tag("Perimysium (around the fascicle)", cx - 0.1 * u, cy - r - 26, x0 + L * 0.6, cy - r);
      P.tag("Endomysium (around each fiber)", cx - 0.05 * u, cy + r + 34, fx, cy + 0.8 * r);
      P.text("Fascicle", x0 + L * 0.4, cy, { align: "center", base: "middle", bold: true, halo: false, color: c("bg") });
      P.text("Fibers", fx + r * 0.62, cy, { base: "middle" });
      return [fx, cy];
    },
    (P, cx, cy, u) => { /* fiber */
      const { c } = P, r = 0.5 * u, x0 = cx - 0.85 * u, L = 1.35 * u, fx = x0 + L;
      tube(P, x0, cy, L, r, c("c-muscle"), c("ink"), 3);
      P.alpha(0.35, () => { for (let k = 1; k < 14; k++) P.line(x0 + (k * L) / 14, cy - r + 2, x0 + (k * L) / 14, cy + r - 2, c("ink"), 4); });
      for (const k of [0.25, 0.62]) P.ell(x0 + k * L, cy - r + 9, 17, 6, c("ink-2"), c("bg"));
      P.ell(fx, cy, r * 0.55, r, c("bg"), c("ink"), 3);
      packs.concat([[0.62, 0], [-0.62, 0]]).forEach(([a, b]) => P.ell(fx + a * r * 0.55, cy + b * r * 1.1, r * 0.08, r * 0.14, c("c-muscle")));
      P.tag("Nucleus (pushed to the edge)", cx - 0.32 * u, cy - r - 26, x0 + 0.25 * L, cy - r + 5);
      P.tag("Sarcolemma (the fiber's membrane)", cx - 0.15 * u, cy + r + 34, x0 + 0.5 * L, cy + r);
      P.text("Myofibrils", fx + r * 0.62, cy, { base: "middle" });
      return [fx, cy];
    },
    (P, cx, cy, u) => { /* myofibril */
      const { c } = P, r = 0.27 * u, x0 = cx - 1.05 * u, L = 2 * u, s = L / 4;
      tube(P, x0, cy, L, r, c("panel-2"), c("ink"), 2);
      for (let k = 0; k < 4; k++) {
        const a = x0 + k * s;
        P.rect(a + s * 0.22, cy - r + 1, s * 0.56, 2 * r - 2, c("c-muscle"));
        P.line(a + (k ? 0 : 3), cy - r + 1, a + (k ? 0 : 3), cy + r - 1, c("ink"), 3);
      }
      P.ell(x0 + L, cy, r * 0.5, r, c("bg"), c("ink"), 2);
      P.text("dark", x0 + 1.5 * s, cy, { align: "center", base: "middle", halo: false, color: c("bg"), bold: true });
      P.tag("light band", x0 + 2.5 * s, cy - r - 30, x0 + 2.1 * s, cy - r + 8);
      P.tag("Z disc", x0 + s, cy - r - 30, x0 + s, cy - r);
      const y = cy + r + 20;
      P.line(x0 + s, y, x0 + 2 * s, y, c("ink"), 2); P.line(x0 + s, y - 5, x0 + s, y + 5, c("ink")); P.line(x0 + 2 * s, y - 5, x0 + 2 * s, y + 5, c("ink"));
      P.text("one sarcomere: Z disc to Z disc", x0 + 1.5 * s + (P.small ? 20 : 0), y + 24, { align: "center", bold: true });
      return [x0 + 1.5 * s, cy];
    },
    (P, cx, cy, u) => { /* sarcomere */
      const { c } = P, L = 1.9 * u, x0 = cx - L / 2, x1 = cx + L / 2, h = 0.38 * u;
      const act = L * 0.39, myo = L * 0.62;
      for (const x of [x0, x1]) P.line(x, cy - h, x, cy + h, c("ink"), 6);
      for (let k = 0; k < 4; k++) { const y = cy - h + 10 + (k * (2 * h - 20)) / 3; P.line(x0, y, x0 + act, y, c("c-actin"), 4); P.line(x1 - act, y, x1, y, c("c-actin"), 4); }
      for (let k = 0; k < 3; k++) P.line(cx - myo / 2, cy - h + 10 + ((k + 0.5) * (2 * h - 20)) / 3, cx + myo / 2, cy - h + 10 + ((k + 0.5) * (2 * h - 20)) / 3, c("c-myosin"), 9);
      P.line(cx, cy - h + 4, cx, cy + h - 4, c("ink-2"), 1.5, [4, 4]);
      const br = (a, b, y, s, o) => { P.line(a, y, b, y, c("ink-2"), 1.5); P.line(a, y - 4, a, y + 4, c("ink-2"), 1.5); P.line(b, y - 4, b, y + 4, c("ink-2"), 1.5); P.text(s, (a + b) / 2, o ? y - 9 : y + 19, { align: "center", size: 14 }); };
      br(x0 + act, x1 - act, cy - h - 14, "H zone", 1);
      P.text("Z disc", x0, cy - h - 23, { align: "center", size: 14 }); P.text("Z disc", x1, cy - h - 23, { align: "center", size: 14 });
      br(cx - myo / 2, cx + myo / 2, cy + h + 14, "A band (dark)");
      P.text("I band\n(light)", x0 + (L - myo) / 4 + 2, cy + h + 20, { align: "center", size: 14 }); P.text("I band\n(light)", x1 - (L - myo) / 4 - 2, cy + h + 20, { align: "center", size: 14 });
      P.text("actin (thin)", x0 + 8, cy + h + 62, { bold: true, color: c("c-actin") }); P.text("myosin (thick)", x1 - 8, cy + h + 62, { bold: true, align: "right", color: c("c-myosin") });
      return [cx - myo / 2, cy];
    },
    (P, cx, cy, u) => { /* myofilaments */
      const { c } = P, L = 1.8 * u, x0 = cx - L / 2, ya = cy - 0.36 * u, ym = cy + 0.3 * u;
      for (let k = 0; k <= Math.floor(L / 15); k++) { P.dot(x0 + k * 15, ya - 5, 7, c("c-actin")); P.dot(x0 + 7 + k * 15, ya + 5, 7, c("c-actin"), c("bg"), 1); }
      P.rect(x0, ym - 11, L, 22, c("c-myosin"), null, 11);
      for (let k = 0; k < 7; k++) { const x = x0 + 24 + (k * (L - 48)) / 6, s = k < 3 ? -1 : 1; if (k === 3) continue; P.line(x, ym - 8, x + s * 9, ym - 26, c("c-myosin"), 4); P.ell(x + s * 11, ym - 31, 7, 10, c("c-myosin"), null, 0, s * 0.5); }
      P.text("Thin filament: actin, about 5 nm wide", cx, ya - 24, { align: "center", bold: true, color: c("c-actin") });
      P.text("Thick filament: myosin, about 12 nm wide", cx, ym + 40, { align: "center", bold: true, color: c("c-myosin") });
      P.text("myosin heads", cx, ym - 34, { align: "center", size: 14 });
      return [cx, cy];
    },
  ];
  Bio.stepper("a-zoom", {
    height: (W) => (W < 520 ? 330 : 370),
    steps: [
      { t: "the whole muscle", c: "A muscle is wrapped in the epimysium and tied to bone by tendons. Inside are bundles called fascicles." },
      { t: "a fascicle", c: "A fascicle is a bundle of muscle fibers. The perimysium wraps the bundle; the endomysium wraps each fiber." },
      { t: "a muscle fiber", c: "A muscle fiber is one long cell. Its membrane is the sarcolemma. It is packed with myofibrils, which push the nuclei to the edge." },
      { t: "a myofibril", c: "A myofibril is a thin rod, about 1 µm wide, with dark and light bands. The repeating piece from Z disc to Z disc is the sarcomere." },
      { t: "a sarcomere", c: "The sarcomere is the functional unit. Thin actin filaments are fixed to the Z discs; thick myosin filaments lie in the middle." },
      { t: "the myofilaments", c: "Thick filaments are made of myosin and have heads that can grab actin. Thin filaments are made of actin." },
    ].map((s) => ({ ...s, ms: 1100 })),
    draw(P, k, p) {
      const u = Math.min(P.W / 2.35, 235), cx = P.W / 2, cy = P.H / 2 - (k === 4 ? 14 : 0), ctx = P.ctx, e = part(p, 0, 1);
      if (k > 0 && p < 1) P.alpha(1 - e * 1.6, () => {
        ctx.save();
        const t = 1 + 3 * e, tx = [cx + 0.35 * u, cx + 0.5 * u, cx + 0.5 * u, cx - 0.3 * u, cx][k - 1];
        ctx.translate(lerp(tx, cx, e), cy); ctx.scale(t, t); ctx.translate(-tx, -cy);
        ZOOM[k - 1](P, cx, cy, u); ctx.restore();
      });
      P.alpha(k === 0 || p === 1 ? 1 : clamp(e * 2 - 0.7), () => {
        ctx.save(); const t = k === 0 ? 1 : 0.55 + 0.45 * e; ctx.translate(cx, cy); ctx.scale(t, t); ctx.translate(-cx, -cy);
        ZOOM[k](P, cx, cy, u); ctx.restore();
      });
    },
  });

  /* ---------- 3a. the action potential ---------- */
  const sm = (t, a, b, v, w) => lerp(v, w, Bio.ease(clamp((t - a) / (b - a))));
  /* textbook-shaped membrane voltage in mV; t in ms */
  function vm(t) {
    if (t < 1) return -70;
    if (t < 1.8) return sm(t, 1, 1.8, -70, -55);
    if (t < 2.5) return sm(t, 1.8, 2.5, -55, 30);
    if (t < 4) return sm(t, 2.5, 4, 30, -80);
    return sm(t, 4, 6, -80, -70);
  }
  const APT = [[0, 1], [1, 1.8], [1.8, 2.42], [2.42, 2.58], [2.58, 3.7], [3.7, 6.4]];
  const APN = ["Rest", "Threshold", "Depolarization", "Peak", "Repolarization", "Return to rest"];
  function ion(P, x, y, s, col) { P.dot(x, y, 12, P.c(col), P.c("bg"), 1.5); P.text(s, x, y + 0.5, { size: 12, bold: true, align: "center", base: "middle", color: P.c("bg"), halo: false }); }
  Bio.stepper("a-ap", {
    height: (W) => (W < 520 ? 480 : 500),
    steps: [
      { t: "rest", ms: 900, c: "The inside is negative, about −70 mV. Both gated channels are closed. Sodium waits outside, potassium inside." },
      { t: "threshold", ms: 1500, c: "A stimulus makes the inside a little less negative. At about −55 mV, the threshold, the sodium channels snap open." },
      { t: "depolarization", ms: 2200, c: "Sodium channels are open. Na⁺ rushes IN, because there is more of it outside and the inside is negative. The voltage shoots up." },
      { t: "peak", ms: 1200, c: "At about +30 mV the sodium channels shut. The slower potassium channels are now open." },
      { t: "repolarization", ms: 2200, c: "K⁺ flows OUT, because there is more of it inside and the inside is now positive. Losing positive charge makes the inside negative again." },
      { t: "return to rest", ms: 2000, c: "Potassium channels close slowly, so the voltage dips just below −70 mV, then settles. The membrane is ready again." },
    ],
    draw(P, k, p) {
      const { c, W, H } = P, t = lerp(APT[k][0], APT[k][1], p), V = vm(t);
      const top = 118, th = 34, xNa = W * 0.33, xK = W * 0.7, gap = 13;
      const naOpen = t >= 1.75 && t < 2.5, kOpen = t >= 2.45 && t < 5.4;
      /* membrane */
      P.rect(0, 0, W, top, null); P.text("OUTSIDE the cell", 12, 22, { size: 14, color: c("ink-2") }); P.text("INSIDE the cell", 12, top + th + 92, { size: 14, color: c("ink-2") });
      P.rect(0, top, W, th, c("panel-2"));
      for (let x = 7; x < W; x += 14) { P.dot(x, top + 5, 4, c("ink-2")); P.dot(x, top + th - 5, 4, c("ink-2")); }
      const chan = (x, col, open, name) => {
        P.rect(x - gap - 15, top - 7, 30 + 2 * gap, th + 14, c("bg"));
        P.rect(x - gap - 13, top - 7, 13, th + 14, c(col), null, 5); P.rect(x + gap, top - 7, 13, th + 14, c(col), null, 5);
        if (!open) P.rect(x - gap, top + th / 2 - 4, 2 * gap, 8, c(col));
        P.text(`${name}${P.small ? "\n" : ": "}${open ? "OPEN" : "closed"}`, x, top + th + 27, { align: "center", bold: true, size: 14, color: c(col) });
      };
      chan(xNa, "c-na", naOpen, "Na⁺ channel"); chan(xK, "c-k", kOpen, "K⁺ channel");
      /* waiting ions */
      [[-0.21, 46], [-0.12, 74], [-0.05, 44], [0.08, 72], [0.15, 44]].forEach(([dx, y]) => ion(P, xNa + dx * W, y, "Na", "c-na"));
      [[-0.19, 66], [-0.04, 86], [0.09, 72], [0.2, 86]].forEach(([dx, y]) => ion(P, xK + dx * W, top + th + y, "K", "c-k"));
      /* moving ions */
      const flow = (x, dir, col, s) => { for (let i = 0; i < 4; i++) { const q = (k === 3 ? 1 : p) * 1.75 - i * 0.25; if (q > 0 && q < 1) ion(P, x + (i % 2 ? 2 : -2), dir > 0 ? lerp(top - 40, top + th + 48, q) : lerp(top + th + 48, top - 40, q), s, col); } };
      if (k === 2 && p < 1) flow(xNa, 1, "c-na", "Na");
      if (k === 4 && p < 1) flow(xK, -1, "c-k", "K");
      if (k === 2) { P.arrow(xNa, top - 26, xNa, top + th + 8, c("c-na"), 4, 13); P.text("in", xNa + 32, top - 14, { bold: true, color: c("c-na") }); }
      if (k === 4 || k === 3) { P.arrow(xK, top + th + 8, xK, top - 28, c("c-k"), 4, 13); P.text("out", xK + 32, top - 14, { bold: true, color: c("c-k") }); }
      /* charge signs follow the voltage */
      const pos = V > 0;
      for (const x of P.small ? [0.06, 0.95] : [0.06, 0.5, 0.9]) { P.text(pos ? "−" : "+", x * W, top - 12, { bold: true, size: 20, align: "center" }); P.text(pos ? "+" : "−", x * W, top + th + 20, { bold: true, size: 20, align: "center" }); }
      /* graph */
      const b = { x: 48, y: 285, w: W - 62, h: H - 285 - 34 }, lo = -95, hi = 45, Y = (v) => b.y + b.h - ((v - lo) / (hi - lo)) * b.h, X = (tt) => b.x + (tt / 6.4) * b.w;
      P.rect(X(APT[k][0]), b.y, X(APT[k][1]) - X(APT[k][0]), b.h, c("panel"));
      P.axis(b, { frame: 1, yt: [[Y(30), "+30"], [Y(0), "0"], [Y(-55), "−55"], [Y(-70) + (P.small ? 4 : 2), "−70"]], xl: "time (about 6 ms in total)", yl: P.small ? "Voltage (mV)" : "Voltage inside the cell (mV)" });
      P.line(b.x, Y(-55), b.x + b.w, Y(-55), c("ink-2"), 1.25, [5, 4]); P.text("threshold", b.x + b.w, Y(-55) - 6, { align: "right", size: 14, color: c("ink-2") });
      const pts = []; for (let i = 0; i <= 260; i++) { const tt = (i / 260) * t; pts.push([X(tt), Y(vm(tt))]); }
      const ghost = []; for (let i = 0; i <= 260; i++) ghost.push([X((i / 260) * 6.4), Y(vm((i / 260) * 6.4))]);
      P.path(ghost, c("line"), 1.5); P.path(pts, c("ink"), 3.2); P.dot(X(t), Y(V), 6.5, c("ink"), c("bg"), 2);
      P.text(`${APN[k]}: ${V > 0.5 ? "+" : V < -0.5 ? "−" : ""}${Math.abs(Math.round(V))} mV`, b.x + b.w, b.y - 7, { align: "right", bold: true, size: 16 });
    },
  });

  /* ---------- 3a. stimulus strength ---------- */
  function response(s) { /* s: stimulus as a fraction of threshold */
    const N = 300, T = 8, fire = s >= 1, y = [];
    const passive = (t) => (t < 1 ? 0 : t < 2 ? 1 - Math.exp(-(t - 1) * 2) : (1 - Math.exp(-2)) * Math.exp(-(t - 2) * 1.3)) / (1 - Math.exp(-2));
    let cross = null;
    for (let i = 0; i < N; i++) { const t = (i / N) * T; if (fire && cross == null && 15 * s * passive(t) >= 15 - 1e-9) cross = t; }
    if (fire && cross == null) cross = 2;
    for (let i = 0; i < N; i++) { const t = (i / N) * T; y.push(cross != null && t >= cross ? vm(1.8 + t - cross) : -70 + 15 * s * passive(t)); }
    return y;
  }
  const stim = Bio.figure("a-stim", {
    height: 260,
    draw(P, s) {
      const { c, W, H } = P, b = { x: 48, y: 30, w: W - 62, h: H - 92 }, r = [-95, 45], Y = (v) => b.y + b.h - ((v + 95) / 140) * b.h;
      const y = response(s.s / 100), peak = Math.max(...y), fired = s.s >= 100;
      P.axis(b, { frame: 1, yl: "Voltage inside the cell (mV)", yt: [[Y(30), "+30"], [Y(-55), "−55"], [Y(-72), "−70"]] });
      P.line(b.x, Y(-55), b.x + b.w, Y(-55), c("ink-2"), 1.25, [5, 4]); P.text("threshold", b.x + b.w, Y(-55) - 6, { align: "right", size: 14, color: c("ink-2") });
      P.plot(b, y, r, c("ink"), { w: 3 });
      P.rect(b.x + b.w / 8, H - 32 - 0.12 * s.s, b.w / 8, 0.12 * s.s, c("ink")); P.line(b.x, H - 32, b.x + b.w, H - 32, c("line"), 1);
      P.text("stimulus", b.x + b.w / 4 + 8, H - 34, { size: 14 });
      Bio.caption(this.f, fired ? `<strong>${s.s}% of threshold: an action potential</strong>The peak is ${peak > 0 ? "+" : ""}${Math.round(peak)} mV. Make the stimulus stronger: the peak does not change.`
        : `<strong>${s.s}% of threshold: no action potential</strong>The voltage rises a little and falls back. Nothing travels along the fiber.`);
    },
  });
  if (stim) Bio.slider(stim, { key: "s", label: "Stimulus strength", min: 0, max: 200, step: 5, value: 60, fmt: (v) => v + "% of threshold" });

  /* ---------- 3b. neuromuscular junction ---------- */
  Bio.stepper("a-nmj", {
    height: 400,
    steps: [
      { t: "the nerve pulse arrives", ms: 1700, c: "The nerve's action potential runs down the axon and reaches its end, the axon terminal. It stops here." },
      { t: "ACh is released", ms: 1900, c: "The terminal releases acetylcholine (ACh), a chemical stored in small bubbles called vesicles, into the gap." },
      { t: "ACh binds", ms: 1700, c: "ACh crosses the narrow gap and binds to receptors on the muscle fiber. The message is now chemical, not electrical." },
      { t: "sodium enters the fiber", ms: 1900, c: "The receptors open. Na⁺ flows into the fiber, so the fiber's membrane there depolarizes." },
      { t: "a NEW action potential", ms: 1200, c: "The muscle fiber passes its own threshold and fires its own, new action potential." },
      { t: "it spreads both ways", ms: 2600, c: "The new action potential travels away from the junction in both directions along the fiber." },
      { t: "ready for the next one", ms: 1500, c: "ACh is quickly broken down and the receptors close. The next nerve pulse can start the process again." },
    ],
    draw(P, k, p) {
      const { c, W } = P, cx = W / 2, yT = 172, yM = 226, fh = 84, R = Math.min(96, W * 0.27);
      /* nerve */
      P.line(cx, 0, cx, 110, c("c-nerve"), 26);
      P.path([[cx - 13, 92], [cx - R * 0.7, 128], [cx - R, 158], [cx - R * 0.92, yT + 18], [cx + R * 0.92, yT + 18], [cx + R, 158], [cx + R * 0.7, 128], [cx + 13, 92]], c("c-nerve"), 3, true, c("bg"));
      P.line(cx, 80, cx, 104, c("bg"), 20); P.line(cx, 0, cx, 92, c("c-nerve"), 26);
      P.text("motor neuron axon", cx + 24, 26, { color: c("c-nerve"), bold: true, size: 14 });
      P.text("axon\nterminal", cx + R + 8, 128, { color: c("c-nerve"), bold: true, size: 14 });
      P.text("gap", cx + R + 8, yT + 34, { size: 14, color: c("ink-2") });
      /* fiber */
      const fresh = (k === 4 ? part(p, 0, 1) : k > 4 ? 1 : 0);
      P.rect(-10, yM, W + 20, fh, c("panel-2")); P.line(0, yM, W, yM, c("c-muscle"), 5); P.line(0, yM + fh, W, yM + fh, c("c-muscle"), 5);
      P.text("muscle fiber", 12, yM + fh + 20, { bold: true, size: 14, color: c("c-muscle") });
      /* receptors */
      const rec = [-0.72, -0.36, 0, 0.36, 0.72].map((a) => cx + a * R), open = k >= 3 && k < 6;
      rec.forEach((x) => { P.rect(x - 11, yM - 7, 7, 17, c("c-ach"), null, 2); P.rect(x + 4, yM - 7, 7, 17, c("c-ach"), null, 2); if (!open) P.rect(x - 4, yM + 1, 8, 4, c("c-ach")); else P.rect(x - 4, yM - 3, 8, 6, c("panel-2")); });
      if (k < 5) P.text("receptors", cx + R + 8, yM + 22, { size: 14, color: c("c-ach"), bold: true, halo: false });
      /* vesicles and ACh */
      const rel = k === 0 ? 0 : k === 1 ? part(p, 0, 0.9) : 1, bind = k < 2 ? 0 : k === 2 ? part(p, 0, 0.9) : 1, gone = k === 6 ? part(p, 0, 1) : 0;
      rec.forEach((x, i) => {
        const vy = lerp(148 - (i % 2) * 14, yT + 8, rel);
        P.dot(x, vy, 11, c("bg"), c("c-ach"), 2);
        for (let j = 0; j < 3; j++) {
          const a = j * 2.1 + i, x0 = x + 5 * Math.cos(a), y0 = vy + 5 * Math.sin(a);
          const x1 = x + (j - 1) * 11, y1 = yT + 32 + (j % 2) * 8, x2 = x + (j - 1) * 7.5, y2 = yM - 10;
          const q = clamp(rel * 2 - 1);
          P.alpha(1 - gone, () => P.dot(lerp(lerp(x0, x1, q), x2, bind), lerp(lerp(y0, y1, q), y2, bind), 3.6, c("c-ach")));
        }
      });
      if (k >= 1 && k <= 3) P.text("ACh", cx - R - 8, yT + 34, { align: "right", bold: true, color: c("c-ach"), size: 14 });
      /* nerve pulse */
      if (k === 0) { const y = lerp(4, 118, part(p, 0, 1)); P.ell(cx, y, 17, 13, c("ink"), c("bg"), 2); P.text("nerve action potential", cx - 26, Math.min(62, Math.max(18, y + 5)), { align: "right", bold: true, size: 14, max: W * 0.36 }); }
      /* sodium */
      if (k === 3) rec.forEach((x, i) => { const q = p === 1 ? 0.95 : clamp(p * 1.5 - i * 0.08); if (i % 2 === 0) ion(P, x, lerp(yM - 24, yM + 40, q), "Na", "c-na"); });
      if (k === 3) P.text("+", cx, yM + 66, { align: "center", bold: true, size: 20, halo: false });
      /* the muscle's own pulse */
      const wave = (x) => { P.rect(x - 24, yM - 4, 48, fh + 8, c("ink"), c("bg"), 10, 2); P.text("+30", x, yM + fh / 2, { align: "center", base: "middle", bold: true, size: 14, color: c("bg"), halo: false }); };
      if (k === 4) { P.alpha(fresh, () => wave(cx)); P.text("new muscle fiber action potential", cx, yM + fh + 44, { align: "center", bold: true }); }
      if (k === 5) {
        const q = p === 1 ? 0.62 : part(p, 0, 1), dx = q * W * 0.55; wave(cx - dx); wave(cx + dx);
        P.arrow(cx - 66, yM + fh + 39, cx - 106, yM + fh + 39, c("ink")); P.arrow(cx + 66, yM + fh + 39, cx + 106, yM + fh + 39, c("ink"));
        P.text("both directions", cx, yM + fh + 44, { align: "center", bold: true });
      }
      P.text(["electrical (nerve)", "electrical → chemical", "chemical", "chemical → electrical", "electrical (muscle)", "electrical (muscle)", "back to rest"][k], cx, P.H - 12, { align: "center", bold: true, size: 17 });
    },
  });

  /* ---------- 3c. a wave passing two electrodes ---------- */
  const FIB = { nmj: 40, len: 120, v: 4 }, E1 = 65, E2 = 85, DEP = 8, TMAX = 21;
  const tt = Array.from({ length: 211 }, (_, i) => (i * TMAX) / 210);
  const v1 = tt.map((t) => D.fibrePotential(t, E1, DEP, FIB)), v2 = tt.map((t) => D.fibrePotential(t, E2, DEP, FIB)), vd = v1.map((v, i) => v - v2[i]);
  const vmax = Math.max(...vd.map(Math.abs), ...v1.map(Math.abs)) * 1.1;
  Bio.stepper("a-travel", {
    height: 440,
    steps: [
      { t: "far away", c: "The action potential has just started at the junction. It is far from both electrodes, so both read about zero." },
      { t: "under electrode 1", c: "The active zone is under electrode 1, which goes negative. Electrode 2 has hardly noticed. The difference (1 minus 2) is negative." },
      { t: "exactly between", c: "The active zone is halfway. Both electrodes read the same, so the difference is zero." },
      { t: "under electrode 2", c: "Now electrode 2 goes negative. Subtracting a negative number gives a positive one, so the difference is positive." },
      { t: "gone past", c: "The wave has reached the end of the fiber. The recording is one wave with a negative part and a positive part: this is the SFAP." },
    ].map((s) => ({ ...s, ms: 2200 })),
    draw(P, k, p) {
      const { c, W } = P, T = [0, 1.2, 6.8, 9.28, 11.8, TMAX], t = lerp(k ? T[k] : 0, T[k + 1], p);
      const X = (z) => 14 + (z / FIB.len) * (W - 28), y = 104;
      P.line(0, 58, W, 58, c("ink-2"), 2); P.text("skin", W - 8, 52, { align: "right", size: 14, color: c("ink-2") });
      [[E1, "1"], [E2, "2"]].forEach(([z, n]) => { P.rect(X(z) - 13, 42, 26, 15, c("c-signal"), null, 3); P.text("electrode " + n, X(z) + (n === "1" ? 13 : -13), 32, { align: n === "1" ? "right" : "left", bold: true, size: 14, color: c("c-signal") }); });
      P.rect(X(0), y, X(FIB.len) - X(0), 26, c("panel-2"), c("c-muscle"), 13, 3);
      P.path([[X(40) - 22, y + 74], [X(40) - 10, y + 52], [X(40), y + 32]], c("c-nerve"), 4); P.ell(X(40), y + 31, 11, 5, c("c-nerve"));
      P.text("junction", X(40) - 28, y + 62, { align: "right", size: 14, bold: true, color: c("c-nerve") });
      if (!P.small) P.text("muscle fiber", X(120) - 4, y + 44, { align: "right", size: 14, bold: true, color: c("c-muscle") });
      for (const d of [1, -1]) {
        const s = Math.min(FIB.v * t - 2.1, d > 0 ? 80 : 40);
        if (s > 0 && s < (d > 0 ? 80 : 40)) { P.rect(X(40 + d * s) - 13, y + 2, 26, 22, c("ink"), null, 6); P.text("−", X(40 + d * s), y + 13, { align: "center", base: "middle", bold: true, size: 18, color: c("bg"), halo: false }); if (!(k === 4 && p === 1)) P.arrow(X(40 + d * s) + d * 17, y + 13, X(40 + d * s) + d * 36, y + 13, c("ink"), 2); }
      }
      const rows = [["Electrode 1", v1, "ink-2"], ["Electrode 2", v2, "ink-2"], ["Difference: 1 minus 2", vd, "c-signal"]];
      rows.forEach(([n, d, col], i) => {
        const b = { x: 14, y: 200 + i * 78 + (i === 2 ? 6 : 0), w: W - 28, h: 54 };
        P.line(b.x, b.y + b.h / 2, b.x + b.w, b.y + b.h / 2, c("line"), 1);
        const g = P.plot(b, d, [-vmax, vmax], c(col), { upto: t / TMAX, w: i === 2 ? 3.4 : 2.2 });
        P.dot(g.X(g.end), g.Y(d[g.end]), 4.5, c(col));
        P.text(n, b.x, b.y - 4, { bold: true, size: 14 });
      });
      P.text("time", W - 14, 434, { align: "right", size: 14, color: c("ink-2") });
    },
  });

  /* ---------- 3c. build up the signal ---------- */
  const FSB = 4000, U1 = D.makeUnit(11, 8, 7, 1.5);
  const S1 = U1.map((f) => D.muap([f], FSB, 24));
  const UN = [0, 1, 2, 3, 4, 5].map((i) => D.makeUnit(30 + i, 5 + i, 7.5 + (i % 3), 1.5));
  const RATE = [9, 11, 10, 13, 12, 14], NAMES = ["1", "2", "3", "4", "5", "6"];
  const muCol = (i, n) => (i < n / 3 ? "mu1" : i < (2 * n) / 3 ? "mu2" : "mu3");
  const sumOf = (a) => a[0].map((_, i) => a.reduce((s, x) => s + x[i], 0));
  const build = Bio.figure("a-build", {
    height: 590, state: { fib: 1, mu: 1 },
    draw(P, s) {
      const { c, W } = P, L = 14, w = W - 28, k = 14;
      const muap = sumOf(S1.slice(0, s.fib));
      P.text(`SFAPs: ${s.fib} fiber${s.fib > 1 ? "s" : ""} of motor unit 1`, L, 20, { bold: true });
      for (let i = 0; i < 8; i++) {
        const y = 38 + i * 19;
        if (i < s.fib) P.plot({ x: L, y: y - 40, w, h: 80 }, S1[i], [-40 / k, 40 / k], c("c-muscle"), { w: 1.8 });
        else P.line(L, y, L + w, y, c("line"), 1, [2, 5]);
      }
      P.text(`MUAP ${P.small ? "" : "of motor unit "}1 = the sum of ${s.fib === 1 ? "this SFAP" : `these ${s.fib} SFAPs`}`, L, 214, { bold: true });
      P.line(L, 272, L + w, 272, c("line"), 1);
      P.plot({ x: L, y: 220, w, h: 104 }, muap, [-52 / k, 52 / k], c("mu1"), { w: 3 });
      P.text("0", L, 340, { size: 14, color: c("ink-2") }); P.text("24 ms", L + w, 340, { size: 14, align: "right", color: c("ink-2") });
      P.text(`${s.mu} motor unit${s.mu > 1 ? "s" : ""}, each repeating its own MUAP`, L, 374, { bold: true });
      const n = FSB * 0.5, emg = new Array(n).fill(0);
      for (let u = 0; u < 6; u++) {
        const y = 392 + u * 14;
        if (u >= s.mu) { P.line(L + 18, y, L + w, y, c("line"), 1, [2, 5]); continue; }
        const shape = u === 0 ? muap : D.muap(UN[u], FSB, 24).map((v) => v * (u % 2 ? -1 : 1));
        const tr = D.addTrain(new Array(n).fill(0), shape, D.firing(RATE[u], 0.5, 70 + u), FSB);
        tr.forEach((v, i) => (emg[i] += v));
        P.text(NAMES[u], L, y + 5, { size: 14, bold: true });
        P.plot({ x: L + 18, y: y - 26, w: w - 18, h: 52 }, tr, [-5, 5], c(muCol(u, 6)), { w: 1.5 });
      }
      P.text("EMG = the sum of all these MUAPs", L, 490, { bold: true });
      P.line(L + 18, 536, L + w, 536, c("line"), 1);
      P.plot({ x: L + 18, y: 498, w: w - 18, h: 76 }, emg, [-5.5, 5.5], c("c-signal"), { w: 2 });
      P.text("0", L + 18, 585, { size: 14, color: c("ink-2") }); P.text("0.5 s", L + w, 585, { size: 14, align: "right", color: c("ink-2") });
      const pk = D.p2p(emg);
      Bio.caption(this.f, `<strong>${s.fib} fiber${s.fib > 1 ? "s" : ""} in unit 1, ${s.mu} motor unit${s.mu > 1 ? "s" : ""}</strong>${
        s.mu === 1 && s.fib === 1 ? "With one fiber, the SFAP and the MUAP are the same wave. Add fibers." :
        s.mu === 1 ? "The MUAP grows because the fibers fire almost together, so their waves add up. Now add motor units." :
        "Each unit fires at its own rhythm. The waves overlap, sometimes adding and sometimes cancelling, and the EMG becomes irregular."} EMG height now: ${pk.toFixed(1)} (relative units).`);
    },
  });
  if (build) {
    const ctl = build.el.querySelector(".fig-ctl");
    [["Add a fiber", "fib", 1, 8], ["Remove a fiber", "fib", -1, 1], ["Add a motor unit", "mu", 1, 6], ["Remove a motor unit", "mu", -1, 1]].forEach(([t, key, d, end]) => {
      const b = document.createElement("button"); b.type = "button"; b.textContent = t; ctl.append(b);
      b.addEventListener("click", () => { build.state[key] = clamp(build.state[key] + d, 1, d > 0 ? end : 99); sync(); });
      b._sync = () => (b.disabled = build.state[key] === end);
    });
    const sync = () => { [...ctl.children].forEach((b) => b._sync()); build.redraw(); };
    sync();
  }

  /* ---------- 4. sliding filaments ---------- */
  Bio.stepper("a-slide", {
    height: 514,
    steps: [
      { t: "rest", ms: 700, c: "Actin has binding sites for myosin, but they are covered. The myosin heads are loaded with energy from ATP and wait." },
      { t: "calcium is released", ms: 1500, c: "The fiber's action potential makes Ca²⁺ (calcium) flood into the fiber, around the filaments." },
      { t: "calcium binds troponin", ms: 1900, c: "Ca²⁺ binds to troponin. The cover moves aside and the binding sites on actin are exposed." },
      { t: "myosin binds", ms: 1300, c: "Myosin heads attach to the exposed sites. Each attachment is called a cross-bridge." },
      { t: "myosin pulls", ms: 1900, c: "The heads swing and pull actin towards the middle. The Z discs come closer: the sarcomere shortens." },
      { t: "new ATP: myosin lets go", ms: 1500, c: "A new ATP molecule binds to each myosin head. Only then does the head release actin." },
      { t: "the cycle repeats", ms: 3200, c: "While Ca²⁺ is present, the heads reload, bind further along and pull again. The filaments slide more, but neither gets shorter." },
      { t: "relaxation", ms: 2400, c: "Ca²⁺ is pumped away, so the sites are covered again. With ATP bound, the heads stay off and the sarcomere returns to its length." },
    ],
    draw(P, k, p) {
      const { c, W } = P, cx = W / 2;
      /* how short the sarcomere is: 0 relaxed .. 1 fully slid */
      let short = 0, ang = 0, bound = 0, cover = 1, ca = 0, atp = 0, slide = 0;
      const e = part(p, 0, 1);
      if (k === 1) ca = e; if (k >= 2 && k < 7) ca = 1; if (k === 7) ca = 1 - e;
      if (k === 2) cover = 1 - part(p, 0.5, 1); if (k > 2 && k < 7) cover = 0; if (k === 7) cover = part(p, 0.4, 0.8);
      if (k === 3) bound = e; if (k === 4) { bound = 1; ang = e; short = 0.35 * e; slide = e; }
      if (k === 5) { bound = 1 - part(p, 0.45, 1); ang = 1; short = 0.35; slide = 1; atp = part(p, 0, 0.4); }
      if (k === 6) {
        const cyc = p >= 1 ? 2 : p * 2, i = Math.min(1, Math.floor(cyc)), q = cyc - i; /* reload, bind, pull, twice */
        ang = 1 - part(q, 0, 0.3) + part(q, 0.5, 0.9); bound = part(q, 0.3, 0.5); atp = 1 - part(q, 0, 0.3);
        slide = 1 + i + part(q, 0.5, 0.9); short = 0.35 + 0.325 * (i + part(q, 0.5, 0.9));
      }
      if (k === 7) { bound = 1 - part(p, 0.1, 0.35); ang = 1 - part(p, 0.35, 0.6); atp = part(p, 0, 0.2); short = 1 - part(p, 0.45, 1); slide = 3; }

      /* top: one sarcomere, filament lengths fixed in pixels */
      const um = Math.min((W - 40) / 2.7, 235), sar = lerp(2.6, 2.05, short) * um, x0 = cx - sar / 2, x1 = cx + sar / 2, act = 1.0 * um, my = 1.6 * um, yt = 58;
      P.text("One sarcomere", 12, 20, { bold: true });
      for (const x of [x0, x1]) P.line(x, yt - 18, x, yt + 58, c("ink"), 6);
      for (const y of [yt - 8, yt + 20, yt + 48]) { P.line(x0, y, x0 + act, y, c("c-actin"), 5); P.line(x1 - act, y, x1, y, c("c-actin"), 5); }
      for (const y of [yt + 6, yt + 34]) {
        P.line(cx - my / 2, y, cx + my / 2, y, c("c-myosin"), 8);
        for (let j = 1; j <= 5; j++) for (const s of [-1, 1]) { const x = cx + s * (my * 0.09 * j + 8); P.line(x, y, x - s * lerp(-5, 5, ang), y - 10, c("c-myosin"), 3); }
      }
      P.text("Z disc", clamp(x0, 24, W), yt + 76, { align: "center", size: 14 }); P.text("Z disc", clamp(x1, 0, W - 24), yt + 76, { align: "center", size: 14 });
      const bar = (y, len, s, col) => { P.line(cx - len / 2, y, cx + len / 2, y, col, 2); P.line(cx - len / 2, y - 4, cx - len / 2, y + 4, col, 2); P.line(cx + len / 2, y - 4, cx + len / 2, y + 4, col, 2); P.text(s, cx, y + 5, { align: "center", size: 14, bold: true }); };
      bar(yt + 98, sar, short > 0.02 ? "sarcomere: shorter" : "sarcomere length", c("ink"));
      bar(yt + 122, my, "myosin: same length", c("c-myosin"));
      bar(yt + 146, act, P.small ? "actin: same" : "actin: same length", c("c-actin"));

      /* bottom: close-up */
      const ya = 322, ym = 448, bs = 27, dx = -slide * bs * 0.9 + (k === 7 ? part(p, 0.45, 1) * 3 * bs * 0.9 : 0), off = 40;
      P.line(0, 224, W, 224, c("line"), 1); P.text("Close-up of one contact", 12, 248, { bold: true });
      for (let i = -3; i * bs < W + 4 * bs; i++) P.dot(i * bs + dx + off, ya, 14.5, c("c-actin"), c("bg"), 1.5);
      const site = []; for (let i = -3; i * bs < W + 6 * bs; i += 3) site.push(i * bs + dx + off);
      site.forEach((x) => P.dot(x, ya + 9, 5, c("bg"), c("ink"), 1.5));
      const yc = lerp(ya - 13, ya + 9, cover);
      P.line(-5, yc, W + 5, yc, c("c-tropo"), 12);
      site.filter((_, i) => i % 2 === 0).forEach((x, i) => {
        P.ell(x + 40, yc - 3, 13, 9, c("ink-2"), c("bg"));
        for (const j of [-1, 1]) {
          const bx = x + 40 + j * 7, by = yc - 15, sx = bx + j * 22 + i * 4, sy = 268 + (j > 0 ? 8 : 0), q = k === 1 ? 0 : k === 2 ? part(p, 0, 0.5) : k === 7 ? 0 : 1;
          P.alpha(k === 1 ? ca : ca, () => { P.dot(lerp(sx, bx, q), lerp(sy, by, q), 6.5, c("c-ca"), c("bg")); });
        }
      });
      P.line(-5, ym, W + 5, ym, c("c-myosin"), 24);
      [0.28, 0.68].forEach((f) => {
        /* the head sits under a site when it binds; it tilts left as it pulls */
        const base = f * W + 16, near = site.reduce((a, x) => (Math.abs(x - (base + lerp(14, -10, ang))) < Math.abs(a - (base + lerp(14, -10, ang))) ? x : a), site[0]);
        const hx = lerp(base + lerp(14, -10, ang), near, bound), hy = lerp(ya + 52, ya + 27, bound);
        P.line(base + 12, ym - 8, hx + 4, hy + 10, c("c-myosin"), 8); P.ell(hx, hy, 12, 16, c("c-myosin"), c("bg"), 1.5, lerp(0.35, -0.45, ang));
        P.alpha(atp, () => { P.rect(hx + 13, hy + 1, 38, 20, c("ink"), c("bg"), 10); P.text("ATP", hx + 32, hy + 11.5, { align: "center", base: "middle", bold: true, size: 13, color: c("bg"), halo: false }); });
      });
      const T = (s, x, y, col, o) => P.text(s, x, y, { bold: true, size: 14, color: c(col), ...o });
      T("actin", 10, ya + 40, "c-actin"); T("myosin", 10, ym - 22, "c-myosin");
      T(cover > 0.5 ? "gray strand = tropomyosin, covers the sites" : "gray strand = tropomyosin, moved away", 10, 502, "c-tropo");
      if (ca > 0.3) T("Ca²⁺", W - 10, 268, "c-ca", { align: "right" });
      if (k === 4 || k === 6) { P.arrow(cx + 24, 272, cx - 44, 272, c("ink"), 3, 11); T("actin slides", cx + 32, 277, "ink"); }
      T("ovals = troponin", 10, 482, "ink-2");
    },
  });

  /* ---------- 5. force ---------- */
  const FN = 8, FSF = 2000;
  const FU = Array.from({ length: FN }, (_, i) => ({ thr: (0.78 * i) / (FN - 1), gain: 0.35 + 1.4 * (i / (FN - 1)), shape: D.muap(D.makeUnit(200 + i, 6, 8, 1.3), FSF, 30).map((v) => v * (i % 2 ? -1 : 1)) }));
  const force = Bio.figure("a-force", {
    height: 460,
    draw(P, s) {
      const { c, W } = P, f = s.f / 100, L = P.small ? 106 : 128, R = W - (P.small ? 52 : 70), n = FSF, emg = new Array(n).fill(0);
      let active = 0;
      P.text("Motor unit", 12, 20, { bold: true, size: 14 }); P.text("each line = 1 firing", L, 20, { bold: true, size: 14 }); P.text(P.small ? "per s" : "firings/s", W - 10, 20, { bold: true, size: 14, align: "right" });
      FU.forEach((u, i) => {
        const y = 42 + i * 28, on = f > u.thr, col = c(muCol(i, FN));
        P.dot(20, y, 4 + i * 0.85, on ? col : null, on ? null : c("control"));
        P.text(i < 3 ? "small, slow" : i < 6 ? "medium" : "large, fast", 36, y + 5, { size: P.small ? 12 : 14, color: on ? c("ink") : c("ink-2") });
        P.line(L, y + 9, R, y + 9, c("line"), 1);
        if (!on) { P.text("off", W - 10, y + 5, { align: "right", size: 14, color: c("ink-2") }); return; }
        active++;
        const rate = 8 + 24 * (f - u.thr), times = D.firing(rate, 1, 300 + i);
        times.forEach((t) => P.line(L + t * (R - L), y - 8, L + t * (R - L), y + 9, col, 2.4));
        D.addTrain(emg, u.shape, times, FSF, u.gain);
        P.text(String(Math.round(rate)), W - 10, y + 5, { align: "right", size: 14, bold: true });
      });
      const rms = D.rms(emg);
      P.text(P.small ? "Simulated EMG: sum of all active units" : "Simulated EMG: the sum of all active units (1 second)", 12, 292, { bold: true });
      const b = { x: 12, y: 302, w: W - 24, h: 110 };
      P.line(b.x, b.y + b.h / 2, b.x + b.w, b.y + b.h / 2, c("line"), 1);
      P.plot(b, emg, [-7, 7], c("c-signal"), { w: 1.6 });
      P.text(`Active units: ${active} of ${FN}`, 12, 442, { bold: true }); P.text(`EMG size (RMS): ${rms.toFixed(2)}`, W - 12, 442, { bold: true, align: "right" });
      Bio.caption(this.f, `<strong>Force demand: ${s.f}%</strong>${s.f === 0 ? "No motor unit is active. The EMG is flat." : active <= 3 ? "Only small, slow-twitch units are working. The EMG is small." : active <= 6 ? "Medium units have joined. The small units have not stopped; they now fire faster." : "Large, fast-twitch units have joined. All units fire faster, and the EMG is at its largest."}`);
    },
  });
  if (force) Bio.slider(force, { key: "f", label: "Force you want", min: 0, max: 100, step: 5, value: 20, fmt: (v) => v + "%" });
})();
