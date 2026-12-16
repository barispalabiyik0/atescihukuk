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
  var T = EN ? {
    title: "Contact", close: "Close", req: "required", opt: "optional",
    name: "Full name", namePh: "Your full name",
    email: "Email", phone: "Phone number",
    subject: "Subject", subjectVal: "Contact request",
    file: "Related document", pick: "Choose file", none: "No file chosen", remove: "Remove file",
    msg: "Message", msgPh: "Please describe your situation in detail...",
    kvkk: '<a href="#" data-kvkk>KVKK Privacy Notice</a>: I have read it and I agree.',
    send: "Send", sending: "Sending...",
    eName: "Please enter your full name.", eEmail: "Please enter a valid email address.",
    ePhone: "Please enter a valid phone number.", eKvkk: "Please confirm this to continue.",
    eFile: "The file must be a PDF, Word document or image of at most " + EN_BUYUK_DOSYA + " MB.",
    ok: "Your message has been sent. Thank you.",
    fail: "Your message could not be sent. Please try again.",
    off: "Form submission is not active yet. Your message was not sent.",
    noKvkk: "The privacy notice has not been added yet."
  } : {
    title: "İletişim", close: "Kapat", req: "gerekli", opt: "varsa",
    name: "Adınız ve Soyadınız", namePh: "Adınız ve soyadınız",
    email: "Epostanız", phone: "Telefon Numaranız",
    subject: "Konu", subjectVal: "İletişim Talebi",
    file: "İlgili Evrak / Dosya", pick: "Dosya seçin", none: "Seçili dosya yok", remove: "Dosyayı kaldır",
    msg: "İletiniz", msgPh: "Lütfen durumunuzu detaylı bir şekilde açıklayınız...",
    kvkk: '<a href="#" data-kvkk>KVKK Aydınlatma Metni</a>\'ni okudum. Onaylıyorum.',
    send: "Gönder", sending: "Gönderiliyor...",
    eName: "Lütfen adınızı ve soyadınızı yazın.", eEmail: "Lütfen geçerli bir eposta adresi yazın.",
    ePhone: "Lütfen geçerli bir telefon numarası yazın.", eKvkk: "Devam etmek için lütfen onaylayın.",
    eFile: "Dosya PDF, Word ya da görsel olmalı ve " + EN_BUYUK_DOSYA + " MB'ı geçmemeli.",
    ok: "İletiniz gönderildi. Teşekkür ederiz.",
    fail: "İletiniz gönderilemedi. Lütfen yeniden deneyin.",
    off: "Form gönderimi henüz etkin değil. İletiniz gönderilmedi.",
    noKvkk: "Aydınlatma metni henüz eklenmedi."
  };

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
      '<button type="button" class="cf-x" aria-label="' + T.close + '" data-x><svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true"><path d="M4 4l12 12M16 4L4 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg></button>' +
      '<h2 class="cf-title" id="cf-baslik" tabindex="-1">' + T.title + "</h2>" +
      '<form class="cf-form" novalidate>' +
        '<div class="cf-f cf-wide">' + label("cf-ad", T.name, T.req) + '<input id="cf-ad" name="ad_soyad" type="text" autocomplete="name" required placeholder="' + T.namePh + '">' + err("cf-ad") + "</div>" +
        '<div class="cf-f">' + label("cf-eposta", T.email, T.req) + '<input id="cf-eposta" name="email" type="email" autocomplete="email" required>' + err("cf-eposta") + "</div>" +
        '<div class="cf-f">' + label("cf-tel", T.phone, T.req) + '<input id="cf-tel" name="telefon" type="tel" autocomplete="tel" required placeholder="5**">' + err("cf-tel") + "</div>" +
        '<div class="cf-f">' + label("cf-konu", T.subject) + '<input id="cf-konu" name="konu" type="text" value="' + T.subjectVal + '"></div>' +
        '<div class="cf-f">' + label("cf-dosya", T.file, T.opt) +
          '<div class="cf-file"><input id="cf-dosya" name="dosya" type="file" accept="' + DOSYA_TURLERI + '"><span class="cf-pick" aria-hidden="true">' + T.pick + '</span><span class="cf-name" data-name>' + T.none + '</span><button type="button" class="cf-rm" aria-label="' + T.remove + '" data-rm hidden>×</button></div>' + err("cf-dosya") + "</div>" +
        '<div class="cf-f cf-wide">' + label("cf-ileti", T.msg) + '<textarea id="cf-ileti" name="ileti" rows="4" placeholder="' + T.msgPh + '"></textarea></div>' +
        '<div class="cf-f cf-wide"><div class="cf-check"><input id="cf-kvkk" name="kvkk_onayi" type="checkbox" value="evet" required><label for="cf-kvkk">' + T.kvkk + "</label></div>" + err("cf-kvkk") + "</div>" +
        '<div class="cf-end cf-wide"><button type="submit" class="cf-send">' + T.send + '</button><p class="cf-note" role="status" aria-live="polite"></p></div>' +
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
