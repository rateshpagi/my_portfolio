(function () {
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var doc = document;

  /* ---------- word-by-word highlight statements ---------- */
  var statements = [];
  doc.querySelectorAll(".statement.hl").forEach(function (el) {
    if (reduce) return;
    var words = [];
    Array.prototype.slice.call(el.childNodes).forEach(function (n) {
      if (n.nodeType !== 3) return;
      var frag = doc.createDocumentFragment();
      n.textContent.split(/(\s+)/).forEach(function (part) {
        if (!part) return;
        if (/^\s+$/.test(part)) { frag.appendChild(doc.createTextNode(part)); return; }
        var s = doc.createElement("span"); s.className = "w"; s.textContent = part;
        frag.appendChild(s); words.push(s);
      });
      el.replaceChild(frag, n);
    });
    statements.push({ el: el, words: words, lit: -1 });
  });

  /* ---------- staggered groups ---------- */
  doc.querySelectorAll(".srail").forEach(function (r) {
    Array.prototype.forEach.call(r.children, function (c) { c.classList.add("rv"); });
  });
  doc.querySelectorAll(".tiles, .rail, .grid2, .steps, .bento, .srail").forEach(function (g) {
    var i = 0;
    Array.prototype.forEach.call(g.children, function (c) {
      if (c.classList.contains("rv")) { c.style.setProperty("--d", Math.min(i, 5) * 0.09 + "s"); i++; }
    });
  });

  /* ---------- typing code ---------- */
  function type(el) {
    var chars = el.querySelectorAll(".ch"), i = 0;
    if (reduce) { chars.forEach(function (c) { c.classList.add("on"); }); el.classList.add("done"); return; }
    (function step() {
      if (i >= chars.length) { setTimeout(function () { el.classList.add("done"); }, 250); return; }
      chars[i++].classList.add("on");
      var ch = chars[i - 1].textContent;
      setTimeout(step, ch === "\n" ? 160 : 38 + Math.random() * 40);
    })();
  }

  /* ---------- reveal on scroll ---------- */
  doc.querySelectorAll(".pcard svg").forEach(function (svg) {
    svg.querySelectorAll("path,rect,circle,line,polyline").forEach(function (s) { s.setAttribute("pathLength", "1"); });
  });
  function shown(el) {
    el.classList.add("in");
    if (el.classList.contains("bt-build")) setTimeout(function () { type(el); }, 500);
  }
  var rv = doc.querySelectorAll(".rv");
  if ("IntersectionObserver" in window && !reduce) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { shown(e.target); io.unobserve(e.target); } });
    }, { rootMargin: "0px 0px -10% 0px", threshold: 0.12 });
    rv.forEach(function (el) { io.observe(el); });
  } else {
    rv.forEach(shown);
  }

  /* ---------- scroll-linked effects ---------- */
  var lineup = doc.getElementById("lineup");
  var hero = doc.querySelector(".hero");
  var pars = doc.querySelectorAll("[data-par]");
  var tl = doc.getElementById("tl"), fill = doc.getElementById("tl-fill");
  var items = tl ? tl.querySelectorAll(".tl-item") : [];
  var sps = doc.querySelectorAll(".sp"), sms = doc.querySelectorAll(".sm"), spOn = -1;
  var ticking = false;

  function frame() {
    ticking = false;
    var vh = window.innerHeight;
    if (lineup && hero) {
      var p = Math.max(0, Math.min(1, window.scrollY / (hero.offsetHeight * 0.75)));
      lineup.style.setProperty("--p", p.toFixed(3));
    }
    pars.forEach(function (el) {
      var r = el.getBoundingClientRect();
      if (r.bottom < 0 || r.top > vh) return;
      var off = (r.top + r.height / 2 - vh / 2) / vh;
      el.style.translate = "0 " + (Math.max(0, off) * 70).toFixed(1) + "px";
    });
    statements.forEach(function (st) {
      var r = st.el.getBoundingClientRect();
      var prog = (vh * 0.82 - r.top) / (r.height + vh * 0.3);
      var n = Math.round(Math.max(0, Math.min(1, prog)) * st.words.length);
      if (n === st.lit) return;
      st.lit = n;
      st.words.forEach(function (w, i) { w.classList.toggle("on", i < n); });
    });
    if (sps.length) {
      var best = 0, bd = Infinity;
      sps.forEach(function (sp, i) {
        var r = sp.getBoundingClientRect(), d = Math.abs(r.top + r.height / 2 - vh / 2);
        if (d < bd) { bd = d; best = i; }
      });
      if (best !== spOn) {
        spOn = best;
        sps.forEach(function (sp, i) { sp.classList.toggle("on", i === best); });
        sms.forEach(function (sm, i) { sm.classList.toggle("on", i === best); });
      }
    }
    if (tl && fill) {
      var tr = tl.getBoundingClientRect(), mark = vh * 0.6;
      var h = Math.max(0, Math.min(tr.height, mark - tr.top));
      fill.style.setProperty("--fill", h + "px");
      items.forEach(function (it) {
        var d = it.querySelector(".dot").getBoundingClientRect();
        it.classList.toggle("lit", d.top < mark);
      });
    }
  }
  function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(frame); } }
  if (!reduce) {
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    frame();
  } else {
    doc.querySelectorAll(".sp").forEach(function (sp) { sp.classList.add("on"); });
  }
  if (reduce && tl) {
    items.forEach(function (it) { it.classList.add("lit"); });
    if (fill) fill.style.setProperty("--fill", "100%");
  }

  /* ---------- rail arrows ---------- */
  doc.querySelectorAll("[data-rail]").forEach(function (ctrl) {
    var rail = doc.getElementById(ctrl.getAttribute("data-rail"));
    if (!rail) return;
    var prev = ctrl.querySelector("[data-dir='-1']"), next = ctrl.querySelector("[data-dir='1']");
    function sync() {
      var max = rail.scrollWidth - rail.clientWidth - 2;
      prev.disabled = rail.scrollLeft <= 2;
      next.disabled = rail.scrollLeft >= max;
      ctrl.hidden = max <= 0;
    }
    [prev, next].forEach(function (b) {
      b.addEventListener("click", function () {
        rail.scrollBy({ left: +b.getAttribute("data-dir") * rail.clientWidth * 0.8, behavior: reduce ? "auto" : "smooth" });
      });
    });
    rail.addEventListener("scroll", sync, { passive: true });
    window.addEventListener("resize", sync);
    sync();
  });

  /* ---------- email: fall back to web mail if no app opens ---------- */
  var help = doc.getElementById("mail-help");
  doc.querySelectorAll("[data-mail]").forEach(function (a) {
    a.addEventListener("click", function () {
      var left = false;
      function gone() { left = true; }
      window.addEventListener("blur", gone, { once: true });
      doc.addEventListener("visibilitychange", gone, { once: true });
      setTimeout(function () {
        window.removeEventListener("blur", gone);
        if (!left && help) help.hidden = false;
      }, 1200);
    });
  });

  /* ---------- copy email ---------- */
  var copy = doc.getElementById("copy");
  if (copy) copy.addEventListener("click", function () {
    var email = copy.getAttribute("data-email"), out = doc.getElementById("copied");
    function done(msg) { out.textContent = msg; setTimeout(function () { out.textContent = ""; }, 2400); }
    if (navigator.clipboard) navigator.clipboard.writeText(email).then(function () { done("Email copied."); }, function () { done(email); });
    else done(email);
  });

  /* ---------- lightbox ---------- */
  var lb = doc.getElementById("lb");
  if (lb && lb.showModal) {
    var img = lb.querySelector("img"), cap = lb.querySelector("p"), last;
    doc.addEventListener("click", function (e) {
      var z = e.target.closest(".zoom");
      if (!z) return;
      var src = z.querySelector("img");
      last = z;
      img.src = src.currentSrc || src.src;
      img.alt = src.alt;
      cap.textContent = z.getAttribute("data-cap") || src.alt || "";
      lb.showModal();
    });
    lb.addEventListener("click", function (e) { if (e.target === lb || e.target.closest(".lb-x") || e.target.classList.contains("lb-in")) lb.close(); });
    lb.addEventListener("close", function () { img.removeAttribute("src"); if (last) last.focus(); });
  }
})();
