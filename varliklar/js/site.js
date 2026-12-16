/*
 * Ateşci Hukuk – site etkileşimleri (v13: ana sayfa + Hakkımızda, yumuşatılmış hareketler)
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
  // Sayfaya bir geçişle gelindiyse (tarayıcı destekliyorsa) logo ve menü zaten yerindedir
  window.addEventListener("pagereveal", function (e) {
    if (!e.viewTransition || !window.gsap) return;
    var keep = [doc.querySelector(".logo"), doc.querySelector("[data-menu-btn]")].filter(Boolean);
    gsap.killTweensOf(keep);
    gsap.set(keep, { clearProps: "opacity,transform,filter" });
  });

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
    var f = rect(iconBars[i % iconBars.length]), t = rect(linkBars[i]);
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
      var tr = rect(b), f = rect(iconBars[i % iconBars.length]);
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
  // İletişim: menü kapanır, form paneli bulunulan sayfada açılır (iletisim.js)
  links.forEach(function (a) {
    if (!a.hasAttribute("data-contact")) return;
    a.addEventListener("click", function (e) {
      e.preventDefault();
      closeMenu(false);
      if (window.iletisimAc) window.iletisimAc(btn);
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
      // Yavaş, sürekli bir süzülme: ok hiç donmaz, sert de inmez
      bob = gsap.to(arrow, { y: -5, scaleY: 1.03, duration: 1.4, ease: "sine.inOut", yoyo: true, repeat: -1, delay: 0.6 });
    }
    function stopBob() { if (bob) { bob.kill(); bob = null; } }

    window.addEventListener("scroll", place, { passive: true });
    window.addEventListener("resize", place);
    place();

    if (motion) {
      toTop.addEventListener("pointerenter", function () {
        if (going) return;
        if (bob) bob.pause();
        gsap.to(arrow, { y: -7, scaleY: 1.1, scaleX: 0.95, rotation: 0, duration: 0.5, ease: "back.out(1.4)", overwrite: true });
      });
      toTop.addEventListener("pointerleave", function () {
        if (going) return;
        gsap.to(arrow, { y: 0, scaleY: 1, scaleX: 1, duration: 0.8, ease: "expo.out", overwrite: true, onComplete: function () { if (toTop.classList.contains("is-on") && !going) startBob(); } });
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
      gsap.fromTo(rw, { scale: 1.3 }, { scale: 1, duration: 1.3, ease: "elastic.out(1, .6)", overwrite: true, onComplete: function () { breathe.restart(); } });
      gsap.to(spin, { timeScale: 14, duration: 0.15, yoyo: true, repeat: 1, repeatDelay: 0.5, ease: "power2.inOut", onComplete: function () { gsap.to(spin, { timeScale: sunBtn.matches(":hover") ? 7 : 1, duration: 0.8 }); } });
      gsap.timeline()
        .to(face, { y: -12, scaleX: 0.95, scaleY: 1.06, duration: 0.18, ease: "power2.out" })
        .to(face, { y: 0, scaleX: 1, scaleY: 1, duration: 0.9, ease: "elastic.out(1, .6)" });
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

  /* ============================================================ */
  /* Sosyal medya çizimleri: üzerine gelince zıplayıp sallanır,      */
  /* basınca ezilip yaylanır                                        */
  /* ============================================================ */
  var smNote = doc.querySelector("[data-social-note]"), smTimer;
  [].slice.call(doc.querySelectorAll("[data-social]")).forEach(function (a, i) {
    var img = a.querySelector("img");
    a.addEventListener("click", function (e) {
      if (motion) {
        gsap.timeline()
          .to(img, { scaleX: 1.14, scaleY: 0.8, y: 3, rotation: 0, duration: 0.12, ease: "power2.out", overwrite: true })
          .to(img, { scaleX: 1, scaleY: 1, y: 0, duration: 0.7, ease: "back.out(2)" });
      }
      // Bağlantısı henüz olmayan simge yalnızca kısa bir not gösterir
      if (!a.hasAttribute("data-social-soon")) return;
      e.preventDefault();
      smNote.textContent = EN ? "Our WhatsApp number has not been added yet." : "WhatsApp numarası henüz eklenmedi.";
      clearTimeout(smTimer);
      smTimer = setTimeout(function () { smNote.textContent = ""; }, 2600);
    });
    if (!motion) return;
    a.addEventListener("pointerenter", function (e) {
      if (e.pointerType !== "mouse") return;
      var d = i % 2 ? -1 : 1;
      // Tek bir yumuşak eğilme: kalkar, hafifçe döner, yavaşça yerleşir
      gsap.timeline()
        .to(img, { y: -5, scale: 1.1, rotation: 7 * d, duration: 0.3, ease: "power3.out", overwrite: true })
        .to(img, { y: -3, rotation: 0, duration: 0.9, ease: "expo.out" });
    });
    a.addEventListener("pointerleave", function () {
      gsap.to(img, { y: 0, scale: 1, rotation: 0, duration: 0.7, ease: "expo.out", overwrite: true });
    });
  });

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
  var quote = doc.querySelector(".quote-block blockquote p");
  var fades = gsap.utils.toArray("[data-fade]");
  // Yazı ve resim "odaktan" gelir: yeri hızla oturur, netliği biraz daha geç gelir
  gsap.set("[data-title]", { autoAlpha: 0 });
  gsap.set(fades, { opacity: 0, y: 12, filter: "blur(6px)" });
  gsap.set(bBtns, { scale: 0 });
  gsap.set(".kids", { opacity: 0, y: 28, scale: 0.97, filter: "blur(12px)" });
  gsap.set(".strings", { opacity: 0 });
  gsap.set(sunBtn, { opacity: 0, scale: 0.62, y: 44, filter: "blur(10px)" });

  fontsReady.then(function () {
    var ht = doc.querySelector("[data-title]");
    // Harfler baştan ayrılır; açılıştan sonra satır kalıpları kalkınca yazı kaymaz
    var split = window.SplitText ? SplitText.create(ht, { type: "lines,words,chars", mask: "lines" }) : null;
    var lines = split ? split.lines : [ht];
    // Alıntı kelime kelime, okuma hızında belirir
    var qSplit = quote && window.SplitText ? SplitText.create(quote, { type: "words" }) : null;
    if (qSplit) gsap.set(qSplit.words, { opacity: 0, y: 8, filter: "blur(5px)" });
    gsap.set(ht, { autoAlpha: 1 });
    var tl = gsap.timeline({ onComplete: function () { titleFx(ht, split); depth(); } });
    tl.from(lines, { yPercent: 110, duration: 1.3, ease: "expo.out", stagger: 0.1 }, 0)
      .to(".kids", { opacity: 1, duration: 0.45, ease: "power1.out" }, 0.15)
      .to(".strings", { opacity: 1, duration: 0.6, ease: "power1.out" }, 0.55)
      .to(".kids", { y: 0, scale: 1, duration: 1.4, ease: "expo.out" }, 0.15)
      .to(".kids", { filter: "blur(0px)", duration: 1.5, ease: "power2.out", clearProps: "filter" }, 0.15)
      .to(sunBtn, { opacity: 1, duration: 0.5, ease: "power1.out" }, 0.35)
      .to(sunBtn, { scale: 1, y: 0, duration: 1.6, ease: "expo.out" }, 0.35)
      .to(sunBtn, { filter: "blur(0px)", duration: 1.5, ease: "power2.out", clearProps: "filter" }, 0.35)
      .to(bBtns, { scale: 1, duration: 1, ease: "back.out(1.5)", stagger: { each: 0.07, onComplete: function () { sway(bBtns.indexOf(this.targets()[0])); } } }, 0.5)
      .to(fades, { opacity: 1, y: 0, duration: 1.1, ease: "expo.out", stagger: 0.07 }, 0.45)
      .to(fades, { filter: "blur(0px)", duration: 1.2, ease: "power2.out", stagger: 0.07, clearProps: "filter" }, 0.45);
    if (qSplit) tl.to(qSplit.words, { opacity: 1, y: 0, filter: "blur(0px)", duration: 0.9, ease: "expo.out", stagger: 0.035 }, 0.95)
      .add(function () { qSplit.revert(); });
    if (window.DrawSVGPlugin) tl.from(".scribble [data-draw]", { drawSVG: "0%", duration: 1.1, ease: "power2.inOut", stagger: 0.25 }, 0.6);
  });

  /* ============================================================ */
  /* Derinlik: imleç gezinirken güneş ve başlık farklı hızlarda      */
  /* kayar, sahne iki katmanlı görünür (yalnızca fareyle)            */
  /* ============================================================ */
  function depth() {
    if (!finePointer) return;
    var layers = [[sunBtn, 14], [doc.querySelector(".title-block"), 5]].filter(function (l) { return l[0]; });
    if (!layers.length) return;
    var tx = 0, ty = 0, cx = 0, cy = 0, running = false;
    function step() {
      cx += (tx - cx) * 0.06; cy += (ty - cy) * 0.06;
      layers.forEach(function (l) { l[0].style.translate = (-cx * l[1]).toFixed(2) + "px " + (-cy * l[1]).toFixed(2) + "px"; });
      if (Math.abs(tx - cx) + Math.abs(ty - cy) > 0.0008) requestAnimationFrame(step); else running = false;
    }
    function aim(x, y) { tx = x; ty = y; if (!running) { running = true; requestAnimationFrame(step); } }
    window.addEventListener("pointermove", function (e) {
      if (e.pointerType !== "mouse") return;
      aim(e.clientX / innerWidth - 0.5, e.clientY / innerHeight - 0.5);
    });
    doc.documentElement.addEventListener("pointerleave", function () { aim(0, 0); });
  }

  /* ============================================================ */
  /* Hakkımızda: başlık satır satır yükselir, giriş yazısı odaktan   */
  /* gelir; kaydırdıkça bölümler okuma sırasıyla belirir, çizim      */
  /* yazıdan daha yavaş kayar ve hafifçe soluk alır                  */
  /* ============================================================ */
  function aboutPage() {
    var fontsReady = doc.fonts && doc.fonts.ready
      ? Promise.race([doc.fonts.ready, new Promise(function (r) { setTimeout(r, 1500); })])
      : Promise.resolve();
    var ht = doc.querySelector("[data-title]");
    var lead = doc.querySelector("[data-lead]");
    var fades = gsap.utils.toArray("[data-fade]");
    // Panelden silinmiş olabilirler
    if (ht) gsap.set(ht, { autoAlpha: 0 });
    if (lead) gsap.set(lead, { autoAlpha: 0, y: 18, filter: "blur(6px)" });
    gsap.set(fades, { opacity: 0, filter: "blur(4px)" });
    fontsReady.then(function () {
      var tl = gsap.timeline();
      if (ht) {
        var split = window.SplitText ? SplitText.create(ht, { type: "lines", mask: "lines" }) : null;
        gsap.set(ht, { autoAlpha: 1 });
        tl.from(split ? split.lines : ht, { yPercent: 110, duration: 1.3, ease: "expo.out", stagger: 0.1, onComplete: function () { if (split) split.revert(); } }, 0);
      }
      if (lead) tl.to(lead, { autoAlpha: 1, y: 0, duration: 1.2, ease: "expo.out" }, 0.2)
        .to(lead, { filter: "blur(0px)", duration: 1.3, ease: "power2.out", clearProps: "filter" }, 0.2);
      tl.to(fades, { opacity: 1, duration: 0.9, ease: "power2.out" }, 0.1)
        .to(fades, { filter: "blur(0px)", duration: 1, ease: "power2.out", clearProps: "filter" }, 0.1);
    });

    // Aynı anda görünen öğeler okuma sırasıyla, aralarında kısa bir nefesle gelir
    var rises = [].slice.call(doc.querySelectorAll(".about [data-rise]"));
    function show(list) {
      list.forEach(function (el, i) {
        var d = i * 0.12;
        gsap.to(el, { opacity: 1, duration: 0.6, ease: "power1.out", delay: d });
        gsap.to(el, { y: 0, duration: 1.3, ease: "expo.out", delay: d });
        gsap.to(el, { filter: "blur(0px)", duration: 1.1, ease: "power2.out", delay: d, onComplete: function () { el.style.filter = "none"; } });
      });
    }
    var art = doc.querySelector(".about .ab-art");
    if (art) gsap.set(art, { opacity: 0, y: 40, scale: 0.96, filter: "blur(10px)" });
    function showArt() {
      gsap.to(art, { opacity: 1, duration: 0.6, ease: "power1.out" });
      gsap.to(art, { y: 0, scale: 1, duration: 1.6, ease: "expo.out", onComplete: function () {
        // Dururken de canlı: çok yavaş bir soluk
        gsap.to(art, { y: -5, rotation: 0.5, duration: 3.4, ease: "sine.inOut", yoyo: true, repeat: -1 });
      } });
      gsap.to(art, { filter: "blur(0px)", duration: 1.6, ease: "power2.out", clearProps: "filter" });
    }
    if ("IntersectionObserver" in window) {
      var io = new IntersectionObserver(function (entries) {
        var batch = [];
        entries.forEach(function (en) {
          if (!en.isIntersecting) return;
          io.unobserve(en.target);
          if (en.target === art) showArt(); else batch.push(en.target);
        });
        batch.sort(function (a, b) { return a.compareDocumentPosition(b) & 4 ? -1 : 1; });
        if (batch.length) show(batch);
      }, { rootMargin: "0px 0px -10% 0px", threshold: 0.1 });
      rises.forEach(function (el) { io.observe(el); });
      if (art) io.observe(art);
    } else {
      gsap.set(rises, { opacity: 1, y: 0, filter: "none" });
      if (art) gsap.set(art, { opacity: 1, y: 0, scale: 1, filter: "none" });
    }

    // Çizim yazıdan daha yavaş kayar: iki katman, derinlik hissi
    if (art) {
      var ticking = false;
      function drift() {
        ticking = false;
        var r = art.getBoundingClientRect();
        var off = (r.top + r.height / 2 - innerHeight / 2) * -0.08;
        art.style.translate = "0 " + gsap.utils.clamp(-40, 40, off).toFixed(1) + "px";
      }
      window.addEventListener("scroll", function () { if (!ticking) { ticking = true; requestAnimationFrame(drift); } }, { passive: true });
      drift();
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
