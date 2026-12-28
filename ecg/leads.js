/* Figures of "The leads, made simple". Two of them are also in section 8 of the ECG notes.
   One heartbeat is one car, seen from above: front = +, back = −. A lead is an eye that looks at it. */
(function () {
  "use strict";
  const { lerp, clamp, part } = Bio, D = DSP, RAD = Math.PI / 180;
  const LIGHT = "#ffd23e", TAIL = "#e23b3b", CAR = 45; /* the heart's main direction here: half past 4 */
  const dir = (deg) => [Math.cos(deg * RAD), Math.sin(deg * RAD)], from = ([x, y], deg, r) => [x + r * Math.cos(deg * RAD), y + r * Math.sin(deg * RAD)], mix = (a, b, q) => [lerp(a[0], b[0], q), lerp(a[1], b[1], q)];
  const sgn = (v, n = 2) => (v > 0.5 * 10 ** -n ? "+" : v < -0.5 * 10 ** -n ? "−" : "") + Math.abs(v).toFixed(n);
  const T0 = -0.26, T1 = 0.4, bump = (t, m, s) => Math.exp(-0.5 * ((t - m) / s) ** 2), power = (t) => Math.max(0.3 * bump(t, -0.145, 0.03), bump(t, 0, 0.03), 0.5 * bump(t, 0.225, 0.045));

  /* the car from above; deg: where its front points; beam 0..1 */
  function top(P, [x, y], deg, k = 1, beam = 1) {
    const { c, ctx } = P; ctx.save(); ctx.translate(x, y); ctx.rotate(deg * RAD); ctx.scale(k, k);
    P.alpha(0.6 * beam, () => { for (const s of [-1, 1]) P.path([[33, s * 10], [74, s * 10 - 11], [74, s * 10 + 11]], null, 0, true, LIGHT); });
    P.rect(-35, -18, 70, 36, c("ink"), c("bg"), 10, 3); P.rect(-13, -13, 24, 26, c("bg"), null, 5); P.rect(-8, -11, 13, 22, c("ink"), null, 3);
    for (const s of [-1, 1]) { P.rect(28, s * 11 - 4, 7, 8, LIGHT, null, 2); P.rect(-35, s * 11 - 4, 6, 8, TAIL, null, 2); }
    ctx.restore();
    for (const [u, s] of [[21, "+"], [-22, "−"]]) P.text(s, ...from([x, y], deg, u * k), { align: "center", base: "middle", bold: true, size: k < 0.8 ? 14 : 19, halo: false, color: c("bg") });
  }
  function eye(P, [x, y], look) { const { c } = P, g = dir(look); P.ell(x, y, 17, 11, "#fff", c("ink"), 2.5); P.dot(x + g[0] * 8, y + g[1] * 4, 5.5, "#1b1b1b"); }
  /* front half and back half of the world around the car */
  function halves(P, [x, y], deg, r) {
    const { ctx } = P; [[LIGHT, 0.3, -90], [TAIL, 0.16, 90]].forEach(([col, a, q]) => P.alpha(a, () => { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, r, (deg + q) * RAD, (deg + q + 180) * RAD); ctx.fill(); }));
    const e = dir(deg + 90); P.line(x - e[0] * r, y - e[1] * r, x + e[0] * r, y + e[1] * r, P.c("ink-2"), 1.5, [5, 4]);
  }
  const size = (v) => (Math.abs(v) < 0.1 ? "FLAT" : (Math.abs(v) > 0.9 ? "big " : Math.abs(v) < 0.6 ? "small " : "") + (v > 0 ? "UP" : "DOWN"));
  /* the car as the eye sees it; a: angle between the car's front and the eye. The front (or back) is drawn as wide as the wave is high. */
  function view(P, x, y, w, a) {
    const { c, ctx } = P, C = Math.cos(a * RAD), S = Math.sin(a * RAD), we = 48 * Math.abs(C), ws = 74 * Math.abs(S), m = x + w / 2, b = y + 72, t = { align: "center", size: 14, halo: false };
    P.rect(x, y, w, 128, c("bg"), c("ink-2"), 8, 1.5); P.text("Your eye sees", m, y + 19, t);
    ctx.save(); ctx.translate(m, 0); if (S < 0) ctx.scale(-1, 1);
    const l = -(we + ws) / 2, sx = C > 0 ? l : l + we, ex = C > 0 ? l + ws : l;
    if (ws > 5) {
      P.path([[sx + ws * 0.2, b - 21], [sx + ws * 0.32, b - 35], [sx + ws * 0.66, b - 35], [sx + ws * 0.8, b - 21]], c("ink"), 3, true, c("bg")); P.rect(sx, b - 22, ws, 18, c("ink"), null, 4);
      if (ws > 24) for (const q of [0.24, 0.76]) P.ell(sx + ws * q, b - 3, 7 * Math.abs(S), 7, c("ink"), c("bg"), 2);
      P.rect(sx, b - 18, 5, 8, TAIL, null, 1); P.rect(sx + ws - 5, b - 18, 5, 8, LIGHT, null, 1);
    }
    if (we > 5) {
      P.path([[ex + we * 0.14, b - 21], [ex + we * 0.24, b - 35], [ex + we * 0.76, b - 35], [ex + we * 0.86, b - 21]], c("ink"), 3, true, c("bg")); P.rect(ex, b - 22, we, 20, c("ink"), c("bg"), 4, 1.5);
      const r = Math.min(6.5, we * 0.17); for (const q of [0.24, 0.76]) { P.rect(ex + we * q - r * 0.8, b - 2, r * 1.6, 6, c("ink")); P.dot(ex + we * q, b - 12, r, C > 0 ? LIGHT : TAIL); }
    }
    ctx.restore();
    P.text(Math.abs(C) < 0.1 ? "only the side" : Math.abs(C) > 0.9 ? (C > 0 ? "the front" : "the back") : C > 0 ? "part of the front" : "part of the back", m, y + 98, t); P.text(size(C), m, y + 118, { ...t, bold: true, size: 16 });
  }
  /* one heartbeat of height v, drawn up to fraction q */
  function beat(P, b, v, q, o = {}) {
    const { c } = P, m = b.y + b.h * 0.5, A = b.h * 0.5, n = Math.round(300 * q), r = [];
    P.rect(b.x, b.y, b.w, b.h, c("panel"), o.on ? c("ink") : null, 6, 2); P.line(b.x + 3, m, b.x + b.w - 3, m, c("line"), 1);
    for (let i = 0; i <= n; i++) r.push([b.x + 3 + (i / 300) * (b.w - 6), m - v * A * D.ecgBeat(lerp(T0, T1, i / 300))]);
    if (q > 0) { P.path(r, c("c-signal"), 3); if (q < 1) P.dot(...r.at(-1), 5, c("c-signal"), c("bg"), 1.5); }
  }
  const go = (p) => clamp((p - 0.5) / 0.5), lights = (p) => (p < 1 && p > 0.5 ? power(lerp(T0, T1, go(p))) : 1);

  /* ---------- 1. walk around the car ---------- */
  const STOP = [0, 60, 90, 120, 180], STN = ["in front", "front corner", "side", "back corner", "behind"];
  Bio.stepper("l-walk", {
    height: (W) => (W < 600 ? 560 : 420),
    steps: [
      { t: "you stand in front", c: "You see the whole front, with both headlights. The curve makes a big wave up." },
      { t: "you walk to the front corner", c: "Same car, same heartbeat. But now you see only half as much of the front. The wave still goes up, but it is only half as high." },
      { t: "you stand at the side", c: "You see no front and no back. One end is as far away as the other, so there is no difference to measure. The line is flat, although the heart beats as before." },
      { t: "you walk to the back corner", c: "Now a part of the back appears, with the tail lights. The wave turns over: small and down." },
      { t: "you stand behind", c: "You see the whole back. The curve makes a big wave down. It is the first curve upside down, and the car has not moved at all." },
    ].map((s, i) => ({ ...s, ms: i ? 3000 : 2200 })),
    draw(P, k, p) {
      const { c, W } = P, sm = W < 600, O = sm ? [W / 2, 138] : [215, 142], R = sm ? 92 : 98, a = k ? lerp(STOP[k - 1], STOP[k], part(p, 0, 0.42)) : 0, E = from(O, a, R + 24);
      halves(P, O, 0, R); P.text("back", O[0] - R + 10, O[1] - 30, { size: 14, halo: false }); P.text("front", O[0] + R - 10, O[1] - 30, { size: 14, align: "right", halo: false });
      P.line(...from(O, a, R + 6), ...from(O, a, 40), c("c-signal"), 3, [7, 5]); top(P, O, 0, 1, lights(p)); eye(P, E, a + 180);
      if (sm) view(P, W / 2 - 75, 276, 150, a); else { view(P, 440, 66, 160, a); }
      const n = 5, g = 6, w = (W - 24 - g * (n - 1)) / n, y = sm ? 422 : 290;
      STOP.forEach((s, i) => { const b = { x: 12 + i * (w + g), y, w, h: 88 }; beat(P, b, Math.cos(s * RAD) * 1.02, i < k ? 1 : i === k ? go(p) : 0, { on: i === k }); P.text(STN[i], b.x + w / 2, y + 106, { align: "center", size: 14, bold: i === k, max: w, color: i > k ? c("ink-2") : c("ink") }); });
    },
  });

  /* ---------- 2 and 3. from the body to the eye: limb leads ---------- */
  const EL = { RA: -150, LA: -30, LL: 90 }, HOUR = { I: 3, II: 5, III: 7, aVR: 10, aVL: 2, aVF: 6 };
  const DEF = { I: ["LA", "RA"], II: ["LL", "RA"], III: ["LL", "LA"], aVR: ["RA"], aVL: ["LA"], aVF: ["LL"] }, NAME = { RA: "right arm", LA: "left arm", LL: "left leg" };
  function body(P, O, R) {
    const { c } = P, pt = (a, b) => [O[0] + a * R, O[1] + b * R]; P.ell(...pt(0, -1.42), 0.27 * R, 0.33 * R, c("panel"), c("line"), 2);
    P.path([[-0.2, -1.12], [-0.3, -0.98], [-1.08, -0.82], [-1.26, 0.35], [-0.95, 0.4], [-0.82, 1.24], [0.82, 1.24], [0.95, 0.4], [1.26, 0.35], [1.08, -0.82], [0.3, -0.98], [0.2, -1.12]].map(([a, b]) => pt(a, b)), c("line"), 2, false, c("panel"));
  }
  const limb = (id, leads, steps) => Bio.stepper(id, {
    height: (W) => (W < 600 ? 716 : 420),
    steps: steps.map((s) => ({ ...s, ms: 4600 })),
    draw(P, k, p) {
      const { c, W } = P, sm = W < 600, R = sm ? 98 : 118, O = sm ? [W / 2, 178] : [186, 210], L = leads[k], aug = L[0] === "a", deg = D.LEAD[L], at = (e) => from(O, EL[e], R), [pl, mi] = DEF[L];
      body(P, O, R); const q = aug ? 1 : part(p, 0.24, 0.46), see = part(p, 0.04, 0.2), others = Object.keys(EL).filter((e) => e !== pl);
      halves(P, O, CAR, R * 0.86); Bio.heart(P, O[0] - 0.42 * R, O[1] - 0.45 * R, 0.0078 * R, { noVessels: true, noValves: true, pale: true });
      for (let h = 1; h <= 12; h++) if (h !== HOUR[L] || q < 1) P.text(h, ...from(O, h * 30 - 90, R * 0.86 - 11), { align: "center", base: "middle", size: 14, halo: false, color: c("ink-2") });
      const plus = at(pl), minus = aug ? mix(at(others[0]), at(others[1]), 0.5) : at(mi), E = mix(from(plus, deg, 24), from(O, deg, R + 24), q), M = aug ? minus : mix(minus, from(O, deg + 180, R), q);
      if (aug) { P.line(...at(others[0]), ...at(others[1]), c("ink"), 3); }
      P.alpha(see, () => P.arrow(...from(E, deg + 180, 20), ...mix(from(E, deg + 180, 20), M, see), c("c-signal"), 4, 13));
      if (q >= 1) { const n = from(O, deg, R * 0.86 - 11); P.dot(...n, 12, c("ink")); P.text(HOUR[L], n[0], n[1] + 1, { align: "center", base: "middle", size: 15, bold: true, halo: false, color: c("bg") }); }
      top(P, O, CAR, 0.55 + 0.35 * lights(p), lights(p));
      for (const e in EL) { const [x, y] = at(e), hid = aug && e === pl && e !== "LL", on = e === pl ? "+" : aug || e === mi ? "−" : ""; P.dot(x, y, 12, on === "+" ? c("c-signal") : on ? c("ink") : c("bg"), on ? c("bg") : c("control"), 2); if (on) P.text(on, x, y + 1, { align: "center", base: "middle", bold: true, size: 19, halo: false, color: c("bg") }); P.text(e, hid ? x : x + (e === "RA" ? -20 : 20), y + (e === "LL" ? 14 : hid ? -28 : -10), { align: hid ? "center" : e === "RA" ? "right" : "left", bold: true }); }
      if (aug) { P.dot(...minus, 9, c("ink"), c("bg"), 2); P.text("−", minus[0], minus[1] + 1, { align: "center", base: "middle", bold: true, size: 16, halo: false, color: c("bg") }); }
      eye(P, E, deg + 180);
      const x0 = sm ? 12 : 392, w = W - x0 - 12, y0 = sm ? 326 : 14;
      view(P, x0, y0, 138, CAR - deg);
      const tx = x0 + 152; P.text(`Lead ${L}`, tx, y0 + 20, { bold: true, size: 18 }); P.text(aug ? `+ ${NAME[pl]}\n− middle of\nthe other two` : `+ ${NAME[pl]}\n− ${NAME[mi]}`, tx, y0 + 44, {});
      if (q >= 1 && p > 0.4) P.text(`Your eye is at\n${HOUR[L]} o'clock`, tx, y0 + (aug ? 104 : 90), { bold: true });
      leads.forEach((l, i) => { const b = { x: x0 + 42, y: y0 + 142 + i * 80, w: w - 42, h: 74 }; beat(P, b, D.leadValue(l, 1, CAR), i < k ? 1 : i === k ? go(p) : 0, { on: i === k }); P.text(l, x0, b.y + 43, { bold: true, size: 17, color: i > k ? c("ink-2") : c("ink") }); });
    },
  });
  limb("l-bip", ["I", "II", "III"], [
    { t: "lead I", c: "The + is the left arm: your eye is there. It looks toward the −, the right arm. Now slide this line down to the heart, without turning it. Your eye is at 3 o'clock. It sees a part of the front: up." },
    { t: "lead II", c: "The + is the left leg, and you look up toward the right arm. Through the heart, your eye is at 5 o'clock. The car drives almost straight at you, so this is the biggest wave." },
    { t: "lead III", c: "The + is the left leg again, but now you look toward the left arm. So your eye is at 7 o'clock. You see the car almost from the side: only a small wave up." },
  ]);
  limb("l-aug", ["aVR", "aVL", "aVF"], [
    { t: "aVR, R for right arm", c: "Your eye is at the right arm, at 10 o'clock. The car drives away from you. You see the back: the whole curve is upside down. This is normal for aVR." },
    { t: "aVL, L for left arm", c: "Your eye is at the left arm, at 2 o'clock. You see the car almost from the side, with a little of the front: a small wave up." },
    { t: "aVF, F for foot", c: "Your eye is at the left leg, at 6 o'clock. You look straight up at the heart and see a good part of the front: up." },
  ]);

  /* ---------- 4. the clock: six eyes at once ---------- */
  const clockName = (deg) => { const h = (((deg / 30 + 3) % 12) + 12) % 12, f = Math.floor(h) || 12; return h % 1 ? `half past ${f}` : `${f} o'clock`; };
  const clock = Bio.figure("l-clock", {
    height: (W) => (W < 600 ? 630 : 380),
    draw(P, s) {
      const { c, W } = P, sm = W < 600, R = sm ? Math.min(98, W / 2 - 63) : 122, O = sm ? [W / 2, 168] : [190, 190], val = (l) => D.leadValue(l, 1, s.a), cs = (l) => Math.cos((s.a - D.LEAD[l]) * RAD);
      P.dot(...O, R, c("bg"), c("line"), 2); halves(P, O, s.a, R);
      for (let h = 1; h <= 12; h++) P.text(h, ...from(O, h * 30 - 90, R - 15), { align: "center", base: "middle", size: 14, halo: false, bold: Object.values(HOUR).includes(h) });
      top(P, O, s.a, 1, 1);
      const Ls = Object.keys(HOUR); for (const l of Ls) { eye(P, from(O, D.LEAD[l], R + 20), D.LEAD[l] + 180); const [x, y] = from(O, D.LEAD[l], R + 48 + 9 * Math.abs(dir(D.LEAD[l])[0])); P.text(l, x, y + (Math.abs(D.LEAD[l]) === 90 ? 3 : 0), { align: "center", base: "middle", bold: true, size: 16 }); }
      const x0 = sm ? 12 : 392, w = (W - x0 - 12 - 12) / 2, y0 = sm ? 352 : 34, h = sm ? 64 : 84, gap = sm ? 28 : 32;
      Ls.forEach((l, i) => { const b = { x: x0 + Math.floor(i / 3) * (w + 12), y: y0 + (i % 3) * (h + gap), w, h }; P.text(l, b.x, b.y - 7, { bold: true }); P.text(size(cs(l)), b.x + w, b.y - 7, { align: "right", size: 14 }); beat(P, b, val(l), 1); });
      const up = Ls.filter((l) => cs(l) > 0.1), dn = Ls.filter((l) => cs(l) < -0.1), fl = Ls.filter((l) => Math.abs(cs(l)) <= 0.1), li = (a) => a.join(", ");
      Bio.caption(this.f, `<strong>The car points to ${clockName(s.a)}${s.a === CAR ? ": a normal heart" : ""}</strong>${up.length ? `Front half, up: ${li(up)}. ` : ""}${dn.length ? `Back half, down: ${li(dn)}. ` : ""}${fl.length ? `On the border, flat: ${li(fl)}.` : ""}`);
    },
  });
  if (clock) Bio.slider(clock, { key: "a", label: "Turn the car to", min: -90, max: 180, step: 15, value: CAR, fmt: clockName });

  /* ---------- 5. six eyes around the chest, seen from the feet ---------- */
  /* angles counted from the left side of the body toward the front; near: how close the electrode is to the thick muscle */
  const CH = { V1: [125, 1], V2: [101, 1.5], V3: [80, 1.6], V4: [45, 2.6], V5: [22, 1.12], V6: [-2, 0.7] }, SEP = 115, BIG = -25;
  const qrs = (k, u) => { const [a, n] = CH[k]; return n * (0.28 * Math.cos((a - SEP) * RAD) * bump(u, 0.34, 0.055) + Math.cos((a - BIG) * RAD) * bump(u, 0.58, 0.07)); };
  Bio.stepper("l-chest", {
    height: (W) => 276 * (W < 600 ? Math.min(1, (W - 60) / 330) : 1.05) + 238,
    steps: [
      { t: "where the eyes are", ms: 900, c: "You look at a slice of the chest from below, from the feet. The front is at the top. The six electrodes lie around the heart, from V1 near the breastbone to V6 at the left side. All of them look at the heart." },
      { t: "first, a small car", ms: 2200, c: "The wall between the ventricles is first. A small car drives toward V1 and V2. They see its front: a small wave up. V6 sees its back: a tiny wave down." },
      { t: "then, the big car", ms: 2800, c: "Now the thick left ventricle follows, and the big car drives to the left side. V1 and V2 see its back: a deep wave down. V5 and V6 see its front: a tall wave up. V3 is near the border: some up, some down." },
      { t: "read from V1 to V6", ms: 900, c: "The same beat, six places. As you walk from V1 to V6, you walk from the back of the big car to its front. So QRS turns from mostly down to mostly up. V4 is the tallest, because it is closest to the thick muscle." },
    ],
    draw(P, k, p) {
      const { c, W } = P, sm = W < 600, z = sm ? Math.min(1, (W - 60) / 330) : 1.05, O = [sm ? W / 2 - 14 * z : W / 2 - 20, 172 * z + 12], A = 158 * z, B = 104 * z, H = [O[0] + 34 * z, O[1] - 22 * z], up = (a) => -a;
      P.ell(...O, A, B, c("panel"), c("ink-2"), 2.5); P.dot(O[0], O[1] + B - 24 * z, 13 * z, c("line")); P.rect(O[0] - 18 * z, O[1] - B + 4, 36 * z, 8, c("line"), null, 4);
      P.text("spine", O[0] + 20 * z, O[1] + B - 18 * z, { size: 14, color: c("ink-2"), halo: false }); P.text("right\nside", O[0] - A + 12, O[1] + 6, { size: 14, halo: false }); P.text("left\nside", O[0] + A - 14, O[1] + 14 * z, { size: 14, align: "right", halo: false }); P.text("front", O[0] - 44 * z, O[1] - B + 26 * z, { size: 14, halo: false, align: "center" }); P.text("back", O[0], O[1] + B + 19, { align: "center", size: 14 });
      const phase = k === 1 ? 1 : k > 1 ? 2 : 0;
      if (phase === 2) halves(P, H, up(BIG), 62 * z);
      P.ctx.save(); P.ctx.translate(...H); P.ctx.rotate(0.45); const m = c("c-muscle");
      P.ell(-22 * z, 0, 33 * z, 32 * z, m); P.ell(-26 * z, 0, 24 * z, 23 * z, c("bg")); P.ell(14 * z, 0, 40 * z, 38 * z, phase === 2 ? c("c-depol") : m); P.ell(16 * z, 0, 20 * z, 19 * z, c("bg"));
      if (phase) P.ctx.save(), P.ctx.beginPath(), P.ctx.rect(-28 * z, -18 * z, 25 * z, 36 * z), P.ctx.clip(), P.ell(14 * z, 0, 40 * z, 38 * z, c("c-depol")), P.ell(16 * z, 0, 20 * z, 19 * z, c("bg")), P.ctx.restore();
      P.ctx.restore();
      const u = k === 1 ? lerp(0.1, 0.42, p) : k === 2 ? lerp(0.42, 1, p) : k > 2 ? 1 : 0;
      if (k === 1) top(P, from(H, up(SEP), lerp(-6, 16, p) * z), up(SEP), 0.52, 1); if (k > 1) top(P, from(H, up(BIG), (k === 2 ? lerp(-8, 14, part(p, 0, 0.7)) : 14) * z), up(BIG), 0.95 * z, 1);
      const seen = (l) => (phase ? Math.cos((CH[l][0] - (phase === 1 ? SEP : BIG)) * RAD) : 0);
      for (const l in CH) {
        const d = dir(up(CH[l][0])), q = [(H[0] - O[0]) / A, (H[1] - O[1]) / B], e = [d[0] / A, d[1] / B], aa = e[0] ** 2 + e[1] ** 2, bb = 2 * (q[0] * e[0] + q[1] * e[1]), cc = q[0] ** 2 + q[1] ** 2 - 1, t = (-bb + Math.sqrt(bb * bb - 4 * aa * cc)) / (2 * aa);
        const on = [H[0] + d[0] * t, H[1] + d[1] * t]; P.line(...on, ...from(on, up(CH[l][0]), 10), c("c-signal"), 7); eye(P, from(on, up(CH[l][0]), 23), up(CH[l][0]) + 180); let [x, y] = from(on, up(CH[l][0]), 45 + 11 * Math.abs(d[0])); if (x > W - 14) [x, y] = l === "V6" ? [x - 32, y + 24] : [W - 14, y - 6]; P.text(l, x, y, { align: "center", base: "middle", bold: true, size: 16 });
      }
      const g = 5, w = (W - 24 - 5 * g) / 6, y0 = O[1] + B + 58, h = 116;
      Object.keys(CH).forEach((l, i) => {
        const b = { x: 12 + i * (w + g), y: y0, w, h }, M = b.y + h * 0.5, r = []; P.text(l, b.x + w / 2, y0 - 7, { align: "center", bold: true }); P.rect(b.x, b.y, w, h, c("panel"), null, 6); P.line(b.x + 2, M, b.x + w - 2, M, c("line"), 1);
        for (let j = 0; j <= 120 * u; j++) r.push([b.x + 3 + (j / 120) * (w - 6), M - qrs(l, j / 120) * h * 0.44]); if (k) P.path(r, c("c-signal"), 3);
        const v = seen(l); if (k) P.text(Math.abs(v) < 0.15 ? "side" : v > 0 ? "front" : "back", b.x + w / 2, y0 + h + 19, { align: "center", size: 14, bold: k > 1 });
      });
      if (k) P.text(phase === 1 ? "What each eye sees of the small car" : "What each eye sees of the big car", W / 2, y0 + h + 40, { align: "center", size: 14, color: c("ink-2") });
    },
  });

  /* ---------- 6. voltages as heights ---------- */
  const VO = { RA: -0.2, LA: 0.3, LL: 1 }, MW = 1.1 / 3, MO = 0.05;
  Bio.stepper("l-stairs", {
    height: 380,
    steps: [
      { t: "three limbs, three heights", ms: 900, c: "Think of each voltage as a height. These are the numbers of slide 50. A lead never tells you one height. It tells you how far you climb from the − to the +." },
      { t: "lead I: right arm to left arm", ms: 1500, c: "From −0.2 up to +0.3. That is a climb of 0.5 mV." },
      { t: "lead III: left arm to left leg", ms: 1500, c: "From +0.3 up to +1.0. That is a climb of 0.7 mV." },
      { t: "lead II: right arm to left leg, in one go", ms: 1900, c: "Two short climbs or one long climb, you end at the same height. So I + III = II: 0.5 + 0.7 = 1.2 mV. This is Einthoven's law." },
      { t: "Wilson: climb from the average", ms: 1700, c: "Now the − is the average of all three limbs, +0.37 mV. The left leg is only 0.63 mV above it. The leg is part of this average, so it pulls the average up toward itself." },
      { t: "Goldberger: take the leg out", ms: 2400, c: "Without the leg, the average of the two arms falls to +0.05 mV. Now the climb is 0.95 mV. That is 1.5 times 0.63: the same shape, 50% larger. This is aVF." },
    ],
    draw(P, k, p) {
      const { c, W } = P, sm = W < 600, x0 = 12, w = W - 24, cw = w / (sm ? 4 : 4.4), Y = (v) => 330 - ((v + 0.45) / 1.6) * 290, q = part(p, 0.1, 0.8), ks = ["RA", "LA", "LL"], sg = c("c-signal"), arrow = (x, a, b, z, lab, faint) => { const e = lerp(a, b, z); P.alpha(faint ? 0.45 : 1, () => { P.line(x, Y(a), x, Y(e) + 8, c("bg"), 9); P.arrow(x, Y(a), x, Y(e), sg, 5, 14); if (z > 0.7) P.text(lab, x + 11, (Y(a) + Y(b)) / 2 + 5, { bold: true, size: 16 }); }); };
      ks.forEach((e, i) => { const x = x0 + i * cw, out = k === 5 && e === "LL", y = Y(VO[e]); P.rect(x, y, cw, 330 - y, c("panel-2")); P.line(x, y, x + cw, y, c("ink"), 4); if (k === 4 || (k === 5 && !out)) P.dot(x + cw * 0.5, y, 6, c("ink"), c("bg"), 2); P.text(e, x + 8, 350, { bold: true, size: 16 }); P.text(`${sgn(VO[e], 1)}${sm ? "" : " mV"}`, x + 8, 370, {}); });
      const y = Y(0); P.line(x0, y, x0 + w, y, c("ink-2"), 1, [2, 4]); P.text("0 mV", x0 + w, y - 6, { size: 14, align: "right", color: c("ink-2") });
      if (k > 0 && k < 4) arrow(x0 + cw, VO.RA, VO.LA, k > 1 ? 1 : q, "I  0.5"); if (k > 1 && k < 4) arrow(x0 + 2 * cw, VO.LA, VO.LL, k > 2 ? 1 : q, "III  0.7");
      const X = x0 + 3 * cw + (sm ? 12 : 26);
      if (k === 3) { P.line(x0, Y(VO.RA), X, Y(VO.RA), c("ink"), 1.5, [5, 4]); P.line(x0 + 3 * cw, Y(1), X, Y(1), c("ink"), 1.5, [5, 4]); arrow(X, VO.RA, VO.LL, q, "II  1.2"); }
      if (k > 3) {
        const m = k === 4 ? MW : lerp(MW, MO, part(p, 0.1, 0.45)); P.line(x0 + 3 * cw, Y(1), X + (k > 4 && !sm ? 90 : 0), Y(1), c("ink"), 1.5, [5, 4]);
        P.line(x0, Y(m), k > 4 ? x0 + 2 * cw : X, Y(m), sg, 3, [9, 5]); if (k > 4) P.line(x0 + 2 * cw, Y(m), X, Y(m), c("ink"), 1.5, [5, 4]);
        P.text(k === 4 ? "average of all three" : "average of the two arms", x0 + 6, Y(m) - 9, { size: 14, bold: true });
        if (k === 4) arrow(X, MW, 1, q, "0.63"); else { const z = part(p, 0.5, 0.95); if (!sm) arrow(X + 84, MW, 1, 1, "0.63", true); arrow(X, MO, 1, z, "0.95"); }
      }
    },
  });
})();
