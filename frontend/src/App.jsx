import { useState, useEffect } from "react";
import GirisEkrani from "./components/GirisEkrani";
import Yerlesim from "./components/Yerlesim";
import HarcamaFormu from "./components/HarcamaFormu";
import OzetKartlari from "./components/OzetKartlari";
import HarcamaListesi from "./components/HarcamaListesi";
import UrunlerSayfasi from "./components/UrunlerSayfasi";
import EnflasyonSayfasi from "./components/EnflasyonSayfasi";
import Panel from "./components/Panel";

const API_ADRESI = "http://localhost:3001/api";

const BASLIKLAR = {
  panel: ["Panel", "Harcamalarına göre senin gerçek enflasyonun."],
  harcamalar: ["Harcamalar", "Harcamalarını kaydet, kategorilere göre gör."],
  urunler: ["Ürünler", "Sık aldığın ürünleri takip et, gizli küçülmeleri yakala."],
  enflasyon: ["Enflasyon", "Kişisel enflasyonun ve resmi oranla karşılaştırması."],
};

function App() {
  const [token, setToken] = useState(() => localStorage.getItem("token"));
  const [harcamalar, setHarcamalar] = useState([]);
  const [hata, setHata] = useState("");
  const [sayfa, setSayfa] = useState("panel");

  function girisYap(yeniToken) {
    localStorage.setItem("token", yeniToken);
    setToken(yeniToken);
  }

  function cikisYap() {
    localStorage.removeItem("token");
    setToken(null);
    setHarcamalar([]);
    setSayfa("panel");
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

  const [baslik, altBaslik] = BASLIKLAR[sayfa];

  return (
    <Yerlesim aktifSayfa={sayfa} onSayfaDegistir={setSayfa} onCikis={cikisYap}>
      <header className="sayfa-baslik">
        <h1>{baslik}</h1>
        <p>{altBaslik}</p>
      </header>

        {sayfa === "panel" && (
        <Panel
          apiAdresi={API_ADRESI}
          token={token}
          onCikis={cikisYap}
          harcamalar={harcamalar}
          onSayfaDegistir={setSayfa}
        />
      )}

      {sayfa === "harcamalar" && (
        <>
          <HarcamaFormu onEkle={harcamaEkle} />
          {hata && <p className="mesaj mesaj-hata">{hata}</p>}
          <h2>Harcamalarım</h2>
          <OzetKartlari harcamalar={harcamalar} />
          <HarcamaListesi harcamalar={harcamalar} />
        </>
      )}

      {sayfa === "urunler" && (
        <UrunlerSayfasi apiAdresi={API_ADRESI} token={token} onCikis={cikisYap} />
      )}

      {sayfa === "enflasyon" && (
        <EnflasyonSayfasi apiAdresi={API_ADRESI} token={token} onCikis={cikisYap} />
      )}
    </Yerlesim>
  );
}

export default App;