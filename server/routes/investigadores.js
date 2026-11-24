/* =====================================================================
   /api/investigadores — alta, consulta, edición y baja de investigadores
   ---------------------------------------------------------------------
   Las cuatro operaciones básicas sobre datos se conocen como CRUD
   (Create, Read, Update, Delete) y en HTTP se hacen con estos métodos:
     GET    = leer       POST   = crear
     PUT    = modificar  DELETE = eliminar
   ===================================================================== */
import express, { Router } from "express";
import { enTransaccion, pool } from "../db.js";
import { hashPassword, normalizarCorreo, passwordTemporal, requiereAdmin, requiereSesion, verificarPermiso } from "../auth.js";
import { HttpError, ah, invId } from "../http.js";
import { INV_SELECT, resolverRef } from "../consultas.js";
import { normalizarOrcid, orcidValido } from "../orcid.js";
import { MAX_FOTO, borrarFoto, guardarFoto } from "../fotos.js";

// Niveles válidos del SNII (deben coincidir con el ENUM `snii` de la tabla investigador)
// (SNII = Sistema Nacional de Investigadoras e Investigadores. ENUM = columna que solo
//  acepta una lista fija de valores.)
const SNII = ["Candidato/a", "Nivel I", "Nivel II", "Nivel III", "Emérito/a"];

// Valida el cuerpo y devuelve los valores en el orden de las columnas.
// b = req.body, el objeto que mandó el formulario.
async function datosInvestigador(b) {
  // `?.trim()`: si b.nombre no existe no falla, solo da undefined (y !undefined es true)
  if (!b.nombre?.trim() || !b.apellido_paterno?.trim() || !b.correo?.trim())
    throw new HttpError(400, "Nombre, apellido paterno y correo son obligatorios");
  if (b.snii && !SNII.includes(b.snii)) throw new HttpError(400, "Nivel SNII inválido");
  const t = (v) => (v?.trim() ? v.trim() : null); // texto opcional: vacío -> NULL
  const orcid = normalizarOrcid(b.orcid);
  if (!orcid || !orcidValido(orcid))
    throw new HttpError(400, "El ORCID iD es obligatorio y debe ser válido (formato 0000-0000-0000-0000)");
  // Confirma que exista en ORCID; si ORCID no responde, no se bloquea el guardado.
  // fetch(url) hace una petición HTTP a otro servidor (aquí, al de ORCID).
  try {
    const r = await fetch(`https://pub.orcid.org/v3.0/${orcid}/person`, {
      headers: { Accept: "application/json" }, // pide la respuesta en JSON
      signal: AbortSignal.timeout(8000), // se cancela si tarda más de 8 segundos
    });
    if (r.status === 404) throw new HttpError(400, "Ese ORCID iD no existe en orcid.org");
  } catch (e) {
    // Solo se propaga nuestro error de "no existe"; un fallo de red se ignora
    if (e instanceof HttpError) throw e;
  }
  // La institución llega como nombre; se convierte en id (y se crea en el catálogo si es nueva)
  const inst = t(b.institucion);
  if (!inst) throw new HttpError(400, "La institución es obligatoria"); // al crear y al editar
  // El orden debe coincidir con las columnas del INSERT y del UPDATE de abajo.
  // La foto no va aquí: se sube aparte con PUT /api/investigadores/:id/foto
  return [
    b.nombre.trim(), b.apellido_paterno.trim(), t(b.apellido_materno),
    b.correo.trim(), t(b.telefono), t(b.snii), t(b.breve_semblanza),
    inst ? await resolverRef(pool, "id_institucion", inst) : null,
    orcid,
  ];
}

const router = Router();

// GET /api/investigadores
// Lista pública de investigadores (la usa el directorio y el selector de la administración)
router.get("/", ah(async (_req, res) => {
  const [rows] = await pool.query(`${INV_SELECT} ORDER BY v.id_investigador`);
  res.json(rows);
}));

// POST /api/investigadores
// Alta de investigador: solo administradores (requiereAdmin se ejecuta antes y frena a los demás).
// Con crear_cuenta: true también crea su cuenta de acceso (perfil investigador, mismo correo,
// contraseña temporal). Ambas cosas van en una transacción: o se guardan las dos o ninguna.
router.post("/", requiereAdmin, ah(async (req, res) => {
  const datos = await datosInvestigador(req.body);
  const crearCuenta = req.body.crear_cuenta === true;
  const password = crearCuenta ? passwordTemporal() : null;
  const hash = crearCuenta ? await hashPassword(password) : null;
  const correo = normalizarCorreo(req.body.correo);

  const id = await enTransaccion(async (conn) => {
    const [r] = await conn.query(
      `INSERT INTO investigador
         (nombre, apellido_paterno, apellido_materno, correo, telefono, snii,
          breve_semblanza, id_institucion, orcid)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      datos
    );
    if (crearCuenta) {
      try {
        await conn.query(
          "INSERT INTO usuario (correo, rol, id_investigador, password_hash, debe_cambiar) VALUES (?, 'investigador', ?, ?, 1)",
          [correo, r.insertId, hash]
        );
      } catch (e) {
        if (e.code === "ER_DUP_ENTRY")
          throw new HttpError(400, "Ya existe una cuenta de acceso con ese correo. Desmarque \"Crear su cuenta de acceso\" o use otro correo.");
        throw e;
      }
    }
    return r.insertId;
  });
  // 201 = "creado"; se devuelve el id que MySQL le asignó a la fila nueva y, si se creó la
  // cuenta, la contraseña temporal (se muestra una sola vez; no se guarda en texto plano)
  res.status(201).json({ id, cuenta: crearCuenta ? { correo, password } : null });
}));

// PUT /api/investigadores/:id   (":id" es un parámetro: en /api/investigadores/7, req.params.id = "7")
// El admin edita a cualquiera; el investigador, solo sus propios datos
router.put("/:id", requiereSesion, ah(async (req, res) => {
  const id = invId(req.params.id);
  verificarPermiso(req, id);
  const [r] = await pool.query(
    `UPDATE investigador
     SET nombre=?, apellido_paterno=?, apellido_materno=?, correo=?, telefono=?,
         snii=?, breve_semblanza=?, id_institucion=?, orcid=?
     WHERE id_investigador=?`,
    // [...lista, id]: los "..." copian los elementos de la lista y se agrega id al final
    [...(await datosInvestigador(req.body)), id]
  );
  if (r.affectedRows === 0) throw new HttpError(404, "Investigador no encontrado"); // ninguna fila cambió
  res.status(204).end();
}));

// DELETE /api/investigadores/:id
// Elimina al investigador y, por ON DELETE CASCADE, todos sus registros
// (CASCADE = regla de la BD que borra automáticamente las filas que dependen de esta)
router.delete("/:id", requiereAdmin, ah(async (req, res) => {
  const id = invId(req.params.id);
  const anterior = await fotoActual(id);
  const [r] = await pool.query("DELETE FROM investigador WHERE id_investigador = ?", [id]);
  if (r.affectedRows === 0) throw new HttpError(404, "Investigador no encontrado");
  await borrarFoto(anterior); // también se borra el archivo de su foto
  res.status(204).end();
}));

/* ---------- Foto ---------- */
// Dirección de la foto guardada (404 si el investigador no existe)
async function fotoActual(id) {
  const [[fila]] = await pool.query("SELECT foto_url FROM investigador WHERE id_investigador = ?", [id]);
  if (!fila) throw new HttpError(404, "Investigador no encontrado");
  return fila.foto_url;
}

// PUT /api/investigadores/:id/foto
// El cuerpo es el archivo de imagen tal cual (no JSON). express.raw lo entrega como Buffer en req.body.
router.put("/:id/foto", requiereSesion,
  express.raw({ type: ["image/jpeg", "image/png", "image/webp"], limit: MAX_FOTO }),
  ah(async (req, res) => {
    const id = invId(req.params.id);
    verificarPermiso(req, id);
    const anterior = await fotoActual(id);
    const url = await guardarFoto(id, req.body);
    await pool.query("UPDATE investigador SET foto_url = ? WHERE id_investigador = ?", [url, id]);
    await borrarFoto(anterior); // la foto anterior ya no se usa
    res.json({ foto_url: url });
  }));

// DELETE /api/investigadores/:id/foto — quita la foto (se vuelven a mostrar las iniciales)
router.delete("/:id/foto", requiereSesion, ah(async (req, res) => {
  const id = invId(req.params.id);
  verificarPermiso(req, id);
  const anterior = await fotoActual(id);
  await pool.query("UPDATE investigador SET foto_url = NULL WHERE id_investigador = ?", [id]);
  await borrarFoto(anterior);
  res.status(204).end();
}));

export default router;
