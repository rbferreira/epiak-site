// Epiak's landing page: the theme, the menu on a phone, copying a command and the replica of
// Epibot's change card. No tracking, no network.
(function () {
  "use strict";
  var root = document.documentElement;
  var KEY = "epiak-site.theme";
  var order = ["system", "light", "dark"];

  function read() {
    try { return localStorage.getItem(KEY) || "system"; } catch (e) { return "system"; }
  }
  function apply(theme) {
    if (theme === "light" || theme === "dark") root.setAttribute("data-theme", theme);
    else root.removeAttribute("data-theme");
    var btn = document.querySelector(".theme-btn");
    if (btn) {
      btn.setAttribute("data-mode", theme);
      var label = btn.getAttribute("data-label-" + theme);
      if (label) { btn.setAttribute("aria-label", label); btn.setAttribute("title", label); }
    }
  }
  apply(read());

  document.addEventListener("click", function (ev) {
    var t = ev.target.closest ? ev.target.closest("button, a") : null;
    if (!t) return;

    if (t.classList.contains("theme-btn")) {
      var next = order[(order.indexOf(read()) + 1) % order.length];
      try { if (next === "system") localStorage.removeItem(KEY); else localStorage.setItem(KEY, next); } catch (e) {}
      apply(next);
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
