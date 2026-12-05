import { Search } from "lucide-react";

function Logo({ acik = false }) {
  return (
    <div className={acik ? "marka marka-acik" : "marka"}>
      <span className="marka-rozet">
        <Search size={20} strokeWidth={2.5} />
      </span>
      <span className="marka-ad">
        <span>Enflasyon</span>
        <span className="marka-vurgu">Dedektifi</span>
      </span>
    </div>
  );
}

export default Logo;