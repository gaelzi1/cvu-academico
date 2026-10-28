// /api/catalogos — catálogos leídos de la BD
import { Router } from "express";
import { pool } from "../db.js";
import { ah } from "../http.js";

const router = Router();

// Devuelve { "Categoría": ["Tipo 1", "Tipo 2"], ... }
router.get("/divulgacion", ah(async (_req, res) => {
  const [rows] = await pool.query(
    `SELECT c.nombre AS categoria, t.nombre AS tipo
     FROM cat_categoria_divulgacion c
     LEFT JOIN cat_tipo_divulgacion t ON t.id_categoria = c.id_categoria
     ORDER BY c.id_categoria, t.id_tipo`
  );
  const out = {};
  for (const r of rows) {
    out[r.categoria] ??= [];
    if (r.tipo) out[r.categoria].push(r.tipo);
  }
  res.json(out);
}));

export default router;
