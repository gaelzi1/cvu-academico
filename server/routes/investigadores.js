// /api/investigadores — alta, consulta, edición y baja de investigadores
import { Router } from "express";
import { pool } from "../db.js";
import { requiereAdmin, requiereSesion, verificarPermiso } from "../auth.js";
import { HttpError, ah, invId, urlSegura } from "../http.js";
import { INV_SELECT, resolverRef } from "../consultas.js";
import { normalizarOrcid, orcidValido } from "../orcid.js";

// Niveles válidos del SNII (deben coincidir con el ENUM `snii` de la tabla investigador)
const SNII = ["Candidato/a", "Nivel I", "Nivel II", "Nivel III", "Emérito/a"];

// Valida el cuerpo y devuelve los valores en el orden de las columnas
async function datosInvestigador(b) {
  if (!b.nombre?.trim() || !b.apellido_paterno?.trim() || !b.correo?.trim())
    throw new HttpError(400, "Nombre, apellido paterno y correo son obligatorios");
  if (b.snii && !SNII.includes(b.snii)) throw new HttpError(400, "Nivel SNII inválido");
  const t = (v) => (v?.trim() ? v.trim() : null); // texto opcional: vacío -> NULL
  const orcid = normalizarOrcid(b.orcid);
  if (!orcid || !orcidValido(orcid))
    throw new HttpError(400, "El ORCID iD es obligatorio y debe ser válido (formato 0000-0000-0000-0000)");
  // Confirma que exista en ORCID; si ORCID no responde, no se bloquea el guardado
  try {
    const r = await fetch(`https://pub.orcid.org/v3.0/${orcid}/person`, {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(8000),
    });
    if (r.status === 404) throw new HttpError(400, "Ese ORCID iD no existe en orcid.org");
  } catch (e) {
    if (e instanceof HttpError) throw e;
  }
  // La institución llega como nombre; se convierte en id (y se crea en el catálogo si es nueva)
  const inst = t(b.institucion);
  // El orden debe coincidir con las columnas del INSERT y del UPDATE de abajo
  return [
    b.nombre.trim(), b.apellido_paterno.trim(), t(b.apellido_materno),
    b.correo.trim(), t(b.telefono), t(b.snii), t(b.breve_semblanza), urlSegura(t(b.foto_url), "La URL de la foto"),
    inst ? await resolverRef(pool, "id_institucion", inst) : null,
    orcid,
  ];
}

const router = Router();

// Lista pública de investigadores (la usa el directorio y el selector de la administración)
router.get("/", ah(async (_req, res) => {
  const [rows] = await pool.query(`${INV_SELECT} ORDER BY v.id_investigador`);
  res.json(rows);
}));

// Alta de investigador: solo administradores
router.post("/", requiereAdmin, ah(async (req, res) => {
  const [r] = await pool.query(
    `INSERT INTO investigador
       (nombre, apellido_paterno, apellido_materno, correo, telefono, snii,
        breve_semblanza, foto_url, id_institucion, orcid)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    await datosInvestigador(req.body)
  );
  res.status(201).json({ id: r.insertId });
}));

// El admin edita a cualquiera; el investigador, solo sus propios datos
router.put("/:id", requiereSesion, ah(async (req, res) => {
  const id = invId(req.params.id);
  verificarPermiso(req, id);
  const [r] = await pool.query(
    `UPDATE investigador
     SET nombre=?, apellido_paterno=?, apellido_materno=?, correo=?, telefono=?,
         snii=?, breve_semblanza=?, foto_url=?, id_institucion=?, orcid=?
     WHERE id_investigador=?`,
    [...(await datosInvestigador(req.body)), id]
  );
  if (r.affectedRows === 0) throw new HttpError(404, "Investigador no encontrado");
  res.status(204).end();
}));

// Elimina al investigador y, por ON DELETE CASCADE, todos sus registros
router.delete("/:id", requiereAdmin, ah(async (req, res) => {
  const [r] = await pool.query("DELETE FROM investigador WHERE id_investigador = ?", [invId(req.params.id)]);
  if (r.affectedRows === 0) throw new HttpError(404, "Investigador no encontrado");
  res.status(204).end();
}));

export default router;
