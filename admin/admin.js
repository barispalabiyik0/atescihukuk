/*
 * Ateşci Hukuk – GEÇİCİ yönetici girişi
 * Denetim tarayıcıda yapılır; kodu bilen biri bunu aşabilir. Gerçek koruma DEĞİLDİR.
 * Bu sayfaya ve bu herkese açık depoya gizli bilgi, müvekkil verisi ya da form iletisi konmaz.
 * Gerçek veri gelmeden önce şifreyi bir sunucu denetlemeli.
 */
(function () {
  "use strict";
  // PBKDF2-SHA256("kullanıcı adı:şifre"); şifrenin kendisi burada yazmaz
  var TUZ = "9900a4efff8e762bb9e6110e693d96df";
  var TUR = 600000;
  var OZET = "57162f01a48aa38a2e5060bdc9a4c5d2cc6b003244ea64bad8d24906f4d42b34";
  var ANAHTAR = "yg-acik"; // Oturum sekme kapanınca biter

  var form = document.querySelector(".yg-form");
  var note = form.querySelector(".cf-note");
  var ad = document.getElementById("yg-ad");
  var sifre = document.getElementById("yg-sifre");
  var gonder = form.querySelector(".cf-send");
  var giris = document.querySelector(".yg");
  var panel = document.querySelector(".pn");
  var goster = form.querySelector("[data-goster]");

  function check(el, text) {
    var e = document.getElementById(el.id + "-e");
    var ok = el === ad ? el.value.trim() !== "" : el.value !== "";
    e.hidden = ok;
    e.textContent = ok ? "" : text;
    if (ok) { el.removeAttribute("aria-invalid"); el.removeAttribute("aria-describedby"); }
    else { el.setAttribute("aria-invalid", "true"); el.setAttribute("aria-describedby", e.id); }
    return ok;
  }
  var alanlar = [[ad, "Lütfen kullanıcı adınızı yazın."], [sifre, "Lütfen şifrenizi yazın."]];
  alanlar.forEach(function (a) {
    a[0].addEventListener("input", function () {
      note.textContent = "";
      if (a[0].hasAttribute("aria-invalid")) check(a[0], a[1]);
    });
  });

  function sifreGoster(acik) {
    sifre.type = acik ? "text" : "password";
    goster.textContent = acik ? "Gizle" : "Göster";
    goster.setAttribute("aria-label", acik ? "Şifreyi gizle" : "Şifreyi göster");
  }
  goster.addEventListener("click", function () { sifreGoster(sifre.type === "password"); });

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    note.textContent = "";
    sifreGoster(false);
    var bos = alanlar.filter(function (a) { return !check(a[0], a[1]); });
    if (bos.length) { bos[0][0].focus(); return; }
    var metin = ad.value.trim().toLowerCase() + ":" + sifre.value;
    sifre.value = "";
    if (!window.crypto || !crypto.subtle) { note.textContent = "Giriş için sayfayı https ile açın."; return; }
    gonder.disabled = true;
    note.textContent = "Denetleniyor...";
    ozet(metin).then(function (o) {
      note.textContent = "";
      if (o === OZET) { window.girisKaydet(ad.value.trim().toLowerCase()); ad.value = ""; goruntule(true); panel.querySelector("h1").focus(); }
      else { note.textContent = "Kullanıcı adı ya da şifre yanlış."; sifre.focus(); }
    }).catch(function () {
      note.textContent = "Giriş yapılamadı. Lütfen yeniden deneyin.";
    }).then(function () { gonder.disabled = false; });
  });

  function ozet(metin) {
    var tuz = new Uint8Array(TUZ.match(/../g).map(function (x) { return parseInt(x, 16); }));
    return crypto.subtle.importKey("raw", new TextEncoder().encode(metin), "PBKDF2", false, ["deriveBits"])
      .then(function (k) { return crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: tuz, iterations: TUR }, k, 256); })
      .then(function (b) { return Array.from(new Uint8Array(b), function (x) { return ("0" + x.toString(16)).slice(-2); }).join(""); });
  }

  function goruntule(acik) {
    try { if (acik) sessionStorage.setItem(ANAHTAR, OZET); else sessionStorage.removeItem(ANAHTAR); } catch (e) {}
    giris.hidden = acik;
    panel.hidden = !acik;
    window.scrollTo(0, 0);
    document.title = (acik ? "Yönetici Paneli" : "Yönetici Girişi") + " | Ateşci Hukuk";
    if (acik) { window.panelYukle(); window.duzenleyiciAc(); }
  }
  panel.querySelector("[data-cikis]").addEventListener("click", function () {
    if (window.Depo.degisen().length && !confirm("Yayınlanmamış değişiklikleriniz silinecek. Çıkılsın mı?")) return;
    window.duzenleyiciKapat();
    goruntule(false);
    ad.focus();
  });
  try { if (sessionStorage.getItem(ANAHTAR) === OZET) goruntule(true); } catch (e) {}

  // Düğme ancak betik çalışınca açılır; yoksa tarayıcı şifreyi adres satırına yazabilirdi
  gonder.disabled = false;

  // Tarayıcı bu sayfayı 10 dakika saklar; yeni sürüm yayınlandıysa sayfa bir kez yenilenir
  function surum(d) {
    return Array.from(d.querySelectorAll('script[src], link[href*="admin.css"]'), function (e) {
      return e.getAttribute("src") || e.getAttribute("href");
    }).join(" ");
  }
  fetch(location.pathname, { cache: "no-cache" }).then(function (r) {
    if (!r.ok) throw new Error(r.status);
    return r.text();
  }).then(function (t) {
    var yeni = surum(new DOMParser().parseFromString(t, "text/html"));
    if (!yeni || yeni === surum(document) || sessionStorage.getItem("yg-surum") === yeni) return;
    sessionStorage.setItem("yg-surum", yeni);
    location.reload();
  }).catch(function () {});
})();
