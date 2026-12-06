import { useId } from "react";

/*
  Enflasyon Dedektifi: hareketli SVG logo
  - Büyüteç halkası = harcama sepetinin dilimleri
  - Mercekteki çubuk = gizli küçülme (paket daralıyor)
  - Çizgi = kişisel enflasyon trendi
  sahne = true  → giriş ekranı: büyük, sürekli hareketli
  sahne = false → menü: küçük, sadece üzerine gelince hareketli
*/
function Logo({ sahne = false, yaziGoster = true, acik = false, onClick }) {
  // Sayfada iki logo olabilir; kırpma alanlarının adları çakışmasın
  const kirpmaId = "mercek-" + useId().replace(/[^a-zA-Z0-9]/g, "");

  const siniflar = [
    "dlogo",
    sahne ? "dlogo-sahne" : "dlogo-menu",
    acik ? "dlogo-acik" : "",
    onClick ? "dlogo-tiklanir" : "",
  ].join(" ");

  return (
    <div className={siniflar} onClick={onClick} role="img" aria-label="Enflasyon Dedektifi logosu">
      <svg
        className="dlogo-amblem"
        width={sahne ? 300 : 50}
        height={sahne ? 300 : 50}
        viewBox={sahne ? "-36 -36 160 160" : "0 0 96 96"}
        fill="none"
        aria-hidden="true"
      >
        <defs>
          <clipPath id={kirpmaId}>
            <circle cx="44" cy="44" r="25" />
          </clipPath>
        </defs>

        {/* Sadece sahnede: arka plan dairesi ve yörüngeler */}
        {sahne && (
          <g>
            <circle className="arka-daire" cx="44" cy="44" r="66" />
            <circle className="arka-nefes" cx="44" cy="44" r="66" />
            <circle className="arka-yorunge" cx="44" cy="44" r="56" />

            {/* Her yörünge: görünmez bir çember + üstünde bir nokta */}
            <g className="yorunge yorunge-1">
              <circle cx="44" cy="44" r="56" className="gorunmez" />
              <circle cx="44" cy="-12" r="3.2" className="yorunge-nokta" />
            </g>
            <g className="yorunge yorunge-2">
              <circle cx="44" cy="44" r="56" className="gorunmez" />
              <circle cx="100" cy="44" r="2.6" className="yorunge-nokta" />
            </g>
            <g className="yorunge yorunge-3">
              <circle cx="44" cy="44" r="56" className="gorunmez" />
              <circle cx="44" cy="100" r="2.2" className="yorunge-nokta" />
            </g>
          </g>
        )}

        {/* Büyüteç: sahnede havada süzülür */}
        <g className="dlogo-govde">
          <line className="dlogo-sap" x1="64" y1="64" x2="84" y2="84" />
          <line className="dlogo-sap-ic" x1="67" y1="67" x2="81" y2="81" />

          <circle className="dlogo-mercek" cx="44" cy="44" r="27" />

          {/* Harcama sepeti halkası: 3 dilim */}
          <g className="dlogo-halka">
            <circle className="halka-zemin" cx="44" cy="44" r="28" />
            <circle className="halka-dilim dilim-1" cx="44" cy="44" r="28" strokeDasharray="68 176" strokeDashoffset="15" />
            <circle className="halka-dilim dilim-2" cx="44" cy="44" r="28" strokeDasharray="44 176" strokeDashoffset="-62" />
            <circle className="halka-dilim dilim-3" cx="44" cy="44" r="28" strokeDasharray="36 176" strokeDashoffset="-116" />
          </g>

          {/* Mercek içi: dışarı taşan kırpılır */}
          <g clipPath={`url(#${kirpmaId})`}>
            <rect className="dlogo-tarayici" x="38" y="16" width="12" height="56" />
            <rect className="kuculme-zemin" x="29" y="28" width="24" height="5" rx="2.5" />
            <rect className="kuculme-dolu" x="29" y="28" width="22" height="5" rx="2.5" />
            <path className="dlogo-trend" d="M 27 57 L 38 50 L 49 47 L 61 38" />
            <circle className="dlogo-tepe" cx="61" cy="38" r="3.4" />
          </g>

          {/* Sadece sahnede: tepe dalgası ve uçan yüzdeler */}
          {sahne && (
            <>
              <circle className="dlogo-dalga" cx="61" cy="38" r="3" />
              <text className="ucan-yuzde y-1" x="66" y="30">%</text>
              <text className="ucan-yuzde y-2" x="72" y="36">%</text>
              <text className="ucan-yuzde y-3" x="62" y="26">%</text>
            </>
          )}
        </g>
      </svg>

      {yaziGoster && (
        <span className="dlogo-yazi">
          <span className="dlogo-ust">Enflasyon</span>
          <span className="dlogo-alt">Dedektifi</span>
        </span>
      )}
    </div>
  );
}

export default Logo;