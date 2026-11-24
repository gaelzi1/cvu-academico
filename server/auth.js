/* =====================================================================
   AUTENTICACIÓN Y PERMISOS DE LA ADMINISTRACIÓN
   ---------------------------------------------------------------------
   Autenticación = comprobar QUIÉN es la persona (correo + contraseña).
   Permisos      = decidir QUÉ puede hacer una vez dentro.

   Cada persona entra con su correo y contraseña (tabla `usuario`). Hay dos perfiles:
     - admin:        edita todos los investigadores y gestiona las cuentas.
     - investigador: solo edita su propio CVU (el investigador ligado a su cuenta).

   ¿Cómo recuerda el servidor que alguien ya inició sesión?
     Con una COOKIE: un pequeño texto que el servidor le da al navegador al
     iniciar sesión y que el navegador devuelve solo en cada petición.
     Para que nadie pueda inventarse una cookie, se "firma" con
     SESSION_SECRET (una clave que solo conoce el servidor). Si alguien
     modifica la cookie, la firma ya no coincide y se rechaza.

   Las consultas (GET) son públicas; solo los cambios requieren sesión.
   ===================================================================== */

// node:crypto = funciones de criptografía incluidas en Node.js
import { createHmac, randomBytes, randomInt, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { Router } from "express";
import { pool } from "./db.js";
import { HttpError, ah } from "./http.js";

// Sin una clave secreta suficientemente larga el servidor no arranca (process.exit(1) lo detiene)
const { SESSION_SECRET } = process.env; // equivale a: const SESSION_SECRET = process.env.SESSION_SECRET
if (!SESSION_SECRET || SESSION_SECRET.length < 32) {
  console.error("Configure SESSION_SECRET (32+ caracteres) en server/.env (ver server/.env.example)");
  process.exit(1);
}

/* ---------- Contraseñas ----------
   Las contraseñas NUNCA se guardan tal cual. Se guarda un "hash": el resultado de
   pasarlas por una función matemática de un solo sentido (scrypt). Con el hash no se
   puede recuperar la contraseña, pero sí comprobar si una contraseña escrita coincide.
   El "salt" es un valor aleatorio distinto para cada usuario, para que dos personas con
   la misma contraseña tengan hashes distintos. */

// scrypt usa el estilo antiguo de "callbacks"; promisify lo convierte para poder usar await
const scryptAsync = promisify(scrypt);
export const MIN_PASSWORD = 8;

// Guarda "salt:hash" en hexadecimal; nunca se guarda la contraseña
export async function hashPassword(password) {
  const salt = randomBytes(16); // 16 bytes aleatorios
  const hash = await scryptAsync(String(password), salt, 64);
  return `${salt.toString("hex")}:${hash.toString("hex")}`;
}

// Comprueba si `password` (lo que escribió la persona) corresponde al hash `guardado`
async function verificarPassword(password, guardado) {
  const [salt, hash] = String(guardado ?? "").split(":"); // separa "salt:hash" en dos partes
  if (!salt || !hash) return false;
  // Se calcula el hash de lo escrito con el mismo salt y se compara con el guardado
  const calculado = await scryptAsync(String(password ?? ""), Buffer.from(salt, "hex"), 64);
  const esperado = Buffer.from(hash, "hex");
  // timingSafeEqual compara tardando siempre lo mismo, para no dar pistas por el tiempo de respuesta
  return esperado.length === calculado.length && timingSafeEqual(calculado, esperado);
}

// Hash de relleno: si el correo no existe se verifica contra él, así la respuesta tarda lo mismo
// (si no, un atacante podría adivinar qué correos existen midiendo cuánto tarda el servidor).
const HASH_FALSO = await hashPassword(randomBytes(16).toString("hex"));

// Contraseña temporal legible (sin 0/O ni 1/l/I para evitar confusiones al dictarla)
const LETRAS = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";
// Array.from({ length: 10 }, fn) crea una lista de 10 elementos llamando a fn para cada uno;
// aquí cada uno es una letra al azar, y .join("") los une en un texto.
export const passwordTemporal = () => Array.from({ length: 10 }, () => LETRAS[randomInt(LETRAS.length)]).join("");

// Lanza un error 400 si la contraseña nueva no cumple el mínimo de caracteres
export function validarPasswordNueva(nueva) {
  if (typeof nueva !== "string" || nueva.length < MIN_PASSWORD)
    throw new HttpError(400, `La contraseña debe tener al menos ${MIN_PASSWORD} caracteres`);
}

// " Ana@UAQ.mx " -> "ana@uaq.mx" (así el correo se compara siempre igual)
export const normalizarCorreo = (c) => String(c ?? "").trim().toLowerCase();

/* ---------- Cookie de sesión: "id.version.expira.firma" ----------
   - id:      id del usuario
   - version: version_sesion del usuario en la BD. Al cerrar sesión o cambiar la
              contraseña se incrementa, y todas las cookies anteriores dejan de valer.
   - expira:  momento (en milisegundos) en que la cookie caduca
   - firma:   HMAC de lo anterior con SESSION_SECRET (prueba de que la creó este servidor) */
const COOKIE = "cvu_sesion";
const DURACION = 8 * 60 * 60 * 1000; // 8 horas (en milisegundos)

// HMAC-SHA256: genera una firma a partir de los datos y la clave secreta
const firmar = (datos) => createHmac("sha256", SESSION_SECRET).update(datos).digest("hex");

// Crea la cookie de sesión en la respuesta (el navegador la guardará)
function abrirSesion(res, usuario) {
  const datos = `${usuario.id}.${usuario.version_sesion}.${Date.now() + DURACION}`; // Date.now() = hora actual en ms
  res.cookie(COOKIE, `${datos}.${firmar(datos)}`, {
    httpOnly: true, // el JavaScript de la página no puede leerla (protege contra robo de sesión)
    sameSite: "strict", // el navegador no la envía desde otros sitios web
    secure: process.env.NODE_ENV === "production", // en producción solo viaja por HTTPS
    maxAge: DURACION,
  });
}

const COLS_USUARIO = "id_usuario AS id, correo, rol, id_investigador, debe_cambiar, activo, version_sesion";

// Lee la cookie y carga al usuario de la BD (así un cambio de rol o una desactivación aplican de inmediato).
// Devuelve el usuario o null si no hay sesión válida. Lo guarda en req.usuario para no repetir el trabajo.
async function usuarioDeSesion(req) {
  if (req.usuario !== undefined) return req.usuario; // ya se calculó en esta misma petición
  req.usuario = null;
  // El navegador manda todas las cookies juntas: "a=1; cvu_sesion=...; b=2". Se busca la nuestra.
  // `?.` (encadenamiento opcional): si lo de la izquierda es undefined, no sigue y da undefined.
  const valor = (req.headers.cookie ?? "")
    .split(";")
    .map((c) => c.trim()) // .map transforma cada elemento de la lista
    .find((c) => c.startsWith(`${COOKIE}=`))
    ?.slice(COOKIE.length + 1); // quita "cvu_sesion=" del inicio
  const partes = (valor ?? "").split(".");
  if (partes.length !== 4) return null;
  const [id, version, exp, firma] = partes;
  // Se recalcula la firma; si no coincide con la de la cookie, alguien la alteró
  const esperada = firmar(`${id}.${version}.${exp}`);
  if (firma.length !== esperada.length || !timingSafeEqual(Buffer.from(firma), Buffer.from(esperada))) return null;
  if (Number(exp) < Date.now()) return null; // caducó
  const [[u]] = await pool.query(`SELECT ${COLS_USUARIO} FROM usuario WHERE id_usuario = ?`, [Number(id)]);
  if (!u || !u.activo || String(u.version_sesion) !== version) return null;
  // { ...u, x: y } copia todas las propiedades de u y cambia (o agrega) x.
  // MySQL devuelve 0/1; Boolean() lo convierte a false/true.
  req.usuario = { ...u, debe_cambiar: Boolean(u.debe_cambiar), activo: Boolean(u.activo) };
  return req.usuario;
}

// Datos de la sesión que ve el cliente (sin el hash ni datos internos)
const publico = (u) => u && { id: u.id, correo: u.correo, rol: u.rol, id_investigador: u.id_investigador, debe_cambiar: u.debe_cambiar };

/* ---------- Middlewares de permisos ----------
   Un middleware es una función (req, res, next) que se pone ANTES de una ruta.
   Si todo está bien llama a next() para dejar pasar la petición; si no, llama a
   next(error) y la petición termina con ese error.
   Uso en una ruta: router.post("/", requiereSesion, ah(async (req, res) => {...})) */

// Cualquier usuario con sesión que ya cambió su contraseña temporal
export const requiereSesion = (req, _res, next) =>
  usuarioDeSesion(req)
    .then((u) => { // .then(fn): cuando la promesa termine, ejecuta fn con el resultado
      if (!u) throw new HttpError(401, "Inicie sesión para hacer cambios");
      if (u.debe_cambiar) throw new HttpError(403, "Debe cambiar su contraseña temporal antes de hacer cambios");
      next();
    })
    .catch(next);

// Solo administradores. Es una lista de dos middlewares: primero requiereSesion y luego
// la comprobación del rol. Express ejecuta los dos en orden.
export const requiereAdmin = [
  requiereSesion,
  (req, _res, next) => next(req.usuario.rol === "admin" ? undefined : new HttpError(403, "Solo un administrador puede hacer esto")),
];

// El admin puede editar a cualquiera; el investigador, solo a sí mismo
export function verificarPermiso(req, idInvestigador) {
  const u = req.usuario;
  if (u.rol !== "admin" && u.id_investigador !== idInvestigador)
    throw new HttpError(403, "Solo puede modificar su propio CVU");
}

/* ---------- Rutas de sesión ---------- */
// Límite simple de intentos fallidos por IP: 5 cada 15 minutos (frena a quien intenta adivinar contraseñas).
// La IP real del cliente depende de "trust proxy" (ver server/index.js)
// Map = diccionario en memoria. Se pierde al reiniciar el servidor (aceptable para este uso).
const intentos = new Map(); // ip -> { n, desde }
const VENTANA = 15 * 60 * 1000;

// Limpieza periódica: borra las IPs cuya ventana ya venció para que el Map no crezca sin fin.
// setInterval(fn, ms) ejecuta fn cada ms milisegundos.
// unref() evita que este temporizador mantenga vivo el proceso.
setInterval(() => {
  const ahora = Date.now();
  for (const [ip, r] of intentos) if (ahora - r.desde >= VENTANA) intentos.delete(ip);
}, VENTANA).unref();

// Router = grupo de rutas que luego se monta en index.js con app.use("/api", rutasSesion)
export const rutasSesion = Router();

// POST /api/login  — recibe { correo, password } y, si son correctos, crea la cookie de sesión.
// POST es el método HTTP para enviar datos; GET es para solo leer.
rutasSesion.post("/login", ah(async (req, res) => {
  const ip = req.ip;
  const reg = intentos.get(ip);
  if (reg && Date.now() - reg.desde < VENTANA && reg.n >= 5)
    throw new HttpError(429, "Demasiados intentos. Espere 15 minutos."); // 429 = demasiadas peticiones

  const correo = normalizarCorreo(req.body?.correo);
  // Si hay correo se busca al usuario; si no, [[]] hace que u quede undefined
  const [[u]] = correo
    ? await pool.query(`SELECT ${COLS_USUARIO}, password_hash FROM usuario WHERE correo = ?`, [correo])
    : [[]];
  const ok = await verificarPassword(req.body?.password, u?.password_hash ?? HASH_FALSO);

  if (!u || !ok || !u.activo) {
    // Cuenta el intento fallido (reinicia el conteo si la ventana de 15 min ya pasó)
    const vigente = reg && Date.now() - reg.desde < VENTANA;
    const n = vigente ? reg.n + 1 : 1;
    intentos.set(ip, { n, desde: vigente ? reg.desde : Date.now() });
    const quedan = 5 - n;
    // Mismo mensaje si el correo no existe o la contraseña es incorrecta (no revela qué correos tienen cuenta)
    throw new HttpError(401, quedan === 0
      ? "Correo o contraseña incorrectos. Por seguridad, el acceso se bloqueó 15 minutos."
      : `Correo o contraseña incorrectos${quedan <= 2 ? `. Le quedan ${quedan} intento${quedan === 1 ? "" : "s"}.` : ""}`);
  }
  intentos.delete(ip); // entró bien: se olvidan sus intentos fallidos
  abrirSesion(res, u);
  res.json({ usuario: publico({ ...u, debe_cambiar: Boolean(u.debe_cambiar) }) });
}));

// POST /api/logout — cierra la sesión.
// Además de borrar la cookie, sube version_sesion: así una copia de la cookie deja de servir.
// Efecto: también se cierran las sesiones de esa cuenta en otros equipos.
rutasSesion.post("/logout", ah(async (req, res) => {
  const u = await usuarioDeSesion(req);
  if (u) await pool.query("UPDATE usuario SET version_sesion = version_sesion + 1 WHERE id_usuario = ?", [u.id]);
  res.clearCookie(COOKIE);
  res.status(204).end(); // 204 = "listo, sin contenido que devolver"
}));

// GET /api/sesion — el sitio la consulta al abrir para saber si ya hay alguien con sesión
rutasSesion.get("/sesion", ah(async (req, res) => res.json({ usuario: publico(await usuarioDeSesion(req)) })));

// POST /api/cambiar-password — cambiar la propia contraseña (también la temporal del primer ingreso).
// Cierra las demás sesiones abiertas de esa cuenta y renueva la actual.
rutasSesion.post("/cambiar-password", ah(async (req, res) => {
  const u = await usuarioDeSesion(req);
  if (!u) throw new HttpError(401, "Inicie sesión para cambiar su contraseña");
  const { actual, nueva } = req.body ?? {}; // saca las propiedades actual y nueva del cuerpo
  const [[fila]] = await pool.query("SELECT password_hash FROM usuario WHERE id_usuario = ?", [u.id]);
  // En el primer ingreso (contraseña temporal) no se vuelve a pedir la actual: esta sesión se
  // acaba de abrir con ella en el login, así que pedirla otra vez no agrega seguridad.
  if (!u.debe_cambiar && !(await verificarPassword(actual, fila.password_hash)))
    throw new HttpError(400, "La contraseña actual no es correcta");
  validarPasswordNueva(nueva);
  // Se compara contra la guardada (no contra "actual", que en el primer ingreso no se envía)
  if (await verificarPassword(nueva, fila.password_hash))
    throw new HttpError(400, "La contraseña nueva debe ser distinta de la actual");
  await pool.query(
    "UPDATE usuario SET password_hash = ?, debe_cambiar = 0, version_sesion = version_sesion + 1 WHERE id_usuario = ?",
    [await hashPassword(nueva), u.id]
  );
  // Nueva cookie con la versión nueva (la anterior ya no vale)
  abrirSesion(res, { id: u.id, version_sesion: u.version_sesion + 1 });
  res.json({ usuario: publico({ ...u, debe_cambiar: false }) });
}));
