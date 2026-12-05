import { useState, useEffect } from "react";
import { TrendingUp, AlertTriangle } from "lucide-react";
import { yuzde, tl } from "../bicim";

function tarihYaz(tarih) {
  return new Date(tarih).toLocaleDateString("tr-TR", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function FiyatOzeti({ apiAdresi, token }) {
  const [artanlar, setArtanlar] = useState([]);
  const [kuculmeler, setKuculmeler] = useState([]);
  const [yuklendi, setYuklendi] = useState(false);

  useEffect(() => {
    async function yukle() {
      try {
        const baslik = { headers: { Authorization: `Bearer ${token}` } };
        const [c1, c2] = await Promise.all([
          fetch(`${apiAdresi}/products/price-changes`, baslik),
          fetch(`${apiAdresi}/shrinkflation`, baslik),
        ]);
        if (c1.ok) setArtanlar(await c1.json());
        if (c2.ok) setKuculmeler(await c2.json());
      } finally {
        setYuklendi(true);
      }
    }
    yukle();
  }, []);

  if (!yuklendi) return null;

  const enBuyukArtis = Math.max(...artanlar.map((u) => u.birimDegisim), 1);

  return (
    <div className="iki-sutun fiyat-ozeti">
      {/* Sol: En çok pahalananlar */}
      <section className="kart">
        <h2 className="kart-baslik">
          <span className="ikon-daire ana"><TrendingUp size={18} /></span>
          En çok pahalanan ürünler
        </h2>
        <p className="tarih">İlk ve son kaydın arasındaki birim fiyat değişimi</p>

        {artanlar.length === 0 ? (
          <p className="tarih">Bir ürünün en az iki fiyat kaydı olunca burada görünür.</p>
        ) : (
          <ul className="mini-katkilar">
            {artanlar.map((u) => (
              <li key={`${u.marka}-${u.urunAdi}-${u.cesit}`}>
                <div className="katki-ust">
                  <span className="buyuk-harf">{u.marka} {u.urunAdi}</span>
                  <strong className={u.birimDegisim > 0 ? "artis" : "dusus"}>
                    {u.birimDegisim > 0 ? "+" : ""}%{yuzde(u.birimDegisim)}
                  </strong>
                </div>
                <div className="cubuk">
                  <div
                    className="cubuk-dolu"
                    style={{ width: `${Math.max(u.birimDegisim, 0) / enBuyukArtis * 100}%` }}
                  />
                </div>
                <span className="tarih">
                  Etiket: {tl(u.ilkFiyat)} → {tl(u.sonFiyat)} · {u.kayitSayisi} kayıt
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Sağ: Gizli küçülme geçmişi */}
      <section className="kart">
        <h2 className="kart-baslik">
          <span className="ikon-daire uyari"><AlertTriangle size={18} /></span>
          Gizli küçülme geçmişi
        </h2>
        <p className="tarih">Paketi küçülüp birim fiyatı artan ürünler</p>

        {kuculmeler.length === 0 ? (
          <p className="tarih">Henüz gizli küçülme tespit edilmedi. 👍</p>
        ) : (
          <ol className="zaman-cizelgesi">
            {kuculmeler.map((k, i) => (
              <li key={i}>
                <span className="zaman">{tarihYaz(k.tarih)}</span>
                <strong className="buyuk-harf">{k.marka} {k.urunAdi}</strong>
                <span className="tarih">
                  {k.oncekiMiktar} → {k.miktar} {k.birim} · Gizli artış {yuzde(k.gizliArtis)} puan
                </span>
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  );
}

export default FiyatOzeti;