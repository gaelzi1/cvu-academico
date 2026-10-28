// Utilidades HTTP compartidas por todas las rutas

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

// Manejador final: errores propios con su estado; errores de MySQL traducidos a mensajes legibles
export function manejarErrores(err, _req, res, _next) {
  if (err instanceof HttpError) return res.status(err.status).json({ error: err.message });
  console.error(err);
  const msg = err.code === "ER_DUP_ENTRY"
    ? (/orcid/i.test(err.sqlMessage ?? "") ? "Ese ORCID iD ya está registrado en otro investigador" : "Ya existe un registro con esos datos")
    : err.sqlMessage || "Error interno del servidor";
  res.status(err.sqlMessage ? 400 : 500).json({ error: err.sqlMessage ? msg : `${msg}: ${err.message}` });
}
