/* Theme, saved progress and table of contents. Shared by every page.
   Everything hangs off one global: Bio. */
(function () {
  "use strict";
  const Bio = (window.Bio = window.Bio || {});
  const root = document.documentElement;

  /* ---- theme: follow the system until the reader picks one ---- */
  const dark = matchMedia("(prefers-color-scheme: dark)");
  const store = {
    get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode: keep going unsaved */ } },
    del(k) { try { localStorage.removeItem(k); } catch { /* same */ } },
  };
  Bio.store = store;

  function applyTheme() {
    const pick = store.get("bio.theme", null);
    const mode = pick || (dark.matches ? "dark" : "light");
    root.dataset.mode = mode;
    if (pick) root.dataset.theme = pick; else delete root.dataset.theme;
    document.querySelectorAll("[data-act=theme]").forEach((b) => {
      b.textContent = mode === "dark" ? "Light mode" : "Dark mode";
    });
    document.dispatchEvent(new Event("bio:theme"));
  }
  applyTheme();
  dark.addEventListener("change", applyTheme);
  document.addEventListener("click", (e) => {
    if (!e.target.closest("[data-act=theme]")) return;
    store.set("bio.theme", root.dataset.mode === "dark" ? "light" : "dark");
    applyTheme();
  });

  /* ---- table of contents ---- */
  Bio.initToc = function () {
    const side = document.querySelector(".side");
    if (!side) return;
    const toggle = side.querySelector(".toc-toggle");
    const now = toggle.querySelector(".now");
    const links = [...side.querySelectorAll(".toc a")];
    const setOpen = (o) => { side.classList.toggle("open", o); toggle.setAttribute("aria-expanded", o); };
    toggle.addEventListener("click", () => setOpen(!side.classList.contains("open")));
    side.addEventListener("click", (e) => { if (e.target.closest(".toc a")) setOpen(false); });
    side.addEventListener("keydown", (e) => { if (e.key === "Escape") { setOpen(false); toggle.focus(); } });

    const targets = links.map((a) => document.querySelector(a.getAttribute("href")));
    let queued = false;
    function mark() {
      queued = false;
      let i = 0;
      targets.forEach((t, k) => { if (t && t.getBoundingClientRect().top < innerHeight * 0.35) i = k; });
      links.forEach((a, k) => (k === i ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current")));
      now.textContent = links[i].querySelector(".name").textContent;
    }
    addEventListener("scroll", () => { if (!queued) { queued = true; requestAnimationFrame(mark); } }, { passive: true });
    mark();
  };

  /* scores: {s1:{pct,done}, ...} */
  Bio.paintToc = function (scores) {
    document.querySelectorAll(".toc a").forEach((a) => {
      const s = scores[a.getAttribute("href").slice(1)];
      const tick = a.querySelector(".tick"), pct = a.querySelector(".pct");
      if (!tick) return; /* a link without a score, e.g. "My progress" */
      const done = !!(s && s.done);
      tick.textContent = done ? "✓" : "○";
      tick.classList.toggle("todo", !done);
      tick.setAttribute("aria-label", done ? "finished" : "not finished");
      pct.textContent = done && s.pct != null ? Math.round(s.pct * 100) + "%" : "";
    });
  };

  document.addEventListener("DOMContentLoaded", () => { applyTheme(); Bio.initToc(); });
})();
