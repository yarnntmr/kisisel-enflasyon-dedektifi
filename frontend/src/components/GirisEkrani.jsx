import { useState } from "react";

function GirisEkrani({ apiAdresi, onGiris }) {
  const [mod, setMod] = useState("giris");
  const [email, setEmail] = useState("");
  const [sifre, setSifre] = useState("");
  const [hata, setHata] = useState("");

  async function gonder(olay) {
    olay.preventDefault();
    setHata("");
    const adres = mod === "giris" ? "login" : "register";

    try {
      const cevap = await fetch(`${apiAdresi}/auth/${adres}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email, password: sifre }),
      });
      const veri = await cevap.json();

      if (!cevap.ok) {
        setHata(veri.hata);
        return;
      }

      onGiris(veri.token);
    } catch {
      setHata("Sunucuya ulaşılamadı.");
    }
  }

  function modDegistir() {
    setMod(mod === "giris" ? "kayit" : "giris");
    setHata("");
  }

  return (
    <main className="kapsayici">
      <h1>Kişisel Enflasyon Dedektifi</h1>
      <p className="alt-baslik">
        {mod === "giris" ? "Hesabına giriş yap." : "Yeni bir hesap oluştur."}
      </p>

      <form onSubmit={gonder}>
        <div>
          <label htmlFor="email">E-posta</label>
          <input
            type="email" id="email" required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>

        <div>
          <label htmlFor="sifre">Şifre</label>
          <input
            type="password" id="sifre" required minLength={8}
            value={sifre}
            onChange={(e) => setSifre(e.target.value)}
          />
        </div>

        {hata && <p className="hata">{hata}</p>}

        <button type="submit">{mod === "giris" ? "Giriş yap" : "Kayıt ol"}</button>
      </form>

      <p className="gecis">
        {mod === "giris" ? "Hesabın yok mu? " : "Zaten hesabın var mı? "}
        <button type="button" className="link-buton" onClick={modDegistir}>
          {mod === "giris" ? "Kayıt ol" : "Giriş yap"}
        </button>
      </p>
    </main>
  );
}

export default GirisEkrani;