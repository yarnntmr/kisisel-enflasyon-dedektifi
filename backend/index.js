import express from "express";
import cors from "cors";
import { pool } from "./db.js";

const app = express();
app.use(cors());
app.use(express.json());

app.get("/api/health", (req, res) => {
  res.json({ durum: "Mutfak çalışıyor" });
});

app.get("/api/categories", async (req, res) => {
  const sonuc = await pool.query(
    "SELECT id, slug, name, official_group_code FROM categories ORDER BY id"
  );
  res.json(sonuc.rows);
});
app.get("/api/expenses", async (req, res) => {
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
    [1]
  );
  res.json(sonuc.rows);
});

app.post("/api/expenses", async (req, res) => {
  const { tarih, kategori, tutar } = req.body;

  try {
    const sonuc = await pool.query(
      `INSERT INTO expenses (user_id, category_id, amount, expense_date)
       VALUES ($1, (SELECT id FROM categories WHERE slug = $2), $3, $4)
       RETURNING id`,
      [1, kategori, tutar, tarih]
    );
    res.status(201).json({ id: sonuc.rows[0].id, tarih, kategori, tutar: Number(tutar) });
  } catch (hata) {
    res.status(400).json({ hata: "Harcama kaydedilemedi" });
  }
});

const port = process.env.PORT || 3001;
app.listen(port, () => {
  console.log(`Mutfak http://localhost:${port} adresinde çalışıyor`);
});