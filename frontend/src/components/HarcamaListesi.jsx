import { useState } from "react";
import { Pencil, Trash2, Check, X } from "lucide-react";
import { tl } from "../bicim";
import { KATEGORILER, kategoriAdi } from "../kategoriler";

// Tarih hangi biçimde gelirse gelsin "2026-11-03" yapar
function tarihMetni(tarih) {
  const d = new Date(tarih);
  const ay = String(d.getMonth() + 1).padStart(2, "0");
  const gun = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${ay}-${gun}`;
}

function ayYaz(anahtar) {
  return new Date(`${anahtar}-01`).toLocaleDateString("tr-TR", { month: "long", year: "numeric" });
}

function gunYaz(tarih) {
  return new Date(tarih).toLocaleDateString("tr-TR", { day: "numeric", month: "short" });
}

function HarcamaListesi({ harcamalar, onGuncelle, onSil }) {
  const [duzenlenenId, setDuzenlenenId] = useState(null);
  const [taslak, setTaslak] = useState({ tarih: "", kategori: "", tutar: "" });
  const [silinecekId, setSilinecekId] = useState(null);

  if (harcamalar.length === 0) {
    return <p className="bos">Henüz harcama yok. Yukarıdaki formdan ilk harcamanı ekle.</p>;
  }

  function duzenlemeyiBaslat(h) {
    setSilinecekId(null);
    setDuzenlenenId(h.id);
    setTaslak({ tarih: tarihMetni(h.tarih), kategori: h.kategori, tutar: String(h.tutar) });
  }

  function taslakDegistir(e) {
    setTaslak({ ...taslak, [e.target.name]: e.target.value });
  }

  async function kaydet(id) {
    const basarili = await onGuncelle(id, { ...taslak, tutar: Number(taslak.tutar) });
    if (basarili) setDuzenlenenId(null);
  }

  async function sil(id) {
    await onSil(id);
    setSilinecekId(null);
  }

  // Kopyala, yeniden eskiye sırala, aylara göre grupla
  const sirali = [...harcamalar].sort((a, b) => tarihMetni(b.tarih).localeCompare(tarihMetni(a.tarih)));
  const gruplar = {};
  for (const h of sirali) {
    const ay = tarihMetni(h.tarih).slice(0, 7);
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
              {liste.map((h) =>
                duzenlenenId === h.id ? (
                  /* 1) Düzenleme modu */
                  <li key={h.id} className="harcama-satir duzenle-satir">
                    <input type="date" name="tarih" value={taslak.tarih} onChange={taslakDegistir} />
                    <select name="kategori" value={taslak.kategori} onChange={taslakDegistir}>
                      {KATEGORILER.map((k) => (
                        <option key={k.value} value={k.value}>{k.label}</option>
                      ))}
                    </select>
                    <input type="number" name="tutar" min="0.01" step="0.01"
                      value={taslak.tutar} onChange={taslakDegistir} />
                    <div className="satir-butonlari gorunur">
                      <button className="ikon-buton onayla" title="Kaydet" aria-label="Kaydet"
                        onClick={() => kaydet(h.id)}>
                        <Check size={18} />
                      </button>
                      <button className="ikon-buton" title="Vazgeç" aria-label="Vazgeç"
                        onClick={() => setDuzenlenenId(null)}>
                        <X size={18} />
                      </button>
                    </div>
                  </li>
                ) : silinecekId === h.id ? (
                  /* 2) Silme onayı */
                  <li key={h.id} className="harcama-satir silme-satir">
                    <span>
                      <strong>{kategoriAdi(h.kategori)}</strong> · {tl(Number(h.tutar))} silinsin mi?
                    </span>
                    <div className="buton-satiri">
                      <button className="tehlike-buton kucuk" onClick={() => sil(h.id)}>Sil</button>
                      <button className="ikincil-buton kucuk" onClick={() => setSilinecekId(null)}>Vazgeç</button>
                    </div>
                  </li>
                ) : (
                  /* 3) Normal satır */
                  <li key={h.id} className="harcama-satir">
                    <span className="etiket">{kategoriAdi(h.kategori)}</span>
                    <span className="tarih">{gunYaz(h.tarih)}</span>
                    <strong>{tl(Number(h.tutar))}</strong>
                    <div className="satir-butonlari">
                      <button className="ikon-buton" title="Düzenle" aria-label="Düzenle"
                        onClick={() => duzenlemeyiBaslat(h)}>
                        <Pencil size={16} />
                      </button>
                      <button className="ikon-buton sil" title="Sil" aria-label="Sil"
                        onClick={() => { setDuzenlenenId(null); setSilinecekId(h.id); }}>
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </li>
                )
              )}
            </ul>
          </div>
        );
      })}
    </section>
  );
}

export default HarcamaListesi;