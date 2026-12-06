import { useState, useEffect } from "react";
import { House, Receipt, ShoppingBasket, TrendingUp, UserRound } from "lucide-react";
import GirisEkrani from "./components/GirisEkrani";
import Yerlesim from "./components/Yerlesim";
import HarcamaFormu from "./components/HarcamaFormu";
import OzetKartlari from "./components/OzetKartlari";
import HarcamaListesi from "./components/HarcamaListesi";
import UrunlerSayfasi from "./components/UrunlerSayfasi";
import EnflasyonSayfasi from "./components/EnflasyonSayfasi";
import Panel from "./components/Panel";
import ProfilSayfasi from "./components/ProfilSayfasi";

const API_ADRESI = "http://localhost:3001/api";

const BASLIKLAR = {
  panel: { baslik: "Panel", alt: "Kişisel enflasyonunun kısa özeti.", ikon: House },
  harcamalar: { baslik: "Harcamalar", alt: "Harcamalarını ekle, aylara göre takip et.", ikon: Receipt },
  urunler: { baslik: "Ürünler", alt: "Ürün fiyatlarını kaydet, gizli küçülmeyi yakala.", ikon: ShoppingBasket },
  enflasyon: {
    baslik: "Enflasyon",
    alt: "Kişisel enflasyonunun nedenleri ve resmi sepetle karşılaştırması.",
    ikon: TrendingUp,
  },
  profil: { baslik: "Profil", alt: "Hesap bilgilerin, şifren ve verilerin.", ikon: UserRound },
};

function App() {
  const [token, setToken] = useState(localStorage.getItem("token"));
  const [kullanici, setKullanici] = useState(null);
  const [harcamalar, setHarcamalar] = useState([]);
  const [hata, setHata] = useState("");
  const [sayfa, setSayfa] = useState("panel");

  function girisYap(yeniToken) {
    localStorage.setItem("token", yeniToken);
    setToken(yeniToken);
    setSayfa("panel");
  }

  function cikisYap() {
    localStorage.removeItem("token");
    setToken(null);
    setKullanici(null);
    setHarcamalar([]);
  }

  // Giriş yapılınca: kullanıcı bilgisi + harcamalar
  useEffect(() => {
    if (!token) return;

    async function yukle() {
      try {
        const baslik = { headers: { Authorization: `Bearer ${token}` } };
        const [c1, c2] = await Promise.all([
          fetch(`${API_ADRESI}/me`, baslik),
          fetch(`${API_ADRESI}/expenses`, baslik),
        ]);

        if (c1.status === 401 || c1.status === 404 || c2.status === 401) {
          cikisYap();
          return;
        }

        setKullanici(await c1.json());
        setHarcamalar(await c2.json());
        setHata("");
      } catch {
        setHata("Sunucuya ulaşılamadı.");
      }
    }
    yukle();
  }, [token]);

  // Ekle, güncelle, sil: üçü de aynı kalıpla çalışıyor
  async function harcamaIstegi(method, yol, govde) {
    try {
      const cevap = await fetch(`${API_ADRESI}${yol}`, {
        method,
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: govde ? JSON.stringify(govde) : undefined,
      });

      if (cevap.status === 401) {
        cikisYap();
        return false;
      }
      if (!cevap.ok) {
        const veri = await cevap.json();
        setHata(veri.hata || "İşlem yapılamadı.");
        return false;
      }

      // Listeyi sunucudan tekrar çek: tek doğru kaynak veritabanı
      const liste = await fetch(`${API_ADRESI}/expenses`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setHarcamalar(await liste.json());
      setHata("");
      return true;
    } catch {
      setHata("Sunucuya ulaşılamadı.");
      return false;
    }
  }

  const harcamaEkle = (yeni) => harcamaIstegi("POST", "/expenses", yeni);
  const harcamaGuncelle = (id, veri) => harcamaIstegi("PUT", `/expenses/${id}`, veri);
  const harcamaSil = (id) => harcamaIstegi("DELETE", `/expenses/${id}`);

  if (!token) {
    return <GirisEkrani onGiris={girisYap} />;
  }

  const SayfaIkonu = BASLIKLAR[sayfa].ikon;
  const baslik =
    sayfa === "panel" && kullanici?.ad ? `Merhaba ${kullanici.ad} 👋` : BASLIKLAR[sayfa].baslik;

  return (
    <Yerlesim aktifSayfa={sayfa} onSayfaDegistir={setSayfa} onCikis={cikisYap}>
      <header className="sayfa-baslik">
        <span className={`ikon-kutu buyuk ikon-${sayfa}`}>
          <SayfaIkonu size={24} />
        </span>
        <div>
          <h1>{baslik}</h1>
          <p>{BASLIKLAR[sayfa].alt}</p>
        </div>
      </header>

      {hata && <p className="mesaj mesaj-hata">{hata}</p>}

      {sayfa === "panel" && (
        <Panel
          apiAdresi={API_ADRESI}
          token={token}
          onCikis={cikisYap}
          harcamalar={harcamalar}
          onSayfaDegistir={setSayfa}
        />
      )}

      {sayfa === "harcamalar" && (
        <>
          <OzetKartlari harcamalar={harcamalar} />
          <HarcamaFormu onEkle={harcamaEkle} />
          <HarcamaListesi harcamalar={harcamalar} onGuncelle={harcamaGuncelle} onSil={harcamaSil} />
        </>
      )}

      {sayfa === "urunler" && <UrunlerSayfasi apiAdresi={API_ADRESI} token={token} onCikis={cikisYap} />}

      {sayfa === "enflasyon" && <EnflasyonSayfasi apiAdresi={API_ADRESI} token={token} onCikis={cikisYap} />}

      {sayfa === "profil" &&
        (kullanici ? (
          <ProfilSayfasi
            apiAdresi={API_ADRESI}
            token={token}
            kullanici={kullanici}
            onGuncelle={setKullanici}
            onHesapSilindi={cikisYap}
          />
        ) : (
          <p className="bos">Yükleniyor…</p>
        ))}
    </Yerlesim>
  );
}

export default App;