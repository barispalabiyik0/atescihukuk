/*
 * Ateşci Hukuk – yönetici paneli: menü ve düzenleme ekranları
 * Sayfalar kendi görünümleriyle bir çerçevede açılır; yazıya ya da görsele basınca düzenlenir.
 * Çerçevede sitenin betikleri çalışmaz, kaydederken eklediğimiz her şey (data-yg-*) çıkarılır.
 */
(function () {
  "use strict";
  const D = window.Depo;
  const $ = (s, k) => (k || document).querySelector(s);
  const $$ = (s, k) => [...(k || document).querySelectorAll(s)];
  const GORSEL = "varliklar/gorseller/";
  const METIN = "varliklar/js/iletisim-metin.js";
  const ANA = { tr: "sayfalar/ana-sayfa.html", en: "sayfalar/home.html" };
  const DIL = { tr: "Türkçe", en: "İngilizce" };

  function h(tur, oz, ...cocuk) {
    const e = document.createElement(tur);
    Object.entries(oz || {}).forEach(([k, v]) => {
      if (v === undefined || v === null || v === false) return;
      if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
      else if (k in e && k !== "list" && k !== "form") e[k] = v;
      else e.setAttribute(k, v === true ? "" : v);
    });
    e.append(...cocuk.flat(3).filter((c) => c !== null && c !== undefined && c !== false));
    return e;
  }
  let sayac = 0;
  function alan(etiket, girdi, not) {
    girdi.id = girdi.id || "dz-" + (++sayac);
    return h("div", { className: "cf-f" }, h("label", { htmlFor: girdi.id }, etiket), girdi, not && h("p", { className: "pn-not" }, not));
  }
  const dugme = (yazi, is, oz) => h("button", Object.assign({ type: "button", className: "dz-d", onclick: is }, oz), yazi);
  const durum = $("[data-durum]");
  function bildir(metin, hata) {
    durum.textContent = metin || "";
    durum.classList.toggle("pn-hata", !!hata);
  }
  const hataYaz = (e) => bildir(e && e.message ? e.message : "Beklenmeyen bir hata oldu.", true);

  /* ---------- Sayfa dosyaları ---------- */
  const sayfaMi = (y) => /^sayfalar\/[^/]+\.html$/.test(y);
  const coz = (t) => new DOMParser().parseFromString(t, "text/html");
  const ad = (y) => y.split("/").pop();
  function htmlYaz(d) {
    return ("<!DOCTYPE html>\n" + d.documentElement.outerHTML)
      .replace(/^(<!DOCTYPE html>\n<html[^>]*>)<head>/, "$1\n<head>")
      .replace(/\s*<\/body>\s*<\/html>\s*$/, "\n</body>\n</html>\n");
  }
  const dili = (d) => ((d.documentElement.lang || "tr").slice(0, 2) === "en" ? "en" : "tr");
  async function sayfalariOku() {
    await D.yukle();
    const l = await Promise.all(D.liste().filter(sayfaMi).map(async (yol) => {
      const metin = await D.oku(yol), d = coz(metin);
      return { yol, metin, d, dil: dili(d), baslik: yol === ANA.tr ? "Ana Sayfa" : yol === ANA.en ? "Home" : sade(d.title) || ad(yol) };
    }));
    return l.sort((a, b) => (a.dil === b.dil ? (a.yol === ANA[a.dil] ? -1 : b.yol === ANA[b.dil] ? 1 : a.baslik.localeCompare(b.baslik, "tr")) : a.dil === "tr" ? -1 : 1));
  }
  const sade = (t) => t.split("|")[0].trim();
  const guvenliAdres = (a) => /^(https?:\/\/|mailto:|tel:|#|[\w-]+\.html(#[\w-]+)?$)/i.test(a);
  function adresDuzelt(a) {
    a = a.trim();
    if (/^www\./i.test(a) || (/^[\w-]+(\.[\w-]+)+(\/|$)/.test(a) && !/\.html(#|$)/.test(a))) return "https://" + a;
    if (/^[^\s@:/]+@[^\s@]+\.[^\s@]+$/.test(a)) return "mailto:" + a;
    return a;
  }
  function kisaAd(t) {
    const h = { ç: "c", ğ: "g", ı: "i", ö: "o", ş: "s", ü: "u" };
    return t.toLocaleLowerCase("tr").replace(/[çğıöşü]/g, (c) => h[c]).normalize("NFD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60);
  }

  /* ---------- Site menüsü (her sayfada ayrı ayrı yazılıdır) ---------- */
  function menuOku(d) {
    return $$(".dd-list .dd-link", d).map((a) => ({
      ad: $(".dd-t", a).textContent.trim(),
      tur: a.hasAttribute("data-contact") ? "form" : a.hasAttribute("data-soon") ? "yakinda" : /^[\w-]+\.html$/.test(a.getAttribute("href")) ? "sayfa" : "adres",
      adres: a.getAttribute("href")
    }));
  }
  function menuKur(d, ogeler, buSayfa) {
    const ul = $(".dd-list", d);
    if (!ul) return;
    ul.textContent = "";
    ogeler.forEach((o, i) => {
      const a = d.createElement("a"), t = d.createElement("span"), c = d.createElement("img"), li = d.createElement("li");
      a.setAttribute("href", o.tur === "sayfa" || o.tur === "adres" ? o.adres : "#");
      a.className = "dd-link";
      if (o.tur === "yakinda") a.setAttribute("data-soon", "");
      if (o.tur === "form") { a.setAttribute("data-contact", ""); a.setAttribute("aria-haspopup", "dialog"); }
      if (o.tur === "sayfa" && o.adres === ad(buSayfa)) a.setAttribute("aria-current", "page");
      if (o.tur === "adres" && /^https?:/.test(o.adres)) { a.target = "_blank"; a.rel = "noopener"; }
      t.className = "dd-t";
      t.textContent = o.ad;
      c.className = "dd-bar";
      c.setAttribute("src", "../varliklar/gorseller/menu/cizgi-" + (i % 3 + 1) + ".png");
      c.alt = "";
      t.append(c); a.append(t); li.append(a);
      ul.append("\n          ", li);
    });
    ul.append("\n        ");
  }
  async function menuUygula(dil, ogeler) {
    for (const s of await sayfalariOku()) {
      if (s.dil !== dil || JSON.stringify(menuOku(s.d)) === JSON.stringify(ogeler)) continue;
      menuKur(s.d, ogeler, s.yol);
      D.yaz(s.yol, htmlYaz(s.d));
    }
  }

  /* ---------- Görseller ---------- */
  const gorselMi = (y) => y.startsWith(GORSEL) && /\.(png|jpe?g|webp)$/i.test(y);
  function resimOku(blob) {
    return new Promise((tamam, hata) => {
      const i = new Image(), u = URL.createObjectURL(blob);
      i.onload = () => { tamam({ i, w: i.naturalWidth, h: i.naturalHeight }); URL.revokeObjectURL(u); };
      i.onerror = () => { URL.revokeObjectURL(u); hata(new Error("Bu dosya görsel olarak açılamadı.")); };
      i.src = u;
    });
  }
  // Büyük fotoğraflar küçültülür; telefon fotoğraflarındaki konum bilgisi de böylece silinir
  async function resimHazirla(dosya, uzanti) {
    if (!/^image\/(png|jpeg|webp)$/.test(dosya.type)) throw new Error("Yalnızca PNG, JPG ya da WebP yükleyebilirsiniz.");
    if (dosya.size > 30 * 1048576) throw new Error("Görsel 30 MB'tan küçük olmalı.");
    const r = await resimOku(dosya), oran = Math.min(1, 2000 / Math.max(r.w, r.h));
    const tur = uzanti ? (/png$/i.test(uzanti) ? "image/png" : /webp$/i.test(uzanti) ? "image/webp" : "image/jpeg") : dosya.type === "image/jpeg" ? "image/jpeg" : "image/png";
    const c = h("canvas", { width: Math.round(r.w * oran), height: Math.round(r.h * oran) }), x = c.getContext("2d");
    if (tur === "image/jpeg") { x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); }
    x.drawImage(r.i, 0, 0, c.width, c.height);
    const blob = await new Promise((t) => c.toBlob(t, tur, 0.86));
    if (!blob) throw new Error("Görsel işlenemedi.");
    return { blob, w: c.width, h: c.height, uz: tur === "image/jpeg" ? "jpg" : "png" };
  }
  async function resimEkle(dosya) {
    await D.yukle();
    const r = await resimHazirla(dosya), kok = GORSEL + "yuklenen/" + (kisaAd(dosya.name.replace(/\.[^.]+$/, "")) || "gorsel");
    const var_ = new Set(D.liste());
    let yol = kok + "." + r.uz, n = 2;
    while (var_.has(yol)) yol = kok + "-" + n++ + "." + r.uz;
    await D.yazDosya(yol, r.blob);
    return { yol, w: r.w, h: r.h };
  }
  const resimSec = (is, oz) => h("label", { className: "dz-d dz-yukle" }, oz || "Bilgisayardan yükle",
    h("input", { type: "file", accept: "image/png,image/jpeg,image/webp", onchange: async (e) => {
      const f = e.target.files[0];
      e.target.value = "";
      if (f) try { bildir("Görsel hazırlanıyor..."); await is(f); bildir(""); } catch (x) { hataYaz(x); }
    } }));

  /* Görsel seçme penceresi */
  function resimPenceresi() {
    return new Promise((tamam) => {
      let sonuc = null;
      const w = h("dialog", { className: "dz-pencere", "aria-label": "Görsel seçin" });
      const bitir = (s) => { sonuc = s; w.close(); };
      w.append(
        h("div", { className: "dz-satir" }, h("h2", {}, "Görsel seçin"), dugme("Kapat", () => w.close())),
        resimSec(async (f) => bitir(await resimEkle(f))),
        h("div", { className: "dz-resimler" }, D.liste().filter((y) => gorselMi(y) && !y.includes("/menu/")).map((y) =>
          h("button", { type: "button", className: "dz-resim", title: ad(y), onclick: (e) => {
            const i = $("img", e.currentTarget);
            bitir({ yol: y, w: i.naturalWidth, h: i.naturalHeight });
          } }, h("img", { src: D.adres(y), alt: "", loading: "lazy" }), h("span", {}, ad(y))))));
      w.addEventListener("close", () => { w.remove(); tamam(sonuc); });
      document.body.append(w);
      w.showModal();
    });
  }

  /* ================= Ekranlar ================= */
  const EKRAN = {};

  /* ---------- Sayfalar ---------- */
  EKRAN.sayfalar = async (k) => {
    const l = await sayfalariOku();
    k.append(h("div", { className: "dz-satir" }, h("h1", {}, "Sayfalar"), dugme("Yeni sayfa", yeniSayfa, { className: "dz-d dz-ana" })));
    ["tr", "en"].forEach((dil) => {
      k.append(h("section", { className: "pn-k" }, h("h2", {}, DIL[dil]), h("ul", { className: "dz-liste" }, l.filter((s) => s.dil === dil).map((s) =>
        h("li", {}, h("a", { href: "#sayfa/" + ad(s.yol) }, s.baslik),
          h("span", { className: "pn-not" }, D.yeniMi(s.yol) ? "Yeni, yayınlanmadı" : D.degistiMi(s.yol) ? "Değişti, yayınlanmadı" : ad(s.yol)))))));
    });
  };

  function yeniSayfa() {
    const adG = h("input", { type: "text", required: true, maxLength: 60 });
    const dilG = h("select", {}, h("option", { value: "tr" }, "Türkçe"), h("option", { value: "en" }, "İngilizce"));
    const menuG = h("input", { type: "checkbox", checked: true, id: "dz-menuye" });
    const not = h("p", { className: "cf-err", role: "status" });
    const w = h("dialog", { className: "dz-pencere dz-dar", "aria-label": "Yeni sayfa" });
    w.append(h("form", { onsubmit: async (e) => {
      e.preventDefault();
      const isim = adG.value.trim(), dil = dilG.value, yol = "sayfalar/" + kisaAd(isim) + ".html";
      if (!kisaAd(isim)) { not.textContent = "Lütfen sayfaya bir ad yazın."; return; }
      if (D.liste().includes(yol)) { not.textContent = "Bu adla bir sayfa zaten var."; return; }
      try {
        await sayfaOlustur(yol, isim, dil, menuG.checked);
        w.close();
        location.hash = "#sayfa/" + ad(yol);
      } catch (x) { not.textContent = x.message; }
    } }, h("h2", {}, "Yeni sayfa"), alan("Sayfanın adı", adG), alan("Dil", dilG),
      h("div", { className: "cf-check" }, menuG, h("label", { htmlFor: "dz-menuye" }, "Site menüsüne ekle")), not,
      h("div", { className: "dz-dugmeler" }, h("button", { type: "submit", className: "dz-d dz-ana" }, "Oluştur"), dugme("Vazgeç", () => w.close()))));
    w.addEventListener("close", () => w.remove());
    document.body.append(w);
    w.showModal();
  }
  async function sayfaOlustur(yol, isim, dil, menuye) {
    // Üst bölüm, menü ve alt bilgi Hakkımızda sayfasından gelir
    const hepsi = await sayfalariOku();
    const ornek = hepsi.find((s) => s.dil === dil && $("main.about", s.d));
    if (!ornek) throw new Error("Bu dilde örnek alınacak sayfa bulunamadı.");
    const d = ornek.d, en = dil === "en";
    d.title = isim + (en ? " | Ateşci Law Firm" : " | Ateşci Hukuk Bürosu");
    const aciklama = $('meta[name="description"]', d);
    if (aciklama) aciklama.setAttribute("content", "");
    $$('link[rel="alternate"], script[type="application/ld+json"]', d).forEach((e) => e.remove());
    const m = $("main.about", d);
    m.innerHTML = '\n    <section class="ab-hero ab-in" aria-labelledby="baslik">\n      <h1 class="title" id="baslik" data-title></h1>\n      <p class="ab-lead" data-lead></p>\n    </section>\n\n    <div class="ab-duo ab-in">\n      <section>\n        <h2 class="ab-h2"></h2>\n        <p class="ab-p"></p>\n      </section>\n    </div>\n  ';
    $("h1", m).textContent = isim;
    $(".ab-lead", m).textContent = en ? "Introduction" : "Giriş yazısı";
    $("h2", m).textContent = en ? "Heading" : "Başlık";
    $(".ab-p", m).textContent = en ? "Text" : "Metin";
    $$(".ft-lang a", d).forEach((a) => a.setAttribute("href", ad(ANA[en ? "tr" : "en"])));
    const menu = menuOku(d);
    menuKur(d, menu, yol);
    D.yaz(yol, htmlYaz(d));
    if (menuye) await menuUygula(dil, menu.concat({ ad: isim, tur: "sayfa", adres: ad(yol) }));
  }
  async function sayfaSil(yol) {
    const l = await sayfalariOku(), bu = l.find((s) => s.yol === yol), f = ad(yol);
    const yazida = l.filter((s) => s.yol !== yol && $$('main a[href^="' + f + '"]', s.d).some((a) => !a.closest(".top, .ab-foot")));
    if (!confirm('"' + bu.baslik + '" sayfası silinsin mi? Menüden de kaldırılacak.' + (yazida.length ? " Şu sayfalardaki bağlantılar boşa çıkar: " + yazida.map((s) => s.baslik).join(", ") + "." : "") + ' "Yayınla"ya basana kadar sitede bir şey değişmez.')) return;
    for (const s of l) {
      if (s.yol === yol) continue;
      const once = htmlYaz(s.d), menu = menuOku(s.d), kalan = menu.filter((o) => !(o.tur === "sayfa" && o.adres === f));
      if (kalan.length !== menu.length) menuKur(s.d, kalan, s.yol);
      $$('link[rel="alternate"][href="' + f + '"]', s.d).forEach((e) => e.remove());
      $$('.ft-lang a[href="' + f + '"]', s.d).forEach((a) => a.setAttribute("href", ad(ANA[bu.dil])));
      const sonra = htmlYaz(s.d);
      if (sonra !== once) D.yaz(s.yol, sonra);
    }
    D.sil(yol);
    location.hash = "#sayfalar";
  }

  /* ---------- Sayfa düzenleyici ---------- */
  const SATIRICI = new Set(["STRONG", "EM", "B", "I", "U", "SPAN", "BR", "SMALL"]);
  const metniVar = (e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.nodeValue.trim());

  EKRAN.sayfa = async (k, dosya) => {
    const yol = "sayfalar/" + dosya;
    let metin = await D.oku(yol);
    const gecmis = [];
    let secili = null, cerceve, oran = 1;
    let genislik = window.innerWidth < 800 ? 390 : 1280;

    const kutu = h("div", { className: "dz-cerceve" });
    const yan = h("aside", { className: "dz-yan pn-k", "aria-label": "Seçilen öğe" });
    const geri = dugme("Geri al", () => {
      if (!gecmis.length) return;
      metin = gecmis.pop();
      D.yaz(yol, metin);
      ciz();
    }, { disabled: true });
    const boy = h("select", { "aria-label": "Önizleme", className: "dz-sec", onchange: () => { genislik = +boy.value; olcekle(); } },
      h("option", { value: "1280" }, "Masaüstü"), h("option", { value: "390" }, "Telefon"));
    boy.value = String(genislik);
    k.append(h("div", { className: "dz-satir" },
      h("h1", {}, yol === ANA.tr ? "Ana Sayfa" : yol === ANA.en ? "Home" : sade(coz(metin).title)),
      h("div", { className: "dz-dugmeler" }, boy, geri, h("a", { className: "dz-d", href: "#sayfalar" }, "Bütün sayfalar"))),
      h("div", { className: "dz-duzen" }, kutu, yan));

    function olcekle() {
      if (!cerceve) return;
      const en = kutu.clientWidth;
      oran = Math.min(1, en / genislik);
      // Pencereye sığacak kadar yüksek; sayfanın bir ekranı (masaüstünde 720 px) hep bütün görünür
      const ust = kutu.getBoundingClientRect().top + window.scrollY, bosluk = document.documentElement.clientHeight - ust - 88;
      const y = Math.round(Math.max(genislik > 800 ? 720 * oran : 480, bosluk));
      kutu.style.height = y + "px";
      Object.assign(cerceve.style, { width: genislik + "px", height: y / oran + "px", transform: "scale(" + oran + ")", left: Math.max(0, (en - genislik * oran) / 2) + "px" });
    }
    const gozle = new ResizeObserver(olcekle);
    gozle.observe(kutu);
    window.addEventListener("resize", olcekle);

    function ciz() {
      const kaydir = cerceve && cerceve.contentWindow ? cerceve.contentWindow.scrollY : 0;
      secili = null;
      geri.disabled = !gecmis.length;
      const d = coz(metin);
      $$("script", d).forEach((s) => { s.setAttribute("data-yg-tip", s.getAttribute("type") || ""); s.setAttribute("type", "text/yg-kapali"); });
      $$("img", d).forEach((i) => {
        const y = (i.getAttribute("src") || "").replace(/^\.\.\//, ""), a = D.adres(y);
        if (a.startsWith("blob:")) { i.setAttribute("data-yg-src", i.getAttribute("src")); i.setAttribute("src", a); }
      });
      const taban = d.createElement("base"), bicim = d.createElement("style");
      taban.setAttribute("data-yg", "");
      taban.href = new URL("../sayfalar/", location.href).href;
      bicim.setAttribute("data-yg", "");
      // Çerçevenin sonuna gelince kaydırma panele geçsin
      bicim.textContent = "html,body{overscroll-behavior:auto!important}body *{cursor:pointer!important}[data-yg-ustte]{outline:1px solid #3a4b68!important;outline-offset:3px}[data-yg-secili]{outline:2px solid #1e2b3f!important;outline-offset:4px}[contenteditable]{cursor:text!important}.to-top{display:none!important}";
      d.head.prepend(taban);
      d.head.append(bicim);
      const yeni = h("iframe", { title: "Sayfa önizlemesi", srcdoc: "<!DOCTYPE html>" + d.documentElement.outerHTML });
      yeni.addEventListener("load", () => { baglan(); cerceve.contentWindow.scrollTo(0, kaydir); });
      kutu.replaceChildren(yeni);
      cerceve = yeni;
      olcekle();
      yanCiz();
    }

    // Çerçevedeki sayfayı, eklediklerimizi çıkararak metne çevirir
    function topla() {
      const d = coz("<!DOCTYPE html>" + cerceve.contentDocument.documentElement.outerHTML);
      $$("[data-yg]", d).forEach((e) => e.remove());
      $$("script[data-yg-tip]", d).forEach((s) => {
        const t = s.getAttribute("data-yg-tip");
        if (t) s.setAttribute("type", t); else s.removeAttribute("type");
        s.removeAttribute("data-yg-tip");
      });
      $$("[data-yg-src]", d).forEach((i) => { i.setAttribute("src", i.getAttribute("data-yg-src")); i.removeAttribute("data-yg-src"); });
      ["data-yg-ustte", "data-yg-secili", "contenteditable"].forEach((a) => $$("[" + a + "]", d).forEach((e) => e.removeAttribute(a)));
      [["b", "strong"], ["i", "em"]].forEach(([a, b]) => $$(a, d).forEach((e) => { const y = d.createElement(b); y.append(...e.childNodes); e.replaceWith(y); }));
      return htmlYaz(d);
    }
    function kaydet(birlestir) {
      const yeni = topla();
      if (yeni === metin) return;
      // Yalnızca biçimi değişmişse (tarayıcının yeniden yazması) taslak açma
      if (yeni === htmlYaz(coz(metin))) return;
      if (!birlestir) gecmis.push(metin);
      if (gecmis.length > 60) gecmis.shift();
      metin = yeni;
      D.yaz(yol, metin);
      geri.disabled = !gecmis.length;
    }

    const kilitli = (e) => !!e.closest(".top, .scene, .scribble, [role=status]");
    const silinir = (e) => !kilitli(e) && !e.matches("h1, main, body, footer, .page") && !e.querySelector("h1");
    function hedef(t) {
      if (!t || t.nodeType !== 1) return null;
      if (t.closest(".menu")) return "menu";
      if (t.tagName === "IMG") return t;
      const dg = t.closest(".balloon, .sun");
      if (dg) return $("img:last-of-type", dg);
      while (t && t.tagName !== "BODY" && SATIRICI.has(t.tagName) && t.parentElement && metniVar(t.parentElement)) t = t.parentElement;
      if (t.tagName !== "BODY" && t.tagName !== "HTML" && metniVar(t)) return t;
      const a = t.closest("a");
      if (a && $("img", a)) return $("img", a);
      const b = t.closest("section, figure, .title-block, .ab-duo, .ab-bio");
      return b || null;
    }
    function sec(e) {
      const d = cerceve.contentDocument;
      $$("[data-yg-secili]", d).forEach((x) => x.removeAttribute("data-yg-secili"));
      $$("[contenteditable]", d).forEach((x) => x.removeAttribute("contenteditable"));
      secili = e;
      if (e) {
        e.setAttribute("data-yg-secili", "");
        if (e.tagName !== "IMG" && metniVar(e) && !kilitli(e)) {
          e.setAttribute("contenteditable", "true");
          e.focus({ preventScroll: true });
        }
      }
      yanCiz();
    }

    function baglan() {
      const d = cerceve.contentDocument;
      let ilk = true, yazilan = null;
      d.addEventListener("click", (e) => {
        e.preventDefault();
        const t = hedef(e.target);
        if (t === "menu") { sec(null); bildir('Menüyü "Site menüsü" bölümünden değiştirebilirsiniz.'); return; }
        bildir("");
        if (t !== secili) sec(t);
      }, true);
      d.addEventListener("submit", (e) => e.preventDefault(), true);
      d.addEventListener("pointerover", (e) => {
        $$("[data-yg-ustte]", d).forEach((x) => x.removeAttribute("data-yg-ustte"));
        const t = hedef(e.target);
        if (t && t !== "menu" && t !== secili) t.setAttribute("data-yg-ustte", "");
      });
      d.addEventListener("input", () => {
        ilk = yazilan !== secili;
        yazilan = secili;
        kaydet(!ilk);
      });
      d.addEventListener("keydown", (e) => {
        if (e.key === "Escape") { sec(null); return; }
        if (e.key !== "Enter" || !secili || !secili.isContentEditable || e.isComposing) return;
        e.preventDefault();
        if (!e.shiftKey && (secili.tagName === "P" || secili.tagName === "LI") && !secili.closest("footer, figure")) {
          const y = secili.cloneNode(false);
          y.removeAttribute("id");
          ["data-lead", "data-yg-secili", "data-yg-ustte", "contenteditable"].forEach((a) => y.removeAttribute(a));
          y.textContent = "Yeni metin";
          secili.after(y);
          kaydet();
          sec(y);
          d.getSelection().selectAllChildren(y);
        } else d.execCommand("insertLineBreak");
      });
      d.addEventListener("paste", (e) => {
        e.preventDefault();
        d.execCommand("insertText", false, (e.clipboardData.getData("text/plain") || "").replace(/\s*\n\s*/g, " "));
      });
      d.addEventListener("drop", (e) => e.preventDefault());
    }

    function ekle(tur) {
      const d = cerceve.contentDocument;
      let y;
      if (tur === "baslik") { y = d.createElement("h2"); y.className = "ab-h2"; y.textContent = "Yeni başlık"; }
      if (tur === "metin") { y = d.createElement("p"); y.className = "ab-p"; y.textContent = "Yeni metin"; }
      if (tur === "dugme") { y = d.createElement("a"); y.className = "btn"; y.setAttribute("href", "#"); y.textContent = "Yeni düğme"; }
      const ekleY = () => {
        let yer = secili;
        while (yer.parentElement && yer.parentElement.matches("a, button, p, blockquote, span, li, ul, h1, h2, h3")) yer = yer.parentElement;
        yer.after(y);
        kaydet();
        sec(y);
        y.scrollIntoView({ block: "nearest" });
        if (tur !== "gorsel") d.getSelection().selectAllChildren(y);
      };
      if (tur !== "gorsel") { ekleY(); return; }
      resimPenceresi().then((r) => {
        if (!r) return;
        y = d.createElement("img");
        y.setAttribute("alt", "");
        y.setAttribute("style", "height:auto");
        resimKoy(y, r);
        ekleY();
      });
    }
    function resimKoy(i, r) {
      const a = D.adres(r.yol), asil = "../" + r.yol;
      i.setAttribute("src", a.startsWith("blob:") ? a : asil);
      if (a.startsWith("blob:")) i.setAttribute("data-yg-src", asil); else i.removeAttribute("data-yg-src");
      if (r.w) { i.setAttribute("width", r.w); i.setAttribute("height", r.h); }
    }
    function tasi(yon) {
      const k = yon < 0 ? secili.previousElementSibling : secili.nextElementSibling;
      if (!k) return;
      if (yon < 0) k.before(secili); else k.after(secili);
      kaydet();
      secili.scrollIntoView({ block: "nearest" });
      yanCiz();
    }

    function yanCiz() {
      yan.replaceChildren();
      if (!secili) { sayfaAyarlari(); return; }
      const e = secili, d = cerceve.contentDocument, kilit = kilitli(e), resim = e.tagName === "IMG", yazi = !resim && metniVar(e);
      const blok = resim && e.closest("a") && e.closest("a").children.length === 1 ? e.closest("a") : e;
      yan.append(h("h2", {}, resim ? "Görsel" : yazi ? "Yazı" : "Bölüm"));

      if (resim) {
        yan.append(h("img", { className: "dz-onizleme", src: e.src, alt: "" }),
          dugme("Görseli değiştir", async () => { const r = await resimPenceresi(); if (r) { resimKoy(e, r); kaydet(); yanCiz(); } }),
          alan("Görselin açıklaması", h("input", { type: "text", value: e.getAttribute("alt") || "", onchange: (x) => { e.setAttribute("alt", x.target.value.trim()); kaydet(); } }), "Görme engelli ziyaretçilere okunur. Süsse boş bırakın."));
      }
      if (yazi && !kilit) {
        yan.append(h("p", { className: "pn-not" }, "Yazıyı sayfanın üzerinde değiştirin."),
          h("div", { className: "dz-dugmeler" },
            dugme("Kalın", () => { d.execCommand("bold"); kaydet(); }, { onmousedown: (x) => x.preventDefault() }),
            dugme("Seçili yazıya bağlantı", () => {
              const s = d.getSelection();
              if (!s.rangeCount || s.isCollapsed) { bildir("Önce sayfada bağlantı olacak kelimeleri seçin."); return; }
              const a = prompt("Bağlantının adresi (örneğin https://ornek.com ya da hakkimizda.html):");
              if (!a) return;
              const g = adresDuzelt(a);
              if (!guvenliAdres(g)) { bildir("Bu adres geçerli görünmüyor.", true); return; }
              d.execCommand("createLink", false, g);
              kaydet();
            }, { onmousedown: (x) => x.preventDefault() })));
      }
      const baglar = [...new Set([e.closest("a"), ...(resim ? [] : $$("a", e))].filter(Boolean))];
      if (!kilit) baglar.slice(0, 6).forEach((a) => {
        yan.append(alan(yazi && a !== e ? '"' + a.textContent.trim().slice(0, 30) + '" bağlantısı' : "Bağlantı adresi",
          h("input", { type: "text", inputMode: "url", value: a.getAttribute("href") === "#" ? "" : a.getAttribute("href"), placeholder: "https://", onchange: (x) => {
            const g = adresDuzelt(x.target.value);
            if (g && !guvenliAdres(g)) { bildir("Bu adres geçerli görünmüyor.", true); return; }
            bildir("");
            x.target.value = g;
            a.setAttribute("href", g || "#");
            if (g) ["data-social-soon", "data-soon"].forEach((n) => a.removeAttribute(n));
            if (/^https?:/.test(g)) { a.setAttribute("target", "_blank"); a.setAttribute("rel", "noopener"); }
            else { a.removeAttribute("target"); a.removeAttribute("rel"); }
            kaydet();
          } })));
      });

      if (!kilit && silinir(e)) {
        yan.append(h("div", { className: "dz-dugmeler" },
          dugme("Yukarı", () => tasi(-1), { disabled: !e.previousElementSibling }),
          dugme("Aşağı", () => tasi(1), { disabled: !e.nextElementSibling }),
          dugme("Çoğalt", () => {
            const y = blok.cloneNode(true);
            [y, ...$$("*", y)].forEach((x) => ["id", "data-yg-secili", "data-yg-ustte", "contenteditable"].forEach((a) => x.removeAttribute(a)));
            blok.after(y);
            kaydet();
            sec(resim && y.tagName !== "IMG" ? $("img", y) : y);
          }),
          dugme("Sil", () => { blok.remove(); sec(null); kaydet(); }, { className: "dz-d dz-sil" })));
      }
      if (!kilit && !e.closest("footer")) {
        yan.append(h("h3", {}, "Altına ekle"), h("div", { className: "dz-dugmeler" },
          dugme("Başlık", () => ekle("baslik")), dugme("Metin", () => ekle("metin")), dugme("Görsel", () => ekle("gorsel")), dugme("Düğme", () => ekle("dugme"))));
      }
      if (kilit) yan.append(h("p", { className: "pn-not" }, e.closest(".top") ? "Logo her sayfada ayrı durur. Hepsini birden değiştirmek için Görseller bölümünden logo.png'yi değiştirin." : "Bu çizim hareketli sahnenin parçası. Görseli değiştirilebilir, yeri sabittir."));
      const ust = e.parentElement && e.parentElement.closest("section, figure, .ab-duo, .ab-bio, .title-block");
      yan.append(h("div", { className: "dz-dugmeler" }, ust && !kilit && dugme("Bulunduğu bölümü seç", () => sec(ust)), dugme("Seçimi kaldır", () => sec(null))));
    }

    function sayfaAyarlari() {
      const d = coz(metin), acik = $('meta[name="description"]', d);
      const degis = (f) => { const x = coz(metin); f(x); gecmis.push(metin); metin = htmlYaz(x); D.yaz(yol, metin); ciz(); };
      yan.append(h("h2", {}, "Sayfa ayarları"),
        h("p", { className: "pn-not" }, "Değiştirmek istediğiniz yazıya ya da görsele basın."),
        alan("Tarayıcı sekmesindeki ad", h("input", { type: "text", value: d.title, onchange: (e) => degis((x) => { x.title = e.target.value.trim(); }) })),
        alan("Arama sonuçlarındaki açıklama", h("textarea", { rows: 4, value: acik ? acik.getAttribute("content") : "", onchange: (e) => degis((x) => {
          let m = $('meta[name="description"]', x);
          if (!m) { m = x.createElement("meta"); m.setAttribute("name", "description"); x.head.append(m); }
          m.setAttribute("content", e.target.value.trim());
        }) })));
      if (!Object.values(ANA).includes(yol)) yan.append(dugme("Sayfayı sil", () => sayfaSil(yol).catch(hataYaz), { className: "dz-d dz-sil" }));
    }
    ciz();
    return () => { gozle.disconnect(); window.removeEventListener("resize", olcekle); };
  };

  /* ---------- Site menüsü ---------- */
  EKRAN.menu = async (k) => {
    const l = await sayfalariOku();
    k.append(h("h1", {}, "Site menüsü"), h("p", { className: "pn-not" }, "Buradaki değişiklik o dildeki bütün sayfalara uygulanır."));
    ["tr", "en"].forEach((dil) => {
      const ana = l.find((s) => s.yol === ANA[dil]) || l.find((s) => s.dil === dil);
      if (!ana) return;
      let o = menuOku(ana.d);
      const sayfa = l.filter((s) => s.dil === dil), ul = h("ul", { className: "dz-menu" });
      let sira = Promise.resolve();
      const uygula = () => {
        if (o.some((x) => !x.ad || (x.tur === "adres" && (x.adres === "#" || !guvenliAdres(x.adres))))) { bildir("Eksik alan var. Menü, bütün adlar ve adresler doldurulunca taslağa geçer.", true); return; }
        bildir("");
        const kopya = o.map((x) => Object.assign({}, x, { adres: x.tur === "sayfa" || x.tur === "adres" ? x.adres : "#" }));
        sira = sira.then(() => menuUygula(dil, kopya)).catch(hataYaz);
      };
      const ciz = () => ul.replaceChildren(...o.map((x, i) => {
        const tur = h("select", { onchange: () => {
          const v = tur.value;
          if (v.startsWith("sayfa:")) { x.tur = "sayfa"; x.adres = v.slice(6); } else { x.tur = v; x.adres = "#"; }
          ciz(); uygula();
        } }, sayfa.map((s) => h("option", { value: "sayfa:" + ad(s.yol) }, "Sayfa: " + s.baslik)),
          h("option", { value: "form" }, "İletişim formunu açar"), h("option", { value: "yakinda" }, '"Henüz hazır değil" der'), h("option", { value: "adres" }, "Başka bir adres"));
        tur.value = x.tur === "sayfa" ? "sayfa:" + x.adres : x.tur;
        const tasi = (y) => { [o[i], o[i + y]] = [o[i + y], o[i]]; ciz(); uygula(); };
        return h("li", {}, alan("Menüdeki adı", h("input", { type: "text", value: x.ad, maxLength: 40, onchange: (e) => { x.ad = e.target.value.trim(); uygula(); } })),
          alan("Basınca", tur),
          x.tur === "adres" && alan("Adres", h("input", { type: "text", inputMode: "url", placeholder: "https://", value: x.adres === "#" ? "" : x.adres, onchange: (e) => { x.adres = e.target.value = adresDuzelt(e.target.value); uygula(); } })),
          h("div", { className: "dz-dugmeler" }, dugme("Yukarı", () => tasi(-1), { disabled: !i }), dugme("Aşağı", () => tasi(1), { disabled: i === o.length - 1 }),
            dugme("Kaldır", () => { o.splice(i, 1); ciz(); uygula(); }, { className: "dz-d dz-sil", disabled: o.length === 1 })));
      }));
      ciz();
      k.append(h("section", { className: "pn-k" }, h("h2", {}, DIL[dil]), ul,
        dugme("Menüye ekle", () => { o.push({ ad: dil === "en" ? "New item" : "Yeni", tur: "yakinda", adres: "#" }); ciz(); uygula(); })));
    });
  };

  /* ---------- Görseller ---------- */
  EKRAN.gorseller = async (k) => {
    await D.yukle();
    const kaynak = D.liste().filter((y) => sayfaMi(y) || /^(index\.html|admin\/index\.html|varliklar\/css\/.+\.css|varliklar\/js\/(site|iletisim)\.js)$/.test(y));
    const metinler = await Promise.all(kaynak.map(async (y) => [y, await D.oku(y)]));
    const kullanan = (y) => metinler.filter(([, m]) => m.includes(y.slice("varliklar/".length))).map(([s]) => s);
    const yenile = () => goster(true);
    const kart = (y) => {
      const yer = kullanan(y);
      return h("li", {}, h("img", { src: D.adres(y), alt: "", loading: "lazy" }),
        h("p", { className: "dz-ad" }, y.slice(GORSEL.length)),
        h("p", { className: "pn-not" }, D.degistiMi(y) ? "Yayınlanmadı" : yer.length ? yer.length + " yerde kullanılıyor" : "Kullanılmıyor"),
        h("div", { className: "dz-dugmeler" },
          resimSec(async (f) => {
            const r = await resimHazirla(f, y);
            await D.yazDosya(y, r.blob);
            for (const s of yer.filter(sayfaMi)) {
              const d = coz(await D.oku(s));
              $$('img[src="../' + y + '"][width]', d).forEach((i) => { i.setAttribute("width", r.w); i.setAttribute("height", r.h); });
              D.yaz(s, htmlYaz(d));
            }
            await yenile();
          }, "Değiştir"),
          !yer.length && dugme("Sil", () => { if (confirm(ad(y) + " silinsin mi?")) { D.sil(y); yenile(); } }, { className: "dz-d dz-sil" })));
    };
    const hepsi = D.liste().filter(gorselMi), k1 = hepsi.filter((y) => kullanan(y).length && !y.includes("/menu/")), k2 = hepsi.filter((y) => !kullanan(y).length), k3 = hepsi.filter((y) => kullanan(y).length && y.includes("/menu/"));
    k.append(h("div", { className: "dz-satir" }, h("h1", {}, "Görseller"), resimSec(async (f) => { await resimEkle(f); await yenile(); }, "Görsel yükle")),
      h("p", { className: "pn-not" }, "Değiştirdiğiniz görsel, kullanıldığı her yerde değişir. Büyük fotoğraflar kendiliğinden küçültülür."));
    [["Sitede kullanılanlar", k1], ["Kullanılmayanlar", k2], ["Menü simgesinin parçaları", k3]].forEach(([b, l]) => l.length &&
      k.append(h("section", { className: "pn-k" }, h("h2", {}, b), h("ul", { className: "dz-galeri" }, l.map(kart)))));
  };

  /* ---------- İletişim formu ---------- */
  const ALANLAR = [
    ["Form", { title: "Başlık", name: "Ad alanı", namePh: "Ad alanındaki ipucu", email: "Eposta alanı", phone: "Telefon alanı", subject: "Konu alanı", subjectVal: "Hazır konu", file: "Dosya alanı", pick: "Dosya seçme yazısı", none: "Dosya yokken", msg: "İleti alanı", msgPh: "İleti alanındaki ipucu", kvkkLink: "KVKK bağlantısının yazısı", kvkkRest: "KVKK bağlantısından sonraki yazı", send: "Gönder düğmesi", sending: "Gönderilirken", req: "Zorunlu alan notu", opt: "İsteğe bağlı alan notu", close: "Kapat düğmesi", remove: "Dosyayı kaldır düğmesi" }],
    ["Uyarılar", { eName: "Ad eksikse", eEmail: "Eposta hatalıysa", ePhone: "Telefon hatalıysa", eKvkk: "Onay verilmemişse", eFile: "Dosya uygun değilse ({MB} yerine sınır yazılır)", ok: "Gönderilince", fail: "Gönderilemezse", off: "Gönderim kapalıyken", noKvkk: "KVKK metni yokken" }]
  ];
  EKRAN.form = async (k) => {
    const ham = await D.oku(METIN), m = JSON.parse(ham.slice(ham.indexOf("{"), ham.lastIndexOf("}") + 1));
    k.append(h("h1", {}, "İletişim formu"), h("p", { className: "pn-not" }, "Menüdeki İletişim'e basınca açılan formun yazıları. Form gönderimi şu an kapalı."));
    ["tr", "en"].forEach((dil) => k.append(h("section", { className: "pn-k" }, h("h2", {}, DIL[dil]), ALANLAR.map(([b, a]) => [h("h3", {}, b),
      h("div", { className: "dz-alanlar" }, Object.entries(a).map(([an, etiket]) => alan(etiket, h("input", { type: "text", value: m[dil][an], onchange: (e) => {
        m[dil][an] = e.target.value;
        D.yaz(METIN, "window.ILETISIM_METIN = " + JSON.stringify(m, null, 2) + ";\n");
      } }))))]))));
  };

  /* ---------- Yayınlama izni ---------- */
  EKRAN.izin = async (k) => {
    const yeni = "https://github.com/settings/personal-access-tokens/new?" + new URLSearchParams({ name: "Atesci Hukuk yonetici paneli", description: "Yonetici panelinden site duzenleme", expires_in: "90", contents: "write" });
    k.append(h("h1", {}, "Yayınlama izni"));
    if (D.izin()) {
      k.append(h("section", { className: "pn-k dz-dar" }, h("h2", {}, "İzin verildi"), h("p", {}, "Bu tarayıcıdan değişiklik yayınlayabilirsiniz. Çıkış yapınca izin bu tarayıcıdan silinir."),
        dugme("İzni bu tarayıcıdan sil", () => { D.izinSil(); goster(); })));
      return;
    }
    const a = h("input", { type: "password", autocomplete: "off", spellcheck: false, placeholder: "github_pat_..." }), hat = h("input", { type: "checkbox", id: "dz-hatirla" }), not = h("p", { className: "cf-err", role: "status" });
    const b = h("button", { type: "submit", className: "dz-d dz-ana" }, "İzni kaydet");
    k.append(h("section", { className: "pn-k dz-dar" },
      h("p", {}, "Düzenlemeyi izinsiz deneyebilirsiniz. Siteyi gerçekten değiştirmek için GitHub'dan bir anahtar gerekir."),
      h("ol", { className: "dz-adim" },
        h("li", {}, h("a", { href: yeni, target: "_blank", rel: "noopener" }, "GitHub'da anahtar sayfasını açın"), ". Ad, süre ve yazma izni dolu gelir."),
        h("li", {}, 'Repository access bölümünde "Only select repositories" seçip yalnızca atescihukuk deposunu işaretleyin.'),
        h("li", {}, '"Generate token" düğmesine basın, çıkan anahtarı kopyalayıp buraya yapıştırın.')),
      h("form", { onsubmit: async (e) => {
        e.preventDefault();
        const v = a.value.trim();
        if (!/^(github_pat_|gh[a-z]_)\w+$/.test(v)) { not.textContent = "Bu bir GitHub anahtarına benzemiyor."; return; }
        b.disabled = true;
        not.textContent = "";
        try { await D.izinDene(v); D.izinYaz(v, hat.checked); a.value = ""; await goster(); bildir("İzin kaydedildi."); }
        catch (x) { not.textContent = x.message; }
        b.disabled = false;
      } }, alan("GitHub anahtarı", a), h("div", { className: "cf-check" }, hat, h("label", { htmlFor: "dz-hatirla" }, "Çıkış yapana kadar bu tarayıcıda hatırla")), not, b),
      h("p", { className: "pn-not" }, "Anahtar siteyi değiştirme yetkisi verir. Kimseyle paylaşmayın, ortak bilgisayarda hatırlatmayın. Kaybolursa GitHub'dan silebilirsiniz.")));
  };

  /* ================= Geçişler ve yayın çubuğu ================= */
  const ozet = $("[data-ozet]"), ekran = $("[data-ekran]"), cubuk = $("[data-cubuk]");
  let temizle = null, sonIs = 0;

  async function goster(yerinde) {
    if ($(".pn").hidden) return;
    const [bolum, dosya] = decodeURIComponent(location.hash.slice(1)).split("/");
    const f = EKRAN[bolum], is = ++sonIs, y = window.scrollY;
    if (temizle) { temizle(); temizle = null; }
    $$(".pn-menu a").forEach((a) => {
      const e = a.hash.slice(1);
      if (e === (f ? (bolum === "sayfa" ? "sayfalar" : bolum) : "")) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
    });
    bildir("");
    ozet.hidden = !!f;
    ekran.hidden = !f;
    if (!f) { ekran.replaceChildren(); return; }
    if (!yerinde) ekran.replaceChildren(h("p", { className: "pn-not" }, "Yükleniyor..."));
    const k = h("div", { className: "dz-ekran" });
    try {
      if (bolum === "sayfa") { ekran.replaceChildren(k); }
      const t = await f(k, dosya);
      if (is !== sonIs) { if (t) t(); return; }
      temizle = t || null;
      if (bolum !== "sayfa") ekran.replaceChildren(k);
      window.scrollTo(0, yerinde ? y : 0);
    } catch (e) {
      if (is !== sonIs) return;
      ekran.replaceChildren(h("p", {}, "Bu bölüm açılamadı."), dugme("Yeniden dene", () => goster()));
      hataYaz(e);
    }
  }

  function cubukCiz() {
    const n = D.degisen().length;
    cubuk.hidden = !n;
    $("[data-cubuk-yazi]").textContent = n + " dosyada yayınlanmamış değişiklik var.";
  }
  D.dinle(cubukCiz);
  $("[data-vazgec]").addEventListener("click", () => {
    if (!confirm("Yayınlanmamış bütün değişiklikler silinsin mi? Bu geri alınamaz.")) return;
    D.vazgec();
    if (location.hash.startsWith("#sayfa/") && !D.liste().includes("sayfalar/" + location.hash.slice(7))) location.hash = "#sayfalar";
    else goster();
  });
  $("[data-yayinla]").addEventListener("click", async (e) => {
    if (!D.izin()) { location.hash = "#izin"; setTimeout(() => bildir("Yayınlamak için önce izin verin. Değişiklikleriniz duruyor."), 0); return; }
    const l = D.degisen(), b = e.currentTarget;
    if (!confirm(l.length + " dosyadaki değişiklik siteye yayınlansın mı?\n\n" + l.map(ad).join("\n"))) return;
    b.disabled = true;
    b.textContent = "Yayınlanıyor...";
    cubuk.inert = true;
    try {
      await D.yayinla("Panelden düzenleme: " + l.map(ad).slice(0, 5).join(", ") + (l.length > 5 ? " ve " + (l.length - 5) + " dosya daha" : ""));
      await goster(true);
      bildir("Yayınlandı. Sitede görünmesi birkaç dakika sürebilir.");
    } catch (x) { hataYaz(x); }
    b.disabled = false;
    b.textContent = "Yayınla";
    cubuk.inert = false;
  });
  window.addEventListener("beforeunload", (e) => { if (D.degisen().length) e.preventDefault(); });
  window.addEventListener("hashchange", () => goster());
  window.duzenleyiciAc = () => { cubukCiz(); goster(); };
  window.duzenleyiciKapat = () => { D.izinSil(); D.vazgec(); if (temizle) { temizle(); temizle = null; } ekran.replaceChildren(); history.replaceState(null, "", location.pathname); };
})();
