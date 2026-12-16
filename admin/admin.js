/*
 * Ateşci Hukuk – yönetici girişi
 * Bu depo herkese açık: buraya şifre, şifre özeti ya da gizli anahtar YAZILMAZ.
 * Şifreyi bir sunucu denetlemeli. Sunucu bağlanana kadar hiçbir bilgi girişe yetmez
 * ve yazılanlar hiçbir yere gönderilmez.
 */
(function () {
  "use strict";
  var form = document.querySelector(".yg-form");
  var note = form.querySelector(".cf-note");
  var ad = document.getElementById("yg-ad");
  var sifre = document.getElementById("yg-sifre");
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
    sifre.value = "";
    note.textContent = "Yönetici girişi henüz etkin değil. Bilgileriniz gönderilmedi.";
  });

  // Düğme ancak betik çalışınca açılır; yoksa tarayıcı şifreyi adres satırına yazabilirdi
  form.querySelector(".cf-send").disabled = false;
})();
