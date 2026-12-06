import { useState, useEffect } from "react";
import { LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid, ResponsiveContainer } from "recharts";
import { ChevronDown, ChevronUp, Repeat } from "lucide-react";
import { yuzde } from "../bicim";

// Yardımcılar
function para(sayi) {
  return sayi.toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " TL";
}
function gunYaz(tarih) {
  return new Date(tarih).toLocaleDateString("tr-TR", { day: "numeric", month: "short", year: "numeric" });
}
function kisaTarih(tarih) {
  return new Date(tarih).toLocaleDateString("tr-TR", { day: "numeric", month: "short" });
}
function birimEtiketi(birim) {
  return birim === "adet" ? "adet başına" : `100 ${birim} başına`;
}

/* ---------- Bir ürünün fiyat geçmişi (satır açılınca görünür) ---------- */
function FiyatGecmisi({ apiAdresi, token, urun }) {
  const [kayitlar, setKayitlar] = useState(null);

  useEffect(() => {
    async function yukle() {
      try {
        const cevap = await fetch(`${apiAdresi}/products/${urun.id}/history`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        setKayitlar(cevap.ok ? await cevap.json() : []);
      } catch {
        setKayitlar([]);
      }
    }
    yukle();
  }, [urun.id]);

  if (!kayitlar) return <p className="tarih gecmis-alan">Yükleniyor…</p>;

  const ilk = kayitlar[0];
  const son = kayitlar[kayitlar.length - 1];
  const degisim = kayitlar.length > 1 ? (son.birimFiyat / ilk.birimFiyat - 1) * 100 : null;

  return (
    <div className="gecmis-alan">
      {degisim !== null && (
        <p className="gecmis-ozet">
          İlk kayıttan bu yana {birimEtiketi(urun.birim)} fiyat{" "}
          <strong className={degisim > 0 ? "artis" : "dusus"}>
            {degisim > 0 ? "+" : ""}%{yuzde(degisim)}
          </strong>
        </p>
      )}

      {kayitlar.length > 1 ? (
        <ResponsiveContainer width="100%" height={200}>
          <LineChart data={kayitlar} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
            <CartesianGrid stroke="#E5E7EB" vertical={false} />
            <XAxis dataKey="tarih" tickFormatter={kisaTarih}
              tick={{ fontSize: 12, fill: "#6B7280" }} axisLine={false} tickLine={false} />
            <YAxis tickFormatter={(d) => d.toLocaleString("tr-TR", { maximumFractionDigits: 0 })}
              tick={{ fontSize: 12, fill: "#6B7280" }} axisLine={false} tickLine={false}
              width={48} domain={["auto", "auto"]} />
            <Tooltip formatter={(d) => [para(d), birimEtiketi(urun.birim)]} labelFormatter={gunYaz} />
            <Line type="linear" dataKey="birimFiyat" stroke="#0D9488" strokeWidth={2}
              dot={{ r: 4, fill: "#0D9488", stroke: "#fff", strokeWidth: 2 }} activeDot={{ r: 6 }} />
          </LineChart>
        </ResponsiveContainer>
      ) : (
        <p className="tarih">Grafik için bu ürünün en az iki kaydı olmalı.</p>
      )}

      <div className="tablo-kaydir">
        <table className="gecmis-tablo">
          <thead>
            <tr>
              <th>Tarih</th>
              <th>Paket</th>
              <th>Etiket fiyatı</th>
              <th>{birimEtiketi(urun.birim)}</th>
            </tr>
          </thead>
          <tbody>
            {kayitlar.map((k, i) => {
              const kuculdu = i > 0 && k.miktar < kayitlar[i - 1].miktar;
              return (
                <tr key={k.id}>
                  <td>{gunYaz(k.tarih)}</td>
                  <td>
                    {k.miktar} {urun.birim}
                    {kuculdu && <span className="kucuk-rozet">küçüldü</span>}
                  </td>
                  <td>{para(k.fiyat)}</td>
                  <td>{para(k.birimFiyat)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* ---------- Ürün listesi ---------- */
function UrunListesi({ apiAdresi, token, onCikis }) {
  const [urunler, setUrunler] = useState(null);
  const [acikId, setAcikId] = useState(null);

  useEffect(() => {
    async function yukle() {
      try {
        const cevap = await fetch(`${apiAdresi}/products`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (cevap.status === 401) {
          onCikis();
          return;
        }
        setUrunler(await cevap.json());
      } catch {
        setUrunler([]);
      }
    }
    yukle();
  }, []);

  if (!urunler) return null;

  return (
    <section className="kart urunlerim">
      <h2 className="kart-baslik">
        <span className="ikon-daire ana"><Repeat size={18} /></span>
        Ürünlerim
      </h2>
      <p className="tarih">En sık kaydettiğin ürünler en üstte. Fiyat geçmişini görmek için bir ürüne tıkla.</p>

      {urunler.length === 0 ? (
        <p className="bos">Henüz ürün yok. Yukarıdaki formdan ilk fiyat kaydını ekle.</p>
      ) : (
        <ul className="urun-listesi">
          {urunler.map((u) => {
            const acik = acikId === u.id;
            return (
              <li key={u.id} className={acik ? "urun-oge acik" : "urun-oge"}>
                <button className="urun-satir" aria-expanded={acik}
                  onClick={() => setAcikId(acik ? null : u.id)}>
                  <span className="urun-ad">
                    <strong className="buyuk-harf">{u.marka} {u.urunAdi}</strong>
                    <span className="tarih buyuk-harf">{u.cesit} · son kayıt {gunYaz(u.sonTarih)}</span>
                  </span>
                  <span className="etiket">{u.kayitSayisi} kez</span>
                  <span className="urun-fiyat">
                    <strong>{para(u.sonFiyat)}</strong>
                    <span className="tarih">{u.sonMiktar} {u.birim}</span>
                  </span>
                  {acik ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                </button>

                {acik && <FiyatGecmisi apiAdresi={apiAdresi} token={token} urun={u} />}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

export default UrunListesi;