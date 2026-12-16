/*
 * Ateşci Hukuk – yönetici paneli
 * Ölçülmeyen veriler için örnek sayı yazılmaz, "Veri yok" denir.
 * Giriş kayıtları yalnızca bu tarayıcıda (localStorage) durur; sunucu olmadığı için
 * başka cihazlardan yapılan girişler bilinemez.
 */
(function () {
  "use strict";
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

  window.panelYukle = function () { sonGuncelleme(); girisleriGoster(); };
})();
