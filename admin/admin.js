/*
 * Ateşci Hukuk – GEÇİCİ yönetici girişi
 * Denetim tarayıcıda yapılır; kodu bilen biri bunu aşabilir. Gerçek koruma DEĞİLDİR.
 * Bu sayfaya ve bu herkese açık depoya gizli bilgi, müvekkil verisi ya da form iletisi konmaz.
 * Gerçek veri gelmeden önce şifreyi bir sunucu denetlemeli.
 */
(function () {
  "use strict";
  // PBKDF2-SHA256("kullanıcı adı:şifre"); şifrenin kendisi burada yazmaz
  var TUZ = "6b33bcdecfc67d68928f0fe1ef5e42b2";
  var TUR = 600000;
  var OZET = "514722a85baf8742ff3b84138c95ff6d74283e603bdce9b03a92bcdc987b4a6b";
  var ANAHTAR = "yg-acik"; // Oturum sekme kapanınca biter

  var form = document.querySelector(".yg-form");
  var note = form.querySelector(".cf-note");
  var ad = document.getElementById("yg-ad");
  var sifre = document.getElementById("yg-sifre");
  var gonder = form.querySelector(".cf-send");
  var panel = document.querySelector(".yg-panel");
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
      if (o === OZET) { ad.value = ""; goruntule(true); panel.focus(); }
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
    form.hidden = acik;
    panel.hidden = !acik;
  }
  panel.querySelector("[data-cikis]").addEventListener("click", function () { goruntule(false); ad.focus(); });
  try { if (sessionStorage.getItem(ANAHTAR) === OZET) goruntule(true); } catch (e) {}

  // Düğme ancak betik çalışınca açılır; yoksa tarayıcı şifreyi adres satırına yazabilirdi
  gonder.disabled = false;
})();
