import { useState, useEffect } from "react";
import {
  LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, Legend, ResponsiveContainer, LabelList,
} from "recharts";
import { Lightbulb } from "lucide-react";
import { yuzde, ayAdi } from "../bicim";

const SENIN_RENGI = "#0D9488";
const TUIK_RENGI = "#8B85E0";

const GRUP_ADLARI = {
  "01": "Gıda", "02": "Alkol ve tütün", "03": "Giyim", "04": "Konut ve enerji",
  "05": "Ev eşyası", "06": "Sağlık", "07": "Ulaştırma", "08": "İletişim",
  "09": "Eğlence ve kültür", "10": "Eğitim", "11": "Lokanta ve otel",
  "12": "Sigorta ve finans", "13": "Kişisel bakım ve diğer",
};

const eksenYazisi = { fontSize: 13, fill: "#6B7280" };

function EnflasyonSayfasi({ apiAdresi, token, onCikis }) {
  const [veri, setVeri] = useState(null);
  const [hata, setHata] = useState("");

  useEffect(() => {
    async function yukle() {
      try {
        const cevap = await fetch(`${apiAdresi}/inflation/analysis`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (cevap.status === 401) {
          onCikis();
          return;
        }
        if (!cevap.ok) {
          setHata("Analiz verisi alınamadı.");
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
  if (veri.gecmis.length === 0) {
    return <p className="bos">Analiz için önce birkaç harcama ekle.</p>;
  }

  const gecmisVerisi = veri.gecmis.map((g) => ({
    ay: ayAdi(g.donem),
    kisisel: Number(g.kisisel.toFixed(1)),
    resmi: Number(g.resmi.toFixed(1)),
  }));

  const sepetVerisi = veri.sepet.slice(0, 8).map((s) => ({
    ad: GRUP_ADLARI[s.kod],
    senin: Number(s.senin.toFixed(1)),
    tuik: Number(s.tuik.toFixed(1)),
    fiyatDegisimi: s.fiyat_degisimi,
  }));

  const enBuyukFark = [...veri.sepet].sort((a, b) => (b.senin - b.tuik) - (a.senin - a.tuik))[0];
  const sonAy = gecmisVerisi[gecmisVerisi.length - 1];

  return (
    <>
      {/* 1. Aylık seyir */}
      <section className="kart">
        <h2>Son {gecmisVerisi.length} ayda senin enflasyonun</h2>
        <p className="tarih">
          Bugünkü harcama sepetinle her ay yaşadığın yıllık enflasyon ve resmi oran.
          Son ay: senin %{yuzde(sonAy.kisisel)} · TÜİK %{yuzde(sonAy.resmi)}
        </p>
        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={gecmisVerisi} margin={{ top: 16, right: 16, left: 0, bottom: 0 }}>
            <CartesianGrid stroke="#EEF0F2" vertical={false} />
            <XAxis dataKey="ay" tick={eksenYazisi} tickLine={false} axisLine={false} />
            <YAxis
              domain={["dataMin - 2", "dataMax + 2"]}
              allowDecimals={false}
              tickFormatter={(d) => `%${d}`}
              tick={eksenYazisi}
              tickLine={false}
              axisLine={false}
              width={48}
            />
            <Tooltip formatter={(deger, ad) => [`%${yuzde(deger)}`, ad]} />
            <Legend />
            <Line
              type="monotone" dataKey="kisisel" name="Senin enflasyonun"
              stroke={SENIN_RENGI} strokeWidth={2.5} dot={{ r: 4 }} activeDot={{ r: 6 }}
            />
            <Line
              type="monotone" dataKey="resmi" name="Resmi enflasyon (TÜİK)"
              stroke={TUIK_RENGI} strokeWidth={2} strokeDasharray="6 4" dot={{ r: 4 }} activeDot={{ r: 6 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </section>

      {/* 2. Sepet karşılaştırması */}
      <section className="kart">
        <h2>Senin sepetin vs TÜİK sepeti</h2>
        <p className="tarih">
          Paranın ne kadarını hangi gruba harcıyorsun, TÜİK aynı gruba ne kadar ağırlık veriyor?
        </p>

        <div className="icgoru">
          <Lightbulb size={20} />
          <p>
            En büyük fark <strong>{GRUP_ADLARI[enBuyukFark.kod]}</strong> grubunda: senin harcamanda
            %{yuzde(enBuyukFark.senin)}, TÜİK sepetinde %{yuzde(enBuyukFark.tuik)}. Bu grubun fiyatları
            son bir yılda %{yuzde(enBuyukFark.fiyat_degisimi)} arttı.
          </p>
        </div>

        <ResponsiveContainer width="100%" height={sepetVerisi.length * 52 + 40}>
          <BarChart data={sepetVerisi} layout="vertical" margin={{ top: 8, right: 56, left: 0, bottom: 0 }} barGap={2}>
            <XAxis type="number" hide />
            <YAxis type="category" dataKey="ad" width={140} tick={{ fontSize: 13, fill: "#374151" }} tickLine={false} axisLine={false} />
            <Tooltip formatter={(deger, ad) => [`%${yuzde(deger)}`, ad]} cursor={{ fill: "#F3F4F6" }} />
            <Legend />
            <Bar dataKey="senin" name="Senin harcamandaki payı" fill={SENIN_RENGI} radius={[0, 4, 4, 0]} barSize={12}>
              <LabelList dataKey="senin" position="right" formatter={(d) => `%${yuzde(d)}`}
                style={{ fontSize: 12, fontWeight: 600, fill: "#1F2937" }} />
            </Bar>
            <Bar dataKey="tuik" name="TÜİK sepetindeki payı" fill={TUIK_RENGI} radius={[0, 4, 4, 0]} barSize={12}>
              <LabelList dataKey="tuik" position="right" formatter={(d) => `%${yuzde(d)}`}
                style={{ fontSize: 12, fill: "#6B7280" }} />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </section>

      {/* 3. Yöntem */}
      <section className="kart yontem">
        <h2>Nasıl hesaplandı?</h2>
        <ul>
          <li><strong>Ağırlıklar:</strong> Harcamalarının kategorilere dağılımından hesaplanır ve sabit tutulur (Laspeyres yaklaşımı).</li>
          <li><strong>Fiyat değişimleri:</strong> TÜİK'in COICOP-2018 ana harcama gruplarına ait yıllık değişim oranlarıdır.</li>
          <li><strong>Kişisel enflasyon:</strong> Her grup için "ağırlık × yıllık fiyat değişimi" toplamıdır.</li>
          <li><strong>Doğrulama:</strong> Aynı formüle TÜİK ağırlıkları girildiğinde sonuç resmi orandan 1 puandan az sapmaktadır.</li>
        </ul>
        <p className="tarih">Kaynak: TÜİK, Tüketici Fiyat Endeksi (2025=100), Mayıs–Kasım 2026.</p>
      </section>
    </>
  );
}

export default EnflasyonSayfasi;