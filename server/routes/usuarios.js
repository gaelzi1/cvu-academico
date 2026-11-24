/* =====================================================================
   /api/usuarios — gestión de cuentas (solo administradores)
   ---------------------------------------------------------------------
   Una "cuenta" (tabla usuario) es lo que permite entrar a la
   administración: correo, contraseña y perfil (admin o investigador).
   Es distinta del "investigador" (tabla investigador), que es la persona
   cuyo CVU se publica. Una cuenta de perfil investigador está ligada a
   un investigador mediante id_investigador.

   El admin crea la cuenta y el servidor genera una contraseña temporal que se muestra UNA vez;
   la persona debe cambiarla al entrar por primera vez.
   ===================================================================== */
import { Router } from "express";
import { pool } from "../db.js";
import { requiereAdmin, hashPassword, passwordTemporal, normalizarCorreo } from "../auth.js";
import { HttpError, ah } from "../http.js";

const ROLES = ["admin", "investigador"];
// Convierte el :id de la URL en número entero positivo, o responde 400
const usuarioId = (v) => {
  const n = Number(v);
  if (!Number.isInteger(n) || n < 1) throw new HttpError(400, "Usuario inválido");
  return n;
};

// Valida correo, rol e investigador ligado; devuelve [correo, rol, id_investigador]
async function datosUsuario(b) {
  const correo = normalizarCorreo(b.correo);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) throw new HttpError(400, "Escriba un correo válido");
  if (!ROLES.includes(b.rol)) throw new HttpError(400, "Perfil inválido");
  let inv = null; // los admin no van ligados a ningún investigador
  if (b.rol === "investigador") {
    inv = Number(b.id_investigador);
    if (!Number.isInteger(inv) || inv < 1) throw new HttpError(400, "Elija el investigador de esta cuenta");
    // SELECT 1 ... solo comprueba si existe la fila (no importa su contenido)
    const [[existe]] = await pool.query("SELECT 1 FROM investigador WHERE id_investigador = ?", [inv]);
    if (!existe) throw new HttpError(400, "El investigador elegido no existe");
  }
  return [correo, b.rol, inv];
}

// Traduce los UNIQUE de la tabla a mensajes claros
// (UNIQUE = regla de la BD que impide dos filas con el mismo valor en una columna)
function duplicado(e) {
  if (e.code !== "ER_DUP_ENTRY") return e; // otro tipo de error: se devuelve sin cambios
  return new HttpError(400, /uq_usuario_inv/.test(e.sqlMessage)
    ? "Ese investigador ya tiene una cuenta"
    : "Ya existe una cuenta con ese correo");
}

// Evita quedarse sin administradores activos (o quitarse el acceso a uno mismo).
// { rol, activo, borrar = false } recibe un objeto y saca esas tres propiedades
// (borrar vale false si no se manda).
async function protegerAdmins(req, id, { rol, activo, borrar = false }) {
  const pierdeAdmin = borrar || rol !== "admin" || !activo;
  if (!pierdeAdmin) return; // el cambio no le quita poderes de admin a nadie
  if (id === req.usuario.id)
    throw new HttpError(400, borrar ? "No puede eliminar su propia cuenta" : "No puede quitarse a sí mismo el perfil de administrador ni desactivarse");
  // ¿Cuántos admin activos quedarían sin contar a este? (<> significa "distinto de")
  const [[{ n }]] = await pool.query(
    "SELECT COUNT(*) AS n FROM usuario WHERE rol = 'admin' AND activo = 1 AND id_usuario <> ?",
    [id]
  );
  if (n === 0) throw new HttpError(400, "Debe quedar al menos un administrador activo");
}

const router = Router();
router.use(requiereAdmin); // todas las rutas de este archivo exigen perfil admin

// GET /api/usuarios
// Lista de cuentas con el nombre del investigador ligado (si lo hay)
router.get("/", ah(async (_req, res) => {
  const [rows] = await pool.query(
    `SELECT u.id_usuario AS id, u.correo, u.rol, u.id_investigador, u.debe_cambiar, u.activo, u.created_at,
            CONCAT_WS(' ', v.nombre, v.apellido_paterno, v.apellido_materno) AS investigador
     FROM usuario u
     LEFT JOIN investigador v ON v.id_investigador = u.id_investigador
     ORDER BY u.rol, u.correo`
  );
  // MySQL guarda verdadero/falso como 1/0; se convierten a true/false
  res.json(rows.map((r) => ({ ...r, debe_cambiar: Boolean(r.debe_cambiar), activo: Boolean(r.activo) })));
}));

// POST /api/usuarios
// Alta de cuenta: responde la contraseña temporal para que el admin se la entregue a la persona
router.post("/", ah(async (req, res) => {
  const datos = await datosUsuario(req.body);
  const password = passwordTemporal();
  try {
    const [r] = await pool.query(
      "INSERT INTO usuario (correo, rol, id_investigador, password_hash, debe_cambiar) VALUES (?, ?, ?, ?, 1)",
      [...datos, await hashPassword(password)]
    );
    res.status(201).json({ id: r.insertId, password });
  } catch (e) {
    throw duplicado(e);
  }
}));

// PUT /api/usuarios/:id
// Edición de cuenta: correo, perfil, investigador ligado y activar/desactivar
router.put("/:id", ah(async (req, res) => {
  const id = usuarioId(req.params.id);
  const [correo, rol, inv] = await datosUsuario(req.body);
  const activo = req.body.activo !== false; // si no se envía, la cuenta queda activa
  await protegerAdmins(req, id, { rol, activo });
  try {
    const [r] = await pool.query(
      "UPDATE usuario SET correo = ?, rol = ?, id_investigador = ?, activo = ? WHERE id_usuario = ?",
      [correo, rol, inv, activo, id]
    );
    if (r.affectedRows === 0) throw new HttpError(404, "Cuenta no encontrada");
  } catch (e) {
    throw duplicado(e);
  }
  res.status(204).end();
}));

// POST /api/usuarios/:id/restablecer
// Genera otra contraseña temporal (p. ej. si la olvidó) y cierra sus sesiones abiertas
router.post("/:id/restablecer", ah(async (req, res) => {
  const id = usuarioId(req.params.id);
  const password = passwordTemporal();
  const [r] = await pool.query(
    "UPDATE usuario SET password_hash = ?, debe_cambiar = 1, version_sesion = version_sesion + 1 WHERE id_usuario = ?",
    [await hashPassword(password), id]
  );
  if (r.affectedRows === 0) throw new HttpError(404, "Cuenta no encontrada");
  res.json({ password });
}));

// DELETE /api/usuarios/:id
// Borra solo la cuenta de acceso; el investigador y su CVU se conservan
router.delete("/:id", ah(async (req, res) => {
  const id = usuarioId(req.params.id);
  await protegerAdmins(req, id, { borrar: true });
  const [r] = await pool.query("DELETE FROM usuario WHERE id_usuario = ?", [id]);
  if (r.affectedRows === 0) throw new HttpError(404, "Cuenta no encontrada");
  res.status(204).end();
}));

export default router;
