import fs from "fs";
import { pool } from "../db.js";

// Komut satırından gelen bilgiler: dosya yolu ve dönem (ör. 2026-11)
const dosyaYolu = process.argv[2];
const donem = process.argv[3];

function sayiyaCevir(yazi) {
  const sayi = Number(yazi.trim().replace(",", "."));
  if (Number.isNaN(sayi)) {
    throw new Error(`Sayıya çevrilemedi: "${yazi}"`);
  }
  return sayi;
}

async function calistir() {
  if (!dosyaYolu || !/^\d{4}-\d{2}$/.test(donem)) {
    throw new Error("Kullanım: node --env-file=.env scripts/tufe-yukle.js <csv-dosyası> <YYYY-AA>");
  }

  // ---------- 1. EXTRACT: Dosyayı oku ----------
  const metin = fs.readFileSync(dosyaYolu, "utf-8");
  const satirlar = metin.trim().split(/\r?\n/).slice(1);

  // ---------- 2. TRANSFORM: Temizle ve kontrol et ----------
  const kayitlar = satirlar.map((satir, i) => {
    const parcalar = satir.split(";");
    if (parcalar.length !== 6) {
      throw new Error(`${i + 2}. satırda 6 sütun olmalı, ${parcalar.length} tane var`);
    }

    const [kod, ad, agirlik, aylik, yillik, endeks] = parcalar;
    if (!/^\d{2}$/.test(kod.trim())) {
      throw new Error(`${i + 2}. satırdaki kod hatalı: "${kod}"`);
    }

    return {
      kod: kod.trim(),
      ad: ad.trim(),
      agirlik: sayiyaCevir(agirlik),
      aylik: sayiyaCevir(aylik),
      yillik: sayiyaCevir(yillik),
      endeks: sayiyaCevir(endeks),
    };
  });

  const agirlikToplami = kayitlar
    .filter((k) => k.kod !== "00")
    .reduce((toplam, k) => toplam + k.agirlik, 0);

  if (Math.abs(agirlikToplami - 100) > 0.1) {
    throw new Error(`Grup ağırlıklarının toplamı 100 olmalı, ${agirlikToplami} çıktı`);
  }

  // ---------- 3. LOAD: Veritabanına yükle ----------
  const ilkGun = `${donem}-01`;

  for (const k of kayitlar) {
    await pool.query(
      `INSERT INTO official_cpi (group_code, period, weight, monthly_change, annual_change, index_value)
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (group_code, period) DO UPDATE SET
         weight = EXCLUDED.weight,
         monthly_change = EXCLUDED.monthly_change,
         annual_change = EXCLUDED.annual_change,
         index_value = EXCLUDED.index_value`,
      [k.kod, ilkGun, k.agirlik, k.aylik, k.yillik, k.endeks]
    );
  }

  console.log(`✅ ${kayitlar.length} satır yüklendi (${donem}). Ağırlık toplamı: ${agirlikToplami.toFixed(4)}`);
}

try {
  await calistir();
} catch (hata) {
  console.error(`❌ Hata: ${hata.message}`);
  process.exitCode = 1;
} finally {
  await pool.end();
}