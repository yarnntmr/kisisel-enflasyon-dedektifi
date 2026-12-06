import { useState } from "react";
import { UserRound, KeyRound, Trash2 } from "lucide-react";
import { ILLER } from "../iller";

function tarihYaz(tarih) {
  if (!tarih) return "—";
  return new Date(tarih).toLocaleDateString("tr-TR", { day: "numeric", month: "long", year: "numeric" });
}

const BOS_SIFRE = { mevcutSifre: "", yeniSifre: "", yeniSifreTekrar: "" };

function ProfilSayfasi({ apiAdresi, token, kullanici, onGuncelle, onHesapSilindi }) {
  const [bilgi, setBilgi] = useState({ ad: kullanici.ad || "", sehir: kullanici.sehir || "" });
  const [bilgiMesaj, setBilgiMesaj] = useState(null);

  const [sifre, setSifre] = useState(BOS_SIFRE);
  const [sifreMesaj, setSifreMesaj] = useState(null);

  const [silmeAcik, setSilmeAcik] = useState(false);
  const [silmeSifre, setSilmeSifre] = useState("");
  const [silmeMesaj, setSilmeMesaj] = useState(null);

  // Üç form da aynı şekilde istek attığı için ortak bir yardımcı fonksiyon
  async function istek(yol, method, govde) {
    let cevap;
    try {
      cevap = await fetch(`${apiAdresi}${yol}`, {
        method,
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify(govde),
      });
    } catch {
      throw new Error("Sunucuya ulaşılamadı.");
    }
    const veri = cevap.status === 204 ? {} : await cevap.json();
    if (!cevap.ok) throw new Error(veri.hata || "Bir şeyler ters gitti.");
    return veri;
  }

  async function bilgiKaydet(e) {
    e.preventDefault();
    try {
      const guncel = await istek("/me", "PUT", bilgi);
      onGuncelle(guncel);
      setBilgiMesaj({ tur: "tamam", metin: "Bilgilerin kaydedildi." });
    } catch (hata) {
      setBilgiMesaj({ tur: "hata", metin: hata.message });
    }
  }

  async function sifreDegistir(e) {
    e.preventDefault();
    if (sifre.yeniSifre !== sifre.yeniSifreTekrar) {
      setSifreMesaj({ tur: "hata", metin: "Yeni şifreler aynı değil." });
      return;
    }
    try {
      await istek("/me/password", "PUT", sifre);
      setSifre(BOS_SIFRE);
      setSifreMesaj({ tur: "tamam", metin: "Şifren güncellendi." });
    } catch (hata) {
      setSifreMesaj({ tur: "hata", metin: hata.message });
    }
  }

  async function hesabiSil() {
    try {
      await istek("/me", "DELETE", { sifre: silmeSifre });
      onHesapSilindi();
    } catch (hata) {
      setSilmeMesaj({ tur: "hata", metin: hata.message });
    }
  }

  function sifreAlani(e) {
    setSifre({ ...sifre, [e.target.name]: e.target.value });
  }

  return (
    <>
      <div className="iki-sutun">
        {/* Bilgilerim */}
        <section className="kart">
          <h2 className="kart-baslik">
            <span className="ikon-daire ana"><UserRound size={18} /></span>
            Bilgilerim
          </h2>
          <form className="profil-form" onSubmit={bilgiKaydet}>
            <label>
              Adın
              <input value={bilgi.ad} onChange={(e) => setBilgi({ ...bilgi, ad: e.target.value })} />
            </label>
            <label>
              E-posta
              <input value={kullanici.email} disabled />
            </label>
            <label>
              <span>Şehir <span className="istege-bagli">(isteğe bağlı)</span></span>
              <select value={bilgi.sehir} onChange={(e) => setBilgi({ ...bilgi, sehir: e.target.value })}>
                <option value="">Belirtmek istemiyorum</option>
                {ILLER.map((il) => <option key={il} value={il}>{il}</option>)}
              </select>
            </label>
            {bilgiMesaj && <p className={`mesaj mesaj-${bilgiMesaj.tur}`}>{bilgiMesaj.metin}</p>}
            <button type="submit">Kaydet</button>
          </form>
          <p className="bilgi-satiri">
            Üyelik: {tarihYaz(kullanici.kayitTarihi)} · KVKK onayı: {tarihYaz(kullanici.kvkkTarihi)}
          </p>
        </section>

        {/* Şifre */}
        <section className="kart">
          <h2 className="kart-baslik">
            <span className="ikon-daire ana"><KeyRound size={18} /></span>
            Şifre değiştir
          </h2>
          <form className="profil-form" onSubmit={sifreDegistir}>
            <label>
              Mevcut şifre
              <input type="password" name="mevcutSifre" value={sifre.mevcutSifre}
                onChange={sifreAlani} autoComplete="current-password" />
            </label>
            <label>
              Yeni şifre
              <input type="password" name="yeniSifre" value={sifre.yeniSifre}
                onChange={sifreAlani} autoComplete="new-password" placeholder="En az 8 karakter" />
            </label>
            <label>
              Yeni şifre tekrar
              <input type="password" name="yeniSifreTekrar" value={sifre.yeniSifreTekrar}
                onChange={sifreAlani} autoComplete="new-password" />
            </label>
            {sifreMesaj && <p className={`mesaj mesaj-${sifreMesaj.tur}`}>{sifreMesaj.metin}</p>}
            <button type="submit">Şifreyi güncelle</button>
          </form>
        </section>
      </div>

      {/* Hesabı sil */}
      <section className="kart tehlike-kart">
        <h2 className="kart-baslik">
          <span className="ikon-daire tehlike"><Trash2 size={18} /></span>
          Hesabı sil
        </h2>
        <p className="tarih">
          Hesabın, bütün harcamaların, ürünlerin ve fiyat kayıtların <strong>kalıcı olarak</strong> silinir.
          Bu işlem geri alınamaz.
        </p>

        {!silmeAcik ? (
          <button className="ikincil-buton tehlike-cerceve" onClick={() => setSilmeAcik(true)}>
            Hesabımı silmek istiyorum
          </button>
        ) : (
          <div className="silme-onay">
            <label>
              Onaylamak için şifreni yaz
              <input type="password" value={silmeSifre} onChange={(e) => setSilmeSifre(e.target.value)}
                autoComplete="current-password" />
            </label>
            {silmeMesaj && <p className={`mesaj mesaj-${silmeMesaj.tur}`}>{silmeMesaj.metin}</p>}
            <div className="buton-satiri">
              <button className="tehlike-buton" onClick={hesabiSil} disabled={!silmeSifre}>
                Evet, kalıcı olarak sil
              </button>
              <button className="ikincil-buton" onClick={() => { setSilmeAcik(false); setSilmeSifre(""); setSilmeMesaj(null); }}>
                Vazgeç
              </button>
            </div>
          </div>
        )}
      </section>
    </>
  );
}

export default ProfilSayfasi;