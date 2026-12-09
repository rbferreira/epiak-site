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

  // The screens: a ring of cards in 3D, the technique of React Bits' Circular Carousel without React.
  // A spring turns the ring and snaps to the nearest card; drag with momentum, arrows, keys and the
  // names below move it; the front card opens enlarged. One theme for the ring and the enlarged view,
  // following the page's theme until the visitor picks one. Nothing turns by itself.
  (function () {
    var ring = document.querySelector("[data-ring]");
    if (!ring) return;
    var rot = ring.querySelector(".ring-rot"), camera = ring.querySelector(".ring-camera");
    var cards = [].slice.call(ring.querySelectorAll(".ring-card"));
    var tabs = [].slice.call(document.querySelectorAll("[data-ring-go]"));
    var cap = document.querySelector(".ring-cap"), box = document.getElementById("lightbox");
    var big = document.getElementById("lb-img"), lbcap = document.getElementById("lb-cap");
    var n = cards.length, step = 360 / n, R = 1000, cw = 820, picked = null, lbAt = 0;
    var st = { angle: 0, target: 0, vel: 0, press: null, active: -1, raf: 0, last: 0 };
    var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var SPRING = 118, DAMP = 2 * Math.sqrt(SPRING), RAD = Math.PI / 180, TILT = 3;

    function pageTheme() {
      var t = root.getAttribute("data-theme");
      if (t === "light" || t === "dark") return t;
      return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
    }
    function theme() { return picked || pageTheme(); }
    function src(card, size) { return card.querySelector("img").getAttribute("data-shot") + theme() + "-" + size + ".webp"; }
    function paint() {
      cards.forEach(function (c) {
        var img = c.querySelector("img");
        img.srcset = src(c, 1440) + " 1440w, " + src(c, 2880) + " 2880w"; // a sharp front card on a dense screen
        img.src = src(c, 1440);
      });
      document.querySelectorAll("[data-gal-theme]").forEach(function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-gal-theme") === theme() ? "true" : "false"); });
      if (box && box.open) show(lbAt);
    }
    function measure() {
      var w = ring.getBoundingClientRect().width;
      cw = Math.floor(Math.min(w * (w < 700 ? 0.8 : 0.64), 864) / 16) * 16; // a multiple of 16: whole pixels everywhere
      cards.forEach(function (c) { c.querySelector("img").sizes = cw + "px"; });
      R = (cw + Math.max(24, cw * 0.04)) / (2 * Math.sin(Math.PI / n));
      ring.style.setProperty("--cw", cw + "px");
      // The camera looks down 3°; moving it back by R·cos and up by R·sin puts the front card's centre
      // exactly on the screen plane, at scale 1, so it is drawn pixel for pixel (its own -3° is undone in
      // render). Half a pixel of an odd width is moved too.
      var dx = Math.round(w / 2) - w / 2;
      camera.style.transform = "translate3d(" + dx + "px, " + (-R * Math.sin(TILT * RAD)).toFixed(3) + "px, " + (-R * Math.cos(TILT * RAD)).toFixed(3) + "px) rotateX(" + -TILT + "deg)";
      render();
    }
    function index() { return ((Math.round(-st.angle / step) % n) + n) % n; }
    function render() {
      rot.style.transform = "rotateY(" + st.angle + "deg)";
      cards.forEach(function (c, i) {
        var world = ((i * step + st.angle) % 360 + 540) % 360 - 180;
        var facing = Math.cos(world * RAD);
        // The card facing you undoes the camera's tilt, so it stands flat and sharp; the others keep it.
        var level = TILT * Math.pow(Math.max(0, facing), 6);
        c.style.transform = "rotateY(" + i * step + "deg) translateZ(" + R + "px) rotateX(" + level.toFixed(3) + "deg)";
        c.style.setProperty("--fade", (0.72 * Math.pow((1 - facing) / 2, 0.9)).toFixed(3));
      });
      var a = index();
      if (a !== st.active) {
        st.active = a;
        cards.forEach(function (c, i) { if (i === a) c.setAttribute("data-front", ""); else c.removeAttribute("data-front"); });
        tabs.forEach(function (b, i) { b.setAttribute("aria-pressed", i === a ? "true" : "false"); });
        var c = cards[a];
        cap.querySelector(".ring-count").textContent = String(a + 1).padStart(2, "0") + " / " + String(n).padStart(2, "0");
        cap.querySelector("b").textContent = c.getAttribute("data-t");
        cap.querySelector(".ring-desc").textContent = c.getAttribute("data-d");
      }
    }
    function frame(now) {
      st.raf = 0;
      var dt = st.last ? Math.min((now - st.last) / 1000, 0.05) : 1 / 60;
      st.last = now;
      if (!st.press || !st.press.moved) {
        for (var left = dt; left > 0; left -= 1 / 240) {
          var h = Math.min(left, 1 / 240);
          st.vel += (SPRING * (st.target - st.angle) - DAMP * st.vel) * h;
          st.angle += st.vel * h;
        }
      }
      render();
      if (Math.abs(st.target - st.angle) > 0.01 || Math.abs(st.vel) > 0.05 || (st.press && st.press.moved)) st.raf = requestAnimationFrame(frame);
      else { st.angle = st.target; st.vel = 0; st.last = 0; render(); }
    }
    function wake() { if (reduced) { st.angle = st.target; st.vel = 0; render(); return; } if (!st.raf) st.raf = requestAnimationFrame(frame); }
    function go(i) {
      var t = -i * step;
      st.target = t + 360 * Math.round((st.angle - t) / 360);
      wake();
    }
    function stepBy(d) { st.target = Math.round(st.target / step) * step - d * step; wake(); }

    function show(i) {
      lbAt = (i + n) % n;
      var c = cards[lbAt], b = document.createElement("b");
      big.src = src(c, 2880); big.alt = c.getAttribute("data-t");
      b.textContent = c.getAttribute("data-t");
      lbcap.replaceChildren(b, " " + c.getAttribute("data-d"));
    }
    function open(i) { if (box && box.showModal) { show(i); box.showModal(); } }

    ring.addEventListener("pointerdown", function (e) {
      if (e.button !== 0 || e.target.closest("button")) return;
      st.press = { id: e.pointerId, x: e.clientX, y: e.clientY, angle: st.angle, moved: false, samples: [{ t: performance.now(), a: st.angle }] };
    });
    ring.addEventListener("pointermove", function (e) {
      var p = st.press;
      if (!p || p.id !== e.pointerId) return;
      var dx = e.clientX - p.x, dy = e.clientY - p.y;
      if (!p.moved) {
        if (Math.abs(dx) < 6) return;
        if (Math.abs(dy) > Math.abs(dx) * 1.2) { st.press = null; return; }
        p.moved = true; ring.setAttribute("data-dragging", "");
        try { ring.setPointerCapture(e.pointerId); } catch (err) {}
      }
      st.angle = p.angle + dx * 180 / (Math.PI * R);
      var now = performance.now();
      p.samples.push({ t: now, a: st.angle });
      while (p.samples.length > 2 && now - p.samples[0].t > 110) p.samples.shift();
      st.target = st.angle; st.vel = 0;
      render();
    });
    function release(e) {
      var p = st.press;
      if (!p || p.id !== e.pointerId) return;
      st.press = null;
      ring.removeAttribute("data-dragging");
      if (!p.moved) {
        var c = e.target.closest(".ring-card");
        if (c) { var i = +c.getAttribute("data-i"); if (i === st.active) open(i); else go(i); }
        return;
      }
      var f = p.samples[0], l = p.samples[p.samples.length - 1], span = (l.t - f.t) / 1000;
      var v = span > 0.008 ? Math.max(-600, Math.min(600, (l.a - f.a) / span)) : 0;
      st.target = Math.round((st.angle + v * 0.22) / step) * step;
      wake();
    }
    ring.addEventListener("pointerup", release);
    ring.addEventListener("pointercancel", release);
    ring.addEventListener("keydown", function (e) {
      if (e.key === "ArrowRight") stepBy(1);
      else if (e.key === "ArrowLeft") stepBy(-1);
      else if (e.key === "Home") go(0);
      else if (e.key === "End") go(n - 1);
      else if (e.key === "Enter" || e.key === " ") open(st.active);
      else return;
      e.preventDefault();
    });
    document.addEventListener("click", function (ev) {
      var t = ev.target.closest ? ev.target.closest("button") : null;
      if (!t) return;
      if (t.hasAttribute("data-theme-set")) { setTimeout(paint, 0); return; }
      if (t.hasAttribute("data-gal-theme")) { picked = t.getAttribute("data-gal-theme"); paint(); return; }
      if (t.hasAttribute("data-ring-step")) { stepBy(+t.getAttribute("data-ring-step")); return; }
      if (t.hasAttribute("data-ring-go")) { go(+t.getAttribute("data-ring-go")); return; }
      if (t.hasAttribute("data-ring-open")) { open(st.active); return; }
      if (t.hasAttribute("data-lb-step")) { show(lbAt + (+t.getAttribute("data-lb-step"))); return; }
      if (t.classList.contains("lb-close") && box) box.close();
    });
    if (box) {
      box.addEventListener("keydown", function (e) {
        if (e.key === "ArrowRight") show(lbAt + 1);
        if (e.key === "ArrowLeft") show(lbAt - 1);
      });
      box.addEventListener("click", function (e) { if (e.target === box) box.close(); });
      box.addEventListener("close", function () { go(lbAt); });
    }
    if (window.matchMedia) {
      var mq = window.matchMedia("(prefers-color-scheme: dark)");
      if (mq.addEventListener) mq.addEventListener("change", function () { if (!picked) paint(); });
    }
    if ("ResizeObserver" in window) new ResizeObserver(measure).observe(ring);
    paint();
    measure();
  })();
})();
