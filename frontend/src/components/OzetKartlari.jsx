import { CalendarDays, BarChart3, Tag } from "lucide-react";
import { tl } from "../bicim";
import { kategoriAdi } from "../kategoriler";

function ayYaz(anahtar) {
  // "2026-11" → "Kasım 2026"
  return new Date(`${anahtar}-01`).toLocaleDateString("tr-TR", {
    month: "long",
    year: "numeric",
  });
}

function OzetKartlari({ harcamalar }) {
  if (harcamalar.length === 0) return null;

  // Ay ay ve kategori kategori topla
  const aylik = {};
  const kategoriToplam = {};

  for (const h of harcamalar) {
    const ay = String(h.tarih).slice(0, 7); // "2026-11-03" → "2026-11"
    const tutar = Number(h.tutar);
    aylik[ay] = (aylik[ay] || 0) + tutar;
    kategoriToplam[h.kategori] = (kategoriToplam[h.kategori] || 0) + tutar;
  }

  const aylar = Object.keys(aylik).sort();
  const sonAy = aylar[aylar.length - 1];
  const ortalama = Object.values(aylik).reduce((t, x) => t + x, 0) / aylar.length;
  const [enCokKategori, enCokTutar] = Object.entries(kategoriToplam).sort((a, b) => b[1] - a[1])[0];

  return (
    <section className="serit harcama-ozet">
      <div className="serit-oge">
        <span className="ikon-daire ana"><CalendarDays size={20} /></span>
        <div>
          <span className="ozet-etiket">Son ay ({ayYaz(sonAy)})</span>
          <strong>{tl(aylik[sonAy])}</strong>
        </div>
      </div>
      <div className="serit-oge">
        <span className="ikon-daire ana"><BarChart3 size={20} /></span>
        <div>
          <span className="ozet-etiket">Aylık ortalama · {aylar.length} ay</span>
          <strong>{tl(ortalama)}</strong>
        </div>
      </div>
      <div className="serit-oge">
        <span className="ikon-daire ana"><Tag size={20} /></span>
        <div>
          <span className="ozet-etiket">En çok harcanan</span>
          <strong>{kategoriAdi(enCokKategori)}</strong>
          <span className="tarih"> · {tl(enCokTutar)}</span>
        </div>
      </div>
    </section>
  );
}

export default OzetKartlari;