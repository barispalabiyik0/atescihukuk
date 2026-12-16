/*
 * Ateşci Hukuk – yönetici paneli: dosyalar, taslaklar ve yayınlama
 * Dosyalar GitHub deposundan okunur. Değişiklikler "Yayınla"ya kadar yalnızca bu sekmede durur,
 * sonra tek bir kayıt olarak depoya yazılır. Yazma izni (GitHub anahtarı) koda girmez;
 * kullanıcı panelde verir, yalnızca kendi tarayıcısında durur ve yalnızca api.github.com'a gönderilir.
 */
(function () {
  "use strict";
  const DEPO = "barispalabiyik0/atescihukuk";
  const DAL = "main";
  const API = "https://api.github.com/repos/" + DEPO;
  const ANAHTAR = "yg-izin";

  let kok = null;              // { commit, tree }
  let dosyalar = new Map();    // yol -> sha
  const metinler = new Map();  // yol -> yayındaki metin
  const taslak = new Map();    // yol -> { metin } | { base64, url } | { sil: true }
  const taze = new Map();      // yol -> az önce yayınlanan görselin adresi
  let yukleme = null;
  const dinleyen = [];
  const haber = () => dinleyen.forEach((f) => f());

  function izin() {
    try { return sessionStorage.getItem(ANAHTAR) || localStorage.getItem(ANAHTAR) || ""; } catch (e) { return ""; }
  }
  function izinYaz(a, hatirla) {
    izinSil();
    try { (hatirla ? localStorage : sessionStorage).setItem(ANAHTAR, a); } catch (e) {}
  }
  function izinSil() {
    try { sessionStorage.removeItem(ANAHTAR); localStorage.removeItem(ANAHTAR); } catch (e) {}
  }

  class DepoHatasi extends Error {
    constructor(kod, metin) { super(metin); this.kod = kod; }
  }
  async function api(yol, yontem, govde, anahtar) {
    const a = anahtar || izin();
    const bas = { Accept: "application/vnd.github+json" };
    if (a) bas.Authorization = "Bearer " + a;
    let r;
    try {
      r = await fetch(API + yol, { method: yontem || "GET", headers: bas, body: govde ? JSON.stringify(govde) : undefined, cache: "no-store", referrerPolicy: "no-referrer" });
    } catch (e) { throw new DepoHatasi(0, "GitHub'a ulaşılamadı. İnternet bağlantınızı denetleyin."); }
    if (r.ok) return r.json();
    if (r.status === 401) throw new DepoHatasi(401, "GitHub anahtarı geçersiz ya da süresi dolmuş.");
    if (r.status === 429 || r.headers.get("X-RateLimit-Remaining") === "0") throw new DepoHatasi(429, "GitHub'a çok sık istek gitti. Bir süre sonra yeniden deneyin.");
    if (r.status === 403 || r.status === 404) throw new DepoHatasi(r.status, "Bu anahtarın site dosyalarına yazma izni yok.");
    throw new DepoHatasi(r.status, "GitHub işlemi kabul etmedi (" + r.status + ").");
  }

  async function agac(commit) {
    const c = await api("/git/commits/" + commit);
    const t = await api("/git/trees/" + c.tree.sha + "?recursive=1");
    return { tree: c.tree.sha, dosyalar: new Map(t.tree.filter((x) => x.type === "blob").map((x) => [x.path, x.sha])) };
  }
  async function basiOku() { return (await api("/git/ref/heads/" + DAL)).object.sha; }

  function yukle() {
    if (!yukleme) {
      yukleme = (async () => {
        const commit = await basiOku();
        const a = await agac(commit);
        kok = { commit: commit, tree: a.tree };
        dosyalar = a.dosyalar;
      })();
      yukleme.catch(() => { yukleme = null; });
    }
    return yukleme;
  }

  async function oku(yol) {
    await yukle();
    const t = taslak.get(yol);
    if (t) {
      if (t.sil) throw new DepoHatasi(404, "Dosya silinmiş: " + yol);
      return t.metin;
    }
    if (!metinler.has(yol)) {
      const r = await fetch("https://raw.githubusercontent.com/" + DEPO + "/" + kok.commit + "/" + yol, { referrerPolicy: "no-referrer" });
      if (!r.ok) throw new DepoHatasi(r.status, "Dosya okunamadı: " + yol);
      metinler.set(yol, await r.text());
    }
    return metinler.get(yol);
  }

  function birak(yol) {
    const t = taslak.get(yol);
    if (t && t.url) URL.revokeObjectURL(t.url);
    taslak.delete(yol);
  }
  function yaz(yol, metin) {
    if (metinler.get(yol) === metin) birak(yol);
    else taslak.set(yol, { metin: metin });
    haber();
  }
  async function yazDosya(yol, blob) {
    const base64 = await new Promise((tamam, hata) => {
      const o = new FileReader();
      o.onload = () => tamam(String(o.result).split(",")[1]);
      o.onerror = () => hata(o.error);
      o.readAsDataURL(blob);
    });
    birak(yol);
    taslak.set(yol, { base64: base64, url: URL.createObjectURL(blob) });
    haber();
  }
  function sil(yol) {
    birak(yol);
    if (dosyalar.has(yol)) taslak.set(yol, { sil: true });
    haber();
  }
  function vazgec() {
    [...taslak.keys()].forEach(birak);
    haber();
  }
  function liste() {
    const s = new Set(dosyalar.keys());
    taslak.forEach((t, y) => { if (t.sil) s.delete(y); else s.add(y); });
    return [...s].sort();
  }
  function adres(yol) {
    const t = taslak.get(yol);
    return t && t.url ? t.url : "../" + yol.split("/").map(encodeURIComponent).join("/");
  }

  /* Anahtar yazabiliyor mu? Hiçbir yere bağlanmayan boş bir parça oluşturarak denenir; site değişmez. */
  async function izinDene(anahtar) {
    await api("/git/blobs", "POST", { content: "", encoding: "utf-8" }, anahtar);
  }

  async function yayinla(aciklama) {
    if (!taslak.size) return;
    if (!izin()) throw new DepoHatasi("izin", "Yayınlamak için önce yayınlama izni verin.");
    await yukle();
    const bas = await basiOku();
    let temel = kok.tree, uzak = dosyalar;
    if (bas !== kok.commit) {
      const a = await agac(bas);
      const catisan = [...taslak.keys()].filter((y) => a.dosyalar.get(y) !== dosyalar.get(y));
      if (catisan.length) {
        throw new DepoHatasi("catisma", "Siz düzenlerken şu dosyalar başka bir yerden değişti: " + catisan.join(", ") + ". Onları ezmemek için yayınlanmadı. Sayfayı yenileyip değişikliği yeniden yapın.");
      }
      temel = a.tree;
      uzak = a.dosyalar;
    }
    const girdi = [];
    for (const [yol, t] of taslak) {
      const g = { path: yol, mode: "100644", type: "blob" };
      if (t.sil) { if (!uzak.has(yol)) continue; g.sha = null; }
      else if (t.base64) g.sha = (await api("/git/blobs", "POST", { content: t.base64, encoding: "base64" })).sha;
      else g.content = t.metin;
      girdi.push(g);
    }
    const tree = await api("/git/trees", "POST", { base_tree: temel, tree: girdi });
    const commit = await api("/git/commits", "POST", { message: aciklama, tree: tree.sha, parents: [bas] });
    await api("/git/refs/heads/" + DAL, "PATCH", { sha: commit.sha, force: false });

    // Yeni hâl artık yayındaki hâl sayılır
    taslak.forEach((t, y) => { if (t.metin !== undefined) metinler.set(y, t.metin); else metinler.delete(y); });
    if (bas !== kok.commit) [...metinler.keys()].forEach((y) => { if (!taslak.has(y)) metinler.delete(y); });
    // Yeni görseller siteye ulaşana kadar bu sekmedeki kopyaları gösterilsin
    taslak.forEach((t, y) => { if (t.url) taze.set(y, t.url); else taze.delete(y); });
    taslak.clear();
    const son = await agac(commit.sha);
    kok = { commit: commit.sha, tree: son.tree };
    dosyalar = son.dosyalar;
    haber();
  }

  window.Depo = {
    yukle, oku, yaz, yazDosya, sil, vazgec, liste, yayinla, izin, izinYaz, izinSil, izinDene,
    adres: (y) => (taslak.has(y) ? adres(y) : taze.get(y) || adres(y)),
    degisen: () => [...taslak.keys()],
    degistiMi: (y) => taslak.has(y),
    yeniMi: (y) => taslak.has(y) && !dosyalar.has(y),
    dinle: (f) => dinleyen.push(f)
  };
})();
