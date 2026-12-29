/* Quiz engine. Reads one JSON file per signal and fills every
   <div class="quiz" data-test="s1"></div> on the page. See README for the format. */
(function () {
  "use strict";
  const Bio = (window.Bio = window.Bio || {});
  const h = (tag, props = {}, ...kids) => {
    const n = Object.assign(document.createElement(tag), props);
    n.append(...kids.filter((k) => k != null));
    return n;
  };
  const html = (tag, cls, s) => h(tag, { className: cls, innerHTML: s });
  const shuffle = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const num = (x) => (Number.isInteger(x) ? String(x) : x.toFixed(1));

  Bio.quiz = async function (url, onScores) {
    const boxes = [...document.querySelectorAll(".quiz[data-test]")];
    let moved = false;
    ["wheel", "touchstart", "keydown", "mousedown"].forEach((k) => addEventListener(k, () => (moved = true), { once: true, passive: true }));
    let data;
    try {
      const r = await fetch(url);
      if (!r.ok) throw new Error(r.status);
      data = await r.json();
    } catch (e) {
      boxes.forEach((b) => b.append(html("p", "", "The questions could not be loaded. If you opened this file directly, start a local server instead: see README.md.")));
      return;
    }
    const KEY = `bio.${data.signal}.v1`, pass = data.passMark;
    let saved = Bio.store.get(KEY, {});
    const save = () => Bio.store.set(KEY, saved);
    const tests = Object.fromEntries(data.tests.map((t) => [t.id, t]));
    const secName = (id) => tests[id]?.title || id;
    const slides = (q) => (q.slides.length ? `slide${q.slides.length > 1 ? "s" : ""} ${q.slides.join(", ")}` : "not on the slides");

    /* points for one question: 0..1, or null while unanswered */
    function points(q, a) {
      if (!a || !a.done) return null;
      return q.type === "mc" ? (a.pick === 0 ? 1 : 0) : (a.ticks || []).filter(Boolean).length / q.points.length;
    }
    function result(t) {
      const s = saved[t.id] || {};
      const pts = t.questions.map((q) => points(q, s[q.id]));
      const done = pts.every((x) => x != null), got = pts.reduce((a, x) => a + (x || 0), 0);
      return { done, got, max: pts.length, pct: got / pts.length, answered: pts.filter((x) => x != null).length, missed: t.questions.filter((q, i) => pts[i] != null && pts[i] < 1) };
    }
    function announce() {
      const out = {};
      data.tests.forEach((t) => { const r = result(t); out[t.id] = { done: r.done, pct: r.pct }; });
      onScores?.(out);
      paintOverview();
    }

    function feedback(q, a) {
      const box = h("div", { className: "q-fb" });
      const link = () => {
        const w = slides(q), p = h("p", {}, w[0].toUpperCase() + w.slice(1) + ". ");
        p.append(h("a", { href: q.link, textContent: "Go back to this part" }));
        return p;
      };
      if (q.type === "mc") {
        const ok = a.pick === 0;
        if (!ok) box.append(html("p", "", `<b>Why your choice is wrong:</b> ${q.options[a.pick].why}`));
        box.append(html("p", "", `<b>${ok ? "Correct" : "Why the right answer is right"}:</b> ${q.why}`), link());
      } else {
        box.append(html("p", "", `<b>Model answer:</b> ${q.model}`));
        box.append(html("p", "", a.done ? "<b>Points you marked:</b>" : "<b>Tick only the points you really wrote:</b>"));
        q.points.forEach((pt, i) => {
          const c = h("input", { type: "checkbox", checked: !!(a.ticks || [])[i], disabled: !!a.done });
          c.addEventListener("change", () => { a.ticks = a.ticks || []; a.ticks[i] = c.checked; save(); });
          box.append(h("label", {}, c, html("span", "", pt)));
        });
        if (a.done) box.append(link());
      }
      return box;
    }

    function question(t, q, i, rerender) {
      const st = (saved[t.id] = saved[t.id] || {});
      const a = (st[q.id] = st[q.id] || {});
      const fs = h("fieldset", { className: "q" + (a.done ? " q-done" : ""), id: `q-${q.id}` });
      const sec = q.section ? ` <span class="ref">${secName(q.section)}</span>` : "";
      /* similar: not asked, but the question belongs to a part of the notes with one of the two labels */
      const near = !q.asked && document.querySelector(`h3${q.link} :is(.tag-asked, .tag-near)`);
      const tag = q.asked ? ' <span class="tag-asked">Asked last year</span>' : near ? ' <span class="tag-near">Similar to last year</span>' : "";
      fs.append(html("legend", "", `${i + 1}. ${q.q}${sec}${tag}`));
      if (q.fig) fs.append(html("div", "q-fig", q.fig));
      if (q.type === "mc") {
        a.order = a.order && a.order.length === q.options.length ? a.order : shuffle(q.options.map((_, k) => k));
        const check = h("button", { type: "button", className: "primary", textContent: "Check answer", disabled: a.pick == null });
        a.order.forEach((k) => {
          const inp = h("input", { type: "radio", name: `r-${q.id}`, checked: a.pick === k, disabled: !!a.done });
          inp.addEventListener("change", () => { a.pick = k; check.disabled = false; save(); });
          const lab = h("label", { className: "q-opt" }, inp, html("span", "", q.options[k].t));
          if (a.done && k === 0) { lab.classList.add("right"); lab.append(html("span", "mark", "✓ Right")); }
          else if (a.done && k === a.pick) { lab.classList.add("wrong"); lab.append(html("span", "mark", "✗ Your choice")); }
          fs.append(lab);
        });
        if (a.done) fs.append(feedback(q, a));
        else { fs.append(check); check.addEventListener("click", () => { a.done = true; save(); rerender(q.id); }); }
      } else {
        const ta = h("textarea", { value: a.text || "", readOnly: !!a.shown });
        ta.setAttribute("aria-label", "Your answer");
        const show = h("button", { type: "button", className: "primary", textContent: "Show model answer" });
        const ready = () => (show.disabled = ta.value.trim().length < 15);
        ta.addEventListener("input", () => { a.text = ta.value; ready(); save(); });
        ready();
        fs.append(ta);
        if (!a.shown) {
          fs.append(show, html("span", "muted", " &nbsp;Write your answer first."));
          show.addEventListener("click", () => { a.shown = true; save(); rerender(q.id); });
        } else {
          fs.append(feedback(q, a));
          if (!a.done) {
            const b = h("button", { type: "button", className: "primary", textContent: "Save my marks" });
            b.style.marginTop = ".75rem";
            b.addEventListener("click", () => { a.done = true; a.ticks = q.points.map((_, k) => !!(a.ticks || [])[k]); save(); rerender(q.id); });
            fs.append(b);
          }
        }
      }
      return fs;
    }

    function reviewList(items) {
      const ul = h("ul");
      items.forEach((q) => { const li = h("li"); li.append(h("a", { href: q.link, textContent: q.topic }), ` (${slides(q)})`); ul.append(li); });
      return ul;
    }
    const copyText = (t, r) => `${data.name} | ${t.id === "exam" ? "Final exam" : "Section " + t.id.slice(1) + ": " + t.title} | ${num(r.got)}/${r.max} (${Math.round(r.pct * 100)}%) | Missed: ${r.missed.length ? r.missed.map((q) => q.topic).join("; ") : "nothing"}`;

    function scorePanel(t, r, redo) {
      const box = h("div", { className: "score", tabIndex: -1 });
      box.append(html("p", "big", `${num(r.got)} of ${r.max} points, ${Math.round(r.pct * 100)}%`));
      box.append(html("p", "", r.pct >= pass ? `<b>Mastered.</b> You are at or above ${pass * 100}%.` : `Not mastered yet. ${pass * 100}% counts as mastered.`));
      if (t.id === "exam") {
        const tb = h("tbody");
        data.tests.filter((s) => s.id !== "exam").forEach((s) => {
          const qs = t.questions.filter((q) => q.section === s.id);
          const got = qs.reduce((x, q) => x + points(q, saved.exam[q.id]), 0);
          tb.append(html("tr", "", `<th scope="row">${s.id.slice(1)}. ${s.title}</th><td>${num(got)} of ${qs.length}</td>`));
        });
        box.append(h("table", {}, html("thead", "", "<tr><th>Section</th><th>Exam points</th></tr>"), tb));
      }
      if (r.missed.length) box.append(html("p", "", "<b>Review these:</b>"), reviewList(r.missed));
      const line = html("p", "copyline", "");
      line.textContent = copyText(t, r);
      const copy = h("button", { type: "button", textContent: "Copy this line" });
      copy.addEventListener("click", async () => {
        try { await navigator.clipboard.writeText(line.textContent); copy.textContent = "Copied"; }
        catch { getSelection().selectAllChildren(line); copy.textContent = "Selected: press Ctrl+C"; }
      });
      const again = h("button", { type: "button", textContent: "Take this test again" });
      again.addEventListener("click", redo);
      const row = h("div", { className: "fig-ctl" }, copy, again); row.style.padding = "0";
      box.append(line, row);
      return box;
    }

    function render(box, t) {
      const rerender = (qid) => {
        const old = box.querySelector(`#q-${qid}`), q = t.questions.find((x) => x.id === qid);
        const neu = question(t, q, t.questions.indexOf(q), rerender);
        old.replaceWith(neu);
        const fb = neu.querySelector(".q-fb"); if (fb) { fb.tabIndex = -1; fb.focus({ preventScroll: true }); }
        foot(); announce();
      };
      const end = h("div");
      function foot() {
        const r = result(t);
        end.replaceChildren(r.done ? scorePanel(t, r, () => { delete saved[t.id]; save(); render(box, t); announce(); box.scrollIntoView(); })
          : html("p", "muted", `${r.answered} of ${r.max} answered. Your score appears here at the end.`));
      }
      box.replaceChildren(
        h("h3", { textContent: t.id === "exam" ? "The exam" : `Test: ${t.title}` }),
        ...t.questions.map((q, i) => question(t, q, i, rerender)), end);
      foot();
    }

    /* overview table + reset */
    function paintOverview() {
      const box = document.getElementById("overview");
      if (!box) return;
      const tb = h("tbody"), missed = [];
      data.tests.forEach((t) => {
        const r = result(t);
        missed.push(...r.missed);
        const state = r.done ? (r.pct >= pass ? "✓ Mastered" : "✓ Finished, review") : r.answered ? `${r.answered} of ${r.max} answered` : "Not started";
        tb.append(html("tr", "", `<th scope="row">${t.id === "exam" ? "Final exam" : t.id.slice(1) + ". " + t.title}</th><td>${r.done ? Math.round(r.pct * 100) + "%" : ""}</td><td>${state}</td>`));
      });
      const reset = h("button", { type: "button", textContent: "Reset all my answers" });
      reset.addEventListener("click", () => {
        if (!confirm(`Delete all your saved ${data.name} answers and scores? This cannot be undone.`)) return;
        saved = {}; Bio.store.del(KEY); draw();
      });
      box.replaceChildren(h("div", { className: "table" }, h("table", {}, html("thead", "", "<tr><th>Test</th><th>Score</th><th>Status</th></tr>"), tb)),
        html("p", "", missed.length ? "<b>Review these:</b>" : "Questions you miss will be listed here."), missed.length ? reviewList(missed) : "", reset);
    }
    function draw() { boxes.forEach((b) => tests[b.dataset.test] && render(b, tests[b.dataset.test])); announce(); }
    draw();
    /* the tests make the page longer, so a link such as #s7-rate must be found again */
    const goal = location.hash.length > 1 && document.getElementById(location.hash.slice(1));
    if (goal && !moved && performance.getEntriesByType("navigation")[0]?.type === "navigate") goal.scrollIntoView();
  };
})();
