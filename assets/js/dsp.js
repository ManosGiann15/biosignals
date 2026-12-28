/* Signal processing used by the figures. Pure functions, no DOM:
   also loadable from Node (see tests/check.js). */
(function (g) {
  "use strict";
  const D = {};

  /* repeatable random numbers, so a figure looks the same on every visit */
  D.rng = function (seed) {
    let a = seed >>> 0;
    const u = () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    u.normal = () => Math.sqrt(-2 * Math.log(1 - u())) * Math.cos(2 * Math.PI * u());
    return u;
  };

  D.mean = (x) => x.reduce((s, v) => s + v, 0) / x.length;
  D.rms = (x) => Math.sqrt(x.reduce((s, v) => s + v * v, 0) / x.length);
  D.p2p = (x) => { let a = Infinity, b = -Infinity; for (const v of x) { if (v < a) a = v; if (v > b) b = v; } return b - a; };
  D.fullWave = (x) => x.map(Math.abs);
  D.halfWave = (x) => x.map((v) => (v > 0 ? v : 0));

  /* centred moving average over n samples */
  D.movingAverage = function (x, n) {
    const h = Math.floor(n / 2), c = new Float64Array(x.length + 1);
    for (let i = 0; i < x.length; i++) c[i + 1] = c[i] + x[i];
    return Array.from(x, (_, i) => {
      const a = Math.max(0, i - h), b = Math.min(x.length, i + h + 1);
      return (c[b] - c[a]) / (b - a);
    });
  };
  D.movingRms = (x, n) => D.movingAverage(x.map((v) => v * v), n).map((v) => Math.sqrt(Math.max(0, v)));

  /* running area under the curve */
  D.integrate = function (x, fs) { let s = 0; return x.map((v) => (s += v / fs)); };

  /* second-order Butterworth, run forwards then backwards (no delay) */
  function biquad(x, b, a) {
    const y = new Array(x.length);
    let x1 = x[0], x2 = x[0], y1 = 0, y2 = 0;
    const dc = (b[0] + b[1] + b[2]) / (1 + a[0] + a[1]);
    y1 = y2 = x[0] * dc;
    for (let i = 0; i < x.length; i++) {
      const v = b[0] * x[i] + b[1] * x1 + b[2] * x2 - a[0] * y1 - a[1] * y2;
      x2 = x1; x1 = x[i]; y2 = y1; y1 = v; y[i] = v;
    }
    return y;
  }
  function coeffs(type, fc, fs) {
    const w = Math.tan((Math.PI * fc) / fs), n = 1 / (1 + Math.SQRT2 * w + w * w);
    const a = [2 * (w * w - 1) * n, (1 - Math.SQRT2 * w + w * w) * n];
    return type === "low" ? [[w * w * n, 2 * w * w * n, w * w * n], a] : [[n, -2 * n, n], a];
  }
  D.filter = function (x, type, fc, fs) {
    const [b, a] = coeffs(type, fc, fs);
    return biquad(biquad(x, b, a).reverse(), b, a).reverse();
  };
  D.bandpass = (x, lo, hi, fs) => D.filter(D.filter(x, "high", lo, fs), "low", hi, fs);

  /* radix-2 FFT, in place */
  D.fft = function (re, im) {
    const n = re.length;
    for (let i = 1, j = 0; i < n; i++) {
      let bit = n >> 1;
      for (; j & bit; bit >>= 1) j ^= bit;
      j ^= bit;
      if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; }
    }
    for (let len = 2; len <= n; len <<= 1) {
      const ang = (-2 * Math.PI) / len;
      for (let i = 0; i < n; i += len)
        for (let k = 0; k < len / 2; k++) {
          const c = Math.cos(ang * k), s = Math.sin(ang * k), p = i + k, q = p + len / 2;
          const tr = re[q] * c - im[q] * s, ti = re[q] * s + im[q] * c;
          re[q] = re[p] - tr; im[q] = im[p] - ti; re[p] += tr; im[p] += ti;
        }
    }
  };

  /* power spectral density by Welch's method (averaged, 50% overlap, Hann window) */
  D.psd = function (x, fs, n = 512) {
    const p = new Array(n / 2 + 1).fill(0);
    let count = 0, wss = 0;
    const w = Array.from({ length: n }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / n));
    for (const v of w) wss += v * v;
    for (let s = 0; s + n <= x.length; s += n / 2) {
      const seg = x.slice(s, s + n), m = D.mean(seg);
      const re = seg.map((v, i) => (v - m) * w[i]), im = new Array(n).fill(0);
      D.fft(re, im);
      for (let k = 0; k <= n / 2; k++) p[k] += (re[k] * re[k] + im[k] * im[k]) * (k && k < n / 2 ? 2 : 1);
      count++;
    }
    return { f: p.map((_, k) => (k * fs) / n), p: p.map((v) => v / (count * fs * wss)) };
  };
  D.meanFreq = (s) => s.f.reduce((a, f, i) => a + f * s.p[i], 0) / s.p.reduce((a, v) => a + v, 0);
  D.medianFreq = function (s) {
    const half = s.p.reduce((a, v) => a + v, 0) / 2;
    let c = 0;
    for (let i = 0; i < s.p.length; i++) {
      if (c + s.p[i] >= half) return s.f[i] + ((half - c) / s.p[i] - 0.5) * (s.f[1] - s.f[0]);
      c += s.p[i];
    }
  };

  /* size of a Morlet wavelet's match at one frequency, for every time */
  D.wavelet = function (x, fs, freq, cycles = 6) {
    const sd = cycles / (2 * Math.PI * freq), h = Math.ceil(3 * sd * fs);
    const wr = [], wi = [];
    let norm = 0;
    for (let k = -h; k <= h; k++) {
      const t = k / fs, e = Math.exp((-t * t) / (2 * sd * sd));
      wr.push(e * Math.cos(2 * Math.PI * freq * t)); wi.push(e * Math.sin(2 * Math.PI * freq * t)); norm += e;
    }
    return (i) => {
      let a = 0, b = 0;
      for (let k = -h; k <= h; k++) { const v = x[i + k]; if (v !== undefined) { a += v * wr[k + h]; b += v * wi[k + h]; } }
      return (2 * Math.hypot(a, b)) / norm;
    };
  };

  /* ---- muscle model ----
     A travelling action potential is modelled as three point sources (a
     "tripole", Rosenfalck's values) that start at the junction, run to both
     ends of the fibre and stop there. The voltage at an electrode is the sum of
     source / distance. Lengths in mm, time in ms, speed in mm/ms (= m/s). */
  const POLES = [[24.6, 0], [-35.4, 2.1], [10.8, 6.9]];
  D.fibrePotential = function (t, zElec, depth, o) {
    let v = 0;
    for (const dir of [1, -1]) {
      const end = dir > 0 ? o.len - o.nmj : o.nmj;
      for (const [q, back] of POLES) {
        const s = Math.min(Math.max(o.v * t - back * (o.stretch || 1), 0), end);
        v += q / Math.hypot(o.nmj + dir * s - zElec, depth);
      }
    }
    return v;
  };
  D.sfap = (t, e1, e2, depth, o) => D.fibrePotential(t, e1, depth, o) - D.fibrePotential(t, e2, depth, o);

  /* one motor unit: fibres at slightly different depths, junctions and speeds */
  D.makeUnit = function (seed, nFibres, depth, spread = 1) {
    const r = D.rng(seed);
    return Array.from({ length: nFibres }, () => ({
      depth: depth + (r() - 0.5) * 3 * spread,
      nmj: 40 + (r() - 0.5) * 9 * spread, len: 120, v: 4 + (r() - 0.5) * 0.7 * spread,
    }));
  };
  /* its action potential, sampled at fs (Hz) for ms milliseconds */
  D.muap = function (unit, fs, ms, e1 = 65, e2 = 85, slow = 1) {
    const n = Math.round((ms * fs) / 1000), y = new Array(n).fill(0);
    for (const f of unit)
      for (let i = 0; i < n; i++) y[i] += D.sfap((i * 1000) / fs, e1, e2, f.depth, { ...f, v: f.v * slow });
    return y;
  };
  /* firing times in seconds, with natural irregularity */
  D.firing = function (rate, dur, seed, start = 0) {
    const r = D.rng(seed), out = [];
    for (let t = start + r() / rate; t < dur; t += Math.max(0.4, 1 + 0.15 * r.normal()) / rate) out.push(t);
    return out;
  };
  D.addTrain = function (y, shape, times, fs, gain = 1) {
    for (const t of times) {
      const k = Math.round(t * fs);
      for (let i = 0; i < shape.length && k + i < y.length; i++) y[k + i] += gain * shape[i];
    }
    return y;
  };

  /* EMG as the sum of many motor units. drive(t) in 0..1 switches units on:
     small units first, bigger ones later, each firing faster as drive grows. */
  D.simulateEmg = function (o) {
    const { fs, dur, units = 30, seed = 1, drive, slow = 1 } = o;
    const r = D.rng(seed), n = Math.round(fs * dur), y = new Array(n).fill(0);
    for (let u = 0; u < units; u++) {
      const size = u / (units - 1), thr = 0.75 * size;
      const shape = D.muap(D.makeUnit(seed * 100 + u, 6, 7 + 5 * r(), 1.2), fs, 40 / slow, 65, 85, slow);
      const gain = (0.35 + 1.5 * size) * (r() < 0.5 ? 1 : -1);
      let t = r() * 0.1;
      while (t < dur) {
        const d = drive(t);
        if (d > thr) {
          D.addTrain(y, shape, [t], fs, gain);
          t += Math.max(0.4, 1 + 0.18 * r.normal()) / (8 + 22 * (d - thr));
        } else t += 0.01;
      }
    }
    return y;
  };

  /* ---- heart model ---- */
  /* smooth curve through [x, y] points that never overshoots them */
  D.curve = function (pts) {
    const n = pts.length, d = [], m = [];
    for (let i = 0; i < n - 1; i++) d.push((pts[i + 1][1] - pts[i][1]) / (pts[i + 1][0] - pts[i][0]));
    for (let i = 0; i < n; i++) m.push(i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : (2 * d[i - 1] * d[i]) / (d[i - 1] + d[i]));
    return (x) => {
      if (x <= pts[0][0]) return pts[0][1];
      if (x >= pts[n - 1][0]) return pts[n - 1][1];
      let i = 0; while (x > pts[i + 1][0]) i++;
      const h = pts[i + 1][0] - pts[i][0], t = (x - pts[i][0]) / h, a = t * t * (3 - 2 * t);
      return pts[i][1] * (1 - a) + pts[i + 1][1] * a + h * (t * (1 - t) * (1 - t) * m[i] - t * t * (1 - t) * m[i + 1]);
    };
  };

  /* One heartbeat as five bell-shaped waves. Times in s from the R peak, height in mV
     (typical lead II), direction in degrees in the frontal plane. Together they give
     PR = 0.16 s, QT = 0.35 s and R to S = 1 mV, the normal values of the lecture. */
  D.WAVES = {
    P: { t: -0.145, sd: 0.02, a: 0.15, dir: 55 },
    Q: { t: -0.026, sd: 0.0045, a: -0.09, dir: 40 },
    R: { t: 0, sd: 0.0095, a: 0.86, dir: 60 },
    S: { t: 0.026, sd: 0.0065, a: -0.17, dir: 75 },
    T: { t: 0.225, sd: 0.036, a: 0.25, dir: 50 },
  };
  /* o.gain scales single waves, o.rr shortens the T wave's delay in fast rhythms */
  D.ecgBeat = function (t, o = {}) {
    const k = o.rr ? Math.min(1.15, Math.sqrt(o.rr / 0.8)) : 1;
    let v = 0;
    for (const w in D.WAVES) {
      const W = D.WAVES[w], g = o.gain && o.gain[w] != null ? o.gain[w] : 1, late = w === "T" ? k : 1;
      v += g * W.a * Math.exp(-0.5 * ((t - W.t * late) / (W.sd * late)) ** 2);
    }
    return v;
  };
  /* beats: times of the R peaks in s */
  D.ecg = function (fs, dur, beats, o = {}) {
    const y = new Array(Math.round(fs * dur)).fill(0);
    beats.forEach((b, j) => {
      const rr = o.rr || (beats[j + 1] ?? b + (b - (beats[j - 1] ?? b - 0.8))) - b;
      for (let i = Math.max(0, Math.floor((b - 0.3) * fs)); i < Math.min(y.length, (b + 0.5) * fs); i++) y[i] += D.ecgBeat(i / fs - b, { ...o, rr });
    });
    return y;
  };
  /* The six limb leads. In the frontal plane a lead reads the part of the heart's
     arrow (size e, angle deg) that points along it; lead I is 0 degrees, down is 90. */
  D.LEAD = { I: 0, II: 60, III: 120, aVR: -150, aVL: -30, aVF: 90 };
  D.leadValue = (lead, e, deg) => (lead[0] === "a" ? Math.sqrt(3) / 2 : 1) * e * Math.cos(((deg - D.LEAD[lead]) * Math.PI) / 180);
  /* the same leads from the three limb voltages */
  D.limbLeads = function (ra, la, ll) {
    const w = (ra + la + ll) / 3;
    return { I: la - ra, II: ll - ra, III: ll - la, W: w, aVR: 1.5 * (ra - w), aVL: 1.5 * (la - w), aVF: 1.5 * (ll - w) };
  };
  /* narrow band-stop filter at f0, run both ways */
  D.notch = function (x, f0, fs, q = 12) {
    const w = (2 * Math.PI * f0) / fs, al = Math.sin(w) / (2 * q), n = 1 / (1 + al), c = -2 * Math.cos(w) * n;
    const b = [n, c, n], a = [c, (1 - al) * n];
    return biquad(biquad(x, b, a).reverse(), b, a).reverse();
  };

  /* ---- brain model ---- */
  /* Simulated EEG in microvolts: noise limited to each band, then scaled to the RMS
     size asked for. amp: {delta, theta, alpha, beta} */
  D.BANDS = { delta: [1, 4], theta: [4, 8], alpha: [8, 12], beta: [12, 25] };
  D.eeg = function (fs, dur, seed, amp = { delta: 5, theta: 4, alpha: 7, beta: 3 }) {
    const n = Math.round(fs * dur), pad = fs, y = new Array(n).fill(0);
    Object.keys(amp).forEach((k, j) => {
      if (!amp[k]) return;
      const r = D.rng(seed * 31 + j), x = D.bandpass(Array.from({ length: n + 2 * pad }, () => r.normal()), ...D.BANDS[k], fs).slice(pad, pad + n), g = amp[k] / D.rms(x);
      for (let i = 0; i < n; i++) y[i] += g * x[i];
    });
    return y;
  };
  /* voltage inside a cell (mV) from the circuit on EEG slide 10; na: open share of the sodium channels */
  D.membrane = function (na) {
    const g = [[1 / 1000, 0], [1 / 47, -89], [1 / 25, -85], [na / 1.1, 70]];
    return g.reduce((a, [c, e]) => a + c * e, 0) / g.reduce((a, [c]) => a + c, 0);
  };
  /* least-squares straight line: y = a + b * i */
  D.line = function (y) {
    const n = y.length, mx = (n - 1) / 2, my = D.mean(y);
    let sxy = 0, sxx = 0;
    for (let i = 0; i < n; i++) { sxy += (i - mx) * (y[i] - my); sxx += (i - mx) ** 2; }
    const b = sxy / sxx; return { a: my - b * mx, b };
  };
  D.detrend = (y) => { const l = D.line(y); return y.map((v, i) => v - l.a - l.b * i); };
  /* the same for every sample: subtract the mean of all channels */
  D.averageReference = (X) => { const m = X[0].map((_, i) => X.reduce((s, x) => s + x[i], 0) / X.length); return X.map((x) => x.map((v, i) => v - m[i])); };

  /* independent component analysis (FastICA, one component at a time).
     X: channels. Returns the components S, scaled to RMS 1, and the mixing matrix A: X = A S */
  D.ica = function (X, seed = 1) {
    const m = X.length, n = X[0].length, r = D.rng(seed), Xc = X.map((x) => { const k = D.mean(x); return x.map((v) => v - k); });
    const dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0), unit = (v) => { const l = Math.sqrt(dot(v, v)); return v.map((q) => q / l); };
    /* whitening by Gram-Schmidt: uncorrelated channels of RMS 1 */
    const Z = [];
    for (const x of Xc) { let z = x.slice(); for (const q of Z) { const c = dot(z, q) / n; z = z.map((v, i) => v - c * q[i]); } const s = D.rms(z); Z.push(z.map((v) => v / s)); }
    const W = [];
    for (let k = 0; k < m; k++) {
      let w = unit(Array.from({ length: m }, () => r.normal()));
      for (let it = 0; it < 200; it++) {
        const nw = new Array(m).fill(0); let gd = 0;
        for (let i = 0; i < n; i++) { let u = 0; for (let j = 0; j < m; j++) u += w[j] * Z[j][i]; const t = Math.tanh(u); gd += 1 - t * t; for (let j = 0; j < m; j++) nw[j] += Z[j][i] * t; }
        let v = nw.map((q, j) => q / n - (gd / n) * w[j]);
        for (const q of W) { const c = dot(v, q); v = v.map((a, j) => a - c * q[j]); }
        v = unit(v); const same = Math.abs(dot(v, w)); w = v; if (same > 1 - 1e-9) break;
      }
      W.push(w);
    }
    const S = W.map((w) => Z[0].map((_, i) => w.reduce((s, q, j) => s + q * Z[j][i], 0)));
    return { S, A: Xc.map((x) => S.map((s) => dot(x, s) / n)) };
  };
  D.corr = function (a, b) { const ma = D.mean(a), mb = D.mean(b); let ab = 0, aa = 0, bb = 0; a.forEach((v, i) => { ab += (v - ma) * (b[i] - mb); aa += (v - ma) ** 2; bb += (b[i] - mb) ** 2; }); return ab / Math.sqrt(aa * bb); };

  g.DSP = D;
  if (typeof module !== "undefined") module.exports = D;
})(typeof window !== "undefined" ? window : globalThis);
