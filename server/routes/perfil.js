// /api/perfil/:id — perfil público: el investigador y todas sus secciones en una sola respuesta
import { Router } from "express";
import { pool } from "../db.js";
import { HttpError, ah, invId } from "../http.js";
import { INV_SELECT, buildSelect } from "../consultas.js";
import { TABLES } from "../tables.js";

const router = Router();

router.get("/:id", ah(async (req, res) => {
  const id = invId(req.params.id);
  const [[investigador]] = await pool.query(`${INV_SELECT} WHERE v.id_investigador = ?`, [id]);
  if (!investigador) throw new HttpError(404, "Investigador no encontrado");
  // Una consulta por cada tabla de tables.js, en paralelo: { tabla: filas[] }
  const secciones = {};
  await Promise.all(
    Object.entries(TABLES).map(async ([tabla, def]) => {
      const [rows] = await pool.query(buildSelect(tabla, def), [id]);
      secciones[tabla] = rows;
    })
  );
  res.json({ investigador, secciones });
}));

export default router;
