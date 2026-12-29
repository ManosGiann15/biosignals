/* Shows and marks the exercises of exercises.js. Used by the "Exam practice" part of each
   lecture (Bio.practice) and by the mock exam (mock/mock.js, through Bio.showExercise). mock/more.html has the lectures without a page. */
(function () {
  "use strict";
  const Bio = window.Bio, X = Bio.exercises;
  const h = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids.filter((k) => k != null)); return n; };
  const html = (tag, cls, s) => h(tag, { className: cls, innerHTML: s });
  const button = (text, primary, click) => { const b = h("button", { type: "button", className: primary ? "primary" : "", textContent: text }); b.addEventListener("click", click); return b; };
  const newSeed = () => Math.floor(Math.random() * 2 ** 31);

  /* a value with about three digits: 0.0305, 2.44, 62.5, 4,096 */
  const show = (v) => { if (Math.abs(v - Math.round(v)) < 1e-9) return X.fmt(v); const d = Math.max(0, 2 - Math.floor(Math.log10(Math.abs(v)))); return X.fmt(v, d).replace(/(\.\d*?)0+$/, "$1").replace(/\.$/, ""); };
  /* what kind of mistake is it? */
  function hint(f, s) {
    if (f.v && X.right({ ...f, v: -f.v }, s)) return " The number is right, the sign is not.";
    for (const k of [10, 100, 1000, 1e6]) if (f.v && f.tol < Math.abs(f.v) / 5 && (X.right({ ...f, v: f.v * k, tol: f.tol * k, pct: false }, s) || X.right({ ...f, v: f.v / k, tol: f.tol / k, pct: false }, s))) return ` The digits are right, but the size is wrong by a factor of ${X.fmt(k)}. Check the units.`;
    return "";
  }
  const answered = (p, a) => !!a && (p.t === "num" ? (a.v || []).some((s) => (s || "").trim()) : p.t === "mc" ? a.pick != null : p.t === "multi" ? !!(a.set || []).length : p.t === "order" ? !!(a.seq || []).length : !!(a.text || "").trim());

  const PART = {
    num(p, a, o) {
      a.v = a.v || [];
      const box = h("div", { className: "ex-nums" });
      p.f.forEach((f, i) => {
        /* no numeric keyboard: on some phones it has no minus sign */
        const inp = h("input", { type: "text", autocomplete: "off", value: a.v[i] || "", readOnly: o.marked });
        inp.addEventListener("input", () => { a.v[i] = inp.value; o.change(); });
        const lab = h("label", {}, html("span", "", f.l), inp, html("span", "unit", f.u || ""));
        if (o.marked) {
          const ok = X.right(f, a.v[i] ?? ""); lab.classList.add(ok ? "right" : "wrong");
          box.append(lab, html("p", "ex-mark " + (ok ? "good" : "bad"), ok ? "✓ Right" : `✗ Right answer: <b>${show(f.v)}${f.u ? " " + f.u : ""}</b>.${hint(f, a.v[i] ?? "")}`));
        } else box.append(lab);
      });
      return [box];
    },
    mc(p, a, o) {
      const out = p.o.map((c, i) => {
        const inp = h("input", { type: "radio", name: o.name, checked: a.pick === i, disabled: o.marked });
        inp.addEventListener("change", () => { a.pick = i; o.change(); });
        const lab = h("label", { className: "q-opt" }, inp, html("span", "", c.h));
        if (o.marked && c.ok) { lab.classList.add("right"); lab.append(html("span", "mark", "✓ Right")); }
        else if (o.marked && a.pick === i) { lab.classList.add("wrong"); lab.append(html("span", "mark", "✗ Your choice")); }
        return lab;
      });
      if (o.marked) { const good = p.o.find((c) => c.ok), mine = p.o[a.pick]; if (mine && !mine.ok) out.push(html("p", "ex-why", `<b>Why your choice is wrong:</b> ${mine.why}`)); if (good.why) out.push(html("p", "ex-why", `<b>Why the right answer is right:</b> ${good.why}`)); }
      return out;
    },
    multi(p, a, o) {
      a.set = a.set || [];
      return p.o.map((c, i) => {
        const on = a.set.includes(i), inp = h("input", { type: "checkbox", checked: on, disabled: o.marked });
        inp.addEventListener("change", () => { a.set = a.set.filter((k) => k !== i); if (inp.checked) a.set.push(i); o.change(); });
        const lab = h("label", { className: "q-opt" }, inp, html("span", "", c.h + (o.marked ? `<br><span class="muted">${c.why}</span>` : "")));
        if (o.marked && c.ok) { lab.classList.add(on ? "right" : "wrong"); lab.append(html("span", "mark", on ? "✓ Right" : "✗ You missed this")); }
        else if (o.marked && on) { lab.classList.add("wrong"); lab.append(html("span", "mark", "✗ Not right")); }
        return lab;
      });
    },
    order(p, a, o) {
      a.seq = a.seq || [];
      const Z = "ABCDEFGH", what = p.text ? "steps" : "pictures", grid = h("div", { className: "ex-cards" + (p.text ? " text" : "") }), say = html("p", "ex-seq", ""); say.setAttribute("aria-live", "polite");
      const cards = p.cards.map((c, i) => {
        const b = h("button", { type: "button", className: "ex-card", disabled: o.marked, innerHTML: `<span class="nr"></span>${c}` });
        b.addEventListener("click", () => { a.seq = a.seq.includes(i) ? a.seq.filter((k) => k !== i) : [...a.seq, i]; sync(); o.change(); });
        grid.append(b); return b;
      });
      const sync = () => {
        cards.forEach((b, i) => { const k = a.seq.indexOf(i); b.querySelector(".nr").textContent = k < 0 ? "" : k + 1; b.setAttribute("aria-pressed", k >= 0); });
        say.innerHTML = a.seq.length ? `Your order: <b>${a.seq.map((i) => Z[i]).join(", ")}</b>` : o.marked ? "You gave no order." : `Click the ${what} one after the other. Click again to take one out.`;
      };
      sync();
      const out = [grid, html("div", "", p.note || ""), say];
      if (o.marked) { const n = p.right.filter((c, i) => a.seq[i] === c).length; out.push(html("p", "ex-mark " + (n === p.right.length ? "good" : "bad"), n === p.right.length ? "✓ Right" : `✗ Right order: <b>${p.right.map((i) => Z[i]).join(", ")}</b>. ${n} of ${p.right.length} in the right place.`)); }
      return out;
    },
    open(p, a, o) {
      const ta = h("textarea", { value: a.text || "", readOnly: o.marked, rows: 5 }); ta.setAttribute("aria-label", "Your answer");
      ta.addEventListener("input", () => { a.text = ta.value; o.change(); });
      if (!o.marked) return [ta];
      a.ticks = a.ticks || [];
      const box = h("div", { className: "q-fb" }, html("p", "", `<b>Model answer:</b> ${p.model}`), html("p", "", "<b>Tick only the points you really wrote:</b>"));
      p.pts.forEach((t, i) => { const c = h("input", { type: "checkbox", checked: !!a.ticks[i] }); c.addEventListener("change", () => { a.ticks[i] = c.checked; o.change(); }); box.append(h("label", {}, c, html("span", "", t))); });
      return [ta, box];
    },
  };

  /* e: entry of the list, x: the made exercise, ans: one object per part (changed in place).
     o: { marked, change(), base } base: path from this page to the site root, "" on the lecture's own page */
  function showExercise(e, x, ans, o) {
    const box = h("div", { className: "ex-body" + (o.marked ? " q-done" : "") });
    box.append(html("p", "ex-text", x.q)); if (x.fig) box.append(html("div", "q-fig", x.fig));
    x.parts.forEach((p, i) => {
      const f = h("fieldset", { className: "q" }); f.append(p.q ? html("legend", "", p.q) : html("legend", "sr-only", "Your answer"));
      f.append(...PART[p.t](p, (ans[i] = ans[i] || {}), { ...o, name: `x-${e.id}-${i}` })); box.append(f);
    });
    if (o.marked) {
      const sl = e.slides.length ? `Slide${e.slides.length > 1 ? "s" : ""} ${e.slides.join(", ")}.` : "Not on the slides.", s = h("div", { className: "q-fb" }, html("p", "", "<b>Solution, step by step</b>"), html("ol", "", x.sol.map((t) => `<li>${t}</li>`).join("")));
      if (x.solFig) s.append(html("div", "q-fig", x.solFig));
      s.append(e.src ? html("p", "", "In the slides: " + e.src) : h("p", {}, sl + " ", h("a", { href: (o.base ? `${o.base}${e.lec}/index.html` : "") + e.link, textContent: "Go to this part of the notes" }))); box.append(s);
    }
    return box;
  }

  /* the practice part of one lecture, or of several with a heading for each */
  function practice(...lecs) {
    const KEY = "bio.practice.v1", list = X.list.filter((e) => lecs.includes(e.lec)), root = document.getElementById("practice-list"), toc = document.getElementById("practice-toc");
    let all = Bio.store.get(KEY, {});
    const save = () => Bio.store.set(KEY, all), pc = (v) => Math.round(v * 100) + "%";
    const paint = [];
    const head = () => { const n = list.filter((e) => (all[e.id]?.best || 0) >= 0.85).length; if (toc) toc.textContent = n ? `${n}/${list.length}` : ""; paint.forEach((f) => f()); };
    const items = list.map((e) => {
      const stat = html("span", "ex-stat", ""), body = h("div"), d = h("details", { className: "ex", id: "x-" + e.id }, h("summary", {}, html("span", "ex-name", `${e.title}${e.asked ? ' <span class="tag-asked">Asked last year</span>' : e.near ? ' <span class="tag-near">Similar to last year</span>' : ""}`), html("span", "ex-kind", e.kind), stat), body);
      paint.push(() => { const r = all[e.id] || {}; stat.textContent = r.best == null ? "not tried" : (r.best >= 0.85 ? "✓ " : "") + "best " + pc(r.best); });
      function draw(focus) {
        const r = (all[e.id] = all[e.id] || {}); if (r.seed == null) { Object.assign(r, { seed: newSeed(), ans: [], done: false, before: r.best }); save(); }
        const x = X.make(e.id, r.seed), out = html("p", "ex-score", ""); out.setAttribute("aria-live", "polite"); out.tabIndex = -1;
        const score = () => { const v = X.total(x, r.ans); r.best = Math.max(r.before ?? 0, v); out.innerHTML = `<b>${pc(v)} right.</b> ${v >= 0.85 ? "Do another one to be sure." : "Read the solution, then do another one."}`; };
        const check = button("Check", true, () => { r.done = true; score(); save(); draw(true); head(); });
        const ready = () => (check.disabled = !x.parts.some((p, i) => answered(p, r.ans[i])));
        const more = button(/calc/.test(e.kind) ? "New numbers" : "Another one", r.done, () => { Object.assign(r, { seed: newSeed(), ans: [], done: false, before: r.best }); save(); draw(); d.scrollIntoView({ block: "start" }); body.querySelector("input:not(:disabled), textarea, .ex-card")?.focus({ preventScroll: true }); });
        const view = showExercise(e, x, r.ans, { marked: r.done, base: "", change() { if (r.done) { score(); head(); } else ready(); save(); } });
        const row = h("div", { className: "ex-row" }, r.done ? null : check, more);
        ready(); if (r.done) { score(); view.prepend(out); }
        body.replaceChildren(view, row); if (focus) { out.focus({ preventScroll: true }); d.scrollIntoView({ block: "start" }); }
      }
      d.addEventListener("toggle", () => { if (d.open && !body.childNodes.length) draw(); });
      d.redraw = (open) => { if (open) d.open = true; body.replaceChildren(); if (d.open) draw(); };
      return d;
    });
    /* <div id="here-eeg-avg"> in the notes: this exercise stands there, open, and the list has a link to it */
    const rows = items.map((d, i) => {
      const slot = document.getElementById("here-" + list[i].id); if (!slot) return d;
      slot.replaceChildren(d); d.redraw(true);
      return html("p", "ex-away", `<a href="#${d.id}">${list[i].title}</a> (in the notes above)`);
    });
    const wipe = button("Delete my practice results", false, () => {
      if (!confirm(`Delete your results of these ${lecs.map((l) => X.names[l]).join(", ")} exercises? This cannot be undone.`)) return;
      list.forEach((e) => delete all[e.id]); save(); items.forEach((d) => d.redraw()); head();
    });
    root.replaceChildren(...(lecs.length > 1 ? lecs.flatMap((l) => [html("h2", "", X.names[l]), h("div", { className: "ex-list" }, ...rows.filter((_, i) => list[i].lec === l))]) : rows), h("p", { className: "ex-row" }, wipe)); head();
    /* a link such as #x-ecg-strip opens the exercise */
    const jump = () => { const d = items.find((i) => "#" + i.id === location.hash); if (d) { d.open = true; d.scrollIntoView(); } };
    addEventListener("hashchange", jump); jump();
  }
  Object.assign(Bio, { practice, showExercise, exerciseAnswered: answered, newSeed, el: h, elHtml: html, elButton: button });
})();
