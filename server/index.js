import "dotenv/config";
import express from "express";
import mysql from "mysql2/promise";
import { TABLES } from "./tables.js";
import { normalizarOrcid, orcidValido, resumirRegistro } from "./orcid.js";

const pool = mysql.createPool({
  host: process.env.DB_HOST || "localhost",
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME || "cvu_academico",
  dateStrings: true, // DATE llega como "2024-05-31", no como objeto Date
  waitForConnections: true,
  connectionLimit: 10,
});

const app = express();
app.use(express.json());

// Envuelve handlers async para enviar errores al manejador final
const ah = (fn) => (req, res, next) => fn(req, res).catch(next);

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

/* ---------------- Investigadores ---------------- */
const SNII = ["Candidato/a", "Nivel I", "Nivel II", "Nivel III", "Emérito/a"];

const INV_SELECT = `
  SELECT v.id_investigador AS id,
         CONCAT_WS(' ', v.nombre, v.apellido_paterno, v.apellido_materno) AS nombre_completo,
         v.nombre, v.apellido_paterno, v.apellido_materno, v.correo,
         v.telefono, v.snii, v.breve_semblanza, v.foto_url, v.orcid,
         i.nombre AS institucion
  FROM investigador v
  LEFT JOIN institucion i ON i.id_institucion = v.id_institucion`;

// Valida el cuerpo y devuelve los valores en el orden de las columnas
async function datosInvestigador(b) {
  if (!b.nombre?.trim() || !b.apellido_paterno?.trim() || !b.correo?.trim())
    throw new HttpError(400, "Nombre, apellido paterno y correo son obligatorios");
  if (b.snii && !SNII.includes(b.snii)) throw new HttpError(400, "Nivel SNII inválido");
  const t = (v) => (v?.trim() ? v.trim() : null);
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
  const inst = t(b.institucion);
  return [
    b.nombre.trim(), b.apellido_paterno.trim(), t(b.apellido_materno),
    b.correo.trim(), t(b.telefono), t(b.snii), t(b.breve_semblanza), t(b.foto_url),
    inst ? await resolverRef(pool, "id_institucion", inst) : null,
    orcid,
  ];
}

app.get("/api/investigadores", ah(async (_req, res) => {
  const [rows] = await pool.query(`${INV_SELECT} ORDER BY v.id_investigador`);
  res.json(rows);
}));

app.post("/api/investigadores", ah(async (req, res) => {
  const [r] = await pool.query(
    `INSERT INTO investigador
       (nombre, apellido_paterno, apellido_materno, correo, telefono, snii,
        breve_semblanza, foto_url, id_institucion, orcid)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    await datosInvestigador(req.body)
  );
  res.status(201).json({ id: r.insertId });
}));

app.put("/api/investigadores/:id", ah(async (req, res) => {
  await pool.query(
    `UPDATE investigador
     SET nombre=?, apellido_paterno=?, apellido_materno=?, correo=?, telefono=?,
         snii=?, breve_semblanza=?, foto_url=?, id_institucion=?, orcid=?
     WHERE id_investigador=?`,
    [...(await datosInvestigador(req.body)), invId(req.params.id)]
  );
  res.status(204).end();
}));

/* ---------------- Perfil público (consulta) ---------------- */
// Devuelve el investigador y todas sus secciones en una sola respuesta
app.get("/api/perfil/:id", ah(async (req, res) => {
  const id = invId(req.params.id);
  const [[investigador]] = await pool.query(`${INV_SELECT} WHERE v.id_investigador = ?`, [id]);
  if (!investigador) throw new HttpError(404, "Investigador no encontrado");
  const secciones = {};
  await Promise.all(
    Object.entries(TABLES).map(async ([tabla, def]) => {
      const [rows] = await pool.query(buildSelect(tabla, def), [id]);
      secciones[tabla] = rows;
    })
  );
  res.json({ investigador, secciones });
}));

/* ---------------- ORCID (API pública v3.0) ---------------- */
const cacheOrcid = new Map(); // id -> { t, datos }
const UNA_HORA = 60 * 60 * 1000;

app.get("/api/orcid/:id", ah(async (req, res) => {
  const id = normalizarOrcid(req.params.id);
  if (!id || !orcidValido(id)) throw new HttpError(400, "ORCID iD inválido");
  const hit = cacheOrcid.get(id);
  if (hit && Date.now() - hit.t < UNA_HORA) return res.json(hit.datos);

  let r;
  try {
    r = await fetch(`https://pub.orcid.org/v3.0/${id}/record`, {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(12000),
    });
  } catch {
    throw new HttpError(502, "No se pudo conectar con ORCID. Intente de nuevo más tarde.");
  }
  if (r.status === 404) throw new HttpError(404, "ORCID no encontró ese iD");
  if (!r.ok) throw new HttpError(502, `ORCID respondió con error ${r.status}`);
  const datos = resumirRegistro(await r.json());
  cacheOrcid.set(id, { t: Date.now(), datos });
  res.json(datos);
}));

/* ---------------- Catálogo de divulgación ---------------- */
// Devuelve { "Categoría": ["Tipo 1", "Tipo 2"], ... } leído de la BD
app.get("/api/catalogos/divulgacion", ah(async (_req, res) => {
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

/* ---------------- CRUD genérico por tabla ---------------- */
const getDef = (req) => {
  const def = TABLES[req.params.tabla];
  if (!def) throw new HttpError(404, "Tabla no encontrada");
  return def;
};

const invId = (v) => {
  const n = Number(v);
  if (!Number.isInteger(n) || n < 1) throw new HttpError(400, "Investigador inválido");
  return n;
};

// SELECT que devuelve nombres legibles en lugar de ids de catálogo
function buildSelect(tabla, def) {
  const parts = [`t.${def.pk} AS id`];
  const joins = [];
  for (const c of def.cols) {
    if (c === "id_institucion") {
      parts.push("i.nombre AS id_institucion");
      joins.push("LEFT JOIN institucion i ON i.id_institucion = t.id_institucion");
    } else if (c === "id_pais") {
      parts.push("p.nombre AS id_pais");
      joins.push("LEFT JOIN pais p ON p.id_pais = t.id_pais");
    } else if (c === "id_tipo") {
      parts.push("tt.nombre AS id_tipo", "cc.nombre AS _cat");
      joins.push(
        "LEFT JOIN cat_tipo_divulgacion tt ON tt.id_tipo = t.id_tipo",
        "LEFT JOIN cat_categoria_divulgacion cc ON cc.id_categoria = tt.id_categoria"
      );
    } else parts.push(`t.${c}`);
  }
  return `SELECT ${parts.join(", ")} FROM ${tabla} t ${joins.join(" ")}
          WHERE t.id_investigador = ? ORDER BY t.${def.pk} DESC`;
}

// Convierte el nombre recibido en el id del catálogo (creando institución/país si no existe)
async function resolverRef(conn, col, nombre) {
  if (col === "id_institucion") {
    await conn.query("INSERT IGNORE INTO institucion (nombre) VALUES (?)", [nombre]);
    const [[r]] = await conn.query("SELECT id_institucion AS id FROM institucion WHERE nombre = ?", [nombre]);
    return r.id;
  }
  if (col === "id_pais") {
    await conn.query("INSERT IGNORE INTO pais (nombre) VALUES (?)", [nombre]);
    const [[r]] = await conn.query("SELECT id_pais AS id FROM pais WHERE nombre = ?", [nombre]);
    return r.id;
  }
  const [[r]] = await conn.query(
    "SELECT id_tipo AS id FROM cat_tipo_divulgacion WHERE nombre = ? ORDER BY id_categoria LIMIT 1",
    [nombre]
  );
  if (!r) throw new HttpError(400, `Tipo de divulgación no existe en el catálogo: ${nombre}`);
  return r.id;
}

app.get("/api/:tabla", ah(async (req, res) => {
  const def = getDef(req);
  const [rows] = await pool.query(buildSelect(req.params.tabla, def), [invId(req.query.investigador)]);
  res.json(rows);
}));

app.post("/api/:tabla", ah(async (req, res) => {
  const def = getDef(req);
  const inv = invId(req.body.investigador);
  const valores = req.body.valores || {};
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const cols = ["id_investigador"];
    const vals = [inv];
    for (const c of def.cols) {
      let v = valores[c];
      v = v === undefined || String(v).trim() === "" ? null : String(v).trim();
      if (v !== null && ["id_institucion", "id_pais", "id_tipo"].includes(c)) v = await resolverRef(conn, c, v);
      cols.push(c);
      vals.push(v);
    }
    const [r] = await conn.query(
      `INSERT INTO ${req.params.tabla} (${cols.join(", ")}) VALUES (${cols.map(() => "?").join(", ")})`,
      vals
    );
    await conn.commit();
    res.status(201).json({ id: r.insertId });
  } catch (e) {
    await conn.rollback();
    throw e;
  } finally {
    conn.release();
  }
}));

app.delete("/api/:tabla/:id", ah(async (req, res) => {
  const def = getDef(req);
  await pool.query(`DELETE FROM ${req.params.tabla} WHERE ${def.pk} = ? AND id_investigador = ?`, [
    Number(req.params.id),
    invId(req.query.investigador),
  ]);
  res.status(204).end();
}));

/* ---------------- Manejo de errores ---------------- */
app.use((err, _req, res, _next) => {
  if (err instanceof HttpError) return res.status(err.status).json({ error: err.message });
  console.error(err);
  const msg = err.code === "ER_DUP_ENTRY"
    ? (/orcid/i.test(err.sqlMessage ?? "") ? "Ese ORCID iD ya está registrado en otro investigador" : "Ya existe un registro con esos datos")
    : err.sqlMessage || "Error interno del servidor";
    res.status(err.sqlMessage ? 400 : 500).json({ error: err.sqlMessage ? msg : `${msg}: ${err.message}` });
});

const port = Number(process.env.PORT || 3001);
app.listen(port, () => console.log(`API CVU escuchando en http://localhost:${port}`));