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

const port = process.env.PORT || 3001;
app.listen(port, () => {
  console.log(`Mutfak http://localhost:${port} adresinde çalışıyor`);
});