import { useState } from "react";
import { TrendingUp, PackageSearch, BarChart3 } from "lucide-react";
import Logo from "./Logo";
import { ILLER } from "../iller";

const API_ADRESI = "http://localhost:3001/api";

const BOS_FORM = {
  ad: "",
  email: "",
  password: "",
  sifreTekrar: "",
  city: "",
  kvkkOnay: false,
};

function GirisEkrani({ onGiris }) {
  const [mod, setMod] = useState("giris"); // "giris" ya da "kayit"
  const [form, setForm] = useState(BOS_FORM);
  const [hata, setHata] = useState("");
  const [yukleniyor, setYukleniyor] = useState(false);

  function alanDegistir(e) {
    const { name, type, value, checked } = e.target;
    setForm({ ...form, [name]: type === "checkbox" ? checked : value });
  }

  function modDegistir() {
    setMod(mod === "giris" ? "kayit" : "giris");
    setForm(BOS_FORM);
    setHata("");
  }

  async function gonder(e) {
    e.preventDefault();
    setHata("");

    // Hızlı kontroller (sunucu da ayrıca kontrol ediyor)
    if (mod === "kayit") {
      if (form.ad.trim().length < 2) return setHata("Lütfen adını yaz.");
      if (form.password.length < 8) return setHata("Şifre en az 8 karakter olmalı.");
      if (form.password !== form.sifreTekrar) return setHata("Şifreler aynı değil.");
      if (!form.kvkkOnay) return setHata("Devam etmek için aydınlatma metnini onaylaman gerekiyor.");
    }

    setYukleniyor(true);
    try {
      const adres = mod === "giris" ? "login" : "register";
      const govde = mod === "giris" ? { email: form.email, password: form.password } : form;

      const cevap = await fetch(`${API_ADRESI}/auth/${adres}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(govde),
      });
      const veri = await cevap.json();

      if (!cevap.ok) {
        setHata(veri.hata || "Bir şeyler ters gitti.");
        return;
      }
      onGiris(veri.token);
    } catch {
      setHata("Sunucuya ulaşılamadı.");
    } finally {
      setYukleniyor(false);
    }
  }

  const kayit = mod === "kayit";

  return (
    <div className="giris-sayfa">
      {/* Sol: Tanıtım */}
      <aside className="giris-tanitim">
        <Logo sahne />
        <h1>Enflasyon herkes için aynı değil.</h1>
        <p>Kendi harcamalarına göre hesaplanan enflasyonunu öğren, resmi rakamla karşılaştır.</p>
        <ul className="tanitim-listesi">
          <li>
            <span className="ikon-daire ana"><BarChart3 size={18} /></span>
            Kişisel enflasyonunu hesapla
          </li>
          <li>
            <span className="ikon-daire ana"><TrendingUp size={18} /></span>
            TÜİK'in resmi oranıyla karşılaştır
          </li>
          <li>
            <span className="ikon-daire uyari"><PackageSearch size={18} /></span>
            Gizli küçülmeyi yakala
          </li>
        </ul>
      </aside>

      {/* Sağ: Form */}
      <main className="giris-form-alan">
        <form className="giris-form" onSubmit={gonder} noValidate>
          <h2>{kayit ? "Hesap oluştur" : "Tekrar hoş geldin"}</h2>
          <p className="tarih">
            {kayit ? "Birkaç bilgiyle hemen başla." : "Devam etmek için giriş yap."}
          </p>

          {kayit && (
            <label>
              Adın
              <input name="ad" value={form.ad} onChange={alanDegistir} autoComplete="given-name" />
            </label>
          )}

          <label>
            E-posta
            <input type="email" name="email" value={form.email} onChange={alanDegistir} autoComplete="email" />
          </label>

          {kayit ? (
            <div className="alan-cifti">
              <label>
                Şifre
                <input type="password" name="password" value={form.password} onChange={alanDegistir}
                  autoComplete="new-password" placeholder="En az 8 karakter" />
              </label>
              <label>
                Şifre tekrar
                <input type="password" name="sifreTekrar" value={form.sifreTekrar} onChange={alanDegistir}
                  autoComplete="new-password" />
              </label>
            </div>
          ) : (
            <label>
              Şifre
              <input type="password" name="password" value={form.password} onChange={alanDegistir}
                autoComplete="current-password" />
            </label>
          )}

          {kayit && (
            <>
              <label>
                <span>Şehir <span className="istege-bagli">(isteğe bağlı)</span></span>
                <select name="city" value={form.city} onChange={alanDegistir}>
                  <option value="">Belirtmek istemiyorum</option>
                  {ILLER.map((il) => (
                    <option key={il} value={il}>{il}</option>
                  ))}
                </select>
              </label>

              <div className="kvkk">
                <label className="onay-kutusu">
                  <input type="checkbox" name="kvkkOnay" checked={form.kvkkOnay} onChange={alanDegistir} />
                  <span>Aydınlatma metnini okudum; kişisel verilerimin aşağıdaki amaçlarla işlenmesini kabul ediyorum.</span>
                </label>

                <details>
                  <summary>Aydınlatma metnini oku</summary>
                  <div className="kvkk-metin">
                    <p><strong>Hangi verileri topluyoruz?</strong> Adın, e-posta adresin, isteğe bağlı olarak şehrin; girdiğin harcama ve ürün fiyatı kayıtların.</p>
                    <p><strong>Neden?</strong> Sana özel enflasyon oranını hesaplamak ve gizli küçülmeyi tespit etmek için. Şehir bilgisi (isteğe bağlı), sonuçlarını ileride bölgesel enflasyonla karşılaştırmak ve tezde katılımcıları toplu olarak tanımlamak için kullanılır. Bu proje bir lisans bitirme tezidir; veriler tezde yalnızca <strong>toplu ve anonim</strong> olarak kullanılır, kimliğin hiçbir yerde paylaşılmaz.</p>
                    <p><strong>Nasıl koruyoruz?</strong> Şifren okunamaz biçimde (hash) saklanır. Verilerin üçüncü kişilerle paylaşılmaz ve satılmaz.</p>
                    <p><strong>Hakların:</strong> Verilerini görebilir, düzeltebilir ve hesabını silerek tamamen kaldırabilirsin.</p>
                  </div>
                </details>
              </div>
            </>
          )}

          {hata && <p className="mesaj mesaj-hata">{hata}</p>}

          <button type="submit" className="ana-buton" disabled={yukleniyor}>
            {yukleniyor ? "Bekle…" : kayit ? "Hesap oluştur" : "Giriş yap"}
          </button>

          <p className="mod-degistir">
            {kayit ? "Zaten hesabın var mı?" : "Hesabın yok mu?"}{" "}
            <button type="button" className="link-buton" onClick={modDegistir}>
              {kayit ? "Giriş yap" : "Kayıt ol"}
            </button>
          </p>
        </form>
      </main>
    </div>
  );
}

export default GirisEkrani;