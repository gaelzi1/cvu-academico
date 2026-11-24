/* =====================================================================
   UTILIDADES HTTP COMPARTIDAS POR TODAS LAS RUTAS
   ---------------------------------------------------------------------
   HTTP es el protocolo con el que el navegador y el servidor se hablan.
   Cada respuesta lleva un "código de estado" (status), un número que
   indica cómo salió la petición:
     200 = todo bien            400 = el cliente mandó datos inválidos
     401 = falta iniciar sesión 403 = no tiene permiso
     404 = no existe            500 = error dentro del servidor
   ===================================================================== */

// Error con código HTTP: lanzarlo en cualquier ruta hace que el cliente reciba
// { error: mensaje } con ese estado (ver manejarErrores).
// `class ... extends Error` crea un tipo de error propio que, además del mensaje,
// guarda el código de estado. Uso: throw new HttpError(404, "No encontrado")
export class HttpError extends Error {
  constructor(status, message) {
    super(message); // llama al constructor de Error (guarda el mensaje)
    this.status = status;
  }
}

// Envuelve handlers async para enviar errores al manejador final.
// En Express, cada ruta es una función (req, res) => {...}:
//   req = la petición (lo que mandó el navegador), res = la respuesta que vamos a enviar.
// Express 4 no atrapa solo los errores de funciones `async`; .catch(next) se los pasa
// a manejarErrores. "ah" = "async handler". Uso: router.get("/", ah(async (req, res) => {...}))
export const ah = (fn) => (req, res, next) => fn(req, res).catch(next);

// Valida que un parámetro sea un id entero positivo.
// Es una función que devuelve otra función: idPositivo("mensaje") crea un validador.
const idPositivo = (mensaje) => (v) => {
  const n = Number(v); // "12" -> 12, "abc" -> NaN (no es número)
  if (!Number.isInteger(n) || n < 1) throw new HttpError(400, mensaje);
  return n;
};
// Dos validadores listos para usar: invId("5") devuelve 5; invId("x") lanza un error 400
export const invId = idPositivo("Investigador inválido");
export const regId = idPositivo("Registro inválido");

// Solo acepta URLs http(s); evita guardar "javascript:..." que luego se usa en href/src
// (un enlace "javascript:" podría ejecutar código en el navegador de quien lo abra).
export function urlSegura(v, campo) {
  if (v == null) return null; // `== null` es verdadero para null y para undefined
  let u;
  try { u = new URL(v); } catch { u = null; } // new URL falla si el texto no es una URL
  if (!u || !["http:", "https:"].includes(u.protocol))
    throw new HttpError(400, `${campo} debe ser una URL que empiece con http:// o https://`);
  return v;
}

// Errores de MySQL causados por los datos enviados -> mensaje legible (respuesta 400).
// El sqlMessage original no se envía al cliente porque revela tablas y columnas.
// Es un objeto usado como diccionario: código de error de MySQL -> texto en español.
const ERRORES_MYSQL = {
  ER_DATA_TOO_LONG: "Uno de los textos es demasiado largo",
  ER_CHECK_CONSTRAINT_VIOLATED: "El año o la fecha de fin no puede ser anterior al de inicio",
  WARN_DATA_TRUNCATED: "Uno de los valores no es válido para ese campo",
  ER_TRUNCATED_WRONG_VALUE: "Uno de los valores (fecha o número) no tiene un formato válido",
  ER_TRUNCATED_WRONG_VALUE_FOR_FIELD: "Uno de los valores (fecha o número) no tiene un formato válido",
  ER_WARN_DATA_OUT_OF_RANGE: "Un número o año está fuera del rango permitido",
  ER_BAD_NULL_ERROR: "Falta un dato obligatorio",
  ER_NO_REFERENCED_ROW_2: "Uno de los datos hace referencia a algo que no existe",
};

// ER_DUP_ENTRY = se intentó guardar un valor que debe ser único y ya existe.
// Se revisa el mensaje de MySQL para saber qué columna fue. /orcid/i busca "orcid"
// sin importar mayúsculas (la i del final).
function mensajeDuplicado(sqlMessage = "") {
  if (/orcid/i.test(sqlMessage)) return "Ese ORCID iD ya está registrado en otro investigador";
  if (/correo/i.test(sqlMessage)) return "Ese correo ya está registrado";
  return "Ya existe un registro con esos datos";
}

// Manejador final: errores propios con su estado; errores de MySQL traducidos a mensajes legibles.
// Cualquier otro error se registra completo en la consola y el cliente solo recibe un mensaje genérico.
// Express reconoce que es un manejador de errores porque recibe 4 parámetros (err, req, res, next).
// Los que empiezan con _ no se usan, pero deben estar para que haya 4.
export function manejarErrores(err, _req, res, _next) {
  // res.status(400).json({...}) = responder con código 400 y ese objeto convertido a JSON
  if (err instanceof HttpError) return res.status(err.status).json({ error: err.message });
  // Errores de express.json (JSON mal formado, cuerpo demasiado grande): son del cliente
  if (err.expose && err.status >= 400 && err.status < 500)
    return res.status(err.status).json({ error: "La petición no es válida" });
  console.error(err); // se imprime en la terminal del servidor para poder depurarlo
  if (err.code === "ER_DUP_ENTRY") return res.status(400).json({ error: mensajeDuplicado(err.sqlMessage) });
  if (ERRORES_MYSQL[err.code]) return res.status(400).json({ error: ERRORES_MYSQL[err.code] });
  res.status(500).json({ error: "Error interno del servidor. Intente de nuevo más tarde." });
}
