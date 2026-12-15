(() => {
  const root = document.documentElement;

  // ---------- language: saved choice → browser language → en ----------
  let lang = "en";
  try {
    lang = localStorage.getItem("pt-lang") ||
      ((navigator.language || "").toLowerCase().startsWith("zh") ? "zh" : "en");
  } catch (_) {
    lang = (navigator.language || "").toLowerCase().startsWith("zh") ? "zh" : "en";
  }
  const applyLang = (l) => {
    lang = l;
    root.dataset.lang = l;
    root.lang = l === "zh" ? "zh-CN" : "en";
    const t = document.querySelector(`meta[name="pt-title-${l}"]`);
    if (t) document.title = t.content;
    document.querySelectorAll(".lang").forEach((b) => (b.textContent = l === "zh" ? "EN" : "中文"));
  };
  applyLang(lang);
  document.querySelectorAll(".lang").forEach((b) =>
    b.addEventListener("click", () => {
      applyLang(lang === "zh" ? "en" : "zh");
      try { localStorage.setItem("pt-lang", lang); } catch (_) {}
      if (window.__ptDemoRestart) window.__ptDemoRestart();
    })
  );

  // ---------- latest version from GitHub releases ----------
  // The download button points at the stable asset name (PunkType.dmg); if the
  // latest release doesn't carry it, fall back to whatever installer it has.
  const vEls = document.querySelectorAll("[data-version]");
  const dl = document.getElementById("dl");
  if (vEls.length || dl) {
    fetch("https://api.github.com/repos/punk2898/PunkType/releases/latest")
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => {
        if (!j) return;
        if (j.tag_name) vEls.forEach((el) => { el.textContent = j.tag_name; el.hidden = false; });
        if (dl && Array.isArray(j.assets)) {
          const names = j.assets.map((a) => a.name);
          if (!names.includes("PunkType.dmg")) {
            const pick = j.assets.find((a) => a.name.endsWith(".dmg")) || j.assets.find((a) => a.name.endsWith(".zip"));
            dl.href = pick ? pick.browser_download_url : j.html_url;
          }
        }
      })
      .catch(() => {});
  }

  // ---------- scroll reveal ----------
  const io = "IntersectionObserver" in window
    ? new IntersectionObserver((es) => es.forEach((e) => {
        if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
      }), { rootMargin: "0px 0px -8% 0px" })
    : null;
  document.querySelectorAll(".reveal").forEach((el) => (io ? io.observe(el) : el.classList.add("in")));

  // ---------- hero demo: filler gets struck out, clean text types in ----------
  const slip = document.querySelector(".slip");
  if (!slip) return;
  const rawEl = slip.querySelector(".raw");
  const cleanEl = slip.querySelector(".clean");
  const okEl = slip.querySelector(".ok");
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // segments: [text, isFiller]
  const SCRIPTS = {
    zh: [
      {
        raw: [["嗯那个，", 1], ["我们明天下午", 0], ["呃，", 1], ["三点开个会，", 0], ["然后那个", 1], ["讨论一下新版本的", 0], ["就是", 1], ["上线计划。", 0]],
        clean: "我们明天下午三点开个会，讨论一下新版本的上线计划。",
      },
      {
        raw: [["就是说，", 1], ["这个方案我觉得", 0], ["嗯，", 1], ["整体没问题，", 0], ["但是那个，", 1], ["预算", 0], ["预算", 1], ["还得再压一压。", 0]],
        clean: "这个方案我觉得整体没问题，但预算还得再压一压。",
      },
    ],
    en: [
      {
        raw: [["So um, basically ", 1], ["I think we should ", 0], ["uh, like, ", 1], ["push the release to Friday ", 0], ["you know, ", 1], ["to fix the ", 0], ["the, ", 1], ["login bug.", 0]],
        clean: "I think we should push the release to Friday to fix the login bug.",
      },
      {
        raw: [["Okay so ", 1], ["the new design looks ", 0], ["like, ", 1], ["really good, ", 0], ["I mean, ", 1], ["but the ", 0], ["the um ", 1], ["buttons feel a bit small.", 0]],
        clean: "The new design looks really good, but the buttons feel a bit small.",
      },
    ],
  };

  let timers = [];
  let idx = 0;
  const later = (fn, ms) => timers.push(setTimeout(fn, ms));
  const clearAll = () => { timers.forEach(clearTimeout); timers = []; };

  function render(script) {
    rawEl.innerHTML = "";
    script.raw.forEach(([t, f]) => {
      const s = document.createElement("span");
      s.textContent = t;
      if (f) s.className = "f";
      rawEl.appendChild(s);
    });
    cleanEl.innerHTML = '<span class="txt"></span><span class="caret"></span>';
    okEl.classList.remove("on");
  }

  function play() {
    clearAll();
    const script = SCRIPTS[lang][idx % SCRIPTS[lang].length];
    render(script);
    const txt = cleanEl.querySelector(".txt");
    if (reduce) {
      rawEl.querySelectorAll(".f").forEach((f) => f.classList.add("cut"));
      txt.textContent = script.clean;
      okEl.classList.add("on");
      slip.classList.add("idle");
      return;
    }
    slip.classList.remove("idle");
    // 1. listening…  2. strike fillers one by one  3. type clean  4. hold, next
    let t = 1600;
    later(() => slip.classList.add("idle"), t);
    rawEl.querySelectorAll(".f").forEach((f) => { t += 320; later(() => f.classList.add("cut"), t); });
    t += 500;
    const chars = [...script.clean];
    const step = lang === "zh" ? 55 : 24;
    chars.forEach((_, i) => later(() => (txt.textContent = chars.slice(0, i + 1).join("")), t + i * step));
    t += chars.length * step + 150;
    later(() => okEl.classList.add("on"), t);
    later(() => { idx++; play(); }, t + 3200);
  }
  window.__ptDemoRestart = () => { idx = 0; play(); };

  // run only while visible
  if ("IntersectionObserver" in window) {
    let started = false;
    new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !started) { started = true; play(); }
      else if (!e.isIntersecting && started) { started = false; clearAll(); }
    }).observe(slip);
  } else {
    play();
  }
})();
