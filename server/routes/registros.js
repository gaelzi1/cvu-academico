/* =====================================================================
   /api/:tabla — CRUD genérico de las secciones del CVU
   ---------------------------------------------------------------------
   En lugar de escribir cuatro rutas por cada sección (proyectos, docencia,
   tesis...), estas cuatro rutas sirven para TODAS: el nombre de la tabla
   viene en la URL. Ej.: POST /api/docencia, PUT /api/tesis_dirigida/4.
   Solo se aceptan las tablas de la lista blanca en tables.js.

   Se monta al final (en server/index.js) porque "/:tabla" captura
   cualquier ruta de /api.
   ===================================================================== */
import { Router } from "express";
import { pool, enTransaccion } from "../db.js";
import { requiereSesion, verificarPermiso } from "../auth.js";
import { HttpError, ah, invId, regId } from "../http.js";
import { buildSelect, valoresFila } from "../consultas.js";
import { TABLES } from "../tables.js";

// Busca la definición de la tabla pedida en la lista blanca; si no está, responde 404.
// Esto es lo que hace seguro interpolar req.params.tabla en el SQL de abajo.
const getDef = (req) => {
  const def = TABLES[req.params.tabla];
  if (!def) throw new HttpError(404, "Tabla no encontrada");
  return def;
};

const router = Router();

// GET /api/:tabla?investigador=ID — registros de una sección (público)
// Lo que va después de "?" en la URL se lee con req.query (aquí req.query.investigador)
router.get("/:tabla", ah(async (req, res) => {
  const def = getDef(req);
  const [rows] = await pool.query(buildSelect(req.params.tabla, def), [invId(req.query.investigador)]);
  res.json(rows);
}));

// POST /api/:tabla — body: { investigador, valores: { columna: valor } }
// Va en transacción porque valoresFila puede crear instituciones o países nuevos
// (si el INSERT falla, tampoco quedan esos catálogos creados a medias)
router.post("/:tabla", requiereSesion, ah(async (req, res) => {
  const def = getDef(req);
  const inv = invId(req.body.investigador);
  verificarPermiso(req, inv); // el investigador solo modifica su propio CVU
  const id = await enTransaccion(async (conn) => {
    const cols = ["id_investigador", ...def.cols];
    // Arma "INSERT INTO tabla (col1, col2) VALUES (?, ?)" con tantos ? como columnas
    const [r] = await conn.query(
      `INSERT INTO ${req.params.tabla} (${cols.join(", ")}) VALUES (${cols.map(() => "?").join(", ")})`,
      [inv, ...(await valoresFila(conn, def, req.body.valores))]
    );
    return r.insertId;
  });
  res.status(201).json({ id });
}));

// PUT /api/:tabla/:id — el WHERE incluye id_investigador para que nadie edite
// un registro ajeno cambiando solo el id de la URL
router.put("/:tabla/:id", requiereSesion, ah(async (req, res) => {
  const def = getDef(req);
  const id = regId(req.params.id);
  const inv = invId(req.body.investigador);
  verificarPermiso(req, inv); // el investigador solo modifica su propio CVU
  await enTransaccion(async (conn) => {
    // Arma "SET col1 = ?, col2 = ?, ..."
    const [r] = await conn.query(
      `UPDATE ${req.params.tabla} SET ${def.cols.map((c) => `${c} = ?`).join(", ")}
       WHERE ${def.pk} = ? AND id_investigador = ?`,
      [...(await valoresFila(conn, def, req.body.valores)), id, inv]
    );
    if (r.affectedRows === 0) throw new HttpError(404, "Registro no encontrado");
  });
  res.status(204).end();
}));

// DELETE /api/:tabla/:id?investigador=ID — misma protección que el PUT
router.delete("/:tabla/:id", requiereSesion, ah(async (req, res) => {
  const def = getDef(req);
  const inv = invId(req.query.investigador);
  verificarPermiso(req, inv); // el investigador solo modifica su propio CVU
  const [r] = await pool.query(`DELETE FROM ${req.params.tabla} WHERE ${def.pk} = ? AND id_investigador = ?`, [
    regId(req.params.id),
    inv,
  ]);
  if (r.affectedRows === 0) throw new HttpError(404, "Registro no encontrado");
  res.status(204).end();
}));

export default router;
