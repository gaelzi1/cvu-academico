// SQL compartido entre rutas: lectura de investigadores y de registros, y resolución de catálogos
import { HttpError, urlSegura } from "./http.js";

export const INV_SELECT = `
  SELECT v.id_investigador AS id,
         CONCAT_WS(' ', v.nombre, v.apellido_paterno, v.apellido_materno) AS nombre_completo,
         v.nombre, v.apellido_paterno, v.apellido_materno, v.correo,
         v.telefono, v.snii, v.breve_semblanza, v.foto_url, v.orcid,
         i.nombre AS institucion
  FROM investigador v
  LEFT JOIN institucion i ON i.id_institucion = v.id_institucion`;

// SELECT que devuelve nombres legibles en lugar de ids de catálogo
export function buildSelect(tabla, def) {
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
export async function resolverRef(conn, col, nombre) {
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

// Limpia los valores recibidos y los devuelve en el orden de def.cols (resolviendo catálogos)
export async function valoresFila(conn, def, valores = {}) {
  const vals = [];
  for (const c of def.cols) {
    let v = valores[c];
    v = v === undefined || v === null || String(v).trim() === "" ? null : String(v).trim();
    if (v !== null && ["id_institucion", "id_pais", "id_tipo"].includes(c)) v = await resolverRef(conn, c, v);
    if (c === "evidencia_url") v = urlSegura(v, "La evidencia");
    vals.push(v);
  }
  return vals;
}
