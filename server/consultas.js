/* =====================================================================
   SQL COMPARTIDO ENTRE RUTAS
   ---------------------------------------------------------------------
   Lectura de investigadores y de registros, y resolución de catálogos.

   Conceptos de SQL que aparecen aquí:
     SELECT a, b FROM tabla      -> lee las columnas a y b de una tabla
     ... AS alias                -> cambia el nombre con el que sale la columna
     WHERE condición             -> solo las filas que cumplan la condición
     ORDER BY col DESC           -> ordena (DESC = de mayor a menor)
     JOIN / LEFT JOIN            -> combina filas de dos tablas relacionadas.
                                    LEFT JOIN conserva la fila aunque no haya
                                    pareja en la otra tabla (sale NULL).
     INSERT INTO tabla (...) VALUES (...)  -> agrega una fila
     ?                           -> "hueco" que la librería rellena con un valor
                                    de forma segura (evita inyección SQL)

   Catálogos: tablas pequeñas con listas de valores (institucion, pais,
   tipos de divulgación). Las demás tablas guardan solo el id del catálogo
   (p. ej. id_institucion = 4) en lugar de repetir el nombre.
   ===================================================================== */
import { HttpError, urlSegura } from "./http.js";

// Consulta base para leer investigadores con el nombre de su institución.
// "v" e "i" son apodos cortos de las tablas investigador e institucion.
// CONCAT_WS(' ', a, b, c) une textos separados por espacio (ignorando los vacíos).
export const INV_SELECT = `
  SELECT v.id_investigador AS id,
         CONCAT_WS(' ', v.nombre, v.apellido_paterno, v.apellido_materno) AS nombre_completo,
         v.nombre, v.apellido_paterno, v.apellido_materno, v.correo,
         v.telefono, v.snii, v.breve_semblanza, v.foto_url, v.orcid,
         i.nombre AS institucion
  FROM investigador v
  LEFT JOIN institucion i ON i.id_institucion = v.id_institucion`;

// Construye el SELECT de una tabla de registros (las de tables.js).
// Devuelve nombres legibles en lugar de ids de catálogo: en vez de id_pais = 3 sale "México".
// tabla = nombre de la tabla; def = su entrada en TABLES ({ pk, cols }).
export function buildSelect(tabla, def) {
  const parts = [`t.${def.pk} AS id`]; // columnas del SELECT
  const joins = []; // JOINs necesarios para traer los nombres de los catálogos
  // for (const c of lista) recorre la lista elemento por elemento
  for (const c of def.cols) {
    if (c === "id_institucion") {
      parts.push("i.nombre AS id_institucion"); // push = agregar al final de la lista
      joins.push("LEFT JOIN institucion i ON i.id_institucion = t.id_institucion");
    } else if (c === "id_pais") {
      parts.push("p.nombre AS id_pais");
      joins.push("LEFT JOIN pais p ON p.id_pais = t.id_pais");
    } else if (c === "id_tipo") {
      // Divulgación: el tipo pertenece a una categoría; se devuelven ambos nombres
      parts.push("tt.nombre AS id_tipo", "cc.nombre AS _cat");
      joins.push(
        "LEFT JOIN cat_tipo_divulgacion tt ON tt.id_tipo = t.id_tipo",
        "LEFT JOIN cat_categoria_divulgacion cc ON cc.id_categoria = tt.id_categoria"
      );
    } else parts.push(`t.${c}`); // columna normal: se lee tal cual
  }
  // .join(", ") une los elementos de la lista en un solo texto separado por comas
  return `SELECT ${parts.join(", ")} FROM ${tabla} t ${joins.join(" ")}
          WHERE t.id_investigador = ? ORDER BY t.${def.pk} DESC`;
}

// Texto para guardar: sin espacios repetidos ni signos sueltos al inicio o al final
// (p. ej. ": UNAM ," -> "UNAM"). Los paréntesis se conservan: "Instituto (IPN)".
// .replace(patrón, reemplazo) cambia lo que coincida con el patrón (expresión regular):
//   /\s+/g     -> uno o más espacios seguidos (g = todas las veces)
//   /^[...]+/  -> signos al inicio (^ = inicio del texto)
//   /[...]+$/  -> signos al final ($ = fin del texto)
export const limpiarNombre = (s) =>
  String(s ?? "")
    .replace(/\s+/g, " ")
    .replace(/^[\s.,:;\-–—_*•·|/\\]+/, "")
    .replace(/[\s,:;\-–—_*•·|/\\]+$/, "")
    .trim(); // quita espacios al inicio y al final

// Clave para comparar: sin mayúsculas, acentos ni puntuación.
// "Consejo Nacional de Humanidades, Ciencias y Tecnologías" y
// ": CONSEJO NACIONAL DE HUMANIDADES CIENCIAS Y TECNOLOGIAS" dan la misma clave.
//   normalize("NFD") separa cada letra de su acento ("í" -> "i" + "´")
//   /\p{M}/gu        elimina esos acentos sueltos
//   /[^\p{L}\p{N}]+/ todo lo que no sea letra ni número se vuelve un espacio
export const claveNombre = (s) =>
  limpiarNombre(s)
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();

// Busca en el catálogo un nombre equivalente (misma clave); si no hay, lo crea ya limpio.
// Los catálogos son pequeños (decenas de filas), así que se comparan en JS.
// Así "UNAM", "unam" y "UNAM." terminan siendo la misma institución.
async function resolverCatalogo(conn, tabla, pk, nombre) {
  const limpio = limpiarNombre(nombre);
  const clave = claveNombre(limpio);
  if (!clave) return null; // solo traía signos o espacios
  // ORDER BY: si ya hay duplicados con la misma clave, se usa el más antiguo
  // const [filas] = ... toma el primer elemento de lo que devuelve query (las filas)
  const [filas] = await conn.query(`SELECT ${pk} AS id, nombre FROM ${tabla} ORDER BY ${pk}`);
  // .find(condición) devuelve el primer elemento que cumpla la condición (o undefined)
  const existente = filas.find((f) => claveNombre(f.nombre) === clave);
  if (existente) return existente.id;
  // INSERT IGNORE + SELECT por si otra petición lo creó al mismo tiempo
  await conn.query(`INSERT IGNORE INTO ${tabla} (nombre) VALUES (?)`, [limpio]);
  const [[r]] = await conn.query(`SELECT ${pk} AS id FROM ${tabla} WHERE nombre = ?`, [limpio]);
  return r.id;
}

// Convierte el nombre recibido en el id del catálogo (creando institución/país si no existe).
// Para id_tipo, `categoria` es el nombre de la categoría de divulgación: el mismo nombre de tipo
// puede existir en varias categorías, así que se busca por la pareja (categoría, nombre).
// conn = conexión a la base de datos; col = nombre de la columna; nombre = texto recibido.
export async function resolverRef(conn, col, nombre, categoria = null) {
  if (col === "id_institucion") return resolverCatalogo(conn, "institucion", "id_institucion", nombre);
  if (col === "id_pais") return resolverCatalogo(conn, "pais", "id_pais", nombre);
  // A partir de aquí es id_tipo. Los tipos de divulgación NO se crean: deben existir.
  if (categoria) {
    const [[r]] = await conn.query(
      `SELECT t.id_tipo AS id
       FROM cat_tipo_divulgacion t
       JOIN cat_categoria_divulgacion c ON c.id_categoria = t.id_categoria
       WHERE t.nombre = ? AND c.nombre = ?`,
      [nombre, categoria] // estos valores reemplazan a los dos ? en orden
    );
    if (!r) throw new HttpError(400, `El tipo "${nombre}" no existe en la categoría "${categoria}"`);
    return r.id;
  }
  // Sin categoría solo se acepta si el nombre es único en todo el catálogo
  const [filas] = await conn.query("SELECT id_tipo AS id FROM cat_tipo_divulgacion WHERE nombre = ?", [nombre]);
  if (filas.length === 0) throw new HttpError(400, `Tipo de divulgación no existe en el catálogo: ${nombre}`);
  if (filas.length > 1)
    throw new HttpError(400, `El tipo "${nombre}" existe en varias categorías: indique la categoría`);
  return filas[0].id;
}

// Limpia los valores recibidos y los devuelve en el orden de def.cols (resolviendo catálogos).
// valores = objeto que mandó el formulario, p. ej. { nombre: "X", id_pais: "México" }.
// Devuelve una lista en el mismo orden que las columnas, lista para un INSERT o UPDATE.
export async function valoresFila(conn, def, valores = {}) {
  const vals = [];
  for (const c of def.cols) {
    let v = valores[c]; // valores[c] lee la propiedad cuyo nombre está en la variable c
    // Texto vacío o ausente se guarda como NULL (vacío en la base de datos).
    // `cond ? a : b` es un "if" en una línea: si cond es verdadera vale a, si no, b.
    v = v === undefined || v === null || String(v).trim() === "" ? null : String(v).trim();
    if (v !== null && ["id_institucion", "id_pais", "id_tipo"].includes(c)) {
      const categoria = c === "id_tipo" ? String(valores._cat ?? "").trim() || null : null;
      v = await resolverRef(conn, c, v, categoria); // nombre -> id
    }
    if (c === "evidencia_url") v = urlSegura(v, "La evidencia");
    vals.push(v);
  }
  return vals;
}
