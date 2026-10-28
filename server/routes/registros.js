// /api/:tabla — CRUD genérico de las secciones del CVU (lista blanca en tables.js).
// Se monta al final porque "/:tabla" captura cualquier ruta de /api.
import { Router } from "express";
import { pool, enTransaccion } from "../db.js";
import { requiereAdmin } from "../auth.js";
import { HttpError, ah, invId, regId } from "../http.js";
import { buildSelect, valoresFila } from "../consultas.js";
import { TABLES } from "../tables.js";

const getDef = (req) => {
  const def = TABLES[req.params.tabla];
  if (!def) throw new HttpError(404, "Tabla no encontrada");
  return def;
};

const router = Router();

router.get("/:tabla", ah(async (req, res) => {
  const def = getDef(req);
  const [rows] = await pool.query(buildSelect(req.params.tabla, def), [invId(req.query.investigador)]);
  res.json(rows);
}));

router.post("/:tabla", requiereAdmin, ah(async (req, res) => {
  const def = getDef(req);
  const inv = invId(req.body.investigador);
  const id = await enTransaccion(async (conn) => {
    const cols = ["id_investigador", ...def.cols];
    const [r] = await conn.query(
      `INSERT INTO ${req.params.tabla} (${cols.join(", ")}) VALUES (${cols.map(() => "?").join(", ")})`,
      [inv, ...(await valoresFila(conn, def, req.body.valores))]
    );
    return r.insertId;
  });
  res.status(201).json({ id });
}));

router.put("/:tabla/:id", requiereAdmin, ah(async (req, res) => {
  const def = getDef(req);
  const id = regId(req.params.id);
  const inv = invId(req.body.investigador);
  await enTransaccion(async (conn) => {
    const [r] = await conn.query(
      `UPDATE ${req.params.tabla} SET ${def.cols.map((c) => `${c} = ?`).join(", ")}
       WHERE ${def.pk} = ? AND id_investigador = ?`,
      [...(await valoresFila(conn, def, req.body.valores)), id, inv]
    );
    if (r.affectedRows === 0) throw new HttpError(404, "Registro no encontrado");
  });
  res.status(204).end();
}));

router.delete("/:tabla/:id", requiereAdmin, ah(async (req, res) => {
  const def = getDef(req);
  const [r] = await pool.query(`DELETE FROM ${req.params.tabla} WHERE ${def.pk} = ? AND id_investigador = ?`, [
    regId(req.params.id),
    invId(req.query.investigador),
  ]);
  if (r.affectedRows === 0) throw new HttpError(404, "Registro no encontrado");
  res.status(204).end();
}));

export default router;
