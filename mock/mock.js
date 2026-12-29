/* The mock exam: start, timer, hand in, marking. The exam is stored as a seed plus the answers. */
(function () {
  "use strict";
  const Bio = window.Bio, X = Bio.exercises, h = Bio.el, html = Bio.elHtml, button = Bio.elButton;
  const KEY = "bio.mock.v1", root = document.getElementById("mock"), KIND = { last: "Like last year", mix: "Mixed" };
  let S = Bio.store.get(KEY, {}), tick = 0;
  S.past = S.past || [];
  const save = () => Bio.store.set(KEY, S), p1 = (v) => X.fmt(Math.round(v * 10) / 10, 1), two = (n) => String(n).padStart(2, "0");
  const nr = (i) => (i < 2 ? "1" + "ab"[i] : String(i));
  const build = (run) => X.plan(run.mode, run.seed).map((q, i) => ({ ...q, e: X.byId[q.id], x: X.make(q.id, q.seed), ans: (run.ans[i] = run.ans[i] || []) }));

  function radios(name, legend, opts, val) {
    const f = h("fieldset", { className: "q" }, html("legend", "", legend));
    opts.forEach(([v, t]) => f.append(h("label", { className: "q-opt" }, h("input", { type: "radio", name, value: v, checked: v === val }), html("span", "", t))));
    f.value = () => f.querySelector("input:checked").value; return f;
  }

  function start() {
    clearInterval(tick);
    const mode = radios("mode", "Which exam?", [["last", "<b>Like last year.</b> The topics that a former student remembers, with new numbers."], ["mix", "<b>Mixed.</b> The two exercises of question 1, five other topics from last year, and one new topic from each lecture."]], "last");
    const time = radios("time", "How much time?", [["60", "60 minutes"], ["90", "90 minutes"], ["120", "120 minutes"], ["0", "No limit"]], "90");
    const go = button("Start the exam", true, () => {
      const m = +time.value(), now = Date.now();
      S.run = { mode: mode.value(), seed: Bio.newSeed(), ans: [], start: now, end: m ? now + m * 60000 : null, done: false }; save(); draw(); scrollTo(0, 0);
    });
    root.replaceChildren(html("p", "", "Take paper, a pen and a calculator. Close the notes. You see no answers until you hand in. Your answers are saved in this browser, so you can reload the page. The time keeps running."), mode, time, go, past());
  }

  function past() {
    if (!S.past.length) return html("p", "muted", "Your results will be listed here.");
    const tb = h("tbody"); [...S.past].reverse().slice(0, 10).forEach((a) => tb.append(html("tr", "", `<th scope="row">${new Date(a.id).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" })}</th><td>${KIND[a.mode]}</td><td>${p1(a.got)} of 10</td><td>${a.min} min</td>`)));
    const del = button("Delete this list", false, () => { if (confirm("Delete the list of your mock exam results? This cannot be undone.")) { S.past = []; save(); draw(); } });
    return h("div", {}, html("h2", "", "Your results"), h("div", { className: "table" }, h("table", {}, html("thead", "", "<tr><th>Date</th><th>Exam</th><th>Points</th><th>Time</th></tr>"), tb)), del);
  }

  function exam(run) {
    clearInterval(tick);
    const Q = build(run), clock = html("b", "", ""), count = html("span", "", ""), say = html("span", "sr-only", ""); say.setAttribute("aria-live", "polite");
    const full = (q) => q.x.parts.every((p, i) => Bio.exerciseAnswered(p, q.ans[i])), some = (q) => q.x.parts.some((p, i) => Bio.exerciseAnswered(p, q.ans[i]));
    const total = Q.length, paint = () => (count.textContent = `${Q.filter(some).length} of ${total} answered`);
    const hand = () => {
      const open = Q.map((q, i) => (full(q) ? null : nr(i))).filter(Boolean);
      if (!confirm(open.length ? `Not complete: ${open.join(", ")}. Hand in anyway?` : "Hand in the exam? You cannot change your answers afterwards.")) return;
      run.done = true; run.stop = Date.now(); save(); draw(); scrollTo(0, 0);
    };
    let told = null;
    const time = () => {
      const left = run.end ? Math.round((run.end - Date.now()) / 1000) : null, s = left == null ? Math.round((Date.now() - run.start) / 1000) : Math.abs(left), t = `${s >= 3600 ? Math.floor(s / 3600) + ":" + two(Math.floor(s / 60) % 60) : Math.floor(s / 60)}:${two(s % 60)}`;
      clock.textContent = left == null ? `${t} used` : left >= 0 ? `${t} left` : `Time is over by ${t}`; clock.classList.toggle("late", left != null && left < 300);
      if (left != null) { const k = left <= 0 ? "Time is over. You can finish your sentence and hand in." : left <= 300 ? "5 minutes left." : left <= 900 ? "15 minutes left." : ""; if (k !== told) { if (told != null) say.textContent = k; told = k; } }
    };
    const bar = h("div", { className: "mock-bar" }, clock, count, button("Hand in", true, hand), say);
    root.replaceChildren(bar, ...Q.map((q, i) => {
      const s = h("section", { className: "mock-q" }, html("h2", "", `Question ${nr(i)} <span class="ref">${q.pts} points</span>`));
      s.append(Bio.showExercise(q.e, q.x, q.ans, { marked: false, base: "../", change() { save(); paint(); } })); return s;
    }), h("p", { className: "ex-row" }, button("Hand in", true, hand), button("Stop without marking", false, () => { if (confirm("Stop this exam and delete its answers?")) { delete S.run; save(); draw(); scrollTo(0, 0); } })));
    paint(); time(); tick = setInterval(time, 1000);
  }

  function marked(run) {
    clearInterval(tick);
    const Q = build(run), min = Math.max(1, Math.round((run.stop - run.start) / 60000)), big = html("p", "big", ""), tb = h("tbody"), line = html("p", "copyline", ""), note = html("p", "", "");
    const update = () => {
      const got = Q.map((q) => q.pts * X.total(q.x, q.ans)), sum = got.reduce((a, v) => a + v, 0), weak = Q.map((q, i) => ({ q, r: got[i] / q.pts })).filter((v) => v.r < 0.85);
      big.textContent = `${p1(sum)} of 10 points`;
      tb.replaceChildren(...Q.map((q, i) => html("tr", "", `<th scope="row"><a href="#q${nr(i)}">${nr(i)}. ${q.e.title}</a></th><td>${X.names[q.e.lec]}</td><td>${X.fmt(got[i], 2)} of ${q.pts}</td>`)));
      note.innerHTML = weak.length ? "<b>Practice these again:</b> " + weak.map(({ q }) => `<a href="../${q.e.lec}/index.html#x-${q.id}">${q.e.title}</a>`).join(", ") + "." : "<b>Every question is at or above 85%.</b>";
      line.textContent = `Mock exam | ${KIND[run.mode]} | ${p1(sum)}/10 (${Math.round(sum * 10)}%) | ${min} min | Practice again: ${weak.length ? weak.map(({ q }) => `${X.names[q.e.lec]}: ${q.e.title}`).join("; ") : "nothing"}`;
      let a = S.past.find((v) => v.id === run.stop); if (!a) S.past.push((a = { id: run.stop, mode: run.mode, min })); a.got = sum; save();
    };
    const copy = button("Copy this line", false, async () => { try { await navigator.clipboard.writeText(line.textContent); copy.textContent = "Copied"; } catch { getSelection().selectAllChildren(line); copy.textContent = "Selected: press Ctrl+C"; } });
    const again = () => button("New mock exam", true, () => { delete S.run; save(); draw(); scrollTo(0, 0); });
    const opens = Q.some((q) => q.x.parts.some((p) => p.t === "open"));
    root.replaceChildren(h("div", { className: "score" }, big, html("p", "", `${KIND[run.mode]}, ${min} minute${min > 1 ? "s" : ""}.` + (opens ? " <b>First tick the points of your written answers</b> in the questions below. The result then changes." : "")), h("div", { className: "table" }, h("table", {}, html("thead", "", "<tr><th>Question</th><th>Lecture</th><th>Points</th></tr>"), tb)), note, line, h("div", { className: "ex-row" }, copy, again())),
      ...Q.map((q, i) => { const s = h("section", { className: "mock-q", id: "q" + nr(i) }, html("h2", "", `${nr(i)}. ${q.e.title}${q.e.asked ? ' <span class="tag-asked">Asked last year</span>' : ""}`)); s.append(Bio.showExercise(q.e, q.x, q.ans, { marked: true, base: "../", change: update })); return s; }), h("p", { className: "ex-row" }, again()));
    update();
  }

  const draw = () => (!S.run ? start() : S.run.done ? marked(S.run) : exam(S.run));
  draw();
})();
