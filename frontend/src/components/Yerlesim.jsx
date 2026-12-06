import { House, Receipt, ShoppingBasket, TrendingUp, LogOut, UserRound } from "lucide-react";
import Logo from "./Logo";

const MENU = [
  { ad: "panel", etiket: "Panel", ikon: House },
  { ad: "harcamalar", etiket: "Harcamalar", ikon: Receipt },
  { ad: "urunler", etiket: "Ürünler", ikon: ShoppingBasket },
  { ad: "enflasyon", etiket: "Enflasyon", ikon: TrendingUp },
  { ad: "profil", etiket: "Profil", ikon: UserRound },
];

function Yerlesim({ aktifSayfa, onSayfaDegistir, onCikis, children }) {
  return (
    <div className="yerlesim">
      <nav className="menu">
        <div className="menu-logo">
          <Logo />
        </div>

        <ul className="menu-liste">
          {MENU.map((m) => {
            const Ikon = m.ikon;
            return (
              <li key={m.ad}>
                <button
                  className={aktifSayfa === m.ad ? "menu-oge aktif" : "menu-oge"}
                  onClick={() => onSayfaDegistir(m.ad)}
                >
                  <span className={`ikon-kutu ikon-${m.ad}`}>
                    <Ikon size={18} />
                  </span>
                  <span>{m.etiket}</span>
                </button>
              </li>
            );
          })}
          <li>
            <button className="menu-oge cikis-oge" onClick={onCikis}>
              <span className="ikon-kutu ikon-cikis">
                <LogOut size={18} />
              </span>
              <span>Çıkış</span>
            </button>
          </li>
        </ul>
      </nav>

      <main className="icerik">
        <div className="icerik-ic">{children}</div>
      </main>
    </div>
  );
}

export default Yerlesim;