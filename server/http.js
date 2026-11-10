// Utilidades HTTP compartidas por todas las rutas

// Error con código HTTP: lanzarlo en cualquier ruta hace que el cliente reciba
// { error: mensaje } con ese estado (ver manejarErrores)
export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

// Envuelve handlers async para enviar errores al manejador final
export const ah = (fn) => (req, res, next) => fn(req, res).catch(next);

// Valida que un parámetro sea un id entero positivo
const idPositivo = (mensaje) => (v) => {
  const n = Number(v);
  if (!Number.isInteger(n) || n < 1) throw new HttpError(400, mensaje);
  return n;
};
export const invId = idPositivo("Investigador inválido");
export const regId = idPositivo("Registro inválido");

// Solo acepta URLs http(s); evita guardar "javascript:..." que luego se usa en href/src
export function urlSegura(v, campo) {
  if (v == null) return null;
  let u;
  try { u = new URL(v); } catch { u = null; }
  if (!u || !["http:", "https:"].includes(u.protocol))
    throw new HttpError(400, `${campo} debe ser una URL que empiece con http:// o https://`);
  return v;
}

// Errores de MySQL causados por los datos enviados -> mensaje legible (respuesta 400).
// El sqlMessage original no se envía al cliente porque revela tablas y columnas.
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

function mensajeDuplicado(sqlMessage = "") {
  if (/orcid/i.test(sqlMessage)) return "Ese ORCID iD ya está registrado en otro investigador";
  if (/correo/i.test(sqlMessage)) return "Ese correo ya está registrado";
  return "Ya existe un registro con esos datos";
}

// Manejador final: errores propios con su estado; errores de MySQL traducidos a mensajes legibles.
// Cualquier otro error se registra completo en la consola y el cliente solo recibe un mensaje genérico.
export function manejarErrores(err, _req, res, _next) {
  if (err instanceof HttpError) return res.status(err.status).json({ error: err.message });
  // Errores de express.json (JSON mal formado, cuerpo demasiado grande): son del cliente
  if (err.expose && err.status >= 400 && err.status < 500)
    return res.status(err.status).json({ error: "La petición no es válida" });
  console.error(err);
  if (err.code === "ER_DUP_ENTRY") return res.status(400).json({ error: mensajeDuplicado(err.sqlMessage) });
  if (ERRORES_MYSQL[err.code]) return res.status(400).json({ error: ERRORES_MYSQL[err.code] });
  res.status(500).json({ error: "Error interno del servidor. Intente de nuevo más tarde." });
}
