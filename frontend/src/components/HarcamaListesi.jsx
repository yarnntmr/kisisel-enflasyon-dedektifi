import { tl } from "../bicim";
import { kategoriAdi } from "../kategoriler";

function ayYaz(anahtar) {
  return new Date(`${anahtar}-01`).toLocaleDateString("tr-TR", {
    month: "long",
    year: "numeric",
  });
}

function gunYaz(tarih) {
  // "2026-11-03" → "3 Kas"
  return new Date(tarih).toLocaleDateString("tr-TR", { day: "numeric", month: "short" });
}

function HarcamaListesi({ harcamalar }) {
  if (harcamalar.length === 0) {
    return <p className="bos">Henüz harcama yok. Yukarıdaki formdan ilk harcamanı ekle.</p>;
  }

  // State'i bozmamak için önce kopyala, sonra yeniden eskiye sırala
  const sirali = [...harcamalar].sort((a, b) => String(b.tarih).localeCompare(String(a.tarih)));

  // Aylara göre grupla
  const gruplar = {};
  for (const h of sirali) {
    const ay = String(h.tarih).slice(0, 7);
    if (!gruplar[ay]) gruplar[ay] = [];
    gruplar[ay].push(h);
  }

  return (
    <section className="kart">
      <h2>Harcama geçmişi</h2>

      {Object.entries(gruplar).map(([ay, liste]) => {
        const ayToplami = liste.reduce((t, h) => t + Number(h.tutar), 0);

        return (
          <div key={ay} className="ay-grubu">
            <div className="ay-baslik">
              <span>{ayYaz(ay)}</span>
              <span>{tl(ayToplami)}</span>
            </div>

            <ul className="harcama-satirlari">
              {liste.map((h) => (
                <li key={h.id} className="harcama-satir">
                  <span className="etiket">{kategoriAdi(h.kategori)}</span>
                  <span className="tarih">{gunYaz(h.tarih)}</span>
                  <strong>{tl(Number(h.tutar))}</strong>
                </li>
              ))}
            </ul>
          </div>
        );
      })}
    </section>
  );
}

export default HarcamaListesi;