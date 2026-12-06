import express from "express";
import cors from "cors";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { pool } from "./db.js";
import { gizliKuculmeAnalizi } from "./analiz.js";

const app = express();
app.use(cors());
app.use(express.json());

// ---------- Yardımcı fonksiyon ----------

function tokenUret(kullaniciId) {
  return jwt.sign({ id: kullaniciId }, process.env.JWT_SECRET, { expiresIn: "7d" });
}
function girisGerekli(req, res, next) {
  const baslik = req.headers.authorization || "";
  const token = baslik.replace("Bearer ", "");

  try {
    const veri = jwt.verify(token, process.env.JWT_SECRET);
    req.kullaniciId = veri.id;
    next();
  } catch {
    res.status(401).json({ hata: "Giriş yapmanız gerekiyor" });
  }
}

// ---------- Kontrol ----------

app.get("/api/health", (req, res) => {
  res.json({ durum: "Mutfak çalışıyor" });
});

// ---------- Kayıt ve giriş ----------

// Kayıt ol
app.post("/api/auth/register", async (req, res) => {
  const { ad, email, password, sifreTekrar, city, kvkkOnay } = req.body;
  const temizAd = (ad || "").trim();
  const temizEmail = (email || "").trim();

  // 1. Doğrulama: frontend kontrol etse bile sunucu da kontrol eder
  if (temizAd.length < 2) {
    return res.status(400).json({ hata: "Lütfen adını yaz." });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(temizEmail)) {
    return res.status(400).json({ hata: "Geçerli bir e-posta adresi yaz." });
  }
  if (!password || password.length < 8) {
    return res.status(400).json({ hata: "Şifre en az 8 karakter olmalı." });
  }
  if (password !== sifreTekrar) {
    return res.status(400).json({ hata: "Şifreler aynı değil." });
  }
  if (kvkkOnay !== true) {
    return res.status(400).json({ hata: "Devam etmek için aydınlatma metnini onaylaman gerekiyor." });
  }

  // 2. Kaydet
  try {
    const sifreHash = await bcrypt.hash(password, 10);
    const sonuc = await pool.query(
      `INSERT INTO users (name, email, password_hash, city, kvkk_consent_at)
       VALUES ($1, $2, $3, $4, NOW())
       RETURNING id`,
      [temizAd, temizEmail, sifreHash, city || null]
    );
    res.status(201).json({ token: tokenUret(sonuc.rows[0].id) });
  } catch (hata) {
    if (hata.code === "23505") {
      return res.status(409).json({ hata: "Bu e-posta ile zaten bir hesap var." });
    }
    console.error(hata);
    res.status(500).json({ hata: "Kayıt yapılamadı." });
  }
});

app.post("/api/auth/login", async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ hata: "E-posta ve şifre gerekli" });
  }

  const sonuc = await pool.query(
    "SELECT id, password_hash FROM users WHERE email = $1",
    [email.toLowerCase().trim()]
  );
  const kullanici = sonuc.rows[0];
  const dogruMu = kullanici && (await bcrypt.compare(password, kullanici.password_hash));

  if (!dogruMu) {
    return res.status(401).json({ hata: "E-posta veya şifre hatalı" });
  }

  res.json({ token: tokenUret(kullanici.id) });
});

// ---------- Kategoriler ----------

app.get("/api/categories", async (req, res) => {
  const sonuc = await pool.query(
    "SELECT id, slug, name, official_group_code FROM categories ORDER BY id"
  );
  res.json(sonuc.rows);
});

// ---------- Harcamalar ----------

// ---------- Harcamalar (giriş gerekli) ----------

app.get("/api/expenses", girisGerekli, async (req, res) => {
  const sonuc = await pool.query(
    `SELECT
       e.id,
       TO_CHAR(e.expense_date, 'YYYY-MM-DD') AS tarih,
       c.slug AS kategori,
       e.amount::float AS tutar
     FROM expenses e
     JOIN categories c ON e.category_id = c.id
     WHERE e.user_id = $1
     ORDER BY e.expense_date DESC, e.id DESC`,
    [req.kullaniciId]
  );
  res.json(sonuc.rows);
});

app.post("/api/expenses", girisGerekli, async (req, res) => {
  const { tarih, kategori, tutar } = req.body;

  try {
    const sonuc = await pool.query(
      `INSERT INTO expenses (user_id, category_id, amount, expense_date)
       VALUES ($1, (SELECT id FROM categories WHERE slug = $2), $3, $4)
       RETURNING id`,
      [req.kullaniciId, kategori, tutar, tarih]
    );
    res.status(201).json({ id: sonuc.rows[0].id, tarih, kategori, tutar: Number(tutar) });
  } catch (hata) {
    res.status(400).json({ hata: "Harcama kaydedilemedi" });
  }
});
// ---------- Ürün fiyat kayıtları (giriş gerekli) ----------

app.get("/api/price-records", girisGerekli, async (req, res) => {
  const sonuc = await pool.query(
    `SELECT
       r.id,
       TO_CHAR(r.record_date, 'YYYY-MM-DD') AS tarih,
       p.brand AS marka,
       p.name AS "urunAdi",
       p.variant AS cesit,
       p.unit_type AS birim,
       r.quantity::float AS miktar,
       r.price::float AS fiyat
     FROM price_records r
     JOIN products p ON r.product_id = p.id
     WHERE p.user_id = $1
     ORDER BY r.record_date DESC, r.id DESC`,
    [req.kullaniciId]
  );
  res.json(sonuc.rows);
});

app.post("/api/price-records", girisGerekli, async (req, res) => {
  const { marka, urunAdi, cesit, birim, kategori, miktar, fiyat, tarih, magaza } = req.body;

  if (!marka || !urunAdi || !cesit) {
    return res.status(400).json({ hata: "Marka, ürün adı ve çeşit gerekli" });
  }

  const temizle = (yazi) => String(yazi).trim().toLocaleLowerCase("tr-TR");

  try {
    // 1. Ürünü bul ya da oluştur
    const urun = await pool.query(
      `INSERT INTO products (user_id, category_id, brand, name, variant, unit_type)
       VALUES ($1, (SELECT id FROM categories WHERE slug = $2), $3, $4, $5, $6)
       ON CONFLICT (user_id, brand, name, variant, unit_type)
       DO UPDATE SET brand = EXCLUDED.brand
       RETURNING id`,
      [req.kullaniciId, kategori, temizle(marka), temizle(urunAdi), temizle(cesit), birim]
    );
    const urunId = urun.rows[0].id;

    // 2. Bir önceki fiyat kaydını bul
    const onceki = await pool.query(
      `SELECT price::float AS fiyat, quantity::float AS miktar
       FROM price_records
       WHERE product_id = $1 AND record_date <= $2
       ORDER BY record_date DESC, id DESC
       LIMIT 1`,
      [urunId, tarih]
    );

    // 3. Yeni fiyat kaydını kaydet
    await pool.query(
      `INSERT INTO price_records (product_id, record_date, store, price, quantity)
       VALUES ($1, $2, $3, $4, $5)`,
      [urunId, tarih, magaza || null, fiyat, miktar]
    );

    // 4. Önceki kayıt varsa analiz et
    let analiz = null;
    if (onceki.rows.length > 0) {
      const eski = onceki.rows[0];
      analiz = gizliKuculmeAnalizi(eski, { fiyat: Number(fiyat), miktar: Number(miktar) });
      analiz.oncekiMiktar = eski.miktar;
    }

    // 5. Sonucu gönder
    res.status(201).json({ analiz: analiz });
  } catch (hata) {
    res.status(400).json({ hata: "Fiyat kaydı eklenemedi" });
  }
});
// ---------- Kişisel enflasyon (giriş gerekli) ----------

app.get("/api/inflation", girisGerekli, async (req, res) => {
  const resmi = await pool.query(
    `SELECT TO_CHAR(period, 'YYYY-MM') AS donem, annual_change::float AS yillik
     FROM official_cpi
     WHERE group_code = '00'
     ORDER BY period DESC
     LIMIT 1`
  );

  if (resmi.rows.length === 0) {
    return res.status(404).json({ hata: "Resmi enflasyon verisi bulunamadı" });
  }

  const sonuc = await pool.query(
    `WITH harcamalar AS (
       SELECT
         c.name AS kategori,
         COALESCE(c.official_group_code, '00') AS grup_kodu,
         SUM(e.amount) AS tutar
       FROM expenses e
       JOIN categories c ON e.category_id = c.id
       WHERE e.user_id = $1
       GROUP BY c.name, c.official_group_code
     ),
     genel AS (
       SELECT SUM(tutar) AS genel_toplam FROM harcamalar
     )
     SELECT
       h.kategori,
       (100 * h.tutar / g.genel_toplam)::float AS agirlik,
       o.annual_change::float AS fiyat_degisimi,
       (h.tutar / g.genel_toplam * o.annual_change)::float AS katki
     FROM harcamalar h
     CROSS JOIN genel g
     JOIN official_cpi o
       ON o.group_code = h.grup_kodu
      AND o.period = (SELECT MAX(period) FROM official_cpi)
     ORDER BY katki DESC`,
    [req.kullaniciId]
  );

  const kisisel = sonuc.rows.reduce((toplam, satir) => toplam + satir.katki, 0);

  res.json({
    donem: resmi.rows[0].donem,
    resmi: resmi.rows[0].yillik,
    kisisel: kisisel,
    kategoriler: sonuc.rows,
  });
});
// ---------- Gizli küçülme uyarıları (giriş gerekli) ----------

app.get("/api/shrinkflation", girisGerekli, async (req, res) => {
  const sonuc = await pool.query(
    `WITH kayitlar AS (
       SELECT
         p.brand, p.name, p.variant, p.unit_type,
         r.record_date, r.price, r.quantity,
         LAG(r.price) OVER pencere AS onceki_fiyat,
         LAG(r.quantity) OVER pencere AS onceki_miktar
       FROM price_records r
       JOIN products p ON r.product_id = p.id
       WHERE p.user_id = $1
       WINDOW pencere AS (PARTITION BY r.product_id ORDER BY r.record_date, r.id)
     )
     SELECT
       brand AS marka,
       name AS "urunAdi",
       variant AS cesit,
       unit_type AS birim,
       TO_CHAR(record_date, 'YYYY-MM-DD') AS tarih,
       onceki_miktar::float AS "oncekiMiktar",
       quantity::float AS miktar,
       (((price / quantity) / (onceki_fiyat / onceki_miktar) - 1) * 100)::float AS "birimDegisim",
       ((price / onceki_fiyat - 1) * 100)::float AS "etiketDegisim"
     FROM kayitlar
     WHERE onceki_miktar IS NOT NULL
       AND quantity < onceki_miktar
       AND price / quantity > onceki_fiyat / onceki_miktar
     ORDER BY record_date DESC`,
    [req.kullaniciId]
  );

  const uyarilar = sonuc.rows.map((u) => ({
    ...u,
    gizliArtis: u.birimDegisim - u.etiketDegisim,
  }));

  res.json(uyarilar);
});
// ---------- Enflasyon analizi: aylık seyir + sepet karşılaştırması ----------

app.get("/api/inflation/analysis", girisGerekli, async (req, res) => {
  const agirlikSorgusu = `
    WITH agirlik AS (
      SELECT COALESCE(c.official_group_code, '00') AS grup_kodu, SUM(e.amount) AS tutar
      FROM expenses e
      JOIN categories c ON e.category_id = c.id
      WHERE e.user_id = $1
      GROUP BY COALESCE(c.official_group_code, '00')
    ),
    toplam AS (
      SELECT SUM(tutar) AS genel FROM agirlik
    )`;

  // 1. Her ay için kişisel ve resmi enflasyon
  const gecmis = await pool.query(
    `${agirlikSorgusu}
     SELECT
       TO_CHAR(o.period, 'YYYY-MM') AS donem,
       SUM(a.tutar / t.genel * o.annual_change)::float AS kisisel,
       (SELECT r.annual_change FROM official_cpi r
         WHERE r.group_code = '00' AND r.period = o.period)::float AS resmi
     FROM official_cpi o
     JOIN agirlik a ON o.group_code = a.grup_kodu
     CROSS JOIN toplam t
     GROUP BY o.period
     ORDER BY o.period`,
    [req.kullaniciId]
  );

  // 2. Senin sepetin vs TÜİK sepeti (en son ay)
  const sepet = await pool.query(
    `${agirlikSorgusu}
     SELECT
       o.group_code AS kod,
       (100 * COALESCE(a.tutar, 0) / t.genel)::float AS senin,
       o.weight::float AS tuik,
       o.annual_change::float AS fiyat_degisimi
     FROM official_cpi o
     CROSS JOIN toplam t
     LEFT JOIN agirlik a ON a.grup_kodu = o.group_code
     WHERE o.period = (SELECT MAX(period) FROM official_cpi)
       AND o.group_code <> '00'
     ORDER BY senin DESC, tuik DESC`,
    [req.kullaniciId]
  );

  res.json({ gecmis: gecmis.rows, sepet: sepet.rows });
});
// Her ürünün ilk ve son kaydı arasındaki birim fiyat değişimi (en çok artan 5 ürün)
app.get("/api/products/price-changes", girisGerekli, async (req, res) => {
  try {
    const sonuc = await pool.query(
      `WITH sirali AS (
         SELECT p.id, p.brand, p.name, p.variant, p.unit_type,
                r.record_date, r.price, r.quantity,
                ROW_NUMBER() OVER (PARTITION BY p.id ORDER BY r.record_date ASC,  r.id ASC)  AS ilk_sira,
                ROW_NUMBER() OVER (PARTITION BY p.id ORDER BY r.record_date DESC, r.id DESC) AS son_sira,
                COUNT(*)     OVER (PARTITION BY p.id) AS kayit_sayisi
         FROM products p
         JOIN price_records r ON r.product_id = p.id
         WHERE p.user_id = $1
       )
       SELECT ilk.brand AS marka,
              ilk.name AS "urunAdi",
              ilk.variant AS cesit,
              ilk.unit_type AS birim,
              ilk.kayit_sayisi::int AS "kayitSayisi",
              ilk.price::float AS "ilkFiyat",
              son.price::float AS "sonFiyat",
              (((son.price / son.quantity) / (ilk.price / ilk.quantity) - 1) * 100)::float AS "birimDegisim"
       FROM sirali ilk
       JOIN sirali son ON son.id = ilk.id AND son.son_sira = 1
       WHERE ilk.ilk_sira = 1 AND ilk.kayit_sayisi > 1
       ORDER BY "birimDegisim" DESC
       LIMIT 5`,
      [req.kullaniciId]
    );
    res.json(sonuc.rows);
  } catch (hata) {
    console.error(hata);
    res.status(500).json({ hata: "Fiyat değişimleri alınamadı." });
  }
});
// ---------- Profil ----------

// Kendi bilgilerimi getir
app.get("/api/me", girisGerekli, async (req, res) => {
  try {
    const sonuc = await pool.query(
      `SELECT name AS ad, email, city AS sehir,
              created_at AS "kayitTarihi", kvkk_consent_at AS "kvkkTarihi"
       FROM users WHERE id = $1`,
      [req.kullaniciId]
    );
    if (sonuc.rows.length === 0) {
      return res.status(404).json({ hata: "Kullanıcı bulunamadı." });
    }
    res.json(sonuc.rows[0]);
  } catch (hata) {
    console.error(hata);
    res.status(500).json({ hata: "Bilgiler alınamadı." });
  }
});

// Ad ve şehri güncelle
app.put("/api/me", girisGerekli, async (req, res) => {
  const temizAd = (req.body.ad || "").trim();
  if (temizAd.length < 2) {
    return res.status(400).json({ hata: "Lütfen adını yaz." });
  }
  try {
    const sonuc = await pool.query(
      `UPDATE users SET name = $1, city = $2 WHERE id = $3
       RETURNING name AS ad, email, city AS sehir,
                 created_at AS "kayitTarihi", kvkk_consent_at AS "kvkkTarihi"`,
      [temizAd, req.body.sehir || null, req.kullaniciId]
    );
    res.json(sonuc.rows[0]);
  } catch (hata) {
    console.error(hata);
    res.status(500).json({ hata: "Bilgiler güncellenemedi." });
  }
});

// Şifre değiştir
app.put("/api/me/password", girisGerekli, async (req, res) => {
  const { mevcutSifre, yeniSifre, yeniSifreTekrar } = req.body;
  if (!yeniSifre || yeniSifre.length < 8) {
    return res.status(400).json({ hata: "Yeni şifre en az 8 karakter olmalı." });
  }
  if (yeniSifre !== yeniSifreTekrar) {
    return res.status(400).json({ hata: "Yeni şifreler aynı değil." });
  }
  try {
    const sonuc = await pool.query("SELECT password_hash FROM users WHERE id = $1", [req.kullaniciId]);
    const dogruMu = await bcrypt.compare(mevcutSifre || "", sonuc.rows[0].password_hash);
    if (!dogruMu) {
      return res.status(400).json({ hata: "Mevcut şifren hatalı." });
    }
    const yeniHash = await bcrypt.hash(yeniSifre, 10);
    await pool.query("UPDATE users SET password_hash = $1 WHERE id = $2", [yeniHash, req.kullaniciId]);
    res.json({ mesaj: "Şifren güncellendi." });
  } catch (hata) {
    console.error(hata);
    res.status(500).json({ hata: "Şifre değiştirilemedi." });
  }
});

// Hesabı ve tüm verileri sil
app.delete("/api/me", girisGerekli, async (req, res) => {
  const istemci = await pool.connect();
  try {
    const sonuc = await istemci.query("SELECT password_hash FROM users WHERE id = $1", [req.kullaniciId]);
    const dogruMu = await bcrypt.compare(req.body.sifre || "", sonuc.rows[0].password_hash);
    if (!dogruMu) {
      return res.status(400).json({ hata: "Şifre hatalı." });
    }

    await istemci.query("BEGIN");
    await istemci.query(
      "DELETE FROM price_records WHERE product_id IN (SELECT id FROM products WHERE user_id = $1)",
      [req.kullaniciId]
    );
    await istemci.query("DELETE FROM products WHERE user_id = $1", [req.kullaniciId]);
    await istemci.query("DELETE FROM expenses WHERE user_id = $1", [req.kullaniciId]);
    await istemci.query("DELETE FROM users WHERE id = $1", [req.kullaniciId]);
    await istemci.query("COMMIT");

    res.status(204).end();
  } catch (hata) {
    await istemci.query("ROLLBACK");
    console.error(hata);
    res.status(500).json({ hata: "Hesap silinemedi." });
  } finally {
    istemci.release();
  }
});
// ---------- Harcama düzenleme / silme ----------

// Harcamayı güncelle
app.put("/api/expenses/:id", girisGerekli, async (req, res) => {
  const { tarih, kategori, tutar } = req.body;
  if (!tarih || !kategori || !(Number(tutar) > 0)) {
    return res.status(400).json({ hata: "Tarih, kategori ve sıfırdan büyük bir tutar gerekli." });
  }
  try {
    const sonuc = await pool.query(
      `UPDATE expenses
       SET expense_date = $1,
           amount = $2,
           category_id = (SELECT id FROM categories WHERE slug = $3)
       WHERE id = $4 AND user_id = $5
       RETURNING id`,
      [tarih, tutar, kategori, req.params.id, req.kullaniciId]
    );
    if (sonuc.rowCount === 0) {
      return res.status(404).json({ hata: "Harcama bulunamadı." });
    }
    res.json({ id: sonuc.rows[0].id });
  } catch (hata) {
    if (hata.code === "23502") {
      return res.status(400).json({ hata: "Geçersiz kategori." });
    }
    console.error(hata);
    res.status(500).json({ hata: "Harcama güncellenemedi." });
  }
});

// Harcamayı sil
app.delete("/api/expenses/:id", girisGerekli, async (req, res) => {
  try {
    const sonuc = await pool.query(
      "DELETE FROM expenses WHERE id = $1 AND user_id = $2",
      [req.params.id, req.kullaniciId]
    );
    if (sonuc.rowCount === 0) {
      return res.status(404).json({ hata: "Harcama bulunamadı." });
    }
    res.status(204).end();
  } catch (hata) {
    console.error(hata);
    res.status(500).json({ hata: "Harcama silinemedi." });
  }
});
// ---------- Ürünlerim ----------

// Ürün listesi: en sık kaydedilen en üstte
app.get("/api/products", girisGerekli, async (req, res) => {
  try {
    const sonuc = await pool.query(
      `SELECT p.id,
              p.brand AS marka,
              p.name AS "urunAdi",
              p.variant AS cesit,
              p.unit_type AS birim,
              COUNT(r.id)::int AS "kayitSayisi",
              TO_CHAR(MAX(r.record_date), 'YYYY-MM-DD') AS "sonTarih",
              (ARRAY_AGG(r.price    ORDER BY r.record_date DESC, r.id DESC))[1]::float AS "sonFiyat",
              (ARRAY_AGG(r.quantity ORDER BY r.record_date DESC, r.id DESC))[1]::float AS "sonMiktar"
       FROM products p
       JOIN price_records r ON r.product_id = p.id
       WHERE p.user_id = $1
       GROUP BY p.id
       ORDER BY "kayitSayisi" DESC, "sonTarih" DESC`,
      [req.kullaniciId]
    );
    res.json(sonuc.rows);
  } catch (hata) {
    console.error(hata);
    res.status(500).json({ hata: "Ürünler alınamadı." });
  }
});

// Bir ürünün fiyat geçmişi
app.get("/api/products/:id/history", girisGerekli, async (req, res) => {
  try {
    const sonuc = await pool.query(
      `SELECT r.id,
              TO_CHAR(r.record_date, 'YYYY-MM-DD') AS tarih,
              r.price::float AS fiyat,
              r.quantity::float AS miktar,
              (CASE WHEN p.unit_type = 'adet'
                    THEN r.price / r.quantity
                    ELSE r.price / r.quantity * 100
               END)::float AS "birimFiyat"
       FROM price_records r
       JOIN products p ON p.id = r.product_id
       WHERE r.product_id = $1 AND p.user_id = $2
       ORDER BY r.record_date, r.id`,
      [req.params.id, req.kullaniciId]
    );
    res.json(sonuc.rows);
  } catch (hata) {
    console.error(hata);
    res.status(500).json({ hata: "Fiyat geçmişi alınamadı." });
  }
});

// ---------- Sunucuyu başlat ----------

const port = process.env.PORT || 3001;
app.listen(port, () => {
  console.log(`Mutfak http://localhost:${port} adresinde çalışıyor`);
});