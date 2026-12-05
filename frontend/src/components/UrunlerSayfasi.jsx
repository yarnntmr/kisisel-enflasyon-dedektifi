import { useState, useEffect } from "react";
import { KATEGORILER } from "../kategoriler";
import FiyatOzeti from "./FiyatOzeti";

function bugun() {
  return new Date().toLocaleDateString("sv-SE");
}

const BOS_FORM = {
  marka: "",
  urunAdi: "",
  cesit: "",
  kategori: "gida",
  birim: "g",
  miktar: "",
  fiyat: "",
  tarih: bugun(),
};

function UrunlerSayfasi({ apiAdresi, token, onCikis }) {
  const [kayitlar, setKayitlar] = useState([]);
  const [form, setForm] = useState(BOS_FORM);
  const [mesaj, setMesaj] = useState(null);

  async function kayitlariYukle() {
    try {
      const cevap = await fetch(`${apiAdresi}/price-records`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (cevap.status === 401) {
        onCikis();
        return;
      }
      setKayitlar(await cevap.json());
    } catch {
      setMesaj({ tur: "hata", metin: "Sunucuya ulaşılamadı." });
    }
  }

  useEffect(() => {
    kayitlariYukle();
  }, []);

  function alanDegistir(olay) {
    setForm({ ...form, [olay.target.name]: olay.target.value });
  }

  async function kaydet(olay) {
    olay.preventDefault();
    setMesaj(null);

    try {
      const cevap = await fetch(`${apiAdresi}/price-records`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ ...form, miktar: Number(form.miktar), fiyat: Number(form.fiyat) }),
      });

      if (cevap.status === 401) {
        onCikis();
        return;
      }
      if (!cevap.ok) {
        setMesaj({ tur: "hata", metin: "Kayıt eklenemedi." });
        return;
      }

      const { analiz } = await cevap.json();

      if (!analiz) {
        setMesaj({ tur: "bilgi", metin: "📝 Bu ürünün ilk kaydı. Bir sonraki alışverişte karşılaştıracağım." });
      } else if (analiz.kuculmeVar) {
        setMesaj({
          tur: "uyari",
          metin: `⚠️ Gizli küçülme! Paket ${analiz.oncekiMiktar} ${form.birim} → ${form.miktar} ${form.birim}. Etiket fiyatı %${analiz.etiketDegisim.toFixed(1)} değişti, gerçek fiyat %${analiz.birimDegisim.toFixed(1)} arttı. Gizli artış: ${analiz.gizliArtis.toFixed(1)} puan.`,
        });
      } else {
        setMesaj({ tur: "tamam", metin: `✅ Gizli küçülme yok. Birim fiyat değişimi: %${analiz.birimDegisim.toFixed(1)}.` });
      }

      setForm(BOS_FORM);
      kayitlariYukle();
    } catch {
      setMesaj({ tur: "hata", metin: "Sunucuya ulaşılamadı." });
    }
  }

  return (
    <>
    <FiyatOzeti apiAdresi={apiAdresi} token={token} />
      <form onSubmit={kaydet}>
        <div>
          <label htmlFor="marka">Marka</label>
          <input id="marka" name="marka" required placeholder="Kahveci" value={form.marka} onChange={alanDegistir} />
        </div>
        <div>
          <label htmlFor="urunAdi">Ürün adı</label>
          <input id="urunAdi" name="urunAdi" required placeholder="Türk kahvesi" value={form.urunAdi} onChange={alanDegistir} />
        </div>
        <div>
          <label htmlFor="cesit">Çeşit</label>
          <input id="cesit" name="cesit" required placeholder="Sade" value={form.cesit} onChange={alanDegistir} />
        </div>
        <div>
          <label htmlFor="urunKategori">Kategori</label>
          <select id="urunKategori" name="kategori" value={form.kategori} onChange={alanDegistir}>
            {KATEGORILER.map((k) => (
              <option key={k.value} value={k.value}>{k.label}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="birim">Birim</label>
          <select id="birim" name="birim" value={form.birim} onChange={alanDegistir}>
            <option value="g">Gram (g)</option>
            <option value="ml">Mililitre (ml)</option>
            <option value="adet">Adet</option>
          </select>
        </div>
        <div>
          <label htmlFor="miktar">Paket miktarı</label>
          <input type="number" id="miktar" name="miktar" required min="0.01" step="0.01" placeholder="90" value={form.miktar} onChange={alanDegistir} />
        </div>
        <div>
          <label htmlFor="fiyat">Etiket fiyatı (TL)</label>
          <input type="number" id="fiyat" name="fiyat" required min="0.01" step="0.01" placeholder="115" value={form.fiyat} onChange={alanDegistir} />
        </div>
        <div>
          <label htmlFor="urunTarih">Tarih</label>
          <input type="date" id="urunTarih" name="tarih" required value={form.tarih} onChange={alanDegistir} />
        </div>
        <button type="submit">Fiyat kaydını ekle</button>
      </form>

      {mesaj && <p className={`mesaj mesaj-${mesaj.tur}`}>{mesaj.metin}</p>}

      <h2>Fiyat kayıtları</h2>
      {kayitlar.length === 0 ? (
        <p className="bos">Henüz fiyat kaydı yok.</p>
      ) : (
        <ul className="liste">
          {kayitlar.map((k) => (
            <li key={k.id}>
              <div>
                <span className="etiket buyuk-harf">{k.marka} {k.urunAdi}</span>
                <span className="tarih buyuk-harf">{k.cesit} · {k.tarih} · {k.miktar} {k.birim}</span>
              </div>
              <strong>{k.fiyat.toLocaleString("tr-TR")} TL</strong>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

export default UrunlerSayfasi;