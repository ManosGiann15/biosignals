/* ECG figures for sections 1 to 4: the heart, its pump and its wiring.
   Bio.heart draws the heart that the other files reuse. */
(function () {
  "use strict";
  const { lerp, clamp, part } = Bio, D = DSP;

  /* ---------- the heart, in a box of about 110 x 112 units ---------- */
  const S = {
    muscle: "M11 55C9 80 38 105 64 109C85 105 97 78 91 53Z",
    raW: "M9 55C3 34 13 22 26 22C38 22 43 34 42 55Z", laW: "M61 53C58 34 66 22 78 22C91 22 95 36 91 53Z",
    ra: "M14 52C9 37 17 27 27 27C35 27 38 37 37 52Z", la: "M65 50C63 36 69 27 78 27C87 27 90 36 86 50Z",
    rv: "M18 60L48 60C48 74 50 86 54 95C38 90 19 77 18 60Z", lv: "M55 58L80 58C82 72 77 88 66 96C61 87 57 72 55 58Z",
  };
  const cache = {}, path = (k) => (cache[k] ||= new Path2D(S[k]));
  const MID = { ra: [26, 40], la: [77, 39], rv: [36, 72], lv: [68, 73] };
  /* o.cav colors of the four cavities; o.av, o.sl: valves open 0..1;
     o.squeeze {a, v}: contraction 0..1; o.wall(name) -> color of a muscle region;
     o.sept, o.vent, o.atria: how far the depolarization has come (0..1);
     o.reV, o.reA: the same for repolarization */
  Bio.heart = function (P, x, y, s, o = {}) {
    const { ctx, c } = P, cav = o.cav || {}, sq = o.squeeze || {}, wall = o.pale ? c("line") : c("c-muscle");
    const at = (u, v) => [x + u * s, y + v * s];
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.lineJoin = "round";
    const fill = (k, col) => { ctx.fillStyle = col; ctx.fill(path(k)); };
    const tube = (a, b, col) => { ctx.fillStyle = col; ctx.beginPath(); ctx.rect(...a, ...b); ctx.fill(); ctx.strokeStyle = c("ink-2"); ctx.lineWidth = 0.7; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(a[0] + (b[0] > b[1] ? b[0] : 0), a[1] + (b[0] > b[1] ? 0 : b[1])); ctx.moveTo(a[0] + (b[0] > b[1] ? 0 : b[0]), a[1] + (b[0] > b[1] ? b[1] : 0)); ctx.lineTo(a[0] + b[0], a[1] + b[1]); ctx.stroke(); };
    const poor = cav.poor || c("panel-2"), rich = cav.rich || c("panel-2");
    if (!o.noVessels) {
      tube([20, 2], [8, 27], poor); tube([1.5, 48], [6.5, 50], poor); ctx.fillStyle = poor; ctx.fillRect(1.9, 44, 14, 7.5);
      tube([88, 32], [o.pv || 18, 6], rich);
    }
    /* electrical regions: resting muscle, then depolarized, then repolarizing */
    const region = (k, clip, col) => { ctx.save(); ctx.beginPath(); clip(); ctx.clip(); fill(k, col); ctx.restore(); };
    fill("raW", wall); fill("laW", wall); fill("muscle", wall);
    if (o.atria > 0) for (const k of ["raW", "laW"]) region(k, () => ctx.arc(20, 27, 4 + 82 * o.atria, 0, 7), c("c-depol"));
    if (o.reA > 0) for (const k of ["raW", "laW"]) region(k, () => ctx.arc(20, 27, 4 + 82 * o.reA, 0, 7), o.reA < 1 || o.keepRe ? c("c-repol") : wall);
    if (o.sept > 0) region("muscle", () => ctx.rect(46, 52, 19, 50 * o.sept), c("c-depol"));
    if (o.vent > 0) region("muscle", () => ctx.rect(0, 110 - 60 * o.vent, 110, 70), c("c-depol"));
    if (o.reV > 0) region("muscle", () => ctx.rect(0, 110 - 60 * o.reV, 110, 70), c("c-repol"));
    /* o.sweep: [parts, path of the region, color, alpha] */
    for (const [parts, clip, col, a] of o.sweep || []) if (a > 0) P.alpha(a, () => parts.forEach((k) => region(k, () => clip(ctx), col)));
    /* cavities, smaller while their walls contract */
    for (const k of ["ra", "la", "rv", "lv"]) {
      const q = 1 - 0.24 * (sq[k[1] === "a" ? "a" : "v"] || 0), [mx, my] = [MID[k][0], k[1] === "a" ? 51 : 60];
      ctx.save(); ctx.translate(mx, my); ctx.scale(q, q); ctx.translate(-mx, -my); fill(k, cav[k] || c("bg")); ctx.restore();
    }
    /* openings between the parts */
    const hole = (a, b, w, h, col) => { ctx.fillStyle = col; ctx.fillRect(a, b, w, h); };
    hole(20, 51, 16, 10, cav.ra || c("bg")); hole(66, 49, 14, 10, cav.la || c("bg"));
    if (!o.noVessels) {
      tube([43, 2], [7, 56], poor); tube([54, -4], [7, 60], rich);
      hole(43.4, 56, 6.2, 5, cav.rv || c("bg")); hole(54.4, 54, 6.2, 5, cav.lv || c("bg"));
    }
    /* valves: two leaflets, flat when closed */
    const valve = (a, b, w, open, dir) => {
      ctx.strokeStyle = c("ink"); ctx.lineWidth = 1.6; ctx.lineCap = "round"; const g = open * 1.25;
      for (const k of [0, 1]) { const x0 = k ? a + w : a, sgn = k ? -1 : 1; ctx.beginPath(); ctx.moveTo(x0, b); ctx.lineTo(x0 + sgn * (w / 2) * Math.cos(g), b + dir * (w / 2) * Math.sin(g) + (open ? 0 : dir * -0.6)); ctx.stroke(); }
    };
    if (!o.noValves) { const av = o.av ?? 1, sl = o.sl ?? 0; valve(20, 56, 16, av, 1); valve(66, 54, 14, av, 1); if (!o.noVessels) { valve(43.4, 55, 6.2, sl, -1); valve(54.4, 53, 6.2, sl, -1); } }
    ctx.restore();
    return at;
  };
  /* the wiring; k = how many parts are shown as active */
  const WIRE = {
    his: [[40, 50], [47, 56], [51.5, 62], [52, 68]],
    right: [[52, 68], [54, 84], [55, 96]], left: [[52, 68], [58, 86], [62, 100]],
    purR: [[55, 96], [44, 98], [28, 88], [14.5, 68]], purL: [[62, 100], [72, 99], [82, 84], [86, 64]],
  };
  Bio.wiring = function (P, at, s, o = {}) {
    const { c } = P, col = (on) => (on ? c("c-nerve") : c("ink-2")), poly = (k) => WIRE[k].map(([a, b]) => at(a, b));
    for (const k of ["his", "right", "left", "purR", "purL"]) { const pts = poly(k), on = (o.on || []).includes(k); P.path(pts, c("bg"), 6); P.path(pts, col(on), on ? 4 : 2.5); }
    const node = (u, v, on, r) => { const [a, b] = at(u, v); P.dot(a, b, r, col(on), c("bg"), 2); };
    node(19, 27, (o.on || []).includes("sa"), Math.max(6, 3 * s)); node(39, 50, (o.on || []).includes("av"), Math.max(5, 2.6 * s));
  };
  /* point at fraction q of a polyline */
  const along = (pts, q) => {
    const L = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1])), T = L.reduce((a, b) => a + b, 0);
    let d = clamp(q) * T, i = 0; while (i < L.length - 1 && d > L[i]) d -= L[i++];
    const f = L[i] ? d / L[i] : 0; return [lerp(pts[i][0], pts[i + 1][0], f), lerp(pts[i][1], pts[i + 1][1], f)];
  };
  Bio.along = along; Bio.WIRE = WIRE;

  /* ---------- 1. from pacemaker to paper ---------- */
  const CH = ["Pacemaker", "Atria", "AV node", "Ventricles", "Body surface", "Electrodes", "ECG"];
  function icon(P, i, x, y) {
    const { c } = P;
    if (i < 4) {
      const s = 0.4, a = Bio.heart(P, x - 21, y - 22, s, { noVessels: true, noValves: true, atria: i === 1 ? 1 : 0, vent: i === 3 ? 1 : 0 });
      if (i === 0) P.dot(...a(19, 27), 5, c("c-nerve"), c("bg"), 1.5);
      if (i === 2) P.dot(...a(43, 52), 5, c("c-nerve"), c("bg"), 1.5);
    } else if (i === 4) {
      P.path([[x - 24, y + 20], [x - 22, y - 2], [x - 8, y - 9], [x + 8, y - 9], [x + 22, y - 2], [x + 24, y + 20]], c("ink"), 2, false, c("panel-2")); P.dot(x, y - 16, 7, c("panel-2"), c("ink"), 2);
      for (const r of [5, 10, 15]) P.dot(x + 3, y + 7, r, null, c("c-signal"), 1.4);
    } else if (i === 5) {
      P.line(x - 27, y + 8, x + 27, y + 8, c("ink-2"), 3);
      for (const k of [-13, 13]) { P.rect(x + k - 8, y - 1, 16, 8, c("c-signal"), null, 2); P.path([[x + k, y - 1], [x + k, y - 13], [x, y - 20]], c("c-signal"), 2); }
    } else {
      const pts = []; for (let k = 0; k <= 56; k++) pts.push([x - 28 + k, y + 8 - 26 * D.ecgBeat(-0.26 + (k / 56) * 0.62)]);
      P.path(pts, c("c-signal"), 2.6);
    }
  }
  Bio.stepper("e-chain", {
    height: (W) => (W < 600 ? 7 * 62 + 16 : 190),
    steps: [
      { t: "pacemaker", c: "A small group of cells in the right atrium, the sinus node, starts an electrical pulse by itself. Nobody has to order it." },
      { t: "atria", c: "The pulse spreads over the two atria, the small upper chambers. They contract." },
      { t: "AV node", c: "The pulse waits a moment at the AV node, so that the atria can finish." },
      { t: "ventricles", c: "The pulse then runs quickly into the two ventricles, the big lower chambers. They contract and pump the blood out." },
      { t: "body surface", c: "The body conducts electricity. A small part of the current spreads all the way to the skin." },
      { t: "electrodes", c: "Electrodes on the skin pick up the small voltages, about 1 mV." },
      { t: "ECG", c: "The voltage is drawn against time. That curve is the electrocardiogram." },
    ].map((s) => ({ ...s, ms: 1100 })),
    draw(P, k, p) {
      const { c, W, H } = P, vert = W < 600, pos = (i) => (vert ? [44, 38 + i * 62] : [W / 14 + (i * W) / 7, 62]);
      for (let i = 0; i < 6; i++) { const [a, b] = pos(i), [d, e] = pos(i + 1), on = i < k; if (vert) P.line(a, b + 27, d, e - 27, on ? c("ink") : c("line"), on ? 3 : 2); else P.line(a + 34, b, d - 34, e, on ? c("ink") : c("line"), on ? 3 : 2); }
      CH.forEach((n, i) => {
        const [x, y] = pos(i), now = i === k;
        if (now) P.rect(x - 34, y - 28, 68, 56, c("panel-2"), c("ink"), 10, 2);
        P.alpha(i <= k ? 1 : 0.35, () => icon(P, i, x, y));
        if (vert) P.text(n, 96, y, { bold: now, size: 16, base: "middle", color: i <= k ? c("ink") : c("ink-2") });
        else P.text(n, x, y + 52, { bold: now, align: "center", max: W / 7 - 4, size: 14, color: i <= k ? c("ink") : c("ink-2") });
      });
      if (k > 0 && p < 1) { const a = pos(k - 1), b = pos(k), q = part(p, 0, 1); P.dot(lerp(a[0], b[0], q), lerp(a[1], b[1], q), 8, c("c-signal"), c("bg"), 2); }
      if (!vert) P.text(k < 4 ? "Sections 2 to 5: inside the heart" : k === 4 ? "Section 6: from the cells to the skin" : "Sections 7 to 10: reading, recording and using it", W / 2, H - 14, { align: "center", color: c("ink-2") });
    },
  });

  /* ---------- 2. the way of the blood ---------- */
  const FLOW = [
    [[4.7, 124], [4.7, 60], [8, 48], [18, 45]], [[18, 45], [28, 56], [28, 70]], [[28, 70], [43, 66], [46.5, 56], [46.5, -22]], [[46.5, -30], [105, -30]],
    [[105, -22], [105, 35], [85, 36]], [[85, 36], [73, 54], [70, 68]], [[70, 68], [60, 62], [57.5, 52], [57.5, -10], [122, -10], [122, 124]], [[122, 132], [4.7, 132]],
  ];
  const POOR = [1, 1, 1, 0.5, 0, 0, 0, 0.5];
  Bio.stepper("e-flow", {
    height: (W) => Math.min(2.55, (W - 24) / 134) * 194 + 14,
    steps: [
      { t: "into the right atrium", c: "Blood without much oxygen comes back from the body through the two venae cavae and enters the right atrium." },
      { t: "tricuspid valve", c: "It passes the tricuspid valve into the right ventricle." },
      { t: "pulmonary valve", c: "The right ventricle pumps it through the pulmonary valve into the pulmonary artery." },
      { t: "lungs", c: "In the lungs the blood takes up oxygen. This short loop is the pulmonary circulation." },
      { t: "into the left atrium", c: "Blood rich in oxygen returns through the pulmonary veins to the left atrium." },
      { t: "mitral valve", c: "It passes the mitral valve into the left ventricle." },
      { t: "aortic valve", c: "The left ventricle pumps it through the aortic valve into the aorta, the largest artery." },
      { t: "body", c: "The organs use the oxygen. This long loop is the systemic circulation. Then the round starts again." },
    ].map((s) => ({ ...s, ms: 1700 })),
    draw(P, k, p) {
      const { c, W } = P, s = Math.min(2.55, (W - 24) / 134), x = (W - 126 * s) / 2, y = 47 * s + 7;
      const A = c("c-noo2"), B = c("c-o2"), at = (u, v) => [x + u * s, y + v * s], poly = (i) => FLOW[i].map(([u, v]) => at(u, v));
      const pipe = (pts, w, col) => { pts = pts.map(([u, v]) => at(u, v)); P.path(pts, c("ink-2"), (w + 0.7) * s); P.path(pts, col, (w - 0.7) * s); };
      pipe(FLOW[6].slice(2), 7, B); pipe([[105, -22], [105, 35], [98, 35]], 6, B);
      P.rect(...at(30, -46), 88 * s, 23 * s, c("panel-2"), k === 3 ? c("ink") : c("line"), 8, k === 3 ? 3 : 1.5); P.rect(...at(-4, 124), 134 * s, 23 * s, c("panel-2"), k === 7 ? c("ink") : c("line"), 8, k === 7 ? 3 : 1.5);
      pipe([[4.75, 125], [4.75, 60]], 6.5, A); pipe([[46.5, -24], [46.5, 10]], 7, A);
      Bio.heart(P, x, y, s, { cav: { ra: A, rv: A, la: B, lv: B, poor: A, rich: B }, pv: 13.4, av: k === 1 || k === 5 ? 1 : 0, sl: k === 2 || k === 6 ? 1 : 0, squeeze: { v: k === 2 || k === 6 ? part(p, 0, 0.7) : 0 } });
      P.text("Lungs", ...at(74, -39), { align: "center", base: "middle", bold: k === 3, halo: false }); P.text("Body", ...at(63, 140), { align: "center", base: "middle", bold: k === 7, halo: false });
      const lab = (t, u, v, on) => P.text(t, ...at(u, v), { align: "center", base: "middle", bold: true, halo: false, color: c("bg"), size: on ? 18 : 15 });
      lab("RA", 28, 37, k === 0); lab("RV", 38, 78, k === 1); lab("LA", 74, 37, k === 4); lab("LV", 68, 80, k === 5);
      /* blood */
      const n = 6, Q = poly(k), rich = 1 - POOR[k];
      for (let i = 0; i < n; i++) { const q = p < 1 ? p * 1.6 - i * 0.12 : (i + 0.7) / n; if (q > 0 && q < 1) { const [a, b] = along(Q, q); P.dot(a, b, 6, rich === 0.5 ? ((k === 3) === q > 0.5 ? B : A) : rich ? B : A, c("bg"), 2.5); } }
      const [a, b] = along(Q, 0.93), [d, e] = Q[Q.length - 1], z = Math.atan2(e - b, d - a);
      P.path([[d, e], [d - 13 * Math.cos(z - 0.5), e - 13 * Math.sin(z - 0.5)], [d - 13 * Math.cos(z + 0.5), e - 13 * Math.sin(z + 0.5)]], c("bg"), 2, true, c("ink"));
      const NAME = ["venae cavae", "tricuspid valve", "pulmonary valve\nand artery", "pulmonary\ncirculation", "pulmonary\nveins", "mitral valve", "aortic valve\nand aorta", "systemic\ncirculation"];
      if (W >= 640) { const left = k < 3 || k === 7; P.text(NAME[k], left ? x - 14 : x + 134 * s, y + (k === 3 ? -28 : k === 7 ? 100 : 40) * s, { align: left ? "right" : "left", bold: true, size: 16 }); }
      else P.text(NAME[k].replace("\n", " "), W / 2, y + 119 * s, { align: "center", bold: true });
    },
  });

  /* ---------- 2. the cardiac cycle ---------- */
  const lvP = D.curve([[0, 1], [0.08, 2], [0.14, 7], [0.2, 4], [0.21, 6], [0.26, 80], [0.31, 110], [0.37, 120], [0.44, 112], [0.51, 92], [0.54, 45], [0.57, 6], [0.6, 1], [0.8, 1]]);
  const aoP = D.curve([[0, 83], [0.21, 80], [0.26, 80], [0.31, 107], [0.375, 119], [0.45, 114], [0.51, 95], [0.525, 100], [0.6, 96], [0.8, 83]]);
  const laP = D.curve([[0, 3], [0.08, 3], [0.14, 9], [0.2, 5], [0.24, 9], [0.29, 1], [0.51, 6], [0.57, 7], [0.6, 2.5], [0.8, 3]]);
  const vol = D.curve([[0, 107], [0.08, 108], [0.17, 119], [0.21, 120], [0.26, 120], [0.34, 80], [0.43, 57], [0.51, 50], [0.57, 50], [0.62, 80], [0.68, 98], [0.8, 107]]);
  const sound = (t) => { const b = (m, a) => (t > m ? a * Math.exp(-(t - m) / 0.018) * Math.sin((t - m) * 520) : 0); return b(0.21, 1) + b(0.51, 0.8); };
  const WIN = [[0, 0.21], [0.21, 0.26], [0.26, 0.51], [0.51, 0.57], [0.57, 0.8]];
  Bio.stepper("e-cycle", {
    height: (W) => (W < 620 ? 720 : 480),
    steps: [
      { t: "atrial systole", ms: 2200, c: "The atria contract (after the P wave) and push the last part of the blood into the ventricles. The AV valves are open." },
      { t: "isovolumic contraction", ms: 1700, c: "The ventricles start to contract (at the QRS). The AV valves close: first heart sound. All four valves are shut, so the pressure jumps but the volume stays the same." },
      { t: "ejection", ms: 2600, c: "The ventricle's pressure rises above the pressure in the aorta. The aortic valve opens and about 70 ml is pumped out." },
      { t: "isovolumic relaxation", ms: 1700, c: "The ventricles relax. The aortic valve closes: second heart sound. All valves are shut again; the pressure falls, the volume stays the same." },
      { t: "filling", ms: 2400, c: "The pressure drops below the atrial pressure, so the AV valves open and blood flows in, first fast and then slowly. Most of the filling happens here, without any contraction." },
    ],
    draw(P, k, p) {
      const { c, W, H } = P, small = W < 620, t = lerp(WIN[k][0], WIN[k][1], p), A = c("c-noo2"), B = c("c-o2");
      const s = small ? 1.75 : 2.05, hx = small ? (W - 108 * s) / 2 : 14, hy = small ? 14 : 96;
      const fill = (vol(t) - 50) / 70;
      const at = Bio.heart(P, hx, hy, s, { cav: { ra: A, rv: A, la: B, lv: B, poor: A, rich: B }, av: k === 0 || k === 4 ? 1 : 0, sl: k === 2 ? 1 : 0, squeeze: { a: k === 0 ? Math.sin(Math.PI * clamp((p - 0.35) / 0.6)) : 0, v: 1 - fill } });
      const ar = (u, v, d, e) => P.arrow(...at(u, v), ...at(d, e), c("bg"), 5, 13);
      if (k === 0 || k === 4) { ar(28, 44, 30, 70); ar(73, 43, 70, 72); } if (k === 2) { ar(46.5, 62, 46.5, 30); ar(57.5, 60, 57.5, 26); }
      const vt = `AV valves ${k === 0 || k === 4 ? "OPEN" : "closed"}`, st = `aortic and pulmonary valve ${k === 2 ? "OPEN" : "closed"}`;
      const cx = small ? W / 2 : hx + 54 * s; P.text(vt, cx, hy + 118 * s, { align: "center", bold: true }); P.text(st, cx, hy + 118 * s + 20, { align: "center", bold: true, size: 14 });
      /* traces */
      const x0 = small ? 44 : 296, w = W - x0 - 14, top = small ? 292 : 30, X = (q) => x0 + (q / 0.8) * w;
      const rows = [[top, small ? 140 : 180], [top + (small ? 178 : 220), 66], [top + (small ? 268 : 312), 56], [top + (small ? 346 : 392), 28]];
      P.rect(X(WIN[k][0]), top, X(WIN[k][1]) - X(WIN[k][0]), rows[3][0] + rows[3][1] - top, c("panel-2"));
      WIN.forEach(([a]) => a && P.line(X(a), top, X(a), rows[3][0] + rows[3][1], c("line"), 1));
      const draw = (f, r, lo, hi, col, lw, dash) => { const Y = (v) => r[0] + r[1] - ((v - lo) / (hi - lo)) * r[1]; const seg = (z) => { const o = []; for (let i = 0; i <= 320; i++) { const q = (i / 320) * z; o.push([X(q), Y(f(q))]); } return o; };
        P.path(seg(0.8), c("line"), 1.4); P.ctx.save(); if (dash) P.ctx.setLineDash(dash); P.path(seg(t), col, lw); P.ctx.restore(); return Y; };
      const Yp = draw(lvP, rows[0], 0, 125, B, 3); draw(aoP, rows[0], 0, 125, c("ink"), 2, [6, 4]); draw(laP, rows[0], 0, 125, c("ink-2"), 2, [2, 3]);
      const Yv = draw(vol, rows[1], 45, 125, c("c-muscle"), 3), Ye = draw((q) => D.ecgBeat(q - 0.2), rows[2], -0.25, 0.95, c("c-signal"), 2.4); draw(sound, rows[3], -1, 1, c("c-noise"), 1.6);
      const sm = { size: 14, color: c("ink-2") };
      for (const v of [0, 80, 120]) P.text(v, x0 - 6, Yp(v), { ...sm, align: "right", base: "middle" }); for (const v of [50, 120]) P.text(v, x0 - 6, Yv(v), { ...sm, align: "right", base: "middle" });
      P.text("Pressure (mmHg)", x0, top - 9, { size: 14, bold: true });
      P.text("Left ventricle volume (ml)", x0, rows[1][0] - 9, { size: 14, bold: true }); P.text("ECG", x0 + 4, rows[2][0] + 12, { size: 14, bold: true }); P.text("Heart sounds", x0 + 4, rows[3][0] - 3, { size: 14, bold: true });
      P.text("P", X(0.055), Ye(0.2) - 3, { ...sm, align: "center" }); P.text("QRS", X(0.2) + 9, Ye(0.72), sm); P.text("T", X(0.425), Ye(0.3) - 3, { ...sm, align: "center" });
      P.text("aorta", X(0.8) - 2, Yp(88) - 7, { ...sm, align: "right" }); P.text(small ? "ventricle" : "left ventricle", X(0.8) - 2, Yp(small ? 32 : 24), { size: 14, bold: true, color: B, align: "right" }); P.text(small ? "atrium" : "left atrium", X(0.8) - 2, Yp(small ? 12 : 9), { ...sm, align: "right" });
      P.line(X(t), top, X(t), rows[3][0] + rows[3][1], c("ink"), 1.5);
      for (const [f, Y, col] of [[lvP, Yp, B], [vol, Yv, c("c-muscle")]]) P.dot(X(t), Y(f(t)), 5.5, col, c("bg"), 2);
      P.text(small ? "one beat, 0.8 s" : "one beat, 0.8 s (75 beats per minute)", W - 14, H - 8, { ...sm, align: "right" });
    },
  });

  /* ---------- 3. volumes, ejection fraction, cardiac output ---------- */
  const ZONES = [[0, 40, "possible heart failure", "bad"], [40, 55, "low", "c-depol"], [55, 70, "normal", "good"], [70, 90, "high", "c-repol"]];
  const ef = Bio.figure("e-ef", {
    height: (W) => (W < 520 ? 335 : 312),
    draw(P, s) {
      const { c, W } = P, edv = s.edv, esv = Math.min(s.esv, edv - 5), sv = edv - esv, e = (100 * sv) / edv, co = (sv * s.hr) / 1000;
      const w = W - 28, k = w / 210, z = ZONES.find((q) => e >= q[0] && e < q[1]) || ZONES[3];
      P.text(`Full, end of diastole: ${edv} ml`, 14, 24, { bold: true }); P.rect(14, 34, edv * k, 34, c("c-o2"), null, 6);
      P.text("Empty, end of systole", 14, 96, { bold: true }); P.rect(14, 106, esv * k, 34, c("c-o2"), null, 6); P.ctx.save(); P.ctx.setLineDash([5, 4]); P.rect(14 + esv * k, 106, sv * k, 34, null, c("c-o2"), 6, 2); P.ctx.restore();
      const lt = `${esv} ml left`, lx = Math.max(14, 14 + esv * k / 2 - P.width(lt, 14) / 2); P.text(lt, lx, 160, { size: 14 }); const pt = `${sv} ml pumped out`, pw = P.width(pt, 15, true), fits = sv * k > pw + 12; P.text(pt, fits ? 14 + (esv + sv / 2) * k : lx + P.width(lt, 14) + 14, fits ? 128 : 160, { align: fits ? "center" : "left", bold: true, size: 15 });
      const y = 206; P.text(`Ejection fraction = ${sv} / ${edv} = ${Math.round(e)}%`, 14, y - 12, { bold: true, size: 17 });
      ZONES.forEach(([a, b, n, col]) => { const x = 14 + (a / 90) * w, q = ((b - a) / 90) * w; P.rect(x + 1, y, q - 2, 18, c(col), null, 3); P.text(n, x + q / 2, y + 36, { align: "center", size: 14, max: q - 4, bold: z[2] === n, color: z[2] === n ? c("ink") : c("ink-2") }); });
      const ex = 14 + (Math.min(e, 90) / 90) * w; P.path([[ex, y + 1], [ex - 8, y - 9], [ex + 8, y - 9]], c("bg"), 2, true, c("ink"));
      const yy = 290; P.text(`Cardiac output = ${sv} ml × ${s.hr} per min = ${co.toFixed(1)} liters per minute`, 14, yy, { bold: true, size: 17, max: w });
      Bio.caption(this.f, `<strong>${Math.round(e)}%: ${z[2]}${z[2] === "low" || z[2] === "high" ? " function" : ""}</strong>${s.esv > edv - 5 ? "A ventricle cannot keep more blood than it had, so the rest is limited here. " : ""}At rest a heart pumps 4 to 6 liters per minute. ${co < 4 ? "This one pumps less." : co <= 6 ? "This one is in that range." : "This one pumps more, as in exercise."}`);
    },
  });
  if (ef) {
    Bio.slider(ef, { key: "edv", label: "Volume when full (end-diastolic)", min: 70, max: 200, step: 5, value: 120, fmt: (v) => v + " ml" });
    Bio.slider(ef, { key: "esv", label: "Volume left (end-systolic)", min: 20, max: 150, step: 5, value: 50, fmt: (v) => v + " ml" });
    Bio.slider(ef, { key: "hr", label: "Heart rate", min: 40, max: 180, step: 5, value: 70, fmt: (v) => v + " beats per minute" });
  }

  /* ---------- 3. Frank-Starling ---------- */
  const STAR = {
    normal: ["Normal", D.curve([[2, 16], [5, 38], [8.5, 65], [13.5, 86], [18, 92]])],
    ino: ["Stronger (inotropy)", D.curve([[2, 20], [5, 48], [8.5, 80], [13.5, 107], [18, 116]])],
    fail: ["Heart failure", D.curve([[2, 13], [5, 28], [8.5, 41], [13, 48], [18, 45]])],
  };
  const star = Bio.figure("e-star", {
    height: 320,
    draw(P, s) {
      const { c, W, H } = P, b = { x: 44, y: 34, w: W - 60, h: H - 84 }, X = (v) => b.x + (v / 20) * b.w, Y = (v) => b.y + b.h - (v / 125) * b.h;
      P.axis(b, { frame: 1, xt: [[0, "0"], [0.5, "10"], [1, "20"]], yt: [[Y(50), "50"], [Y(100), "100"]], yl: "Stroke volume (ml)", xl: "filling pressure of the left ventricle (mmHg)" });
      for (const k in STAR) { const f = STAR[k][1], on = k === s.kind, pts = []; for (let q = 2; q <= 18; q += 0.2) pts.push([X(q), Y(f(q))]); P.path(pts, on ? c("c-muscle") : c("line"), on ? 4 : 2.5); P.text(STAR[k][0], X(18), Y(f(18)) + (k === "fail" ? 20 : -9), { align: "right", size: 14, bold: on, color: on ? c("ink") : c("ink-2") }); }
      const f = STAR[s.kind][1], v = f(s.p); P.line(X(s.p), Y(v), X(s.p), b.y + b.h, c("ink-2"), 1.4, [4, 4]); P.line(b.x, Y(v), X(s.p), Y(v), c("ink-2"), 1.4, [4, 4]); P.dot(X(s.p), Y(v), 8, c("c-muscle"), c("bg"), 2.5);
      const more = f(Math.min(18, s.p + 1)) - v;
      Bio.caption(this.f, `<strong>Filling pressure ${s.p} mmHg: stroke volume about ${Math.round(v)} ml</strong>${s.kind === "fail" ? "A failing heart gains little from more filling, and too much filling even makes it worse." : more > 3.5 ? "More filling stretches the muscle more, so the next beat is stronger." : "The curve gets flat: stretching the muscle further hardly helps."}`);
    },
  });
  if (star) { Bio.choice(star, { key: "kind", label: "Condition of the heart", value: "normal", options: Object.entries(STAR).map(([k, v]) => [k, v[0]]) }); Bio.slider(star, { key: "p", label: "Venous return fills the ventricle to", min: 2, max: 18, step: 1, value: 8, fmt: (v) => v + " mmHg" }); }

  /* ---------- 3. what limits the output ---------- */
  const COP = D.curve([[0, 5.15], [50, 5.08], [100, 5], [150, 4.9], [170, 4.7], [190, 4.25], [200, 3.9], [225, 2.3], [240, 1], [250, 0]]);
  const press = Bio.figure("e-press", {
    height: 270,
    draw(P, s) {
      const { c, W, H } = P, b = { x: 32, y: 34, w: W - 48, h: H - 84 }, X = (v) => b.x + (v / 260) * b.w, Y = (v) => b.y + b.h - (v / 5.6) * b.h, pts = [];
      P.rect(X(80), b.y, X(140) - X(80), b.h, c("panel-2")); P.text("normal", X(110), b.y + b.h - 10, { align: "center", size: 14, color: c("ink-2"), halo: false });
      P.axis(b, { frame: 1, xt: [[0, "0"], [100 / 260, "100"], [200 / 260, "200"]], yt: [[Y(1), "1"], [Y(3), "3"], [Y(5), "5"]], yl: "Cardiac output (liters per minute)", xl: "arterial pressure (mmHg)" });
      for (let q = 0; q <= 250; q += 2) pts.push([X(q), Y(COP(q))]); P.path(pts, c("c-o2"), 3.5); P.line(X(160), b.y, X(160), b.y + b.h, c("ink-2"), 1.4, [4, 4]); P.text("160", X(160) + 5, b.y + 12, { size: 14, color: c("ink-2") });
      P.dot(X(s.p), Y(COP(s.p)), 8, c("c-o2"), c("bg"), 2.5);
      Bio.caption(this.f, `<strong>${s.p} mmHg: about ${COP(s.p).toFixed(1)} liters per minute</strong>${s.p <= 160 ? "The pressure in the aorta hardly matters here. The output follows the venous return." : "Now the heart can no longer push against the pressure, and the output falls."}`);
    },
  });
  if (press) Bio.slider(press, { key: "p", label: "Arterial pressure", min: 0, max: 250, step: 10, value: 100, fmt: (v) => v + " mmHg" });

  const SVr = D.curve([[45, 250], [60, 226], [80, 185], [100, 155], [120, 137], [150, 118], [200, 92], [230, 70], [255, 48]]), COr = D.curve([[45, 60], [52, 72], [70, 87], [90, 94], [110, 98], [145, 100], [180, 99], [210, 94], [230, 88], [255, 76]]);
  const pace = Bio.figure("e-pace", {
    height: (W) => (W < 520 ? 430 : 250),
    draw(P, s) {
      const { c, W } = P, small = W < 520, one = (b, f, lo, hi, n, ticks, col) => {
        const X = (v) => b.x + ((v - 40) / 220) * b.w, Y = (v) => b.y + b.h - ((v - lo) / (hi - lo)) * b.h, pts = [];
        P.axis(b, { frame: 1, xt: [[60 / 220, "100"], [160 / 220, "200"]], yt: ticks.map((t) => [Y(t), t]), yl: n, xl: "beats per minute" });
        for (let q = 45; q <= 255; q += 2) pts.push([X(q), Y(f(q))]); P.path(pts, col, 3.5); P.dot(X(s.r), Y(f(s.r)), 8, col, c("bg"), 2.5);
      };
      const w = small ? W - 58 : (W - 116) / 2, h = 140;
      one({ x: 44, y: 32, w, h }, SVr, 30, 265, "Stroke volume (%)", [50, 150, 250], c("c-muscle")); one(small ? { x: 44, y: 246, w, h } : { x: 102 + w, y: 32, w, h }, COr, 55, 106, "Cardiac output (%)", [60, 80, 100], c("c-o2"));
      Bio.caption(this.f, `<strong>${s.r} beats per minute: output about ${Math.round(COr(s.r))}% of its best</strong>${s.r < 90 ? "Each beat is big, but there are few beats." : s.r <= 200 ? "Smaller beats, but many of them. The output is near its maximum and almost flat." : "The pauses are now too short to fill the ventricles, so the output falls."}`);
    },
  });
  if (pace) Bio.slider(pace, { key: "r", label: "Pacing rate", min: 45, max: 255, step: 5, value: 70, fmt: (v) => v + " beats per minute" });

  Bio.PUMP = { STAR, COP, SVr, COr }; /* pump.js draws the same curves */

  /* ---------- 4. the wiring ---------- */
  Bio.stepper("e-cond", {
    height: (W) => (W < 560 ? 375 : 335),
    steps: [
      { t: "the SA node fires", ms: 1200, c: "The sinoatrial node, the natural pacemaker, starts a pulse. It lies in the upper back wall of the right atrium." },
      { t: "through the atria", ms: 1800, c: "The excitation spreads through the muscle of both atria. They contract." },
      { t: "the AV node fires", ms: 1800, c: "The pulse reaches the atrioventricular node and is slowed down for a very short time. The ventricles get time to fill." },
      { t: "down the AV bundle", ms: 1800, c: "The pulse runs down the bundle of His (the AV bundle) and its two bundle branches, inside the wall between the ventricles." },
      { t: "Purkinje fibers", ms: 2000, c: "The Purkinje fibers spread the pulse quickly through the muscle of both ventricles. They contract together." },
    ],
    draw(P, k, p) {
      const { c, W } = P, small = W < 560, s = small ? 2.35 : 2.9, x = (W - 100 * s) / 2, y = small ? 10 : -34;
      const at = Bio.heart(P, x, y, s, { noVessels: true, noValves: true, atria: k === 0 ? 0 : k === 1 ? part(p, 0, 1) : 1, sept: k === 3 ? part(p, 0.3, 1) : k > 3 ? 1 : 0, vent: k === 4 ? part(p, 0.1, 1) : 0 });
      Bio.wiring(P, at, s, { on: [["sa"], ["sa"], ["sa", "av"], ["sa", "av", "his", "right", "left"], ["sa", "av", "his", "right", "left", "purR", "purL"]][k] });
      if (k === 0) for (const r of [1, 2]) P.alpha(1 - p, () => P.dot(...at(19, 27), 8 + r * 18 * p, null, c("c-nerve"), 3));
      if (k === 2) { const [a, b] = at(39, 50); P.dot(a, b, 17, null, c("ink"), 1.5); P.ctx.beginPath(); P.ctx.arc(a, b, 17, -1.57, -1.57 + 6.283 * p); P.ctx.strokeStyle = c("c-nerve"); P.ctx.lineWidth = 5; P.ctx.stroke(); }
      if (k === 3 && p < 1) { const Q = Bio.WIRE.his.concat(Bio.WIRE.left).map(([u, v]) => at(u, v)); P.dot(...along(Q, part(p, 0, 1)), 8, c("bg"), c("c-nerve"), 4); }
      if (k === 4 && p < 1) for (const w of ["purR", "purL"]) P.dot(...along(Bio.WIRE[w].map(([u, v]) => at(u, v)), part(p, 0, 1)), 8, c("bg"), c("c-nerve"), 4);
      const L = [["SA node", 19, 27, 0], ["AV node", 39, 50, 2], ["Bundle of His", 51.5, 63, 3], ["Bundle branches", 57, 84, 3], ["Purkinje fibers", 85, 70, 4]];
      if (small) { const [, u, v] = L[[0, 0, 1, 2, 4][k]], n = ["SA node", "both atria", "AV node: a short delay", "bundle of His and its branches", "Purkinje fibers"][k]; P.tag(n, W / 2, 24, ...at(u, v), { bold: true, size: 16 }); }
      else L.forEach(([n, u, v, w], i) => { const left = i < 2, [a, b] = at(u, v), tx = left ? x - 24 : x + 102 * s, on = w === k; P.line(left ? tx + 6 : tx - 6, b - (left ? 0 : 0), a, b, on ? c("ink") : c("line"), on ? 2 : 1.2); P.text(n, tx, b, { align: left ? "right" : "left", base: "middle", bold: on, size: 16, color: on ? c("ink") : c("ink-2") }); });
      const by = y + 114 * s + (small ? 16 : 12); P.rect(14, by - 11, 14, 14, c("c-depol"), null, 3); P.text("depolarized (excited) muscle", 34, by + 1, { size: 14 });
      if (!small) { P.rect(270, by - 11, 14, 14, c("c-nerve"), null, 3); P.text("active part of the conduction system", 290, by + 1, { size: 14 }); }
    },
  });
})();
