import { useState, useEffect } from "react";

function EnflasyonSayfasi({ apiAdresi, token, onCikis }) {
  const [veri, setVeri] = useState(null);
  const [hata, setHata] = useState("");

  useEffect(() => {
    async function yukle() {
      try {
        const cevap = await fetch(`${apiAdresi}/inflation`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (cevap.status === 401) {
          onCikis();
          return;
        }
        if (!cevap.ok) {
          setHata("Enflasyon verisi alınamadı.");
          return;
        }
        setVeri(await cevap.json());
      } catch {
        setHata("Sunucuya ulaşılamadı.");
      }
    }
    yukle();
  }, []);

  if (hata) return <p className="mesaj mesaj-hata">{hata}</p>;
  if (!veri) return <p className="bos">Hesaplanıyor…</p>;
  if (veri.kategoriler.length === 0) {
    return <p className="bos">Kişisel enflasyonunu görmek için önce birkaç harcama ekle.</p>;
  }

  const fark = veri.kisisel - veri.resmi;
  const enBuyukKatki = Math.max(...veri.kategoriler.map((k) => k.katki));

  return (
    <>
      <div className="ozet">
        <div className="vurgulu">
          <span className="ozet-etiket">Senin enflasyonun</span>
          <strong className="buyuk-sayi">%{veri.kisisel.toFixed(1)}</strong>
        </div>
        <div>
          <span className="ozet-etiket">Resmi enflasyon (TÜİK)</span>
          <strong className="buyuk-sayi">%{veri.resmi.toFixed(1)}</strong>
        </div>
      </div>

      <p className="mesaj mesaj-bilgi">
        {fark > 0
          ? `Senin enflasyonun resmi orandan ${fark.toFixed(1)} puan daha yüksek.`
          : `Senin enflasyonun resmi orandan ${Math.abs(fark).toFixed(1)} puan daha düşük.`}
        {" "}En büyük etki: <strong>{veri.kategoriler[0].kategori}</strong>.
      </p>

      <h2>Farkın kaynağı: Kategori katkıları</h2>
      <ul className="liste">
        {veri.kategoriler.map((k) => (
          <li key={k.kategori} className="katki-satiri">
            <div className="katki-ust">
              <span className="etiket">{k.kategori}</span>
              <strong>{k.katki.toFixed(1)} puan</strong>
            </div>
            <div className="cubuk">
              <div className="cubuk-dolu" style={{ width: `${(k.katki / enBuyukKatki) * 100}%` }} />
            </div>
            <span className="tarih">
              Harcamandaki payı %{k.agirlik.toFixed(1)} · Yıllık fiyat artışı %{k.fiyat_degisimi.toFixed(1)}
            </span>
          </li>
        ))}
      </ul>

      <p className="tarih">Kaynak: TÜİK, Tüketici Fiyat Endeksi ({veri.donem}). Yıllık değişim oranları.</p>
    </>
  );
}

export default EnflasyonSayfasi;