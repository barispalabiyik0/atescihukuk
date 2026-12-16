/*
 * Ateşci Hukuk – yönetici paneli
 * Ölçülmeyen veriler için örnek sayı yazılmaz, "Veri yok" denir.
 * Giriş kayıtları yalnızca bu tarayıcıda (localStorage) durur; sunucu olmadığı için
 * başka cihazlardan yapılan girişler bilinemez.
 */
(function () {
  "use strict";
  var SAYAC = "atescihukuk"; // GoatCounter hesap adı; boşken "Veri yok" görünür
  var GUN_SAYISI = 14;
  var KAYIT = "yg-girisler";
  var EN_COK = 5;
  var IP_HIZMETI = "https://api.ipify.org?format=json"; // Yalnızca girişten sonra sorulur

  function $(ad) { return document.querySelector("[data-" + ad + "]"); }
  function tarih(d, secenek) {
    secenek.timeZone = "Europe/Istanbul";
    return new Intl.DateTimeFormat("tr-TR", secenek).format(d);
  }

  /* Son güncelleme: GitHub Pages her yayında bütün dosyalara yayın saatini yazar */
  function sonGuncelleme() {
    fetch("../sayfalar/ana-sayfa.html", { method: "HEAD", cache: "no-store" }).then(function (r) {
      var t = r.ok && r.headers.get("Last-Modified");
      if (!t) throw new Error("tarih yok");
      $("yayin").textContent = tarih(new Date(t), { day: "numeric", month: "long" });
      $("yayin-not").textContent = "Saat " + tarih(new Date(t), { hour: "2-digit", minute: "2-digit" });
    }).catch(function () {
      $("yayin").textContent = "Bilinmiyor";
      $("yayin-not").textContent = "Güncelleme saati okunamadı.";
    });
  }

  /* Günlük ziyaretçiler
   * GoatCounter'ın herkese açık sayacından okunur; anahtar gerekmez, sayılar birkaç saat gecikebilir.
   * Sayaç bitiş gününü yalnızca ilk saatiyle sayar. Bu yüzden ilk günden başlayan toplamların farkı alınır. */
  function gunKodu(d) { return d.toISOString().slice(0, 10); }
  function toplam(bas, son) {
    return fetch("https://" + SAYAC + ".goatcounter.com/counter/TOTAL.json?start=" + gunKodu(bas) + "&end=" + gunKodu(son))
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (c) { return Number(String(c.count).replace(/\D/g, "")); });
  }
  function ziyaretler() {
    if (!SAYAC) return;
    var bugun = new Date(gunKodu(new Date()) + "T00:00:00Z"), gunler = [];
    for (var i = GUN_SAYISI - 1; i >= -1; i--) gunler.push(new Date(bugun.getTime() - i * 864e5));
    Promise.all(gunler.slice(1).map(function (g) { return toplam(gunler[0], g); })).then(function (t) {
      $("ziyaret").textContent = t[t.length - 1].toLocaleString("tr-TR");
      $("ziyaret").classList.remove("pn-yok");
      $("ziyaret-not").textContent = "Son " + GUN_SAYISI + " gündeki ziyaretçi";
      ciz(t.map(function (x, i) { return { gun: gunler[i], sayi: Math.max(0, x - (i ? t[i - 1] : 0)) }; }));
    }).catch(function (h) {
      var kapali = h.message === "403"; // GoatCounter'da "Allow adding visitor counts on your website" kapalı
      $("ziyaret-not").textContent = kapali ? "GoatCounter'da sayı paylaşımı kapalı." : "Ziyaret verisi şu an alınamadı.";
      $("grafik").querySelector("p").textContent = kapali
        ? "Grafik için GoatCounter ayarlarında \"Allow adding visitor counts on your website\" seçeneğini açın."
        : "Ziyaret verisi şu an alınamadı. Biraz sonra sayfayı yenileyin.";
    });
  }

  function ustSinir(n) {
    if (n <= 4) return 4;
    var k = Math.pow(10, Math.floor(Math.log10(n)));
    return [1, 2, 4, 6, 8, 10].map(function (x) { return x * k; }).filter(function (x) { return x >= n && x % 2 === 0; })[0];
  }
  function svg(tur, oz, metin) {
    var e = document.createElementNS("http://www.w3.org/2000/svg", tur);
    Object.keys(oz).forEach(function (k) { e.setAttribute(k, oz[k]); });
    if (metin !== undefined) e.textContent = metin;
    return e;
  }
  var sonVeri = null, sonEn = 0;
  function ciz(veri) {
    var kutu = $("grafik"), W, H = 240, alt = 28, ust = 8;
    sonVeri = veri;
    sonEn = kutu.clientWidth;
    if (!sonEn) return; // Başka bölüm açıkken çizilmez, Ana Sayfa görününce çizilir
    kutu.className = "pn-cizim";
    kutu.textContent = "";
    W = kutu.clientWidth;
    var enCok = ustSinir(Math.max.apply(null, veri.map(function (v) { return v.sayi; })));
    var sol = enCok.toLocaleString("tr-TR").length * 8 + 12;
    var bant = (W - sol) / veri.length, en = Math.min(24, bant * .6);
    function y(n) { return ust + (H - alt - ust) * (1 - n / enCok); }
    var s = svg("svg", { viewBox: "0 0 " + W + " " + H, role: "group", "aria-label": "Son " + veri.length + " günün günlük ziyaretçi sayıları" });
    [0, enCok / 2, enCok].forEach(function (n) {
      s.appendChild(svg("line", { "class": "g", x1: sol, x2: W, y1: y(n), y2: y(n) }));
      s.appendChild(svg("text", { x: sol - 10, y: y(n) + 5, "text-anchor": "end" }, n.toLocaleString("tr-TR")));
    });
    var ipucu = document.createElement("div");
    ipucu.className = "pn-ipucu";
    ipucu.hidden = true;
    var atla = Math.ceil(64 / bant);
    veri.forEach(function (v, i) {
      var x = sol + bant * (i + .5), ad = new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "short", timeZone: "UTC" }).format(v.gun);
      var sayi = v.sayi.toLocaleString("tr-TR"), boy = y(0) - y(v.sayi), r = Math.min(4, boy);
      var g = svg("g", { "class": "v", tabindex: "0", role: "img", "aria-label": ad + ": " + sayi + " ziyaretçi" });
      g.appendChild(svg("rect", { "class": "a", x: x - bant / 2, y: ust, width: bant, height: H - alt - ust }));
      if (boy) g.appendChild(svg("path", { "class": "s", d: "M" + (x - en / 2) + " " + y(0) + "v" + (r - boy) + "q0 " + -r + " " + r + " " + -r + "h" + (en - 2 * r) + "q" + r + " 0 " + r + " " + r + "v" + (boy - r) + "z" }));
      function goster() {
        ipucu.textContent = "";
        var b = document.createElement("strong");
        b.textContent = sayi;
        ipucu.append(b, " ziyaretçi, " + ad);
        ipucu.hidden = false;
        var yari = ipucu.offsetWidth / 2;
        ipucu.style.left = Math.min(W - yari, Math.max(yari, x)) + "px";
        ipucu.style.top = Math.max(0, y(v.sayi) - ipucu.offsetHeight - 6) + "px";
      }
      function gizle() { ipucu.hidden = true; }
      g.addEventListener("pointerenter", goster);
      g.addEventListener("pointerleave", gizle);
      g.addEventListener("focus", goster);
      g.addEventListener("blur", gizle);
      s.appendChild(g);
      // Son gün her zaman yazılır, geriye doğru atlanır
      if ((veri.length - 1 - i) % atla === 0) s.appendChild(svg("text", x + 24 > W ? { x: W, y: H - 4, "text-anchor": "end" } : { x: x, y: H - 4, "text-anchor": "middle" }, ad));
    });
    kutu.append(s, ipucu);
  }
  new ResizeObserver(function () { if (sonVeri && $("grafik").clientWidth !== sonEn) ciz(sonVeri); }).observe($("grafik"));

  /* Son girişler */
  function oku() {
    try { var l = JSON.parse(localStorage.getItem(KAYIT)); return Array.isArray(l) ? l : []; } catch (e) { return []; }
  }
  function yaz(l) { try { localStorage.setItem(KAYIT, JSON.stringify(l)); } catch (e) {} }

  function girisleriGoster() {
    var l = oku(), tablo = $("girisler"), govde = tablo.tBodies[0];
    govde.textContent = "";
    l.forEach(function (g) {
      var tr = govde.insertRow();
      [g.ad, g.ip || "Alınamadı", tarih(new Date(g.zaman), { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" })]
        .forEach(function (x) { tr.insertCell().textContent = x; });
    });
    tablo.hidden = !l.length;
    $("giris-yok").hidden = !!l.length;
  }

  window.girisKaydet = function (ad) {
    var zaman = Date.now();
    yaz([{ ad: ad, ip: "", zaman: zaman }].concat(oku()).slice(0, EN_COK));
    fetch(IP_HIZMETI, { referrerPolicy: "no-referrer", credentials: "omit" }).then(function (r) { return r.json(); }).then(function (c) {
      yaz(oku().map(function (g) { if (g.zaman === zaman) g.ip = String(c.ip); return g; }));
      girisleriGoster();
    }).catch(function () {});
  };

  window.panelYukle = function () { sonGuncelleme(); ziyaretler(); girisleriGoster(); };
})();
