/*
 * Ateşci Hukuk – site etkileşimleri (v12: ana sayfa + Hakkımızda)
 * GSAP (SplitText, DrawSVG).
 * Kütüphaneler yüklenemezse menü yine açılır kapanır; sayfa hareketsiz ama eksiksiz görünür.
 */
(function () {
  "use strict";
  var doc = document;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var hasGsap = typeof window.gsap !== "undefined";
  var motion = hasGsap && !reduce;
  var finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  var EN = (doc.documentElement.lang || "").slice(0, 2) === "en";
  var T = EN
    ? { open: "Open menu", close: "Close menu", soon: function () { return "This page is not ready yet."; } }
    : { open: "Menüyü aç", close: "Menüyü kapat", soon: function (n) { return n + " sayfası henüz hazır değil."; } };
  if (motion) doc.documentElement.classList.add("hareket");

  /* ============================================================ */
  /* Menü: simgenin altında açılan küçük liste                      */
  /* Şeritler bağlantıların altına iner, yıldızlar listenin çevresine dağılır */
  /* ============================================================ */
  var menu = doc.querySelector("[data-menu]");
  var btn = doc.querySelector("[data-menu-btn]");
  var dd = doc.querySelector("[data-dd]");
  var note = doc.querySelector("[data-note]");
  var links = Array.prototype.slice.call(dd.querySelectorAll(".dd-link"));
  var linkBars = Array.prototype.slice.call(dd.querySelectorAll(".dd-bar"));
  var iconBars = Array.prototype.slice.call(btn.querySelectorAll(".mp-bar"));
  var stars = Array.prototype.slice.call(btn.querySelectorAll(".mp-star"));
  var open = false;
  var busy = null;
  var floats = [];

  function rect(el) { return el.getBoundingClientRect(); }
  function mid(el) { var r = rect(el); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }

  // Yıldızların listenin çevresindeki yerleri
  function starTargets() {
    var r = rect(dd);
    var per = 2 * (r.width + r.height);
    return stars.map(function (s, i) {
      var d = ((i + 0.5) / stars.length) * per;
      var off = 7 + ((i * 5) % 9);
      var x, y;
      if (d < r.width) { x = r.left + d; y = r.top - off; }
      else if ((d -= r.width) < r.height) { x = r.right + off; y = r.top + d; }
      else if ((d -= r.height) < r.width) { x = r.right - d; y = r.bottom + off; }
      else { d -= r.width; x = r.left - off; y = r.bottom - d; }
      return { x: x, y: y };
    });
  }

  function barFrom(i) {
    gsap.set(linkBars[i], { clearProps: "transform" });
    var f = rect(iconBars[i]), t = rect(linkBars[i]);
    return { x: f.left - t.left, y: f.top - t.top, scaleX: f.width / t.width, scaleY: f.height / t.height, transformOrigin: "0 0" };
  }

  function killFloats() { floats.forEach(function (f) { f.kill(); }); floats = []; }

  function openMenu() {
    open = true;
    if (busy) busy.kill();
    btn.setAttribute("aria-expanded", "true");
    btn.setAttribute("aria-label", T.close);
    note.textContent = "";
    dd.hidden = false;
    menu.classList.add("is-open", "is-x");
    if (!motion) return;
    killFloats();
    gsap.set(stars, { x: 0, y: 0 });
    var home = stars.map(mid), t = starTargets();
    var tl = gsap.timeline({ onComplete: function () { busy = null; } });
    tl.fromTo(dd, { clipPath: "inset(0% 0% 100% 100% round 10px)" }, { clipPath: "inset(0% 0% 0% 0% round 10px)", duration: 0.55, ease: "expo.out" }, 0);
    linkBars.forEach(function (b, i) {
      tl.fromTo(b, Object.assign(barFrom(i), { opacity: 1 }), { x: 0, y: 0, scaleX: 1, scaleY: 1, opacity: 0.9, duration: 0.75, ease: "expo.inOut", clearProps: "transform,transformOrigin,opacity" }, 0.02 + i * 0.06);
    });
    tl.fromTo(links, { opacity: 0, x: 10 }, { opacity: 1, x: 0, duration: 0.5, ease: "expo.out", stagger: 0.06 }, 0.15);
    stars.forEach(function (s, i) {
      tl.to(s, {
        x: t[i].x - home[i].x, y: t[i].y - home[i].y,
        scale: s.hasAttribute("data-big") ? 1.7 : 2.3,
        rotation: gsap.utils.random(-200, 200),
        duration: gsap.utils.random(0.7, 1), ease: "expo.out", overwrite: true,
      }, 0.04 + i * 0.015);
    });
    tl.add(function () {
      stars.forEach(function (s) {
        floats.push(gsap.to(s, { y: "+=" + gsap.utils.random(-4, 4), rotation: "+=" + gsap.utils.random(-15, 15), duration: gsap.utils.random(1.6, 2.6), repeat: -1, yoyo: true, ease: "sine.inOut" }));
      });
    });
    busy = tl;
  }

  function closeMenu(focusBtn) {
    open = false;
    if (busy) busy.kill();
    btn.setAttribute("aria-expanded", "false");
    btn.setAttribute("aria-label", T.open);
    menu.classList.remove("is-x");
    if (focusBtn) btn.focus();
    function done() { dd.hidden = true; menu.classList.remove("is-open"); busy = null; }
    if (!motion) { done(); return; }
    killFloats();
    var tl = gsap.timeline({ onComplete: done });
    linkBars.forEach(function (b, i) {
      var tr = rect(b), f = rect(iconBars[i]);
      tl.to(b, { x: f.left - tr.left, y: f.top - tr.top, scaleX: f.width / tr.width, scaleY: f.height / tr.height, transformOrigin: "0 0", opacity: 1, duration: 0.6, ease: "expo.inOut" }, i * 0.04);
    });
    tl.to(links, { opacity: 0, duration: 0.25, ease: "power2.in" }, 0);
    tl.to(stars, { x: 0, y: 0, scale: 1, rotation: 0, duration: 0.6, ease: "expo.inOut", stagger: { each: 0.01, from: "random" }, overwrite: true }, 0);
    tl.to(dd, { clipPath: "inset(0% 0% 100% 100% round 10px)", duration: 0.45, ease: "expo.in" }, 0.2);
    busy = tl;
  }

  btn.addEventListener("click", function () { if (open) closeMenu(false); else openMenu(); });
  doc.addEventListener("keydown", function (e) { if (e.key === "Escape" && open) closeMenu(true); });
  doc.addEventListener("pointerdown", function (e) { if (open && !menu.contains(e.target)) closeMenu(false); });
  menu.addEventListener("focusout", function () {
    setTimeout(function () { if (open && doc.hasFocus() && !menu.contains(doc.activeElement)) closeMenu(false); }, 0);
  });
  links.forEach(function (a) {
    if (!a.hasAttribute("data-soon")) return;
    a.addEventListener("click", function (e) {
      e.preventDefault();
      note.textContent = T.soon(a.querySelector(".dd-t").textContent);
    });
  });
  window.addEventListener("resize", function () { if (open) closeMenu(false); });

  // Düğmenin üzerine gelince yıldızlar kıpırdar
  if (motion) {
    btn.addEventListener("mouseenter", function () {
      if (open) return;
      gsap.to(stars, { rotation: "random(-28, 28)", scale: 1.3, duration: 0.3, ease: "power2.out", yoyo: true, repeat: 1, stagger: { each: 0.012, from: "random" }, overwrite: true });
    });
  }

  /* ============================================================ */
  /* Yukarı dön oku: aşağı inince belirir, alt bilgiye gelince onun  */
  /* üstüne çıkar; üzerine gelince uzanır, tıklayınca fırlar ve     */
  /* sayfa yumuşakça başa döner                                     */
  /* ============================================================ */
  var toTop = doc.querySelector("[data-to-top]");
  if (toTop) (function () {
    var arrow = toTop.querySelector("img");
    var foot = doc.querySelector(".ab-foot");
    var going = false, bob = null;
    toTop.classList.add("is-js");

    function place() {
      var y = window.scrollY, vh = window.innerHeight;
      var on = y > vh * 0.6 && !going;
      if (on !== toTop.classList.contains("is-on")) {
        toTop.classList.toggle("is-on", on);
        if (motion) {
          if (on) startBob(); else stopBob();
        }
      }
      // Alt bilgi göründüğünde ok onun üstünde durur
      var lift = 0;
      if (foot) {
        var cs = getComputedStyle(toTop);
        var base = parseFloat(cs.bottom) - (parseFloat(cs.getPropertyValue("--lift")) || 0);
        var line = (foot.firstElementChild || foot).getBoundingClientRect().top - 14;
        lift = Math.max(0, vh - line - base);
      }
      toTop.style.setProperty("--lift", Math.round(lift) + "px");
    }
    function startBob() {
      stopBob();
      // Ara sıra iki küçük sıçrama, sonra dinlenme
      bob = gsap.timeline({ repeat: -1, repeatDelay: 3.2, delay: 1.2 })
        .to(arrow, { y: -6, scaleY: 1.06, duration: 0.22, ease: "power2.out" })
        .to(arrow, { y: 0, scaleY: 1, duration: 0.35, ease: "bounce.out" })
        .to(arrow, { y: -3, duration: 0.16, ease: "power2.out" })
        .to(arrow, { y: 0, duration: 0.28, ease: "bounce.out" });
    }
    function stopBob() { if (bob) { bob.kill(); bob = null; } }

    window.addEventListener("scroll", place, { passive: true });
    window.addEventListener("resize", place);
    place();

    if (motion) {
      toTop.addEventListener("pointerenter", function () {
        if (going) return;
        if (bob) bob.pause();
        gsap.to(arrow, { y: -7, scaleY: 1.12, scaleX: 0.94, rotation: 0, duration: 0.45, ease: "back.out(2.5)", overwrite: true });
      });
      toTop.addEventListener("pointerleave", function () {
        if (going) return;
        gsap.to(arrow, { y: 0, scaleY: 1, scaleX: 1, duration: 0.6, ease: "elastic.out(1, .4)", overwrite: true, onComplete: function () { if (bob) bob.resume(); } });
      });
    }

    toTop.addEventListener("click", function (e) {
      e.preventDefault();
      // Odağı başlığa yalnızca klavyeyle kullanıldığında taşı; fareyle tıklamada başlıkta çerçeve çıkmasın
      var h1 = e.detail === 0 ? doc.querySelector("h1") : null;
      if (!h1 && doc.activeElement === toTop) toTop.blur();
      function done() {
        going = false;
        if (h1) {
          h1.setAttribute("tabindex", "-1");
          h1.focus({ preventScroll: true });
          h1.addEventListener("blur", function () { h1.removeAttribute("tabindex"); }, { once: true });
        }
        if (motion) gsap.set(arrow, { clearProps: "transform,opacity" });
        place();
      }
      if (!motion) { window.scrollTo(0, 0); done(); return; }
      going = true;
      stopBob();
      var start = window.scrollY;
      var dur = gsap.utils.clamp(0.7, 1.4, start / 1600);
      // Ok önce çömelir, sonra yukarı fırlar
      gsap.timeline()
        .to(arrow, { scaleY: 0.82, scaleX: 1.1, y: 2, duration: 0.14, ease: "power2.out", overwrite: true })
        .to(arrow, { y: -window.innerHeight * 0.9, scaleY: 1.35, scaleX: 0.85, opacity: 0, duration: 0.6, ease: "power3.in" });
      var s = { y: start };
      gsap.to(s, { y: 0, duration: dur, delay: 0.12, ease: "power3.inOut", onUpdate: function () { window.scrollTo(0, s.y); }, onComplete: done });
    });
  })();

  /* ============================================================ */
  /* Hakkımızda kitabı: geniş ekranda iki yaprak ortadaki ciltten     */
  /* çevrilir. Düğmeler, bölüm adları, ok tuşları, fare tekeri ve     */
  /* parmakla kaydırma aynı işi yapar. Dar ekranda kitap devre dışı   */
  /* ============================================================ */
  var book = doc.querySelector("[data-book]");
  if (book) (function () {
    var leaves = [].slice.call(book.querySelectorAll("[data-leaf]"));
    var pages = [].slice.call(book.querySelectorAll(".pg"));
    var nav = doc.querySelector("[data-book-nav]");
    var tabs = [].slice.call(nav.querySelectorAll("[data-go]"));
    var prev = nav.querySelector("[data-prev]"), next = nav.querySelector("[data-next]");
    var mq = window.matchMedia("(min-width: 64rem) and (min-height: 38rem)");
    var at = 0, turning = 0, last = leaves.length;
    doc.documentElement.classList.add("kitap");

    function stack(i, turned) { leaves[i].style.zIndex = turned ? i + 1 : last - i + 1; }
    function pose(i, turned) {
      stack(i, turned);
      if (hasGsap) gsap.set(leaves[i], { rotationY: turned ? -180 : 0 });
      else leaves[i].style.transform = turned ? "rotateY(-180deg)" : "";
    }
    // Görünmeyen sayfalar klavyeye ve ekran okuyucuya kapalı
    function sync() {
      pages.forEach(function (p, i) {
        p.inert = mq.matches && i !== at * 2 && i !== at * 2 + 1;
      });
      tabs.forEach(function (t, i) { if (i === at) t.setAttribute("aria-current", "true"); else t.removeAttribute("aria-current"); });
      prev.disabled = at === 0;
      next.disabled = at === last;
    }
    function bars() {
      [at * 2, at * 2 + 1].forEach(function (i) {
        var b = pages[i].querySelectorAll(".hl-bar");
        if (b.length) gsap.fromTo(b, { clipPath: "inset(0% 100% 0% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: 0.7, ease: "power2.inOut", stagger: 0.16, delay: 0.75, overwrite: true });
      });
    }
    function go(n) {
      n = Math.max(0, Math.min(last, n));
      if (n === at || turning || !mq.matches || doc.querySelector(".is-open")) return;
      var from = at, fwd = n > at, list = [];
      at = n;
      sync();
      for (var i = Math.min(from, n); i < Math.max(from, n); i++) list.push(i);
      if (!fwd) list.reverse();
      if (!motion) { list.forEach(function (k) { pose(k, fwd); }); return; }
      bars();
      list.forEach(function (k, j) {
        turning++;
        gsap.timeline({ delay: j * 0.14, onComplete: function () { turning--; } })
          .set(leaves[k], { zIndex: 20 + (fwd ? -j : j) })
          .to(leaves[k], { rotationY: fwd ? -180 : 0, duration: 1.15, ease: "power2.inOut" })
          .set(leaves[k], { zIndex: fwd ? 20 + j : 20 - j }, 0.575)
          .add(function () { stack(k, fwd); });
      });
    }
    function reset() {
      if (mq.matches) leaves.forEach(function (l, i) { pose(i, i < at); });
      else leaves.forEach(function (l) { l.style.transform = ""; l.style.zIndex = ""; });
      sync();
    }
    tabs.forEach(function (t, i) { t.addEventListener("click", function () { go(i); }); });
    prev.addEventListener("click", function () { go(at - 1); });
    next.addEventListener("click", function () { go(at + 1); });
    doc.addEventListener("keydown", function (e) {
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      if (e.key === "ArrowRight" || e.key === "PageDown") go(at + 1);
      else if (e.key === "ArrowLeft" || e.key === "PageUp") go(at - 1);
    });
    // Teker: bir itiş bir sayfa; itişin kuyruğu ikinci sayfayı çevirmesin
    var wheelAt = 0;
    window.addEventListener("wheel", function (e) {
      if (!mq.matches || e.ctrlKey) return;
      var d = Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
      var now = performance.now(), quiet = now - wheelAt > 160;
      if (Math.abs(d) < 4) return;
      wheelAt = now;
      if (quiet) go(at + (d > 0 ? 1 : -1));
    }, { passive: true });
    var tx = null;
    book.addEventListener("touchstart", function (e) { tx = e.touches[0].clientX; }, { passive: true });
    book.addEventListener("touchend", function (e) {
      if (tx === null) return;
      var d = e.changedTouches[0].clientX - tx;
      tx = null;
      if (Math.abs(d) > 50) go(at + (d < 0 ? 1 : -1));
    }, { passive: true });
    mq.addEventListener("change", reset);
    reset();
  })();

  /* ============================================================ */
  /* Balonlar: tıklanan balon elden kurtulur, ipiyle birlikte uçar  */
  /* ============================================================ */
  var scene = doc.querySelector("[data-scene]");
  var bBtns = [], sway = function () {}, sunBtn = null;
  if (scene) (function () {
  var geo = JSON.parse(scene.getAttribute("data-geo"));
  var SW = +scene.getAttribute("data-w");
  bBtns = Array.prototype.slice.call(scene.querySelectorAll(".balloon"));
  var bPaths = Array.prototype.slice.call(scene.querySelectorAll(".str"));
  var held = geo.map(function () { return true; });
  var gone = geo.map(function () { return false; });
  var ropes = geo.map(function () { return null; });
  var idle = geo.map(function () { return []; });
  var f1 = function (n) { return Math.round(n * 10) / 10; };

  function scale() { return SW / (scene.offsetWidth || SW); }
  function knot(i) {
    var x = 0, y = 0;
    if (hasGsap) { x = gsap.getProperty(bBtns[i], "x"); y = gsap.getProperty(bBtns[i], "y"); }
    var k = scale();
    return [geo[i].k[0] + x * k, geo[i].k[1] + y * k];
  }
  // Elin altından sarkan ip ucu
  function tail(i) {
    var g = geo[i].g;
    return [g[0] - 16 + (i % 4) * 10, g[1] + 92 + (i % 3) * 13];
  }
  function quad(a, c, b, t) {
    var u = 1 - t;
    return [u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]];
  }
  function heldCurves(i, time) {
    var a = knot(i), g = geo[i].g, t = tail(i);
    var dx = g[0] - a[0], dy = g[1] - a[1], len = Math.hypot(dx, dy) || 1;
    var bend = (i % 2 ? 1 : -1) * (5 + (i % 3) * 3) + Math.sin(time * 0.0011 + i * 1.7) * 2.5;
    var c1 = [(a[0] + g[0]) / 2 - dy / len * bend, (a[1] + g[1]) / 2 + dx / len * bend];
    var c2 = [(g[0] + t[0]) / 2 + (i % 2 ? 7 : -7), (g[1] + t[1]) / 2];
    return [[a, c1, g], [g, c2, t]];
  }
  function heldD(i, time) {
    var c = heldCurves(i, time);
    return "M" + f1(c[0][0][0]) + " " + f1(c[0][0][1]) + "Q" + f1(c[0][1][0]) + " " + f1(c[0][1][1]) + " " + f1(c[0][2][0]) + " " + f1(c[0][2][1]) +
      "Q" + f1(c[1][1][0]) + " " + f1(c[1][1][1]) + " " + f1(c[1][2][0]) + " " + f1(c[1][2][1]);
  }
  // Serbest kalan ip: uçları balona bağlı, gerisi yerçekimiyle sarkan basit bir halat
  function makeRope(i) {
    var c = heldCurves(i, performance.now()), pts = [];
    for (var s = 0; s <= 8; s++) pts.push(quad(c[0][0], c[0][1], c[0][2], s / 8));
    for (s = 1; s <= 4; s++) pts.push(quad(c[1][0], c[1][1], c[1][2], s / 4));
    var total = 0;
    for (s = 1; s < pts.length; s++) total += Math.hypot(pts[s][0] - pts[s - 1][0], pts[s][1] - pts[s - 1][1]);
    return { p: pts, q: pts.map(function (v) { return v.slice(); }), seg: total / (pts.length - 1) };
  }
  function stepRope(i, r) {
    var p = r.p, q = r.q, n = p.length, j, it;
    for (j = 1; j < n; j++) {
      var vx = (p[j][0] - q[j][0]) * 0.95, vy = (p[j][1] - q[j][1]) * 0.95;
      q[j][0] = p[j][0]; q[j][1] = p[j][1];
      p[j][0] += vx; p[j][1] += vy + 0.45;
    }
    p[0] = knot(i);
    for (it = 0; it < 5; it++) {
      for (j = 0; j < n - 1; j++) {
        var a = p[j], b = p[j + 1], dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 0.001;
        var diff = (d - r.seg) / d;
        if (j === 0) { b[0] -= dx * diff; b[1] -= dy * diff; }
        else { a[0] += dx * diff * 0.5; a[1] += dy * diff * 0.5; b[0] -= dx * diff * 0.5; b[1] -= dy * diff * 0.5; }
      }
    }
    var d = "M" + f1(p[0][0]) + " " + f1(p[0][1]);
    for (j = 1; j < n - 1; j++) d += "Q" + f1(p[j][0]) + " " + f1(p[j][1]) + " " + f1((p[j][0] + p[j + 1][0]) / 2) + " " + f1((p[j][1] + p[j + 1][1]) / 2);
    return d + "L" + f1(p[n - 1][0]) + " " + f1(p[n - 1][1]);
  }
  function frame(time) {
    for (var i = 0; i < geo.length; i++) {
      if (gone[i]) continue;
      bPaths[i].setAttribute("d", held[i] ? heldD(i, time) : stepRope(i, ropes[i]));
      if (!held[i] && hasGsap) bPaths[i].style.opacity = gsap.getProperty(bBtns[i], "opacity");
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  sway = function (i) {
    if (!motion) return;
    idle[i].forEach(function (t) { t.kill(); });
    idle[i] = [
      gsap.to(bBtns[i], { rotation: gsap.utils.random(2, 4) * (i % 2 ? 1 : -1), duration: gsap.utils.random(2.2, 3.2), repeat: -1, yoyo: true, ease: "sine.inOut", delay: -gsap.utils.random(0, 2) }),
      gsap.to(bBtns[i], { y: -gsap.utils.random(3, 6), duration: gsap.utils.random(1.8, 2.6), repeat: -1, yoyo: true, ease: "sine.inOut", delay: -gsap.utils.random(0, 2) }),
    ];
  };

  function respawn() {
    geo.forEach(function (g, i) {
      held[i] = true; gone[i] = false; ropes[i] = null;
      var b = bBtns[i];
      b.classList.remove("is-gone");
      b.removeAttribute("tabindex"); b.removeAttribute("aria-hidden");
      bPaths[i].style.opacity = "";
      if (hasGsap) {
        gsap.set(b, { x: 0, y: 0, rotation: 0, opacity: 1, scale: motion ? 0 : 1 });
        if (motion) gsap.to(b, { scale: 1, duration: 0.9, ease: "back.out(1.8)", delay: 0.1 + i * 0.09, onComplete: function () { sway(i); } });
      }
    });
  }

  function finish(i) {
    gone[i] = true;
    bBtns[i].classList.add("is-gone");
    bBtns[i].setAttribute("tabindex", "-1");
    bBtns[i].setAttribute("aria-hidden", "true");
    bPaths[i].setAttribute("d", "");
    if (gone.every(Boolean)) setTimeout(respawn, 1600);
  }

  function release(i) {
    if (!held[i]) return;
    var b = bBtns[i];
    if (doc.activeElement === b) b.blur();
    if (!motion) {
      held[i] = false;
      if (hasGsap) gsap.to(b, { opacity: 0, duration: 0.3, onComplete: function () { finish(i); } });
      else finish(i);
      return;
    }
    idle[i].forEach(function (t) { t.kill(); });
    ropes[i] = makeRope(i);
    held[i] = false;
    var r = b.getBoundingClientRect();
    var rise = r.bottom + 120;
    var dur = 1.2 + rise / 260;
    gsap.timeline({ onComplete: function () { finish(i); } })
      .to(b, { y: "-=16", scale: 1, duration: 0.25, ease: "power2.out" })
      .to(b, { y: "-=" + rise, duration: dur, ease: "power1.in" }, 0.15)
      .to(b, { opacity: 0, duration: 0.9, ease: "power1.in" }, 0.15 + dur - 0.9);
    gsap.to(b, { x: "+=" + gsap.utils.random(-110, 110), duration: dur, ease: "sine.inOut" });
    gsap.to(b, { rotation: gsap.utils.random(6, 11), duration: 0.8, repeat: Math.ceil(dur / 0.8), yoyo: true, ease: "sine.inOut", startAt: { rotation: -gsap.utils.random(4, 8) } });
  }

  bBtns.forEach(function (b, i) {
    b.addEventListener("click", function () { release(i); });
    if (motion) {
      b.addEventListener("pointerenter", function () { if (held[i]) gsap.to(b, { scale: 1.06, duration: 0.35, ease: "power3.out" }); });
      b.addEventListener("pointerleave", function () { if (held[i]) gsap.to(b, { scale: 1, duration: 0.5, ease: "power3.out" }); });
    }
  });

  /* ============================================================ */
  /* Güneş: ışınlar yavaşça döner, yüz imlece bakar, tıklayınca parlar */
  /* ============================================================ */
  sunBtn = doc.querySelector("[data-sun]");
  if (sunBtn && motion) {
    var rays = sunBtn.querySelector(".sun-rays");
    var rw = sunBtn.querySelector(".sun-rw");
    var face = sunBtn.querySelector(".sun-face");
    var glow = sunBtn.querySelector(".sun-glow");
    var spin = gsap.to(rays, { rotation: 360, duration: 70, ease: "none", repeat: -1 });
    var breathe = gsap.to(rw, { scale: 1.045, duration: 2.6, ease: "sine.inOut", yoyo: true, repeat: -1 });
    sunBtn.addEventListener("pointerenter", function () {
      gsap.to(spin, { timeScale: 7, duration: 0.8, ease: "power2.out" });
      gsap.to(face, { scale: 1.06, duration: 0.5, ease: "back.out(2)" });
    });
    sunBtn.addEventListener("pointerleave", function () {
      gsap.to(spin, { timeScale: 1, duration: 1.4, ease: "power2.out" });
      gsap.to(face, { scale: 1, duration: 0.6, ease: "power3.out" });
    });
    sunBtn.addEventListener("click", function () {
      breathe.pause();
      gsap.fromTo(rw, { scale: 1.4 }, { scale: 1, duration: 1.5, ease: "elastic.out(1, .35)", overwrite: true, onComplete: function () { breathe.restart(); } });
      gsap.to(spin, { timeScale: 14, duration: 0.15, yoyo: true, repeat: 1, repeatDelay: 0.5, ease: "power2.inOut", onComplete: function () { gsap.to(spin, { timeScale: sunBtn.matches(":hover") ? 7 : 1, duration: 0.8 }); } });
      gsap.timeline()
        .to(face, { y: -12, scaleX: 0.95, scaleY: 1.06, duration: 0.18, ease: "power2.out" })
        .to(face, { y: 0, scaleX: 1, scaleY: 1, duration: 1, ease: "elastic.out(1, .35)" });
      gsap.fromTo(glow, { opacity: 1, scale: 0.8 }, { opacity: 0, scale: 1.7, duration: 1.3, ease: "power2.out", clearProps: "opacity,transform" });
    });
    // Yüz, imlecin olduğu yöne hafifçe döner
    if (finePointer) {
      var fr = gsap.quickTo(face, "rotation", { duration: 0.8, ease: "power3" });
      var fx = gsap.quickTo(face, "x", { duration: 0.8, ease: "power3" });
      window.addEventListener("pointermove", function (e) {
        var r = sunBtn.getBoundingClientRect();
        var dx = (e.clientX - (r.left + r.width / 2)) / innerWidth;
        fr(gsap.utils.clamp(-10, 10, dx * 24));
        fx(gsap.utils.clamp(-5, 5, dx * 12));
      });
    }
  }

  })();

  if (!hasGsap) return;
  ["SplitText", "DrawSVGPlugin"].forEach(function (n) { if (window[n]) gsap.registerPlugin(window[n]); });
  doc.documentElement.classList.add("anim");

  if (!motion) return;
  if (!scene) { if (doc.querySelector(".about")) aboutPage(); return; }

  /* ============================================================ */
  /* Açılış hareketi (giriş ekranı yok)                             */
  /* ============================================================ */
  var fontsReady = doc.fonts && doc.fonts.ready
    ? Promise.race([doc.fonts.ready, new Promise(function (r) { setTimeout(r, 1500); })])
    : Promise.resolve();
  gsap.set("[data-title]", { autoAlpha: 0 });
  gsap.set("[data-fade]", { opacity: 0, y: 14 });
  gsap.set(bBtns, { scale: 0 });
  gsap.set(".kids", { opacity: 0, y: 12 });
  gsap.set(sunBtn, { opacity: 0, scale: 0.6, y: 30 });

  fontsReady.then(function () {
    var ht = doc.querySelector("[data-title]");
    // Harfler baştan ayrılır; açılıştan sonra satır kalıpları kalkınca yazı kaymaz
    var split = window.SplitText ? SplitText.create(ht, { type: "lines,words,chars", mask: "lines" }) : null;
    var lines = split ? split.lines : [ht];
    gsap.set(ht, { autoAlpha: 1 });
    var tl = gsap.timeline({ onComplete: function () { titleFx(ht, split); } });
    tl.from(lines, { yPercent: 110, duration: 1.3, ease: "expo.out", stagger: 0.1 }, 0)
      .to(".kids", { opacity: 1, y: 0, duration: 1.1, ease: "expo.out" }, 0.25)
      .to(sunBtn, { opacity: 1, scale: 1, y: 0, duration: 1.4, ease: "expo.out" }, 0.4)
      .to(bBtns, { scale: 1, duration: 1, ease: "back.out(1.8)", stagger: { each: 0.08, onComplete: function () { sway(bBtns.indexOf(this.targets()[0])); } } }, 0.55)
      .to("[data-fade]", { opacity: 1, y: 0, duration: 1, ease: "expo.out", stagger: 0.08 }, 0.45);
    if (window.DrawSVGPlugin) tl.from(".scribble [data-draw]", { drawSVG: "0%", duration: 1.1, ease: "power2.inOut", stagger: 0.25 }, 0.6);
  });


  /* ============================================================ */
  /* Hakkımızda                                                    */
  /* Başlık ana sayfadaki gibi açılır; giriş paragrafı satır satır  */
  /* yükselir; balon ipiyle sallanır, imleçten kaçar, tıklanınca    */
  /* uçar ve bir süre sonra geri gelir; kaydırdıkça paragraflar     */
  /* belirir, çalışma alanlarının altına boya kalemi çizgisi çekilir */
  /* ============================================================ */
  function aboutPage() {
    var fontsReady = doc.fonts && doc.fonts.ready
      ? Promise.race([doc.fonts.ready, new Promise(function (r) { setTimeout(r, 1500); })])
      : Promise.resolve();
    var ht = doc.querySelector("[data-title]");
    var lead = doc.querySelector("[data-lead]");
    var kite = doc.querySelector("[data-kite]");
    var kBtn = doc.querySelector("[data-kite-btn]");
    var kStr = doc.querySelector("[data-kite-str]");
    var starEls = [].slice.call(doc.querySelectorAll("[data-star]"));

    gsap.set(ht, { autoAlpha: 0 });
    gsap.set(lead, { autoAlpha: 0 });
    gsap.set("[data-fade]", { opacity: 0, y: 14 });
    gsap.set(kite, { autoAlpha: 0, y: 60 });
    gsap.set(starEls, { autoAlpha: 0, scale: 0.3 });

    fontsReady.then(function () {
      var split = window.SplitText ? SplitText.create(ht, { type: "lines,words,chars", mask: "lines" }) : null;
      var ls = window.SplitText ? SplitText.create(lead, { type: "lines", linesClass: "ln" }) : null;
      gsap.set([ht, lead], { autoAlpha: 1 });
      var tl = gsap.timeline({ onComplete: function () { titleFx(ht, split); if (ls) ls.revert(); } });
      tl.from(split ? split.lines : ht, { yPercent: 110, duration: 1.3, ease: "expo.out" }, 0)
        .from(ls ? ls.lines : lead, { y: 26, opacity: 0, duration: 1.1, ease: "expo.out", stagger: 0.07 }, 0.3)
        .to("[data-fade]", { opacity: 1, y: 0, duration: 1, ease: "expo.out", stagger: 0.08 }, 0.2)
        .to(kite, { autoAlpha: 1, y: 0, duration: 1.6, ease: "expo.out", onComplete: kiteSway }, 0.5)
        .to(starEls, { autoAlpha: 1, scale: 1, duration: 0.9, ease: "back.out(2)", stagger: { each: 0.08, from: "random" } }, 0.8);
      if (window.DrawSVGPlugin) tl.from(".scribble [data-draw]", { drawSVG: "0%", duration: 1.1, ease: "power2.inOut", stagger: 0.25 }, 0.55);
    });

    /* Balon */
    var swayT = [], gone = false, lean = 0, t0 = performance.now();
    var leanTo = gsap.quickTo(kite, "rotation", { duration: 1.2, ease: "power3" });
    function kiteSway() {
      swayT.forEach(function (t) { t.kill(); });
      swayT = [gsap.to(kBtn, { y: -6, rotation: 3, duration: 2.4, repeat: -1, yoyo: true, ease: "sine.inOut" })];
    }
    // İp hafifçe dalgalanır
    gsap.ticker.add(function () {
      if (gone || !kStr) return;
      var t = (performance.now() - t0) / 1000;
      var a = Math.sin(t * 1.3) * 5, b = Math.sin(t * 1.1 + 1.4) * 7;
      kStr.setAttribute("d", "M30 0C" + (24 + a) + " 100 " + (36 - a) + " 200 " + (30 + b * .5) + " 300S" + (26 + b) + " 380 " + (30 + b) + " 400");
    });
    // İmleç yaklaşınca balon ipinin ucundan yana yatar
    if (finePointer) {
      window.addEventListener("pointermove", function (e) {
        if (gone) return;
        var r = kBtn.getBoundingClientRect();
        var dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
        var d = Math.hypot(dx, dy), R = r.width * 2.6;
        lean = d < R ? -(dx / (Math.abs(dx) || 1)) * (1 - d / R) * 9 : 0;
        leanTo(lean);
      });
    }
    kBtn.addEventListener("click", function () {
      if (gone) return;
      gone = true;
      kBtn.blur();
      kBtn.setAttribute("tabindex", "-1");
      swayT.forEach(function (t) { t.kill(); });
      var r = kite.getBoundingClientRect();
      var rise = r.bottom + 160, dur = 1.4 + rise / 300;
      gsap.timeline({ onComplete: back })
        .to(kite, { y: "-=18", duration: 0.25, ease: "power2.out" })
        .to(kite, { y: "-=" + rise, duration: dur, ease: "power1.in" }, 0.15)
        .to(kite, { x: gsap.utils.random(-140, 60), duration: dur, ease: "sine.inOut" }, 0.15)
        .to(kite, { rotation: gsap.utils.random(-14, 14), duration: dur * 0.5, ease: "sine.inOut", yoyo: true, repeat: 1 }, 0.15)
        .to(kite, { autoAlpha: 0, duration: 0.8 }, 0.15 + dur - 0.8);
    });
    function back() {
      gsap.set(kite, { x: 0, y: 0, rotation: 0, scale: 0.2, autoAlpha: 0, transformOrigin: "50% 100%" });
      gsap.delayedCall(2.2, function () {
        gsap.to(kite, { scale: 1, autoAlpha: 1, duration: 1.1, ease: "back.out(1.6)", onComplete: function () {
          gone = false;
          kBtn.removeAttribute("tabindex");
          kiteSway();
        } });
      });
    }

    /* Yıldızlar: kaydırdıkça farklı hızlarda süzülür, yavaşça döner */
    var stq = starEls.map(function (s, i) {
      gsap.to(s, { rotation: (i % 2 ? 1 : -1) * gsap.utils.random(10, 22), duration: gsap.utils.random(3, 5), repeat: -1, yoyo: true, ease: "sine.inOut" });
      return { s: s, k: parseFloat(s.getAttribute("data-star")) || 0.15, q: gsap.quickTo(s, "y", { duration: 0.9, ease: "power3" }) };
    });
    function onScroll() {
      var y = window.scrollY;
      var vh = window.innerHeight / 2;
      stq.forEach(function (o) {
        var r = o.s.parentNode.getBoundingClientRect();
        o.q(gsap.utils.clamp(-60, 60, (r.top + r.height / 2 - vh) * o.k));
      });
      if (!gone) leanTo(lean + gsap.utils.clamp(-6, 6, (y - lastY) * 0.4));
      lastY = y;
      clearTimeout(settle);
      settle = setTimeout(function () { if (!gone) leanTo(lean); }, 120);
    }
    var lastY = window.scrollY, settle;
    window.addEventListener("scroll", onScroll, { passive: true });
    stq.forEach(function (o) { var r = o.s.parentNode.getBoundingClientRect(); gsap.set(o.s, { y: gsap.utils.clamp(-60, 60, (r.top + r.height / 2 - window.innerHeight / 2) * o.k) }); });

    /* ============================================================ */
    /* Kitap okuyan kız: çizim katmanlara ayrıldı                     */
    /*  · yıldızlar parıldar, imleç yaklaşınca tek tek döner          */
    /*  · saç örgüleri hafifçe sallanır, imleç hızla geçince savrulur  */
    /*  · kız ara sıra göz kırpar                                      */
    /*  · kitabın üzerine gelince ya da tıklayınca sayfa çevrilir      */
    /*  · kitap yığınına gelince üstteki kitap kalkıp geri oturur      */
    /*  · kızın üzerine tıklayınca kız zıplar, yıldızlar sıçrar        */
    /* ============================================================ */
    var reader = doc.querySelector("[data-reader]");
    if (reader) {
      var rBtn = reader.querySelector("[data-reader-btn]");
      var L = function (k) { return reader.querySelector('[data-rd="' + k + '"]'); };
      var girl = L("kiz"), page = L("sayfa"), bookTop = L("kitaplar-ust"), bookBot = L("kitaplar-alt");
      var sacs = [L("sac-sol"), L("sac-sag")];
      var lids = [].slice.call(reader.querySelectorAll(".rd-lid"));
      var rStars = [].slice.call(reader.querySelectorAll(".rd-star"));
      var body = [girl, page].concat(sacs, lids);
      var twinkles = [], shown = false;

      gsap.set([girl, page, bookTop, bookBot].concat(sacs), { autoAlpha: 0, y: 24 });
      gsap.set(rStars, { autoAlpha: 0, scale: 0 });

      function twinkle() {
        twinkles = rStars.map(function (s, i) {
          return gsap.to(s, { scale: gsap.utils.random(1.12, 1.25), rotation: (i % 2 ? 1 : -1) * gsap.utils.random(8, 16), duration: gsap.utils.random(1.4, 2.2), repeat: -1, yoyo: true, ease: "sine.inOut", delay: gsap.utils.random(0, 1.2) });
        });
        sacIdle();
        blinkLoop();
      }
      var sacT = [], sacTimer = null;
      function sacStop() { sacT.forEach(function (t) { t.kill(); }); sacT = []; clearTimeout(sacTimer); }
      function sacIdle() {
        sacStop();
        sacT = sacs.map(function (s, i) {
          return gsap.to(s, { rotation: i ? -3 : 3, duration: gsap.utils.random(1.6, 2.1), repeat: -1, yoyo: true, ease: "sine.inOut" });
        });
      }
      function show() {
        if (shown) return;
        shown = true;
        gsap.timeline({ onComplete: twinkle })
          .to([girl, page].concat(sacs), { autoAlpha: 1, y: 0, duration: 1.2, ease: "expo.out" })
          .to(bookBot, { autoAlpha: 1, y: 0, duration: 0.9, ease: "back.out(1.6)" }, 0.25)
          .to(bookTop, { autoAlpha: 1, y: 0, duration: 0.9, ease: "back.out(1.6)" }, 0.4)
          .to(rStars, { autoAlpha: 1, scale: 1, duration: 0.8, ease: "back.out(2.6)", stagger: { each: 0.09, from: "random" } }, 0.35);
      }
      if ("IntersectionObserver" in window) {
        var rio = new IntersectionObserver(function (en) { if (en[0].isIntersecting) { rio.disconnect(); show(); } }, { rootMargin: "0px 0px -15% 0px", threshold: 0.2 });
        rio.observe(reader);
      } else show();

      // Göz kırpma
      function blink() {
        gsap.timeline().set(lids, { opacity: 1 }).set(lids, { opacity: 0 }, 0.12);
      }
      function blinkLoop() {
        gsap.delayedCall(gsap.utils.random(2.5, 5.5), function () {
          blink();
          if (Math.random() < 0.25) gsap.delayedCall(0.25, blink);
          blinkLoop();
        });
      }

      // Sayfa çevirme: sayfanın kopyası sırttan sola döner, karşı sayfaya oturunca kaybolur
      var flipping = false;
      function flip() {
        if (flipping || !shown) return;
        flipping = true;
        gsap.timeline({ onComplete: function () { gsap.set(page, { scaleX: 1, skewY: 0, opacity: 1, filter: "none" }); flipping = false; } })
          .to(page, { scaleX: 0.02, skewY: -10, y: -6, filter: "brightness(1.06)", duration: 0.32, ease: "power2.in" })
          .to(page, { scaleX: -0.92, skewY: 4, y: 0, filter: "brightness(.97)", duration: 0.42, ease: "power2.out" })
          .to(page, { opacity: 0, duration: 0.25 }, "-=.05")
          .set(page, { scaleX: 1, skewY: 0, filter: "none" })
          .to(page, { opacity: 1, duration: 0.35 });
      }

      // Kitap yığını: üstteki kitap kalkar, alttakiler hafifçe sıkışır
      var bookBusy = false;
      function books() {
        if (bookBusy || !shown) return;
        bookBusy = true;
        gsap.timeline({ onComplete: function () { bookBusy = false; } })
          .to(bookTop, { y: -1, rotation: -3, duration: 0.25, ease: "power2.out" })
          .to(bookBot, { scaleY: 0.96, duration: 0.18, ease: "power2.out" }, 0)
          .to(bookTop, { y: 0, rotation: 0, duration: 0.9, ease: "elastic.out(1, .45)" })
          .to(bookBot, { scaleY: 1, duration: 0.7, ease: "elastic.out(1, .4)" }, "<");
      }

      // Kız zıplar, saçları savrulur, yıldızlar sıçrar
      var hopping = false;
      function hop() {
        if (!shown || hopping) return;
        hopping = true;
        twinkles.forEach(function (t) { t.pause(); });
        sacStop();
        blink();
        gsap.timeline({ onComplete: function () { hopping = false; sacIdle(); twinkles.forEach(function (t) { t.resume(); }); } })
          .to(body, { y: -12, duration: 0.22, ease: "power2.out" })
          .to(body, { y: 0, duration: 0.8, ease: "bounce.out" })
          .to(sacs[0], { rotation: -16, duration: 0.22, ease: "power2.out" }, 0)
          .to(sacs[1], { rotation: 16, duration: 0.22, ease: "power2.out" }, 0)
          .to(sacs, { rotation: 0, duration: 1.2, ease: "elastic.out(1, .3)" }, 0.22)
          .to(rStars, { keyframes: [{ scale: 1.7, rotation: "+=140", duration: 0.35, ease: "power2.out" }, { scale: 1, rotation: "-=140", duration: 0.9, ease: "elastic.out(1, .4)" }], stagger: { each: 0.05, from: "center" } }, 0.12);
      }

      // İmlecin çizim içindeki yeri (çerçeveye göre 0–1)
      function at(e) {
        var r = rBtn.getBoundingClientRect();
        return { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height, r: r };
      }
      function inBooks(p) { return p.x > 0.66 && p.y > 0.77; }
      function inPage(p) { return p.x > 0.1 && p.x < 0.76 && p.y > 0.6 && p.y < 0.86 && !inBooks(p); }

      var spun = rStars.map(function () { return false; });
      var lastP = null, lastT = 0, zone = "";
      if (finePointer) {
        var sx = rStars.map(function (s) { return gsap.quickTo(s, "x", { duration: 0.9, ease: "power3" }); });
        var sy = rStars.map(function (s) { return gsap.quickTo(s, "y", { duration: 0.9, ease: "power3" }); });
        rBtn.addEventListener("pointerenter", function () { if (shown) blink(); });
        rBtn.addEventListener("pointermove", function (e) {
          if (!shown) return;
          var p = at(e), now = performance.now();
          // Yıldızlar imlece doğru hafifçe kayar; çok yaklaşınca bir tur döner
          rStars.forEach(function (s, i) {
            var k = 6 + (i % 3) * 4;
            sx[i]((p.x - 0.5) * k); sy[i]((p.y - 0.5) * k);
            var sr = s.getBoundingClientRect();
            var d = Math.hypot(e.clientX - (sr.left + sr.width / 2), e.clientY - (sr.top + sr.height / 2));
            if (d < Math.max(28, sr.width) && !spun[i]) {
              spun[i] = true;
              twinkles[i] && twinkles[i].pause();
              gsap.to(s, { rotation: "+=360", scale: 1.5, duration: 0.7, ease: "power3.out", onComplete: function () {
                gsap.to(s, { scale: 1, duration: 0.6, ease: "elastic.out(1, .4)", onComplete: function () { twinkles[i] && twinkles[i].resume(); } });
                setTimeout(function () { spun[i] = false; }, 900);
              } });
            }
          });
          // Saçlar: imleç başın yakınından hızla geçerse savrulur
          if (lastP && p.y > 0.2 && p.y < 0.5) {
            var v = (p.x - lastP.x) / Math.max(16, now - lastT) * 1000;
            if (Math.abs(v) > 1.2 && !hopping) {
              sacStop();
              sacTimer = setTimeout(sacIdle, 1700);
              sacs.forEach(function (s) {
                gsap.to(s, { rotation: gsap.utils.clamp(-18, 18, v * 6), duration: 0.25, ease: "power2.out", overwrite: "auto", onComplete: function () {
                  gsap.to(s, { rotation: 0, duration: 1.4, ease: "elastic.out(1, .3)" });
                } });
              });
            }
          }
          lastP = p; lastT = now;
          // Bölgeye girişte sayfa çevrilir ya da kitaplar kıpırdar
          var z = inBooks(p) ? "books" : inPage(p) ? "page" : "";
          if (z !== zone) { zone = z; if (z === "books") books(); else if (z === "page") flip(); }
        });
        rBtn.addEventListener("pointerleave", function () {
          zone = ""; lastP = null;
          rStars.forEach(function (s, i) { sx[i](0); sy[i](0); });
        });
      }
      rBtn.addEventListener("click", function (e) {
        if (!e.detail) { hop(); flip(); books(); return; } // klavye
        var p = at(e);
        if (inBooks(p)) books();
        else if (inPage(p)) flip();
        else hop();
      });
    }

    /* ============================================================ */
    /* Terazi: sayfaya gelince çizildiği eğik hâlden dengeye sallanır; */
    /* imleç hangi yana giderse o kefe hafifçe ağır basar; tıklayınca  */
    /* kol sarsılır, kefeler zincirleriyle sallanıp yeniden dengelenir */
    /* ============================================================ */
    var scaleFig = doc.querySelector("[data-scale]");
    if (scaleFig) {
      var sg = JSON.parse(scaleFig.getAttribute("data-geo"));
      var sBtn = scaleFig.querySelector("[data-scale-btn]");
      var sBeam = scaleFig.querySelector(".sc-kol");
      var sPans = [].slice.call(scaleFig.querySelectorAll(".sc-kefe"));
      var sAll = [].slice.call(scaleFig.querySelectorAll(".sc-l"));
      var hang = [sg.L, sg.R];
      var th = 0, om = 0, goal = sg.lvl, sw = [0, 0], sv = [0, 0], sRun = false, sShown = false, kick = 1;

      gsap.set(sAll, { autoAlpha: 0 });
      gsap.set(sBtn, { y: 24 });

      function rotP(pt, deg) {
        var r = deg * Math.PI / 180, c = Math.cos(r), s = Math.sin(r);
        var dx = pt[0] - sg.P[0], dy = pt[1] - sg.P[1];
        return [sg.P[0] + dx * c - dy * s, sg.P[1] + dx * s + dy * c];
      }
      function draw() {
        var k = (sBtn.offsetWidth || 1) / sg.fw;
        gsap.set(sBeam, { rotation: th });
        sPans.forEach(function (p, i) {
          var h = rotP(hang[i], th);
          gsap.set(p, { x: (h[0] - hang[i][0]) * k, y: (h[1] - hang[i][1]) * k, rotation: sw[i] });
        });
      }
      function sTick() {
        var dt = Math.min(1 / 30, gsap.ticker.deltaRatio(60) / 60);
        var acc = 30 * (goal - th) - 4.4 * om;
        om += acc * dt; th += om * dt;
        var still = Math.abs(goal - th) < 0.02 && Math.abs(om) < 0.05;
        for (var i = 0; i < 2; i++) {
          var a = -42 * sw[i] - 2.6 * sv[i] - 0.6 * acc;
          sv[i] += a * dt; sw[i] = gsap.utils.clamp(-16, 16, sw[i] + sv[i] * dt);
          if (Math.abs(sw[i]) > 0.03 || Math.abs(sv[i]) > 0.03) still = false;
        }
        if (still) { th = goal; om = 0; sw = [0, 0]; sv = [0, 0]; draw(); gsap.ticker.remove(sTick); sRun = false; return; }
        draw();
      }
      function sWake() { if (!sRun && sShown) { sRun = true; gsap.ticker.add(sTick); } }

      function sShow() {
        if (sShown) return;
        sShown = true;
        gsap.timeline()
          .to(sBtn, { y: 0, duration: 1.1, ease: "expo.out" }, 0)
          .to(sAll, { autoAlpha: 1, duration: 0.8, ease: "power2.out" }, 0)
          .add(sWake, 0.45);
      }
      if ("IntersectionObserver" in window) {
        var sio = new IntersectionObserver(function (en) { if (en[0].isIntersecting) { sio.disconnect(); sShow(); } }, { rootMargin: "0px 0px -15% 0px", threshold: 0.25 });
        sio.observe(scaleFig);
      } else sShow();

      if (finePointer) {
        sBtn.addEventListener("pointermove", function (e) {
          var r = sBtn.getBoundingClientRect();
          var px = gsap.utils.clamp(-1, 1, ((e.clientX - r.left) / r.width - 0.5) * 2);
          goal = sg.lvl + px * 9;
          sWake();
        });
        sBtn.addEventListener("pointerleave", function () { goal = sg.lvl; sWake(); });
      }
      sBtn.addEventListener("click", function (e) {
        var side;
        if (e.detail === 0) { side = kick; kick = -kick; }
        else { var r = sBtn.getBoundingClientRect(); side = (e.clientX - r.left) < r.width / 2 ? -1 : 1; }
        om += side * 85;
        sv[0] -= side * 26; sv[1] -= side * 26;
        sWake();
      });
      window.addEventListener("resize", function () { if (sShown) draw(); });
    }

    /* Kaydırınca beliren paragraflar ve boya kalemi çizgileri */
    function drawBars(scope, delay) {
      var bars = [].slice.call(scope.querySelectorAll("[data-hl] .hl-bar"));
      if (!bars.length) return;
      gsap.fromTo(bars, { clipPath: "inset(0% 100% 0% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: 0.7, ease: "power2.inOut", stagger: 0.28, delay: delay || 0 });
    }
    var rises = [].slice.call(doc.querySelectorAll(".about [data-rise]"));
    if ("IntersectionObserver" in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (!en.isIntersecting) return;
          io.unobserve(en.target);
          gsap.to(en.target, { opacity: 1, y: 0, duration: 1.1, ease: "expo.out" });
          drawBars(en.target, 0.45);
        });
      }, { rootMargin: "0px 0px -18% 0px", threshold: 0.15 });
      rises.forEach(function (el) { io.observe(el); });
    } else {
      gsap.set(rises, { opacity: 1, y: 0 });
      drawBars(doc, 0);
    }
  }

  /* ============================================================ */
  /* Başlık: imleç geçerken harfler hafifçe kalkar,                  */
  /* alttaki çizgi parmakla çekilen bir ip gibi esner;               */
  /* tıklayınca çizgi silinip yeniden çizilir                       */
  /* ============================================================ */
  function titleFx(ht, split) {
    var block = ht.closest(".title-block");
    var scrib = block && block.querySelector(".scribble");
    var paths = scrib ? [].slice.call(scrib.querySelectorAll("[data-draw]")) : [];
    gsap.set(paths, { clearProps: "strokeDasharray,strokeDashoffset" });

    // Satır kalıplarını bırak: yazı yeniden doğal akışına döner, harfler kalır
    var chars = [];
    if (split) {
      split.revert();
      split = SplitText.create(ht, { type: "words,chars" });
      chars = split.chars;
    }

    // Harfler
    var info = chars.map(function (c, i) {
      var r = Math.sin(i * 12.9898) * 43758.5453;
      return {
        el: c,
        rot: ((r - Math.floor(r)) - 0.5) * 6,
        qy: gsap.quickTo(c, "y", { duration: 0.6, ease: "power3" }),
        qr: gsap.quickTo(c, "rotation", { duration: 0.6, ease: "power3" }),
        cx: 0, cy: 0
      };
    });
    var fs = 16, measured = false;
    function measure() {
      fs = parseFloat(getComputedStyle(ht).fontSize) || 16;
      info.forEach(function (o) {
        var r = o.el.getBoundingClientRect();
        o.cx = r.left + r.width / 2;
        o.cy = r.top + r.height / 2 - (gsap.getProperty(o.el, "y") || 0);
      });
      measured = true;
    }
    window.addEventListener("resize", function () { measured = false; });

    if (finePointer && info.length) {
      ht.addEventListener("pointerenter", measure);
      ht.addEventListener("pointermove", function (e) {
        if (e.pointerType !== "mouse") return;
        if (!measured) measure();
        var R = fs * 1.3, lift = fs * 0.07;
        info.forEach(function (o) {
          var dx = (e.clientX - o.cx) / R, dy = (e.clientY - o.cy) / (R * 0.75);
          var d2 = dx * dx + dy * dy;
          var f = d2 < 1 ? (1 - d2) * (1 - d2) : 0;
          o.qy(-f * lift);
          o.qr(f * o.rot);
        });
      });
      ht.addEventListener("pointerleave", function () {
        info.forEach(function (o) { o.qy(0); o.qr(0); });
      });
    }

    // Çizgi: dinlenme hâlindeki noktalar, yay benzetimi
    var N = 36;
    var strs = paths.map(function (p, j) {
      var L = p.getTotalLength(), pts = [];
      for (var k = 0; k <= N; k++) { var q = p.getPointAtLength(L * k / N); pts.push([q.x, q.y]); }
      return { p: p, d: p.getAttribute("d"), pts: pts, a: 0, v: 0, k: j ? 0.09 : 0.12, damp: j ? 0.88 : 0.86, gain: j ? 0.55 : 1 };
    });
    var target = 0, cx = 240, busy = false, running = false;

    function toD(pts) {
      var f = function (n) { return Math.round(n * 10) / 10; };
      var d = "M" + f(pts[0][0]) + " " + f(pts[0][1]);
      for (var i = 0; i < pts.length - 1; i++) {
        var p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
        d += "C" + f(p1[0] + (p2[0] - p0[0]) / 6) + " " + f(p1[1] + (p2[1] - p0[1]) / 6) + " " +
          f(p2[0] - (p3[0] - p1[0]) / 6) + " " + f(p2[1] - (p3[1] - p1[1]) / 6) + " " + f(p2[0]) + " " + f(p2[1]);
      }
      return d;
    }
    function restY(x) {
      var pts = strs[0].pts;
      for (var i = 0; i < pts.length - 1; i++) {
        if (x <= pts[i + 1][0]) { var t = (x - pts[i][0]) / ((pts[i + 1][0] - pts[i][0]) || 1); return pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t; }
      }
      return pts[pts.length - 1][1];
    }
    function tick() {
      var still = target === 0;
      strs.forEach(function (s) {
        s.v += (target * s.gain - s.a) * s.k;
        s.v *= s.damp;
        s.a += s.v;
        if (Math.abs(s.a) > 0.05 || Math.abs(s.v) > 0.05) still = false;
      });
      if (still) {
        strs.forEach(function (s) { s.a = s.v = 0; s.p.setAttribute("d", s.d); });
        gsap.ticker.remove(tick);
        running = false;
        return;
      }
      strs.forEach(function (s) {
        var n = s.pts.length;
        s.p.setAttribute("d", toD(s.pts.map(function (q, i) {
          var t = i / (n - 1), g = Math.exp(-Math.pow((q[0] - cx) / 95, 2));
          return [q[0], q[1] + s.a * g * Math.sqrt(Math.sin(Math.PI * t))];
        })));
      });
    }
    function wake() { if (!running) { running = true; gsap.ticker.add(tick); } }

    if (finePointer && strs.length) {
      block.addEventListener("pointermove", function (e) {
        if (e.pointerType !== "mouse" || busy) return;
        var r = scrib.getBoundingClientRect(), sc = r.width / 480;
        var x = (e.clientX - r.left) / sc, y = (e.clientY - r.top) / sc;
        var near = x > 0 && x < 480 && Math.abs(y - restY(x)) < 16;
        var t = near ? Math.max(-11, Math.min(11, (y - restY(x)) * 0.75)) : 0;
        if (near) cx = x;
        if (t !== target) { target = t; wake(); }
      });
      block.addEventListener("pointerleave", function () { if (target !== 0) { target = 0; wake(); } });
    }

    // Tıklama ya da dokunma: çizgi silinir, yeniden çizilir; kalem geçerken harfler kıpırdar
    block.addEventListener("click", function () {
      if (busy || !window.DrawSVGPlugin || !strs.length) return;
      busy = true;
      target = 0;
      strs.forEach(function (s) { s.a = s.v = 0; s.p.setAttribute("d", s.d); });
      var hr = ht.getBoundingClientRect();
      var t = gsap.timeline({ onComplete: function () { busy = false; gsap.set(paths, { clearProps: "strokeDasharray,strokeDashoffset" }); } });
      t.to(paths, { drawSVG: "100% 100%", duration: 0.35, ease: "power2.in", stagger: 0.05 })
        .fromTo(paths, { drawSVG: "0% 0%" }, { drawSVG: "0% 100%", duration: 0.9, ease: "power2.inOut", stagger: 0.18, immediateRender: false });
      chars.forEach(function (c) {
        var r = c.getBoundingClientRect();
        var u = Math.max(0, Math.min(1, (r.left + r.width / 2 - hr.left) / (hr.width || 1)));
        gsap.to(c, { keyframes: { yPercent: [0, -7, 0], easeEach: "sine.inOut" }, duration: 0.5, delay: 0.4 + u * 0.75, overwrite: "auto" });
      });
    });
  }
})();
