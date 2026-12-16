/*
 * Ateşci Hukuk – yönetici paneli, Ana Sayfa
 * Yalnızca herkese açık bilgileri gösterir: sitenin kendi sayfaları ve GitHub'daki değişiklik geçmişi.
 * Ölçülmeyen veriler için örnek sayı yazılmaz, "Veri yok" denir.
 */
(function () {
  "use strict";
  var DEPO = "barispalabiyik0/atescihukuk";
  var SITE = "../";
  var SAYFALAR = [
    ["Ana Sayfa", "Türkçe", "sayfalar/ana-sayfa.html"],
    ["Hakkımızda", "Türkçe", "sayfalar/hakkimizda.html"],
    ["Home", "İngilizce", "sayfalar/home.html"],
    ["About Us", "İngilizce", "sayfalar/about.html"]
  ];

  function $(ad) { return document.querySelector("[data-" + ad + "]"); }
  function el(tur, metin, sinif) {
    var e = document.createElement(tur);
    if (metin) e.textContent = metin;
    if (sinif) e.className = sinif;
    return e;
  }
  function tarih(d, secenek) {
    secenek.timeZone = "Europe/Istanbul";
    return new Intl.DateTimeFormat("tr-TR", secenek).format(d);
  }
  var GUN = { day: "numeric", month: "long" };
  var SAAT = { hour: "2-digit", minute: "2-digit" };
  function getir(yol) {
    return fetch(SITE + yol, { cache: "no-store" }).then(function (r) {
      if (!r.ok) throw new Error(r.status);
      return r;
    });
  }
  function satirlar(liste, ogeler) {
    liste.textContent = "";
    ogeler.forEach(function (o) { liste.appendChild(o); });
  }

  function sayfalar() {
    return Promise.all(SAYFALAR.map(function (s) {
      return getir(s[2]).then(function (r) { return r.headers.get("Last-Modified") || true; }, function () { return false; });
    })).then(function (sonuc) {
      satirlar($("sayfalar"), SAYFALAR.map(function (s, i) {
        var li = el("li"), a = el("a", s[0]);
        a.href = SITE + s[2];
        a.target = "_blank";
        a.rel = "noopener";
        li.appendChild(a);
        li.appendChild(el("span", s[1] + (sonuc[i] ? ", açılıyor" : ", açılmıyor"), "pn-yan" + (sonuc[i] ? "" : " pn-hata")));
        return li;
      }));
      var acik = sonuc.filter(Boolean).length;
      $("acik").textContent = acik + " / " + SAYFALAR.length;
      $("acik-not").textContent = acik === SAYFALAR.length ? "Bütün sayfalar açılıyor." : "Açılmayan sayfa var.";

      // GitHub Pages her yayında bütün dosyalara yayın saatini yazar
      var t = sonuc.filter(function (x) { return typeof x === "string"; }).map(function (x) { return new Date(x); });
      var son = t.length ? new Date(Math.max.apply(null, t)) : null;
      $("yayin").textContent = son ? tarih(son, GUN) : "Bilinmiyor";
      $("yayin-not").textContent = son ? "Saat " + tarih(son, SAAT) : "Yayın saati okunamadı.";
    });
  }

  // Eksikler elle yazılmaz, sitenin kendi dosyalarından okunur
  function eksikler() {
    return Promise.all([
      getir("varliklar/js/iletisim.js").then(function (r) { return r.text(); }),
      getir("sayfalar/ana-sayfa.html").then(function (r) { return r.text(); })
    ]).then(function (m) {
      var formKapali = /GONDERIM_ADRESI = ""/.test(m[0]);
      $("form").textContent = formKapali
        ? "Form gönderimi kapalı, iletiler saklanmıyor."
        : "Form gönderimi açık, iletiler panele bağlı değil.";
      var l = [];
      if (formKapali) l.push("İletişim formunun gönderimi");
      if (/KVKK_ADRESI = ""/.test(m[0])) l.push("KVKK aydınlatma metni");
      var d = new DOMParser().parseFromString(m[1], "text/html");
      d.querySelectorAll("[data-soon]").forEach(function (a) { l.push(a.textContent.trim() + " sayfası"); });
      if (d.querySelector("[data-social-soon]")) l.push("WhatsApp numarası");
      satirlar($("eksikler"), (l.length ? l : ["Eksik görünmüyor"]).map(function (x) { return el("li", x); }));
    }).catch(function () {
      satirlar($("eksikler"), [el("li", "Eksikler okunamadı.")]);
    });
  }

  function degisiklikler() {
    return fetch("https://api.github.com/repos/" + DEPO + "/commits?per_page=8").then(function (r) {
      if (!r.ok) throw new Error(r.status);
      return r.json();
    }).then(function (l) {
      satirlar($("degisiklikler"), l.map(function (c) {
        var li = el("li"), d = new Date(c.commit.committer.date);
        li.appendChild(el("span", c.commit.message.split("\n")[0]));
        li.appendChild(el("span", tarih(d, GUN) + ", " + tarih(d, SAAT), "pn-yan"));
        return li;
      }));
    }).catch(function () {
      satirlar($("degisiklikler"), [el("li", "Değişiklikler şu an GitHub'dan alınamadı. Biraz sonra sayfayı yenileyin.")]);
    });
  }

  window.panelYukle = function () { sayfalar(); eksikler(); degisiklikler(); };
})();
