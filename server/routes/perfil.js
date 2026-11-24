/* =====================================================================
   /api/perfil/:id — perfil público
   ---------------------------------------------------------------------
   Devuelve el investigador y todas sus secciones (proyectos, docencia,
   tesis, etc.) en una sola respuesta, para que la página del perfil no
   tenga que hacer una petición por cada sección.
   ===================================================================== */
import { Router } from "express";
import { pool } from "../db.js";
import { HttpError, ah, invId } from "../http.js";
import { INV_SELECT, buildSelect } from "../consultas.js";
import { TABLES } from "../tables.js";

const router = Router();

// GET /api/perfil/7  ->  { investigador: {...}, secciones: { docencia: [...], tesis_dirigida: [...], ... } }
router.get("/:id", ah(async (req, res) => {
  const id = invId(req.params.id);
  // [[investigador]]: query devuelve [filas, info]; de filas se toma la primera
  const [[investigador]] = await pool.query(`${INV_SELECT} WHERE v.id_investigador = ?`, [id]);
  if (!investigador) throw new HttpError(404, "Investigador no encontrado");
  // Una consulta por cada tabla de tables.js, en paralelo: { tabla: filas[] }
  const secciones = {};
  // Object.entries(obj) convierte { a: 1, b: 2 } en [["a", 1], ["b", 2]].
  // Promise.all espera a que TODAS las consultas terminen; se lanzan a la vez (más rápido
  // que una tras otra).
  await Promise.all(
    Object.entries(TABLES).map(async ([tabla, def]) => {
      const [rows] = await pool.query(buildSelect(tabla, def), [id]);
      secciones[tabla] = rows;
    })
  );
  res.json({ investigador, secciones });
}));

export default router;
