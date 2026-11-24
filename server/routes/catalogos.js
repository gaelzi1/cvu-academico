/* =====================================================================
   /api/catalogos — catálogos leídos de la BD
   ---------------------------------------------------------------------
   - Divulgación: categorías y tipos (listas desplegables del formulario).
   - Instituciones: sugerencias al escribir una institución.
   ===================================================================== */
import { Router } from "express";
import { pool } from "../db.js";
import { ah } from "../http.js";
import { claveNombre, limpiarNombre } from "../consultas.js";

// Grupo de rutas; en server/index.js se monta en /api/catalogos
const router = Router();

// GET /api/catalogos/divulgacion
// Devuelve { "Categoría": ["Tipo 1", "Tipo 2"], ... }
router.get("/divulgacion", ah(async (_req, res) => {
  // Una fila por cada (categoría, tipo). LEFT JOIN: una categoría sin tipos sale con tipo = NULL
  const [rows] = await pool.query(
    `SELECT c.nombre AS categoria, t.nombre AS tipo
     FROM cat_categoria_divulgacion c
     LEFT JOIN cat_tipo_divulgacion t ON t.id_categoria = c.id_categoria
     ORDER BY c.id_categoria, t.id_tipo`
  );
  // Agrupa las filas por categoría
  const out = {};
  for (const r of rows) {
    out[r.categoria] ??= []; // `??=`: si aún no existe la lista de esa categoría, la crea vacía
    if (r.tipo) out[r.categoria].push(r.tipo);
  }
  res.json(out); // envía el objeto como JSON al navegador
}));

// GET /api/catalogos/instituciones
// Devuelve ["Universidad Autónoma de Querétaro", ...] en orden alfabético.
// Los nombres que el servidor considera iguales (mismas letras sin importar acentos, mayúsculas
// ni signos; ver claveNombre) se sugieren una sola vez, con la forma más antigua: la misma que
// usa resolverRef al guardar.
router.get("/instituciones", ah(async (_req, res) => {
  const [rows] = await pool.query("SELECT nombre FROM institucion ORDER BY id_institucion");
  const vistos = new Set();
  const nombres = [];
  for (const { nombre } of rows) {
    const clave = claveNombre(nombre);
    if (!clave || vistos.has(clave)) continue;
    vistos.add(clave);
    nombres.push(limpiarNombre(nombre));
  }
  // localeCompare con "es": orden alfabético en español (la Á junto a la A, la ñ después de la n)
  res.json(nombres.sort((a, b) => a.localeCompare(b, "es", { sensitivity: "base" })));
}));

// `export default` = lo que recibe quien haga `import catalogos from "./routes/catalogos.js"`
export default router;
