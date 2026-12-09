// Epiak's landing page: the theme, the menu on a phone, copying a command and the replica of
// Epibot's change card. No tracking, no network.
(function () {
  "use strict";
  var root = document.documentElement;
  var KEY = "epiak-site.theme";

  function read() {
    try { return localStorage.getItem(KEY) || "system"; } catch (e) { return "system"; }
  }
  function apply(theme) {
    if (theme === "light" || theme === "dark") root.setAttribute("data-theme", theme);
    else root.removeAttribute("data-theme");
    var btns = document.querySelectorAll("[data-theme-set]");
    for (var i = 0; i < btns.length; i++) {
      btns[i].setAttribute("aria-pressed", btns[i].getAttribute("data-theme-set") === theme ? "true" : "false");
    }
  }
  apply(read());

  document.addEventListener("click", function (ev) {
    var t = ev.target.closest ? ev.target.closest("button, a") : null;
    if (!t) return;

    if (t.tagName === "A" && t.hasAttribute("hreflang")) {
      // A language picked by hand wins over the browser's from now on (the English root reads it).
      try { localStorage.setItem("epiak-site.lang", t.getAttribute("hreflang").slice(0, 2).toLowerCase()); } catch (e) {}
      return;
    }
    if (t.hasAttribute("data-theme-set")) {
      var next = t.getAttribute("data-theme-set");
      try { if (next === "system") localStorage.removeItem(KEY); else localStorage.setItem(KEY, next); } catch (e) {}
      apply(next);
      return;
    }
    if (t.classList.contains("rot-pause")) {
      rot.paused = !rot.paused;
      t.textContent = t.getAttribute(rot.paused ? "data-label-play" : "data-label-pause");
      return;
    }

    if (t.classList.contains("menu-btn")) {
      var sheet = document.getElementById("sheet");
      sheet.hidden = !sheet.hidden;
      t.setAttribute("aria-expanded", sheet.hidden ? "false" : "true");
      return;
    }
    if (t.closest("#sheet") && t.tagName === "A") closeSheet();

    if (t.classList.contains("copy-btn")) {
      var pre = document.getElementById(t.getAttribute("data-copy"));
      var text = pre ? pre.innerText.replace(/^\$ /gm, "") : "";
      var done = function () {
        var was = t.textContent;
        t.textContent = t.getAttribute("data-done") || "Copied";
        setTimeout(function () { t.textContent = was; }, 1600);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done, function () { select(pre); });
      } else { select(pre); }
      return;
    }

    var card = t.closest(".change");
    if (card && t.hasAttribute("data-decide")) {
      decide(card, t.getAttribute("data-decide"));
      return;
    }
    if (t.classList.contains("again")) {
      var c = document.querySelector(".change");
      if (c) decide(c, "waiting");
    }
  });

  // The changing word of the headline: one word at a time, every 2.6 s, while the headline is on
  // screen and the page is visible; resting under reduced motion, on hover and when paused.
  var rot = { paused: false, hover: false, seen: true };
  (function () {
    var box = document.querySelector("[data-rot]");
    if (!box) return;
    var words = box.children;
    if (words.length < 2) return;
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      var b = document.querySelector(".rot-pause");
      if (b) b.hidden = true;
      return;
    }
    var h1 = box.closest("h1");
    if (h1) {
      h1.addEventListener("mouseenter", function () { rot.hover = true; });
      h1.addEventListener("mouseleave", function () { rot.hover = false; });
    }
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (e) { rot.seen = e[0].isIntersecting; }).observe(box);
    }
    var i = 0;
    setInterval(function () {
      if (rot.paused || rot.hover || !rot.seen || document.hidden) return;
      var cur = words[i];
      var next = words[(i + 1) % words.length];
      cur.classList.remove("on");
      cur.classList.add("out");
      next.classList.remove("out");
      next.classList.add("on");
      setTimeout(function () { cur.classList.remove("out"); }, 700); // back above, out of sight, after the push
      i = (i + 1) % words.length;
    }, 2600);
  })();

  function closeSheet() {
    var sheet = document.getElementById("sheet");
    if (sheet) sheet.hidden = true;
    var mb = document.querySelector(".menu-btn");
    if (mb) mb.setAttribute("aria-expanded", "false");
  }
  document.addEventListener("keydown", function (ev) {
    if (ev.key === "Escape") closeSheet();
  });

  function select(el) {
    if (!el) return;
    var r = document.createRange();
    r.selectNodeContents(el);
    var s = window.getSelection();
    s.removeAllRanges();
    s.addRange(r);
  }

  // decide draws the card as Epiak does once the person approves or rejects the change.
  function decide(card, what) {
    card.setAttribute("data-state", what);
    var state = card.querySelector(".state");
    var note = card.querySelector(".note");
    var btns = card.querySelector(".btns");
    var reply = document.querySelector(".reply");
    var again = document.querySelector(".again");
    state.textContent = state.getAttribute("data-" + what);
    note.textContent = note.getAttribute("data-" + what);
    btns.hidden = what !== "waiting";
    if (reply) {
      reply.hidden = what !== "done";
    }
    if (again) again.hidden = what === "waiting";
    var live = document.getElementById("chat-live");
    if (live) live.textContent = state.textContent + ". " + note.textContent;
  }
})();
