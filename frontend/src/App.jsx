import { useState, useEffect } from "react";
import GirisEkrani from "./components/GirisEkrani";
import HarcamaFormu from "./components/HarcamaFormu";
import OzetKartlari from "./components/OzetKartlari";
import HarcamaListesi from "./components/HarcamaListesi";
import UrunlerSayfasi from "./components/UrunlerSayfasi";
import EnflasyonSayfasi from "./components/EnflasyonSayfasi";

const API_ADRESI = "http://localhost:3001/api";

function App() {
  const [token, setToken] = useState(() => localStorage.getItem("token"));
  const [harcamalar, setHarcamalar] = useState([]);
  const [hata, setHata] = useState("");
  const [sekme, setSekme] = useState("harcamalar");

  function girisYap(yeniToken) {
    localStorage.setItem("token", yeniToken);
    setToken(yeniToken);
  }

  function cikisYap() {
    localStorage.removeItem("token");
    setToken(null);
    setHarcamalar([]);
  }

  useEffect(() => {
    if (!token) return;

    async function yukle() {
      try {
        const cevap = await fetch(`${API_ADRESI}/expenses`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (cevap.status === 401) {
          localStorage.removeItem("token");
          setToken(null);
          return;
        }
        setHarcamalar(await cevap.json());
      } catch {
        setHata("Sunucuya ulaşılamadı. Backend çalışıyor mu?");
      }
    }
    yukle();
  }, [token]);

  async function harcamaEkle(yeni) {
    setHata("");
    try {
      const cevap = await fetch(`${API_ADRESI}/expenses`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(yeni),
      });
      if (cevap.status === 401) {
        cikisYap();
        return;
      }
      if (!cevap.ok) {
        setHata("Harcama kaydedilemedi.");
        return;
      }
      const kayit = await cevap.json();
      setHarcamalar([kayit, ...harcamalar]);
    } catch {
      setHata("Sunucuya ulaşılamadı. Backend çalışıyor mu?");
    }
  }

  if (!token) {
    return <GirisEkrani apiAdresi={API_ADRESI} onGiris={girisYap} />;
  }

  function sekmeSinifi(ad) {
    return sekme === ad ? "sekme aktif" : "sekme";
  }

  return (
    <main className="kapsayici">
      <div className="ust-bar">
        <h1>Kişisel Enflasyon Dedektifi</h1>
        <button className="cikis" onClick={cikisYap}>Çıkış yap</button>
      </div>
      <p className="alt-baslik">Harcamalarına göre senin gerçek enflasyonun.</p>

      <div className="sekmeler">
        <button className={sekmeSinifi("harcamalar")} onClick={() => setSekme("harcamalar")}>
          Harcamalarım
        </button>
        <button className={sekmeSinifi("urunler")} onClick={() => setSekme("urunler")}>
          Ürünlerim
        </button>
        <button className={sekmeSinifi("enflasyon")} onClick={() => setSekme("enflasyon")}>
          Enflasyonum
        </button>
      </div>

      {sekme === "harcamalar" && (
        <>
          <HarcamaFormu onEkle={harcamaEkle} />
          {hata && <p className="bos">{hata}</p>}
          <h2>Harcamalarım</h2>
          <OzetKartlari harcamalar={harcamalar} />
          <HarcamaListesi harcamalar={harcamalar} />
        </>
      )}

      {sekme === "urunler" && (
        <UrunlerSayfasi apiAdresi={API_ADRESI} token={token} onCikis={cikisYap} />
      )}

      {sekme === "enflasyon" && (
        <EnflasyonSayfasi apiAdresi={API_ADRESI} token={token} onCikis={cikisYap} />
      )}
    </main>
  );
}

export default App;