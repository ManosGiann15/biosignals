/* "The heart as a pump, made simple": one picture for every graph.
   The left ventricle is a bag, one drop is 10 ml of blood. The curves come from heart.js. */
(function () {
  "use strict";
  const { lerp, clamp, part, along } = Bio, { STAR, COP, SVr, COr } = Bio.PUMP, SV = (k, p) => STAR[k][1](p);
  const R = 9.4;

  /* ---------- the bag ---------- */
  const sizes = (v) => { const n = Math.floor(v + 1e-6), f = v - n, o = new Array(n).fill(1); if (f > 0.12) o.push(f); return o; };
  const radius = (n, r) => r * Math.sqrt(Math.max(n, 2.6) / 0.72);
  /* o: rest, move (drops), dir "in" | "out", q progress, inOpen, outOpen, squeeze 0..1, ghost (drops), r, top
     glass: null or {x, y, cols} = left bottom corner; via: way from the bag to the glass */
  function bag(P, x, y, o) {
    const { c } = P, r = o.r || R, q = o.q ?? 1, rest = sizes(o.rest), mv = sizes(o.move || 0), gone = o.dir === "in" ? 1 - q : q;
    const n = o.rest + (o.move || 0) * (1 - gone), a = radius(n, r), b = a * 1.25, wl = clamp(27 - n * 1.05, 9, 24) * (r / R);
    const cy = y + wl + b, k = r / R, px = 19 * k;
    if (o.ghost) { const ga = radius(o.ghost, r), gw = clamp(27 - o.ghost * 1.05, 9, 24) * k; if (ga + gw > a + wl + 3) { P.ctx.save(); P.ctx.setLineDash([5, 5]); P.ell(x, y + gw + ga * 1.25, ga + gw, ga * 1.25 + gw, null, c("c-muscle"), 1.6); P.ctx.restore(); } }
    P.ell(x, cy, a + wl, b + wl, c("c-muscle"));
    /* pipes: a wide line with a slightly narrower one on top */
    const dy = cy - b * Math.sqrt(1 - Math.min(0.8, (px / a) ** 2)) + 3, out = [[x + px, dy], ...(o.via || [[x + px, y - 30 * k]])];
    const pipe = (pts) => { P.ctx.save(); for (const [w, col] of [[24 * k, c("ink-2")], [24 * k - 4, c("bg")]]) { P.ctx.lineCap = "butt"; P.ctx.lineJoin = "round"; P.ctx.lineWidth = w; P.ctx.strokeStyle = col; P.ctx.beginPath(); pts.forEach((p, i) => (i ? P.ctx.lineTo(...p) : P.ctx.moveTo(...p))); P.ctx.stroke(); } P.ctx.restore(); };
    const inTop = o.inTop ?? y - 62 * k;
    pipe([[x - px, inTop], [x - px, dy]]); pipe(out);
    P.ell(x, cy, a, b, c("bg"));
    /* drops: the outer ones leave first and arrive last */
    const drop = (X, Y, f) => P.dot(X, Y, r * 0.9 * Math.sqrt(f), c("c-o2"), c("bg"), 1);
    const spot = (i) => { const t = i * 2.4, m = Math.sqrt(Math.min(1, (i + 0.5) / Math.max(n, 1))); return [x + m * Math.cos(t) * Math.max(0, a - r * 0.9), cy + m * Math.sin(t) * Math.max(0, b - r * 0.9)]; };
    rest.forEach((f, i) => drop(...spot(i), f));
    const N = mv.length;
    mv.forEach((f, j) => {
      const i = rest.length + N - 1 - j, u = clamp((q - (j / N) * 0.62) / 0.36);
      if (o.dir === "in") { if (u > 0) drop(...along([[x - px, inTop + 2], [x - px, dy + 6], spot(rest.length + j)], u), f); return; }
      if (u === 0) return drop(...spot(i), f);
      const g = o.glass; if (!g) { if (u < 1) drop(...along([spot(i), ...out], u), f); return; }
      const e = [g.x + r * 1.15 + (j % g.cols) * r * 2.1, g.y - r * 1.1 - Math.floor(j / g.cols) * r * 2.05];
      drop(...along([spot(i), ...out, e], u), f);
    });
    /* doors: a bar when shut, two flaps when open */
    for (const [X, open, d] of [[x - px, o.inOpen, 1], [x + px, o.outOpen, -1]]) {
      const w = 11 * k, Y = dy + (d > 0 ? 0 : -2);
      if (open) { P.line(X - w, Y, X - w + 3, Y + d * 11 * k, c("ink"), 4); P.line(X + w, Y, X + w - 3, Y + d * 11 * k, c("ink"), 4); }
      else P.line(X - w, Y, X + w, Y, c("ink"), 5.5 * Math.max(0.8, k));
    }
    /* squeezing hands */
    if (o.squeeze > 0.04) for (const t of [0, Math.PI / 2, Math.PI]) { const L = 7 + 15 * o.squeeze * k, ca = Math.cos(t), sa = Math.sin(t), A = a + wl + 3, B = b + wl + 3; P.arrow(x + ca * (A + L), cy + sa * (B + L), x + ca * A, cy + sa * B, c("ink"), 2 + 3 * o.squeeze, 9); }
    return { a, b, wl, cy, bottom: cy + b + wl, n };
  }
  /* the measuring glass */
  function glass(P, x, y, w, h) { const { c } = P; P.path([[x, y - h], [x, y], [x + w, y], [x + w, y - h]], c("ink-2"), 2.5); }
  /* bag + glass in a 262 x 276 box: the picture beside most graphs */
  function scene(P, B, o) {
    const x = B.x + 84, y = B.y + 78, gx = B.x + 194, gy = B.y + 226, gw = R * 6.5;
    P.text("in", x - 34, B.y + 28, { align: "right", size: 14, color: P.c("ink-2") }); P.text("out", x + 58, B.y + 24, { align: "center", size: 14, color: P.c("ink-2") });
    glass(P, gx, gy, gw, 86);
    const s = bag(P, x, y, { ...o, inTop: B.y + 8, glass: { x: gx, y: gy, cols: 3 }, via: [[x + 19, B.y + 46], [gx + gw / 2, B.y + 46], [gx + gw / 2, B.y + 92]] });
    const ml = Math.round(s.n * 10);
    P.text(o.inside || `inside: ${ml} ml`, x, B.y + 268, { align: "center", bold: true });
    const got = o.dir === "out" ? (o.move || 0) * (o.q ?? 1) * 10 : 0;
    P.text("pumped out:", gx + gw / 2, gy + 20, { align: "center", size: 14 }); P.text(`${Math.round(got)} ml`, gx + gw / 2, gy + 41, { align: "center", bold: true, size: 17 });
    return s;
  }
  const narrow = (W) => W < 600;
  const HT = (W) => (narrow(W) ? 540 : 312);
  const frames = (P) => narrow(P.W) ? { B: { x: (P.W - 262) / 2, y: 4 }, g: { x: 46, y: 318, w: P.W - 64, h: 168 } } : { B: { x: 12, y: 16 }, g: { x: 344, y: 44, w: P.W - 366, h: 212 } };
  /* axes in plain words; returns the two scales */
  function axes(P, g, o) {
    const X = (v) => g.x + ((v - o.x[0]) / (o.x[1] - o.x[0])) * g.w, Y = (v) => g.y + g.h - ((v - o.y[0]) / (o.y[1] - o.y[0])) * g.h;
    P.axis(g, { frame: 1, xt: (o.xt || []).map((v) => [(v - o.x[0]) / (o.x[1] - o.x[0]), String(v)]), yt: (o.yt || []).map((v) => [Y(v), String(v)]) });
    const hot = o.hot, t = { size: 15, bold: true };
    if (hot) { P.arrow(g.x, g.y + g.h, g.x + g.w, g.y + g.h, P.c("ink"), 3, 11); P.arrow(g.x, g.y + g.h, g.x, g.y - 2, P.c("ink"), 3, 11); }
    P.text(o.yl, g.x - 30, g.y - 14, t); P.text(o.xl, g.x + g.w, g.y + g.h + 38, { ...t, align: "right" });
    return { X, Y };
  }
  const trace = (f, a, b, X, Y, m = 90) => Array.from({ length: m + 1 }, (_, i) => { const v = lerp(a, b, i / m); return [X(v), Y(f(v))]; });
  const guide = (P, g, x, y) => { P.line(x, y, x, g.y + g.h, P.c("ink-2"), 1.4, [4, 4]); P.line(g.x, y, x, y, P.c("ink-2"), 1.4, [4, 4]); };

  /* ---------- where the bag is ---------- */
  Bio.figure("p-where", {
    height: 224,
    draw(P) {
      const { c, W } = P, s = 1.62, x = Math.max(4, W / 2 - 205), at = Bio.heart(P, x, 22, s, { cav: { lv: c("c-o2") }, pale: true, noValves: true });
      const bx = Math.min(W - 62, W / 2 + 130), [a, b] = at(82, 76);
      P.arrow(a + 14, b, bx - 64, b, c("ink"), 3, 11);
      bag(P, bx, 78, { rest: 12, inTop: 24, via: [[bx + 19, 24]] });
      P.text("left ventricle", x + 56 * s, 214, { align: "center", bold: true });
    },
  });

  /* ---------- 1. one beat ---------- */
  Bio.stepper("p-beat", {
    height: HT,
    steps: [
      { t: "the bag is full", ms: 900, c: "Count the drops: 12. One drop is 10 ml, so 120 ml. This is the <b>end-diastolic volume</b>. On the graph the dot is high, because the bag is full." },
      { t: "it squeezes", ms: 2600, c: "Seven drops leave. While they leave, the dot goes <b>down</b>. The curve is only the bag getting smaller." },
      { t: "what stays behind", ms: 900, c: "Five drops stay in the bag: 50 ml, the <b>end-systolic volume</b>. A normal bag never empties completely." },
      { t: "it fills again", ms: 2600, c: "The bag relaxes and seven new drops come in. The dot goes back <b>up</b>. Then the next beat starts." },
      { t: "read the depth of the dip", ms: 1200, c: "From the top to the bottom of the dip is 70 ml. That is what one beat pumps out: the <b>stroke volume</b>. 7 of 12 drops went out, so the <b>ejection fraction</b> is 7 / 12 = 58%." },
    ],
    draw(P, k, p) {
      const { c } = P, { B, g } = frames(P), e = part(p, 0, 1); /* the drops and the dot share one clock */
      scene(P, B, k === 0 ? { rest: 12 } : k === 1 ? { rest: 5, move: 7, dir: "out", q: e, outOpen: p < 1, squeeze: Math.sin(Math.PI * Math.min(p, 0.5)), ghost: 12 } : k === 3 ? { rest: 5, move: 7, dir: "in", q: e, inOpen: true } : { rest: 5, move: 7, dir: "out", ghost: 12 });
      const { X, Y } = axes(P, g, { x: [0, 1], y: [0, 140], yt: [50, 120], yl: "Blood in the bag (ml)", xl: "time" });
      const vol = (t) => (t < 0.18 ? 120 : t < 0.45 ? lerp(120, 50, part(t, 0.18, 0.45)) : t < 0.55 ? 50 : t < 0.86 ? lerp(50, 120, part(t, 0.55, 0.86)) : 120);
      const t = [lerp(0, 0.18, p), lerp(0.18, 0.45, p), lerp(0.45, 0.55, p), lerp(0.55, 0.86, p), 1][k];
      if (k === 4) P.alpha(p, () => { const x = X(0.5); P.line(g.x, Y(120), X(1), Y(120), c("ink-2"), 1.4, [4, 4]); P.arrow(x, Y(85), x, Y(119), c("ink"), 2.5); P.arrow(x, Y(85), x, Y(51), c("ink"), 2.5); P.rect(x - 28, Y(86) - 13, 56, 26, c("bg")); P.text("70 ml", x, Y(86), { align: "center", base: "middle", bold: true, size: 17 }); });
      P.path(trace(vol, 0, t, X, Y, 140), c("c-muscle"), 4); P.dot(X(t), Y(vol(t)), 8, c("c-muscle"), c("bg"), 2.5);
    },
  });

  /* ---------- 2. pressure and volume ---------- */
  const TOP = (v) => lerp(100, 80, clamp((v - 50) / 70)) + 26 * Math.sin(Math.PI * clamp((v - 50) / 70)), LOW = (v) => lerp(4, 9, clamp((v - 50) / 70));
  Bio.stepper("p-loop", {
    height: HT,
    steps: [
      { t: "there is no time on this graph", ms: 900, c: "Sideways: how <b>full</b> the bag is. Upwards: how hard it <b>presses</b>. The dot starts bottom left: almost empty and relaxed." },
      { t: "fill: go right", ms: 2400, c: "The way in is open. Blood comes in, so the dot goes <b>right</b>. The bag is soft, so the pressure stays low." },
      { t: "squeeze with both doors shut: go up", ms: 1900, c: "The muscle squeezes, but no drop can leave. Same volume, more pressure, so the dot goes <b>straight up</b>. This is isovolumic contraction." },
      { t: "push out: go left", ms: 2600, c: "The pressure is high enough and the way out opens. Drops leave, so the dot goes <b>left</b>." },
      { t: "relax with both doors shut: go down", ms: 1900, c: "The way out closes and the muscle lets go. Same volume, less pressure, so the dot goes <b>straight down</b>. The box is closed: one beat is over." },
      { t: "the inside is the work", ms: 1200, c: "The area of the box is the <b>stroke work</b>: the energy one beat puts into moving blood. A wider box (more blood) or a taller box (more pressure) means more work." },
    ],
    draw(P, k, p) {
      const { c } = P, { B, g } = frames(P), e = part(p, 0.04, 0.96);
      const pr = k === 2 ? lerp(LOW(120), 80, e) : k === 3 ? TOP(lerp(120, 50, e)) : k === 4 ? lerp(100, 4, e) : 5, v = k === 1 ? lerp(50, 120, e) : k === 2 ? 120 : k === 3 ? lerp(120, 50, e) : 50;
      const o = [{ rest: 5 }, { rest: 5, move: 7, dir: "in", q: e, inOpen: p < 1 }, { rest: 12, squeeze: e }, { rest: 5, move: 7, dir: "out", q: e, outOpen: true, squeeze: 1, ghost: 12 }, { rest: 5, move: 7, dir: "out", squeeze: 1 - e }, { rest: 5, move: 7, dir: "out", ghost: 12 }][k];
      scene(P, B, o);
      const { X, Y } = axes(P, g, { x: [0, 160], y: [0, 140], xt: [50, 120], yt: [50, 100], yl: "Pressure in the bag (mmHg)", xl: "blood in the bag (ml)", hot: k === 0 });
      const S = [null, trace(LOW, 50, k === 1 ? v : 120, X, Y), [[X(120), Y(LOW(120))], [X(120), Y(k === 2 ? pr : 80)]], trace(TOP, 120, k === 3 ? v : 50, X, Y), [[X(50), Y(100)], [X(50), Y(k === 4 ? pr : 4)]]];
      if (k === 5) P.alpha(p * 0.22, () => P.path([...S[1], ...S[2], ...S[3], ...S[4]], null, 0, true, c("c-o2")));
      const m = { size: 15, align: "center", color: c("ink-2") };
      const L = [null, ["1 fill", X(85), Y(0) - 14, {}], ["2 squeeze", X(120) + 8, Y(42), { align: "left" }], ["3 push out", X(85), Y(TOP(85)) - 13, {}], ["4 relax", X(50) - 8, Y(66), { align: "right" }]];
      for (let i = 1; i <= Math.min(k, 4); i++) { const on = i === k; P.path(S[i], c("c-o2"), on ? 5 : 3.5); P.text(L[i][0], L[i][1], L[i][2], { ...m, ...L[i][3], bold: on, color: on ? c("ink") : c("ink-2") }); }
      if (k === 5) P.text("work of\none beat", X(85), Y(62), { align: "center", bold: true, size: 17, halo: false });
      else P.dot(X(v), Y(k === 1 ? LOW(v) : pr), 8.5, c("c-o2"), c("bg"), 2.5);
    },
  });

  /* ---------- 3. Frank-Starling ---------- */
  const FILLS = [null, [5, 8], [8.5, 11.5], [13.5, 14.5], [13.5, 14.5], [18, 15.5]];
  Bio.stepper("p-star", {
    height: HT,
    steps: [
      { t: "the question", ms: 900, c: "Sideways: how much the bag is filled and <b>stretched</b> before the beat. Upwards: how much it then <b>pumps out</b>. What happens when more blood comes back?" },
      { t: "a little blood comes back", ms: 3400, c: "The bag is hardly stretched. It answers with a weak squeeze: about 38 ml. Put a dot on the graph, low on the left." },
      { t: "a normal amount comes back", ms: 3400, c: "More stretch, stronger squeeze: about 65 ml. This is the red dot on slide 20." },
      { t: "a lot comes back", ms: 3400, c: "Even more stretch, even stronger squeeze: about 86 ml. The heart sends on what it gets. Nobody has to tell it." },
      { t: "join the dots", ms: 1600, c: "The curve climbs: <b>more in, more out</b>. That is the whole Frank-Starling mechanism." },
      { t: "why it gets flat", ms: 3400, c: "Now the bag is almost stretched to its limit. More filling adds only a few ml, about 92 in total. So the curve bends and becomes flat." },
    ],
    draw(P, k, p) {
      const { c } = P, { B, g } = frames(P), f = (v) => SV("normal", v);
      const run = k > 0 && k !== 4, F = FILLS[k];
      if (!F) scene(P, B, { rest: 5, inOpen: true, inside: "how full?" });
      else { const out = f(F[0]) / 10, rest = F[1] - out, a = clamp(p / 0.42), z = clamp((p - 0.5) / 0.5), stage = run && p < 0.46;
        scene(P, B, stage ? { rest, move: out, dir: "in", q: a, inOpen: true, inside: "filling" } : { rest, move: out, dir: "out", q: run ? z : 1, outOpen: run && z < 1, squeeze: run ? Math.sin(Math.PI * z) * out / 9 : 0, ghost: F[1], inside: ["", "small stretch", "normal stretch", "big stretch", "big stretch", "full stretch"][k] }); }
      const { X, Y } = axes(P, g, { x: [0, 20], y: [0, 110], xt: [0, 10, 20], yt: [50, 100], yl: "Pumped out in one beat (ml)", xl: "filling pressure, LVEDP (mmHg)", hot: k === 0 });
      if (k > 3) P.path(trace(f, 2, k === 4 ? lerp(2, 13.5, part(p, 0, 1)) : lerp(13.5, 18.8, part(p, 0.5, 1)), X, Y), c("c-muscle"), 4);
      for (let i = 1; i <= Math.min(k, 5); i++) { if (i === 4) continue; const now = i === k, q = now ? clamp((p - 0.5) / 0.5) : 1, [v] = FILLS[i]; if (now) P.alpha(q > 0 ? 1 : 0, () => guide(P, g, X(v), Y(f(v) * q))); if (q > 0) P.dot(X(v), Y(f(v) * q), now ? 9 : 7, c("c-muscle"), c("bg"), 2.5); if (q === 1) P.text(`${Math.round(f(v))} ml`, X(v) - (i === 5 ? 0 : i === 3 && k === 5 ? -4 : 10), Y(f(v)) + (i === 3 && k === 5 ? 24 : -12), { align: i === 5 ? "center" : i === 3 && k === 5 ? "left" : "right", bold: now, size: 15 }); }
    },
  });

  /* ---------- 4. three hearts ---------- */
  const THREE = [["fail", "weak heart", "(failure)"], ["normal", "normal heart", ""], ["ino", "strong heart", "(more inotropy)"]];
  Bio.stepper("p-three", {
    height: (W) => (narrow(W) ? 532 : 574),
    steps: [
      { t: "three hearts, the same filling", ms: 900, c: "All three bags hold the same blood. So on the graph all three stand at the <b>same place sideways</b>. Only the muscle is different." },
      { t: "they squeeze", ms: 2800, c: "The weak bag gives a few drops, the normal one more, the strong one most. Same place sideways, three <b>different heights</b>." },
      { t: "do this for every filling", ms: 1900, c: "Now you get three curves. Strong muscle: the curve lies <b>higher</b>. Weak muscle: it lies <b>lower</b>. The strength of the muscle is called <b>inotropy</b>." },
      { t: "the weak heart turns down", ms: 2200, c: "Follow the lowest curve to the right. A failing heart gains almost nothing from more blood, and in the end it pumps even <b>less</b>." },
    ],
    draw(P, k, p) {
      const { c, W } = P, sm = narrow(W), r = sm ? 6.3 : 7.6, cw = W / 3, h0 = sm ? 246 : 276, at = 8.5;
      THREE.forEach(([key, n, sub], i) => {
        const x = cw * (i + 0.5), out = SV(key, at) / 10, y = sm ? 104 : 116, gw = r * 8.6;
        glass(P, x - gw / 2, y - 34, gw, r * 4.6); P.path([[x - gw / 2, y - 34], [x + gw / 2, y - 34]], c("bg"), 3); P.line(x - gw / 2, y - 34, x + gw / 2, y - 34, c("ink-2"), 2.5);
        bag(P, x, y, { rest: 12 - out, move: out, dir: "out", q: k === 0 ? 0 : k === 1 ? p : 1, outOpen: k === 1 && p < 1, squeeze: k === 1 ? Math.sin(Math.PI * p) * [0.35, 0.65, 1][i] : 0, ghost: k ? 12 : 0, r, inTop: y - 24, via: [[x + 19 * r / R, y - 28]], glass: { x: x - gw / 2 + 1, y: y - 34, cols: 4 } });
        P.text(n, x, h0 - 14, { align: "center", bold: true, size: 15 }); if (sub) P.text(sub, x, h0 + 5, { align: "center", size: 14, color: c("ink-2") });
      });
      P.text("pumped out", 14, 16, { size: 14, color: c("ink-2") });
      const g = { x: sm ? 26 : 60, y: h0 + 52, w: W - (sm ? 42 : 90), h: sm ? 182 : 190 };
      const { X, Y } = axes(P, g, { x: [0, 20], y: [0, 125], yl: "", xl: "filling pressure (LVEDP)", hot: k === 0 }); P.text("Blood pumped out", g.x - (sm ? 18 : 30), g.y - 12, { bold: true, size: 15 });
      P.line(X(at), g.y, X(at), g.y + g.h, c("ink-2"), 1.4, [4, 4]); if (k < 2) P.text("same filling", X(at) + 8, g.y + g.h - 10, { size: 14, color: c("ink-2") });
      THREE.forEach(([key], i) => {
        const f = STAR[key][1], end = k === 2 ? lerp(2, 18, part(p, 0, 1)) : 18, hot = k === 3 && i === 0;
        if (k > 1) { P.path(trace(f, 2, end, X, Y), c("c-muscle"), hot || (k === 2 && i === 1) ? 4.5 : 2.6); if (end === 18) P.text(["weak", "normal", "strong"][i], X(18), Y(f(18)) + (i ? -9 : 22), { align: "right", bold: true, size: 15 }); }
        const q = k === 0 ? 0 : k === 1 ? p : 1; P.dot(X(at), Y(f(at) * q), 8, c("c-muscle"), c("bg"), 2.5);
      });
      if (k === 3) { const f = STAR.fail[1], v = lerp(8.5, 18, part(p, 0, 1)); P.dot(X(v), Y(f(v)), 9, c("ink"), c("bg"), 2.5); }
    },
  });

  /* ---------- 5. pushing against a pressure ---------- */
  const DOOR = [100, 100, 140, 160, 200, 250];
  function bottles(P, x, y, w, h, n, lit) {
    const { c } = P;
    for (let i = 0; i < n; i++) { const X = x + i * (w + 6), f = clamp(lit - i); P.rect(X + w * 0.3, y - 9, w * 0.4, 11, c("bg"), c("ink-2"), 2, 2); P.rect(X, y, w, h, c("bg"), c("ink-2"), 5, 2); if (f > 0.02) P.rect(X + 2.5, y + 2.5 + (h - 5) * (1 - f), w - 5, (h - 5) * f, c("c-o2"), null, 3); }
  }
  Bio.stepper("p-door", {
    height: (W) => HT(W) + (narrow(W) ? 24 : 0),
    steps: [
      { t: "somebody leans on the door", ms: 900, c: "The blood already in the arteries presses on the way out. That is the <b>arterial pressure</b>. The bag must push the door open against it. Sideways: how hard the other side presses. Upwards: liters pumped per minute." },
      { t: "100: normal", ms: 1200, c: "The heart fills about <b>5 one-liter bottles</b> every minute." },
      { t: "140: harder, but still fine", ms: 1700, c: "The other side presses more. The heart presses more too. Still about 5 bottles. The line stays <b>flat</b>." },
      { t: "160: the edge", ms: 1500, c: "Up to about here the heart wins. Remember this number: <b>160 mmHg</b>." },
      { t: "200: it is losing", ms: 2000, c: "Now the other side is too strong. Less blood gets out each minute: about 4 bottles. The line starts to <b>fall</b>." },
      { t: "250: the door stays shut", ms: 2000, c: "The heart squeezes but nothing gets out. Zero bottles. A flat road, then a cliff." },
    ],
    draw(P, k, p) {
      const { c } = P, { B, g } = frames(P); if (narrow(P.W)) g.y += 24;
      const e = part(p, 0, 1), v = k < 2 ? 100 : lerp(DOOR[k - 1], DOOR[k], e), co = COP(v), x = B.x + 82, y = B.y + 124;
      const s = bag(P, x, y, { rest: 10, outOpen: k > 0 && co > 0.2, inTop: y - 56, via: [[x + 19, y - 56]], squeeze: clamp(0.35 + (v - 80) / 220) });
      const L = 22 + (v / 250) * 34, aw = 4 + (v / 250) * 13, ay = y - 60; P.arrow(x + 19, ay - L, x + 19, ay + 4, c("ink"), aw, aw * 1.6 + 5);
      P.text("arteries press back", x + 40, ay - 24, { size: 15, bold: true }); P.text(`${Math.round(v)} mmHg`, x + 40, ay - 5, { size: 15 });
      P.text("heart pushes", x, s.bottom + 42, { align: "center", bold: true, size: 15 });
      bottles(P, B.x + 162, B.y + 156, 15, 58, 5, k ? co : 0); P.text(k ? `${co.toFixed(1)} liters` : "? liters", B.x + 211, B.y + 238, { align: "center", bold: true, size: 17 }); P.text("each minute", B.x + 211, B.y + 257, { align: "center", size: 14 });
      const { X, Y } = axes(P, g, { x: [0, 260], y: [0, 6], xt: [0, 100, 160, 250], yt: [0, 5], yl: "Liters pumped per minute", xl: "arterial pressure (mmHg)", hot: k === 0 });
      if (!k) return;
      if (k > 2) P.line(X(160), g.y, X(160), g.y + g.h, c("ink-2"), 1.4, [4, 4]);
      P.path(trace(COP, 0, Math.max(v, k === 1 ? 100 * e : 0), X, Y), c("c-o2"), 4.5); if (k > 1 || p === 1) P.dot(X(v), Y(co), 9, c("c-o2"), c("bg"), 2.5);
      if (k > 1) P.text("flat road", X(74), Y(5) + 26, { align: "center", bold: k < 4, size: 15 }); if (k === 5 && p === 1) P.text("cliff", X(212), Y(2), { align: "right", bold: true, size: 15 });
    },
  });

  /* ---------- 6. faster and faster ---------- */
  const RATE = [70, 60, 100, 150, 250, 250];
  Bio.stepper("p-cups", {
    height: (W) => (narrow(W) ? 610 : 400),
    steps: [
      { t: "each beat is a cup", ms: 900, c: "Think of carrying water in cups. The <b>size</b> of the cup is the stroke volume. The <b>number</b> of cups is the heart rate. The tank is the cardiac output. The two graphs show cup size and tank." },
      { t: "60 per minute: big cups, but few", ms: 1200, c: "Only 6 cups in 6 seconds. They are big, but the tank does not get full." },
      { t: "100 per minute: smaller cups, more of them", ms: 2000, c: "Each cup is smaller. But there are many more, so the tank is almost full." },
      { t: "150 per minute: the best mix", ms: 2000, c: "The cups are small and there are lots of them. The tank is at its maximum. Between 100 and 200 it hardly changes." },
      { t: "250 per minute: tiny cups", ms: 2200, c: "Now there are very many cups, but each holds almost nothing. The tank level <b>falls</b> again." },
      { t: "the two shapes", ms: 1000, c: "Cup size: a <b>slide</b>, always down. Tank: a <b>hill</b> with a flat top, up, flat, then down." },
    ],
    draw(P, k, p) {
      const { c, W } = P, sm = narrow(W), e = part(p, 0, 1), v = k < 2 ? RATE[k] : lerp(RATE[k - 1], RATE[k], e), n = v / 10;
      /* cups in 6 seconds */
      const tw = 58, cw = W - tw - 54, x0 = 14, base = 98;
      P.text("beats in 6 seconds", x0, 22, { bold: true, size: 15 }); P.text("tank", W - 14 - tw / 2, 22, { align: "center", bold: true, size: 15 });
      const side = Math.sqrt(SVr(v)) * Math.min(1.9, cw / 262), gap = cw / Math.max(n, 6);
      P.line(x0, base + 2, x0 + cw, base + 2, c("line"), 2);
      for (let i = 0; i < Math.round(n); i++) { const x = x0 + gap * (i + 0.5) - side / 2; P.path([[x, base - side], [x + side * 0.12, base], [x + side * 0.88, base], [x + side, base - side]], c("bg"), 1, true, c("c-muscle")); }
      const lv = COr(v) / 100, tx = W - 14 - tw, ty = 34, th = 66; P.rect(tx + 2, ty + th * (1 - (k ? lv : 0)), tw - 4, th * (k ? lv : 0), c("c-o2")); glass(P, tx, ty + th, tw, th);
      P.text(`${Math.round(v)} beats per minute`, x0, base + 25, { size: 15 }); P.text(k ? `${Math.round(lv * 100)}%` : "?", tx + tw / 2, base + 25, { align: "center", bold: true, size: 15 });
      const G = sm ? [{ x: 48, y: 170, w: W - 66, h: 150 }, { x: 48, y: 400, w: W - 66, h: 150 }] : [{ x: 48, y: 176, w: (W - 130) / 2, h: 165 }, { x: 48 + (W - 130) / 2 + 66, y: 176, w: (W - 130) / 2, h: 165 }];
      [[SVr, [0, 265], [50, 150, 250], "Cup size: stroke volume (%)", c("c-muscle")], [COr, [50, 106], [60, 80, 100], "Tank: cardiac output (%)", c("c-o2")]].forEach(([f, y, yt, yl, col], i) => {
        const { X, Y } = axes(P, G[i], { x: [40, 260], y, xt: [50, 100, 150, 200, 250], yt, yl, xl: "beats per minute", hot: k === 0 });
        if (!k) return;
        P.path(trace(f, 48, Math.max(v, 50), X, Y), col, 4.5); if (k < 5) P.dot(X(v), Y(f(v)), 9, col, c("bg"), 2.5);
        else P.alpha(p, () => { if (i) { P.text("flat top", X(150), Y(100) + 26, { align: "center", bold: true, size: 15 }); P.text("up", X(74), Y(74), { bold: true, size: 15 }); P.text("down", X(226), Y(78), { align: "right", bold: true, size: 15 }); } else P.text("always down", X(125), Y(178), { bold: true, size: 15 }); });
      });
    },
  });

  /* ---------- 7. six shapes ---------- */
  const T = (f, a, b, lo, hi) => Array.from({ length: 61 }, (_, i) => [i / 60, (f(lerp(a, b, i / 60)) - lo) / (hi - lo)]);
  const loop = [...T(LOW, 50, 120, -10, 140), ...T(TOP, 120, 50, -10, 140).map(([x, y]) => [1 - x, y])].map(([x, y]) => [0.2 + 0.6 * x, y]);
  const CARDS = [
    ["The dip", "blood in the bag over time", [[[0, 0.85], [0.18, 0.85], ...Array.from({ length: 21 }, (_, i) => [0.18 + 0.0135 * i, lerp(0.85, 0.3, Bio.ease(i / 20))]), [0.55, 0.3], ...Array.from({ length: 21 }, (_, i) => [0.55 + 0.0155 * i, lerp(0.3, 0.85, Bio.ease(i / 20))]), [1, 0.85]]], "c-muscle"],
    ["The box", "pressure and volume", [loop], "c-o2", true],
    ["The ramp", "more in, more out", [T((v) => SV("normal", v), 2, 18, 0, 115)], "c-muscle"],
    ["Three ramps", "strong, normal, weak", ["ino", "normal", "fail"].map((k) => T((v) => SV(k, v), 2, 18, 0, 125)), "c-muscle"],
    ["The cliff", "flat until 160, then falls", [T(COP, 0, 250, 0, 6.2)], "c-o2"],
    ["Slide and hill", "two graphs: cup size and tank", [T(SVr, 45, 255, 0, 300), T(COr, 45, 255, 45, 112)], "both"],
  ];
  Bio.figure("p-cards", {
    height: (W) => (W < 520 ? 3 * 178 : 2 * 186),
    draw(P) {
      const { c, W } = P, cols = W < 520 ? 2 : 3, cw = W / cols, ch = W < 520 ? 178 : 186;
      CARDS.forEach(([n, sub, L, col, close], i) => {
        const x = (i % cols) * cw + 16, y = Math.floor(i / cols) * ch + 12, w = cw - 32, h = 96;
        P.axis({ x, y, w, h }, { frame: 1 });
        L.forEach((l, j) => P.path(l.map(([a, b]) => [x + a * w, y + h - b * h]), c(col === "both" ? (j ? "c-o2" : "c-muscle") : col), 3.5, close));
        P.text(n, x, y + h + 22, { bold: true, size: 16 }); P.text(sub, x, y + h + 41, { size: 14, color: c("ink-2"), max: w + 8 });
      });
    },
  });
})();
