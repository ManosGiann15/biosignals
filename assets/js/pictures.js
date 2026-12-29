/* Drawings in SVG as text. They use the site colors, so they follow light and dark mode.
   Used by the exercises; works in the browser (Pics) and in node (tests). */
(function () {
"use strict";
const r1 = (v) => Math.round(v * 10) / 10;
const pathOf = (p, close) => "M" + p.map((q) => q.map(r1).join(" ")).join("L") + (close ? "Z" : "");
const bez = (a, b, c, d, n = 14) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, u = 1 - t; return [0, 1].map((k) => u * u * u * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t * t * t * d[k]); });
const text = (s, x, y, o = {}) => `<text x="${r1(x)}" y="${r1(y)}" font-size="${o.size || 15}"${o.bold ? ' font-weight="700"' : ""}${o.a ? ` text-anchor="${o.a}"` : ""} fill="${o.fill || "var(--ink)"}"${o.rot ? ` transform="rotate(${o.rot} ${r1(x)} ${r1(y)})"` : ""}>${s}</text>`;
const svg = (w, h, label, body, max) => `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${label}"${max ? ` style="max-width:${max}px"` : ""}>${body}</svg>`;
const line = (x1, y1, x2, y2, c = "var(--ink)", w = 2, extra = "") => `<path d="M${r1(x1)} ${r1(y1)}L${r1(x2)} ${r1(y2)}" stroke="${c}" stroke-width="${w}" fill="none"${extra}/>`;
const arrow = (x1, y1, x2, y2, c = "var(--ink)", w = 2.4) => { const a = Math.atan2(y2 - y1, x2 - x1), k = 8; return line(x1, y1, x2, y2, c, w) + `<path d="${pathOf([[x2, y2], [x2 - k * Math.cos(a - 0.5), y2 - k * Math.sin(a - 0.5)], [x2 - k * Math.cos(a + 0.5), y2 - k * Math.sin(a + 0.5)]], true)}" fill="${c}"/>`; };

/* ---------- heart, six stages ---------- */
const REST = "var(--panel)", DE = "var(--c-depol)", RE = "var(--c-repol)", INK = "var(--ink)";
const outer = [...bez([30, 62], [26, 98], [62, 132], [96, 138]), ...bez([96, 138], [126, 126], [138, 92], [130, 62])];
const rv = [...bez([44, 70], [44, 92], [60, 110], [80, 122]), ...bez([80, 122], [76, 100], [73, 86], [72, 70])];
const lv = [...bez([90, 70], [90, 92], [92, 110], [99, 122]), ...bez([99, 122], [113, 112], [118, 92], [115, 70])];
const ra = [...bez([30, 58], [18, 30], [40, 14], [58, 21]), ...bez([58, 21], [74, 27], [78, 44], [76, 58])];
const la = [...bez([82, 58], [80, 40], [88, 24], [106, 21]), ...bez([106, 21], [128, 18], [138, 40], [130, 58])];
const fillP = (p, f, s = "none", w = 0) => `<path d="${pathOf(p, true)}" fill="${f}" stroke="${s}" stroke-width="${w}"/>`;
const SAY = ["", "only the right atrium is depolarized, starting at the SA node", "both atria are depolarized, the ventricles are at rest", "the atria repolarize, the septum and the apex are depolarized", "the ventricles are completely depolarized", "the apex repolarizes, the rest of the ventricles is still depolarized", "the ventricles are completely repolarized"];
function heart(st, label) {
  const apex = outer.filter((p) => p[1] > 104), vent = st === 4 || st === 5 ? DE : st === 6 ? RE : REST;
  let b = fillP(outer, vent);
  if (st === 3) b += fillP([[72, 62], [90, 62], [93, 104], ...apex.filter((p) => p[1] > 118).reverse(), [74, 104]], DE);
  if (st === 5) b += fillP(apex, RE);
  b += fillP(rv, "var(--bg)", INK, 1.2) + fillP(lv, "var(--bg)", INK, 1.2) + fillP(outer, "none", INK, 2);
  b += fillP(ra, st === 1 || st === 2 ? DE : st === 3 ? RE : REST, INK, 2) + fillP(la, st === 2 ? DE : st === 3 ? RE : REST, INK, 2);
  if (st === 1) b += arrow(42, 32, 66, 40, INK, 2) + arrow(39, 35, 46, 51, INK, 2);
  if (st === 1) b += `<circle cx="38" cy="30" r="4.5" fill="var(--c-nerve)" stroke="${INK}" stroke-width="1.5"/>`;
  if (st === 2) b += `<circle cx="79" cy="60" r="5.5" fill="var(--c-nerve)" stroke="${INK}" stroke-width="1.5"/>`;
  if (st === 3) b += arrow(81, 68, 85, 116, INK, 2);
  b += text(label, 6, 24, { size: 21, bold: true });
  return svg(160, 146, `Heart ${label}: ${SAY[st]}`, b);
}
const wave = (t) => 9 * Math.exp(-0.5 * ((t - 30) / 5) ** 2) - 5 * Math.exp(-0.5 * ((t - 61) / 1.6) ** 2) + 36 * Math.exp(-0.5 * ((t - 66) / 2) ** 2) - 8 * Math.exp(-0.5 * ((t - 71.5) / 1.8) ** 2) + 12 * Math.exp(-0.5 * ((t - 112) / 7) ** 2);
const SPAN = [0, [14, 46], [46, 58], [58, 76], [76, 92], [92, 132], [132, 154]];
function mini(st) {
  const pts = (a, b) => { const o = []; for (let t = a; t <= b; t += 1) o.push([t, 46 - wave(t)]); return o; }, [a, b] = SPAN[st];
  return svg(160, 62, "ECG with the part that belongs to picture " + st + " marked", `<rect x="${a}" y="4" width="${b - a}" height="54" rx="3" fill="var(--panel)" stroke="var(--control)"/><path d="${pathOf(pts(6, 154))}" fill="none" stroke="var(--ink-2)" stroke-width="1.6"/><path d="${pathOf(pts(a, b))}" fill="none" stroke="var(--c-signal)" stroke-width="4" stroke-linejoin="round"/>`);
}
const key = `<p class="svg-key"><span><i style="background:${REST}"></i>at rest</span> <span><i style="background:${DE}"></i>depolarized</span> <span><i style="background:${RE}"></i>repolarizing or just repolarized</span></p>`;

/* ---------- ECG on millimeter paper: 1 mm = 6 units ---------- */
function strip(R, rh, label) {
  const W = 56, H = 24, u = 6, base = 18; let b = "", s = "", g = "";
  for (let i = 0; i <= W; i++) (i % 5 ? (s += `M${i * u} 0V${H * u}`) : (g += `M${i * u} 0V${H * u}`));
  for (let i = 0; i <= H; i++) (i % 5 === 3 ? (g += `M0 ${i * u}H${W * u}`) : (s += `M0 ${i * u}H${W * u}`));
  b += `<path d="${s}" stroke="var(--line)" stroke-width=".8" fill="none"/><path d="${g}" stroke="var(--control)" stroke-width="1.3" fill="none"/>`;
  const G = (t, c, w) => Math.exp(-0.5 * ((t - c) / w) ** 2), pts = [];
  const y = (t) => R.reduce((v, c) => v + 1.4 * G(t, c - 4.2, 0.7) - 1 * G(t, c - 1, 0.25) - 2.4 * G(t, c + 1, 0.3) + 2.8 * G(t, c + 7, 1.2), 0);
  for (let t = 0; t <= W; t += 0.2) pts.push([t * u, (base - y(t)) * u]);
  const all = pts.filter(([x]) => !R.some((c) => Math.abs(x / u - c) < 0.75));
  R.forEach((c) => all.push([c * u, (base - rh) * u])); all.sort((p, q) => p[0] - q[0]);
  b += `<path d="${pathOf(all)}" fill="none" stroke="var(--ink)" stroke-width="2.2" stroke-linejoin="round"/>`;
  return svg(W * u, H * u, label, b, 620);
}

/* ---------- Granger causality over frequency ---------- */
/* strong: true direction from the second name to the first; weak: both ways, the same one stays larger */
function granger(kind, rev, n = ["1", "2"], flip = false) {
  const x0 = 46, y0 = 158, w = 236, h = 108, hill = (f, a, s) => a * Math.exp(-0.5 * ((f - 41) / s) ** 2), wig = (f, k) => 1 + 0.1 * Math.sin(f * 0.9 + k) + 0.06 * Math.sin(f * 2.3 + k);
  let big = kind === "weak" ? [(f) => hill(f, 0.185, 8) + 0.014, (f) => hill(f, 0.075, 8) + 0.006] : [(f) => hill(f, rev ? 0.112 : 0.074, 8) + 0.004, () => 0.002];
  const mx = kind === "weak" ? 0.25 : rev ? 0.15 : 0.1;
  /* index 0: a→b, index 1: b→a */
  let top = kind === "strong" && rev ? 0 : 1; if (flip) top = 1 - top;
  const C = ["var(--c-xi)", "var(--c-xj)"], names = [`${n[0]} → ${n[1]}`, `${n[1]} → ${n[0]}`];
  let b = "";
  for (const v of [0, mx / 2, mx]) { const y = y0 - (v / mx) * h; b += line(x0, y, x0 + w, y, "var(--line)", 1) + text(v ? String(Math.round(v * 1000) / 1000) : "0", x0 - 6, y + 5, { size: 13, a: "end", fill: "var(--ink-2)" }); }
  for (const f of [0, 20, 40, 60, 80, 100]) b += text(f, x0 + (f / 100) * w, y0 + 17, { size: 13, a: "middle", fill: "var(--ink-2)" });
  b += line(x0, y0, x0 + w, y0, INK, 2) + line(x0, y0 - h, x0, y0, INK, 2) + text("frequency (Hz)", x0 + w / 2, y0 + 36, { size: 14, a: "middle" });
  [0, 1].forEach((i) => { const f = i === top ? big[0] : big[1], p = []; for (let q = 0; q <= 100; q += 2) p.push([x0 + (q / 100) * w, y0 - (Math.min(mx, f(q) * wig(q, i * 2 + (rev ? 1 : 0))) / mx) * h]); b += `<path d="${pathOf(p)}" fill="none" stroke="${C[i]}" stroke-width="2.6" stroke-linejoin="round"${i ? "" : ' stroke-dasharray="7 4"'}/>`; });
  b += text(rev ? "Time reversed" : "Forward time", 6, 18, { size: 16, bold: true });
  [0, 1].forEach((i) => { const x = 130 + i * 84; b += line(x, 13, x + 24, 13, C[i], 3, i ? "" : ' stroke-dasharray="7 4"') + text(names[i], x + 29, 18, { size: 14 }); });
  const t = names[top], o = names[1 - top];
  return svg(300, 198, `Granger causality over frequency, ${rev ? "time reversed" : "forward time"}: ${t} has a high peak near 40 Hz, ${o} ${kind === "weak" ? "has a lower peak at the same place" : "is almost zero"}`, b);
}

/* ---------- patient, scanner, plane E ---------- */
/* axis: the axis at a right angle to plane E */
function scene(axis = "z") {
  const sk = "var(--panel)", ln = "var(--ink)", pl = (d) => `<path d="${d}" fill="var(--c-rf)" fill-opacity=".28" stroke="var(--c-rf)" stroke-width="2.4"/>`;
  let b = `<path d="M262 14H352V186H262Z" fill="${sk}" stroke="${ln}" stroke-width="2"/><ellipse cx="300" cy="104" rx="26" ry="52" fill="var(--bg)" stroke="${ln}" stroke-width="2"/>`;
  b += `<path d="M14 150H292L306 128H36Z" fill="${sk}" stroke="${ln}" stroke-width="2"/>`;
  b += `<g fill="var(--bg)" stroke="${ln}" stroke-width="2"><rect x="50" y="120" width="112" height="13" rx="6"/><rect x="44" y="129" width="118" height="13" rx="6"/><rect x="152" y="108" width="84" height="33" rx="14"/><rect x="168" y="124" width="58" height="11" rx="5"/><circle cx="254" cy="122" r="15"/></g>`;
  b += { z: pl("M98 166V92L124 66V140Z") + text("plane E", 111, 56, { size: 17, bold: true, a: "middle" }), x: pl("M34 92H254V160H34Z") + text("plane E", 144, 82, { size: 17, bold: true, a: "middle" }), y: pl("M22 138H250L280 112H52Z") + text("plane E", 144, 100, { size: 17, bold: true, a: "middle" }) }[axis];
  const ox = 196, oy = 196; b += arrow(ox, oy, ox + 56, oy) + arrow(ox, oy, ox, oy - 38) + arrow(ox, oy, ox - 22, oy + 20) + text("z", ox + 62, oy + 5, { size: 17, bold: true }) + text("y", ox + 7, oy - 28, { size: 17, bold: true }) + text("x", ox - 38, oy + 25, { size: 17, bold: true }) + text("(0,0,0)", ox + 8, oy + 20, { size: 14 });
  b += text("scanner", 307, 34, { size: 15, a: "middle" });
  const where = { z: "stands upright and cuts the legs. It contains the directions x and y.", x: "stands upright along the body, from the feet to the head. It contains the directions y and z.", y: "lies flat, parallel to the table. It contains the directions x and z." }[axis];
  return svg(360, 226, `A patient lies on the table along the z axis, head in the scanner. y points up, x to the side. Plane E ${where}`, b, 480);
}

/* ---------- the GLM with 5 EVs as matrices ---------- */
function glm(K = 5) {
  let b = ""; const wX = 38 + 34 * K, xB = 58 + wX + 8, xP = xB + 43, xE = xB + 54, W = xE + 36;
  const br = (x, w, t, h) => `<path d="M${x + 7} ${t}H${x}V${t + h}H${x + 7}M${x + w - 7} ${t}H${x + w}V${t + h}H${x + w - 7}" fill="none" stroke="var(--ink)" stroke-width="2"/>`;
  const sub = (x, y, a, k) => `<text x="${x}" y="${y}" font-size="16" text-anchor="middle" fill="var(--ink)">${a}<tspan font-size="13.5" dy="4">${k}</tspan></text>`;
  const col = (x, top, bot) => { [["1", 38], ["2", 74], ["⋮", 128], ["n", 176]].forEach(([k, yy]) => (b += k === "⋮" ? text("⋮", x, yy, { size: 18, a: "middle" }) : sub(x, yy, top, k + (bot || "")))); };
  b += br(4, 32, 14, 178); col(20, "y"); b += text("=", 47, 108, { size: 20, a: "middle" });
  b += br(58, wX, 14, 178); [38, 74, 176].forEach((yy) => (b += text("1", 74, yy, { size: 16, a: "middle" }))); b += text("⋮", 74, 128, { size: 18, a: "middle" });
  for (let k = 1; k <= K; k++) col(74 + k * 34, "X", k);
  b += br(xB, 32, 14, 178); for (let i = 0; i <= K; i++) b += sub(xB + 16, r1(33 + (i * 150) / K), "β", i);
  b += text("+", xP, 108, { size: 20, a: "middle" }) + br(xE, 32, 14, 178); col(xE + 16, "ε");
  [["y", 20, "n × 1"], ["X", 58 + wX / 2, `n × ${K + 1}`], ["β", xB + 16, `${K + 1} × 1`], ["ε", xE + 16, "n × 1"]].forEach(([t, x, z]) => (b += text(t, x, 214, { size: 17, bold: true, a: "middle" }) + text(z, x, 233, { size: 15, a: "middle", fill: "var(--ink-2)" })));
  return svg(W, 238, `The column y equals the matrix X times the column beta plus the column epsilon. X has a first column of ones and ${K} columns for the explanatory variables. beta has ${K + 1} rows, from beta 0 to beta ${K}.`, b, 560);
}

/* ---------- plots for the exercises ---------- */
/* one or more curves in a frame. xs, ys: ticks [value, label] */
function plot(o) {
  const w = o.w || 340, h = o.h || 200, L = o.left ?? 46, T = 12, B = o.xl || o.xs ? 42 : 8, iw = w - L - 24, ih = h - T - B, X = (v) => L + ((v - o.x[0]) / (o.x[1] - o.x[0])) * iw, Y = (v) => T + ih - ((v - o.y[0]) / (o.y[1] - o.y[0])) * ih;
  let b = `<rect x="${L}" y="${T}" width="${iw}" height="${ih}" fill="var(--panel)"/>`;
  (o.gx || []).forEach((v) => (b += line(X(v), T, X(v), T + ih, "var(--line)", 1))); (o.gy || []).forEach((v) => (b += line(L, Y(v), L + iw, Y(v), "var(--line)", 1)));
  (o.xs || []).forEach(([v, s]) => (b += line(X(v), T + ih, X(v), T + ih + 4, INK, 1.2) + text(s ?? v, X(v), T + ih + 18, { size: 13, a: "middle", fill: "var(--ink-2)" })));
  (o.ys || []).forEach(([v, s]) => (b += text(s ?? v, L - 6, Y(v) + 5, { size: 13, a: "end", fill: "var(--ink-2)" })));
  if (o.zero) b += line(L, Y(0), L + iw, Y(0), "var(--control)", 1.4);
  b += o.c.map((c) => `<path d="${pathOf(c.p.map(([x, y]) => [X(x), Y(y)]))}${c.fill ? `L${r1(X(c.p.at(-1)[0]))} ${r1(Y(0))}L${r1(X(c.p[0][0]))} ${r1(Y(0))}Z` : ""}" fill="${c.fill ? c.col : "none"}"${c.fill ? ' fill-opacity=".22"' : ""} stroke="${c.col}" stroke-width="${c.sw || 2.4}" stroke-linejoin="round"/>`).join("");
  b += line(L, T + ih, L + iw, T + ih, INK, 1.8) + line(L, T, L, T + ih, INK, 1.8);
  if (o.xl) b += text(o.xl, L + iw / 2, h - 5, { size: 14, a: "middle" });
  if (o.name) b += o.outside ? text(o.name, 4, T + ih / 2 + 6, { size: 17, bold: true }) : text(o.name, L + iw - 8, T + 20, { size: 17, bold: true, a: "end" });
  return svg(w, h, o.label, b, o.max || 560);
}
/* a recording without axes: values at equal distances */
const trace = (y, lim, label, sec) => plot({ label, h: 128, left: 12, x: [0, sec], y: lim, xs: Array.from({ length: Math.floor(sec) + 1 }, (_, i) => [i, i ? i + " s" : ""]).slice(0, Math.floor(sec) + (sec % 1 ? 1 : 0)), c: [{ p: y.map((v, i) => [(i / (y.length - 1)) * sec, Math.max(lim[0], Math.min(lim[1], v))]), col: "var(--c-signal)", sw: 1.7 }] });

const HEAD = (() => { const g = (d) => [0.8 * Math.sin((d * Math.PI) / 180), -0.8 * Math.cos((d * Math.PI) / 180)]; return { Fz: [0, -0.4], Cz: [0, 0], Pz: [0, 0.4], C3: [-0.4, 0], C4: [0.4, 0], F3: [-0.37, -0.43], F4: [0.37, -0.43], P3: [-0.37, 0.43], P4: [0.37, 0.43], Fp1: g(-18), Fp2: g(18), F7: g(-54), F8: g(54), T3: g(-90), T4: g(90), T5: g(-126), T6: g(126), O1: g(-162), O2: g(162) }; })();
function headMap(on) {
  const cx = 130, cy = 128, R = 104; let b = `<path d="M116 28L130 8L144 28" fill="none" stroke="${INK}" stroke-width="2"/><path d="M27 110C12 112 12 144 27 146M233 110C248 112 248 144 233 146" fill="none" stroke="${INK}" stroke-width="2"/><circle cx="${cx}" cy="${cy}" r="${R}" fill="var(--panel)" stroke="${INK}" stroke-width="2"/>`;
  for (const [k, [x, y]] of Object.entries(HEAD)) b += `<circle cx="${r1(cx + x * R)}" cy="${r1(cy + y * R)}" r="${k === on ? 11 : 6}" fill="${k === on ? "var(--c-signal)" : "var(--bg)"}" stroke="${INK}" stroke-width="${k === on ? 2.5 : 1.3}"/>`;
  const [x, y] = HEAD[on]; b += text("nose", 152, 20, { size: 14 });
  return svg(260, 240, `Head from above, nose at the top. The marked electrode is ${y < -0.6 ? "at the very front" : y < -0.2 ? "in the front" : y > 0.6 ? "at the very back" : y > 0.2 ? "behind the middle" : "at the height of the ears"}, ${x < -0.6 ? "far out on the person's left" : x < 0 ? "on the person's left" : x > 0.6 ? "far out on the person's right" : x > 0 ? "on the person's right" : "on the midline"}`, b, 300);
}
/* network: edges [i, j]; nodes A, B, C … on a ring */
const AZ = "ABCDEFGH";
function graph(n, edges) {
  const P = Array.from({ length: n }, (_, i) => { const a = (2 * Math.PI * i) / n - Math.PI / 2 + 0.2; return [150 + 112 * Math.cos(a), 112 + 86 * Math.sin(a)]; });
  return svg(300, 224, "Network with the connections " + edges.map(([a, b]) => AZ[a] + "–" + AZ[b]).join(", "), edges.map(([a, b]) => line(...P[a], ...P[b], "var(--c-link)", 2.6)).join("") + P.map(([x, y], i) => `<circle cx="${r1(x)}" cy="${r1(y)}" r="17" fill="var(--bg)" stroke="var(--c-link)" stroke-width="2.6"/>` + text(AZ[i], x, y + 6, { size: 17, bold: true, a: "middle" })).join(""), 400);
}
function matrix(A) {
  const s = 40, n = A.length, x = 34, y = 30; let b = "";
  A.forEach((r, i) => { b += text(AZ[i], x - 14, y + i * s + 26, { size: 16, bold: true, a: "middle" }) + text(AZ[i], x + i * s + s / 2, y - 9, { size: 16, bold: true, a: "middle" }); r.forEach((v, j) => (b += `<rect x="${x + j * s}" y="${y + i * s}" width="${s}" height="${s}" fill="${v ? "var(--panel-2)" : "var(--bg)"}" stroke="var(--control)"/>` + text(v, x + j * s + s / 2, y + i * s + 26, { size: 17, a: "middle" }))); });
  return svg(x + n * s + 4, y + n * s + 4, "Adjacency matrix with weights. " + A.map((r, i) => `Row ${AZ[i]}: ${r.join(", ")}`).join(". "), b, 330);
}

const Pics = { heart, mini, key, strip, granger, scene, glm, plot, trace, headMap, HEAD, graph, matrix, AZ, svg, line, text };
if (typeof module !== "undefined") module.exports = Pics; else window.Pics = Pics;
})();
