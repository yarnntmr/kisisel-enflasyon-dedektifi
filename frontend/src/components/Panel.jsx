import { useState, useEffect } from "react";
import { LineChart, Line, ResponsiveContainer, YAxis } from "recharts";
import { Wallet, Flame, AlertTriangle, TrendingUp, TrendingDown, ArrowRight } from "lucide-react";
import { yuzde, tl } from "../bicim";

function Panel({ apiAdresi, token, onCikis, harcamalar, onSayfaDegistir }) {
  const [enflasyon, setEnflasyon] = useState(null);
  const [gecmis, setGecmis] = useState([]);
  const [uyarilar, setUyarilar] = useState([]);
  const [hata, setHata] = useState("");

  useEffect(() => {
    async function yukle() {
      try {
        const baslik = { headers: { Authorization: `Bearer ${token}` } };
        const cevaplar = await Promise.all([
          fetch(`${apiAdresi}/inflation`, baslik),
          fetch(`${apiAdresi}/inflation/analysis`, baslik),
          fetch(`${apiAdresi}/shrinkflation`, baslik),
        ]);

        if (cevaplar.some((c) => c.status === 401)) {
          onCikis();
          return;
        }

        const [enf, analiz, kuculme] = await Promise.all(cevaplar.map((c) => c.json()));
        setEnflasyon(enf);
        setGecmis(analiz.gecmis || []);
        setUyarilar(kuculme);
      } catch {
        setHata("Sunucuya ulaşılamadı.");
      }
    }
    yukle();
  }, []);

  if (hata) return <p className="mesaj mesaj-hata">{hata}</p>;
  if (!enflasyon) return <p className="bos">Yükleniyor…</p>;
  if (!enflasyon.kategoriler || enflasyon.kategoriler.length === 0) {
    return (
      <div className="bos">
        <p>Hoş geldin! Kişisel enflasyonunu görmek için önce birkaç harcama ekle.</p>
        <button className="ikincil-buton" onClick={() => onSayfaDegistir("harcamalar")}>
          Harcama ekle
        </button>
      </div>
    );
  }

  const fark = enflasyon.kisisel - enflasyon.resmi;
  const toplamHarcama = harcamalar.reduce((toplam, h) => toplam + h.tutar, 0);
  const enBuyuk3 = enflasyon.kategoriler.slice(0, 3);
  const enBuyukKatki = enBuyuk3[0].katki;

  return (
    <>
      {/* 1. Vitrin */}
      <section className="vitrin">
        <div className="vitrin-sayi">
          <span className="ozet-etiket">Senin enflasyonun</span>
          <strong className="vitrin-buyuk">%{yuzde(enflasyon.kisisel)}</strong>
          <span className="fark-rozeti">
            {fark > 0 ? <TrendingUp size={16} /> : <TrendingDown size={16} />}
            Resmi orandan {yuzde(Math.abs(fark))} puan {fark > 0 ? "yüksek" : "düşük"}
          </span>
        </div>

        <div className="vitrin-sayi vitrin-ikinci">
          <span className="ozet-etiket">Resmi enflasyon (TÜİK)</span>
          <strong className="vitrin-orta">%{yuzde(enflasyon.resmi)}</strong>
          <span className="tarih">Yıllık · {enflasyon.donem}</span>
        </div>

        {gecmis.length > 1 && (
          <div className="vitrin-grafik">
            <span className="ozet-etiket">Son {gecmis.length} ay</span>
            <ResponsiveContainer width="100%" height={80}>
              <LineChart data={gecmis} margin={{ top: 6, right: 4, left: 4, bottom: 6 }}>
                <YAxis hide domain={["dataMin - 1", "dataMax + 1"]} />
                <Line type="monotone" dataKey="kisisel" stroke="#0D9488" strokeWidth={2.5} dot={false} />
                <Line type="monotone" dataKey="resmi" stroke="#8B85E0" strokeWidth={2} strokeDasharray="5 4" dot={false} />
              </LineChart>
            </ResponsiveContainer>
            <span className="mini-aciklama">
              <i className="nokta senin" /> Sen <i className="nokta tuik" /> TÜİK
            </span>
          </div>
        )}
      </section>

      {/* 2. Özet şeridi */}
      <section className="serit">
        <div className="serit-oge">
          <span className="ikon-daire ana"><Wallet size={20} /></span>
          <div>
            <span className="ozet-etiket">Toplam harcama</span>
            <strong>{tl(toplamHarcama)}</strong>
          </div>
        </div>
        <div className="serit-oge">
          <span className="ikon-daire ana"><Flame size={20} /></span>
          <div>
            <span className="ozet-etiket">En büyük etki</span>
            <strong>{enBuyuk3[0].kategori}</strong>
          </div>
        </div>
        <div className="serit-oge">
          <span className="ikon-daire uyari"><AlertTriangle size={20} /></span>
          <div>
            <span className="ozet-etiket">Gizli küçülme</span>
            <strong>{uyarilar.length} ürün</strong>
          </div>
        </div>
      </section>

      {/* 3. Detaylara kapı açan iki bölüm */}
      <div className="iki-sutun">
        <section className="kart">
          <h2>En büyük 3 katkı</h2>
          <p className="tarih">Kişisel enflasyonunu en çok etkileyen kategoriler (puan)</p>
          <ul className="mini-katkilar">
            {enBuyuk3.map((k) => (
              <li key={k.kategori}>
                <div className="katki-ust">
                  <span>{k.kategori}</span>
                  <strong>{yuzde(k.katki)}</strong>
                </div>
                <div className="cubuk">
                  <div className="cubuk-dolu" style={{ width: `${(k.katki / enBuyukKatki) * 100}%` }} />
                </div>
              </li>
            ))}
          </ul>
          <button className="baglanti-buton" onClick={() => onSayfaDegistir("enflasyon")}>
            Detaylı analiz <ArrowRight size={16} />
          </button>
        </section>

        <section className="kart">
          <h2>Son uyarılar</h2>
          {uyarilar.length === 0 ? (
            <p className="tarih">Henüz gizli küçülme tespit edilmedi. 👍</p>
          ) : (
            <ul className="uyari-listesi">
              {uyarilar.slice(0, 3).map((u, i) => (
                <li key={i}>
                  <AlertTriangle size={18} className="uyari-ikon" />
                  <div>
                    <strong className="buyuk-harf">{u.marka} {u.urunAdi}</strong>
                    <span className="tarih">
                      {u.oncekiMiktar} → {u.miktar} {u.birim} · Gizli artış {yuzde(u.gizliArtis)} puan
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          )}
          <button className="baglanti-buton" onClick={() => onSayfaDegistir("urunler")}>
            Tümünü gör <ArrowRight size={16} />
          </button>
        </section>
      </div>
    </>
  );
}

export default Panel;