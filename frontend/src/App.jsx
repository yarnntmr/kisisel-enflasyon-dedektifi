import { useState, useEffect } from "react";
import HarcamaFormu from "./components/HarcamaFormu";
import OzetKartlari from "./components/OzetKartlari";
import HarcamaListesi from "./components/HarcamaListesi";

const API_ADRESI = "http://localhost:3001/api";

function App() {
  const [harcamalar, setHarcamalar] = useState([]);
  const [hata, setHata] = useState("");

  useEffect(() => {
    async function yukle() {
      try {
        const cevap = await fetch(`${API_ADRESI}/expenses`);
        const veri = await cevap.json();
        setHarcamalar(veri);
      } catch {
        setHata("Sunucuya ulaşılamadı. Backend çalışıyor mu?");
      }
    }
    yukle();
  }, []);

  async function harcamaEkle(yeni) {
    setHata("");
    try {
      const cevap = await fetch(`${API_ADRESI}/expenses`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(yeni),
      });
          if (!cevap.ok) {
          setHata("Harcamaları görmek için giriş yapmalısın.");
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

  return (
    <main className="kapsayici">
      <h1>Kişisel Enflasyon Dedektifi</h1>
      <p className="alt-baslik">Harcamalarına göre senin gerçek enflasyonun.</p>

      <HarcamaFormu onEkle={harcamaEkle} />

      {hata && <p className="bos">{hata}</p>}

      <h2>Harcamalarım</h2>
      <OzetKartlari harcamalar={harcamalar} />
      <HarcamaListesi harcamalar={harcamalar} />
    </main>
  );
}

export default App;