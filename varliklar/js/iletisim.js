/*
 * Ateşci Hukuk – iletişim formu paneli
 * Menüdeki İletişim'e tıklanınca bulunulan sayfanın üzerinde açılır.
 */
(function () {
  "use strict";

  /* Ayarlar ----------------------------------------------------- */
  var GONDERIM_ADRESI = ""; // Form hizmetinin adresi; boşken form gönderilmez, bunu açıkça söyler
  var KVKK_ADRESI = "";     // Aydınlatma metninin sayfası
  var EN_BUYUK_DOSYA = 5;   // MB
  var DOSYA_TURLERI = ".pdf,.doc,.docx,.jpg,.jpeg,.png";

  var doc = document;
  var EN = (doc.documentElement.lang || "").slice(0, 2) === "en";
  // Metinler iletisim-metin.js'te durur ve yönetici panelinden değiştirilir
  if (!window.ILETISIM_METIN) return;
  var HAM = window.ILETISIM_METIN[EN ? "en" : "tr"], T = {}, H = {}; // H: HTML'e konacak hâli
  Object.keys(HAM).forEach(function (k) {
    T[k] = String(HAM[k]).replace("{MB}", EN_BUYUK_DOSYA);
    H[k] = T[k].replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
  });

  function label(id, text, hint) {
    return '<label for="' + id + '">' + text + (hint ? ' <span class="cf-hint">(' + hint + ")</span>" : "") + "</label>";
  }
  function err(id) { return '<p class="cf-err" id="' + id + '-e" hidden></p>'; }

  var dlg = doc.createElement("dialog");
  if (!dlg.showModal) return;
  dlg.className = "cf";
  dlg.setAttribute("aria-labelledby", "cf-baslik");
  dlg.innerHTML =
    '<div class="cf-box">' +
      '<button type="button" class="cf-x" aria-label="' + H.close + '" data-x><svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true"><path d="M4 4l12 12M16 4L4 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg></button>' +
      '<h2 class="cf-title" id="cf-baslik" tabindex="-1">' + H.title + "</h2>" +
      '<form class="cf-form" novalidate>' +
        '<div class="cf-f cf-wide">' + label("cf-ad", H.name, H.req) + '<input id="cf-ad" name="ad_soyad" type="text" autocomplete="name" required placeholder="' + H.namePh + '">' + err("cf-ad") + "</div>" +
        '<div class="cf-f">' + label("cf-eposta", H.email, H.req) + '<input id="cf-eposta" name="email" type="email" autocomplete="email" required>' + err("cf-eposta") + "</div>" +
        '<div class="cf-f">' + label("cf-tel", H.phone, H.req) + '<input id="cf-tel" name="telefon" type="tel" autocomplete="tel" required placeholder="5**">' + err("cf-tel") + "</div>" +
        '<div class="cf-f">' + label("cf-konu", H.subject) + '<input id="cf-konu" name="konu" type="text" value="' + H.subjectVal + '"></div>' +
        '<div class="cf-f">' + label("cf-dosya", H.file, H.opt) +
          '<div class="cf-file"><input id="cf-dosya" name="dosya" type="file" accept="' + DOSYA_TURLERI + '"><span class="cf-pick" aria-hidden="true">' + H.pick + '</span><span class="cf-name" data-name>' + H.none + '</span><button type="button" class="cf-rm" aria-label="' + H.remove + '" data-rm hidden>×</button></div>' + err("cf-dosya") + "</div>" +
        '<div class="cf-f cf-wide">' + label("cf-ileti", H.msg) + '<textarea id="cf-ileti" name="ileti" rows="4" placeholder="' + H.msgPh + '"></textarea></div>' +
        '<div class="cf-f cf-wide"><div class="cf-check"><input id="cf-kvkk" name="kvkk_onayi" type="checkbox" value="evet" required><label for="cf-kvkk">' + '<a href="#" data-kvkk>' + H.kvkkLink + "</a>" + H.kvkkRest + "</label></div>" + err("cf-kvkk") + "</div>" +
        '<div class="cf-end cf-wide"><button type="submit" class="cf-send">' + H.send + '</button><p class="cf-note" role="status" aria-live="polite"></p></div>' +
      "</form>" +
    "</div>";
  doc.body.appendChild(dlg);

  function $(s) { return dlg.querySelector(s); }
  var form = $("form"), send = $(".cf-send"), note = $(".cf-note");
  var file = $("#cf-dosya"), fileName = $("[data-name]"), rm = $("[data-rm]");
  var back = null, sending = false;

  // Kısa ekranda bildirim panelin altında kalmasın
  function say(t) { note.textContent = t; note.scrollIntoView({ block: "nearest" }); }

  window.iletisimAc = function (from) {
    back = from || null;
    if (dlg.open) return;
    doc.documentElement.classList.add("form-acik");
    dlg.showModal();
    dlg.scrollTop = 0;
    // Telefonda klavye hemen açılmasın diye odak başlığa verilir
    $("#cf-baslik").focus({ preventScroll: true });
  };
  dlg.addEventListener("close", function () {
    doc.documentElement.classList.remove("form-acik");
    if (back) back.focus({ preventScroll: true });
  });
  $("[data-x]").addEventListener("click", function () { dlg.close(); });
  // Panelin dışına basınca kapanır; yazılanlar panelde kalır
  dlg.addEventListener("pointerdown", function (e) { if (e.target === dlg) dlg.close(); });

  /* Doğrulama ---------------------------------------------------- */
  var rules = [
    ["cf-ad", T.eName, function (el) { return el.value.trim().length > 1; }],
    ["cf-eposta", T.eEmail, function (el) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(el.value.trim()); }],
    ["cf-tel", T.ePhone, function (el) { return /^[+\d\s().-]+$/.test(el.value.trim()) && /^\d{10,15}$/.test(el.value.replace(/\D/g, "")); }],
    ["cf-dosya", T.eFile, function (el) {
      var f = el.files[0];
      return !f || (f.size <= EN_BUYUK_DOSYA * 1048576 && DOSYA_TURLERI.split(",").indexOf("." + f.name.split(".").pop().toLowerCase()) > -1);
    }],
    ["cf-kvkk", T.eKvkk, function (el) { return el.checked; }]
  ];
  function check(r) {
    var el = $("#" + r[0]), e = $("#" + r[0] + "-e"), ok = r[2](el);
    e.hidden = ok;
    e.textContent = ok ? "" : r[1];
    if (ok) { el.removeAttribute("aria-invalid"); el.removeAttribute("aria-describedby"); }
    else { el.setAttribute("aria-invalid", "true"); el.setAttribute("aria-describedby", r[0] + "-e"); }
    return ok;
  }
  rules.forEach(function (r) {
    var el = $("#" + r[0]);
    el.addEventListener(r[0] === "cf-dosya" ? "change" : "input", function () {
      if (r[0] === "cf-dosya" || el.hasAttribute("aria-invalid")) check(r);
    });
  });

  function showFile() {
    var f = file.files[0];
    fileName.textContent = f ? f.name : T.none;
    rm.hidden = !f;
  }
  file.addEventListener("change", showFile);
  rm.addEventListener("click", function () {
    file.value = "";
    showFile();
    check(rules[3]);
    file.focus();
  });

  var kvkk = $("[data-kvkk]");
  if (KVKK_ADRESI) { kvkk.href = KVKK_ADRESI; kvkk.target = "_blank"; kvkk.rel = "noopener"; }
  else kvkk.addEventListener("click", function (e) { e.preventDefault(); say(T.noKvkk); });

  /* Gönderim ----------------------------------------------------- */
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    if (sending) return;
    note.textContent = "";
    var bad = rules.filter(function (r) { return !check(r); });
    if (bad.length) { $("#" + bad[0][0]).focus(); return; }
    if (!GONDERIM_ADRESI) { say(T.off); return; }
    sending = true;
    send.disabled = true;
    send.textContent = T.sending;
    var data = new FormData(form);
    if (!file.files[0]) data.delete("dosya");
    fetch(GONDERIM_ADRESI, { method: "POST", body: data, headers: { Accept: "application/json" } })
      .then(function (r) {
        if (!r.ok) throw new Error(r.status);
        form.reset();
        showFile();
        say(T.ok);
      })
      .catch(function () { say(T.fail); })
      .then(function () { sending = false; send.disabled = false; send.textContent = T.send; });
  });
})();
