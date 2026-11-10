// Autenticación y permisos de la administración.
// Cada persona entra con su correo y contraseña (tabla `usuario`). Hay dos perfiles:
//   - admin:        edita todos los investigadores y gestiona las cuentas.
//   - investigador: solo edita su propio CVU (el investigador ligado a su cuenta).
// La sesión es una cookie firmada con SESSION_SECRET. Las consultas (GET) son públicas.
import { createHmac, randomBytes, randomInt, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { Router } from "express";
import { pool } from "./db.js";
import { HttpError, ah } from "./http.js";

const { SESSION_SECRET } = process.env;
if (!SESSION_SECRET || SESSION_SECRET.length < 32) {
  console.error("Configure SESSION_SECRET (32+ caracteres) en server/.env (ver server/.env.example)");
  process.exit(1);
}

/* ---------- Contraseñas ---------- */
const scryptAsync = promisify(scrypt);
export const MIN_PASSWORD = 8;

// Guarda "salt:hash" en hexadecimal; nunca se guarda la contraseña
export async function hashPassword(password) {
  const salt = randomBytes(16);
  const hash = await scryptAsync(String(password), salt, 64);
  return `${salt.toString("hex")}:${hash.toString("hex")}`;
}

async function verificarPassword(password, guardado) {
  const [salt, hash] = String(guardado ?? "").split(":");
  if (!salt || !hash) return false;
  const calculado = await scryptAsync(String(password ?? ""), Buffer.from(salt, "hex"), 64);
  const esperado = Buffer.from(hash, "hex");
  return esperado.length === calculado.length && timingSafeEqual(calculado, esperado);
}

// Hash de relleno: si el correo no existe se verifica contra él, así la respuesta tarda lo mismo
const HASH_FALSO = await hashPassword(randomBytes(16).toString("hex"));

// Contraseña temporal legible (sin 0/O ni 1/l/I para evitar confusiones al dictarla)
const LETRAS = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";
export const passwordTemporal = () => Array.from({ length: 10 }, () => LETRAS[randomInt(LETRAS.length)]).join("");

export function validarPasswordNueva(nueva) {
  if (typeof nueva !== "string" || nueva.length < MIN_PASSWORD)
    throw new HttpError(400, `La contraseña debe tener al menos ${MIN_PASSWORD} caracteres`);
}

export const normalizarCorreo = (c) => String(c ?? "").trim().toLowerCase();

/* ---------- Cookie de sesión: "id.version.expira.firma" ---------- */
const COOKIE = "cvu_sesion";
const DURACION = 8 * 60 * 60 * 1000; // 8 horas

const firmar = (datos) => createHmac("sha256", SESSION_SECRET).update(datos).digest("hex");

function abrirSesion(res, usuario) {
  const datos = `${usuario.id}.${usuario.version_sesion}.${Date.now() + DURACION}`;
  res.cookie(COOKIE, `${datos}.${firmar(datos)}`, {
    httpOnly: true,
    sameSite: "strict",
    secure: process.env.NODE_ENV === "production",
    maxAge: DURACION,
  });
}

const COLS_USUARIO = "id_usuario AS id, correo, rol, id_investigador, debe_cambiar, activo, version_sesion";

// Lee la cookie y carga al usuario de la BD (así un cambio de rol o una desactivación aplican de inmediato)
async function usuarioDeSesion(req) {
  if (req.usuario !== undefined) return req.usuario;
  req.usuario = null;
  const valor = (req.headers.cookie ?? "")
    .split(";")
    .map((c) => c.trim())
    .find((c) => c.startsWith(`${COOKIE}=`))
    ?.slice(COOKIE.length + 1);
  const partes = (valor ?? "").split(".");
  if (partes.length !== 4) return null;
  const [id, version, exp, firma] = partes;
  const esperada = firmar(`${id}.${version}.${exp}`);
  if (firma.length !== esperada.length || !timingSafeEqual(Buffer.from(firma), Buffer.from(esperada))) return null;
  if (Number(exp) < Date.now()) return null;
  const [[u]] = await pool.query(`SELECT ${COLS_USUARIO} FROM usuario WHERE id_usuario = ?`, [Number(id)]);
  if (!u || !u.activo || String(u.version_sesion) !== version) return null;
  req.usuario = { ...u, debe_cambiar: Boolean(u.debe_cambiar), activo: Boolean(u.activo) };
  return req.usuario;
}

// Datos de la sesión que ve el cliente
const publico = (u) => u && { id: u.id, correo: u.correo, rol: u.rol, id_investigador: u.id_investigador, debe_cambiar: u.debe_cambiar };

/* ---------- Middlewares de permisos ---------- */
// Cualquier usuario con sesión que ya cambió su contraseña temporal
export const requiereSesion = (req, _res, next) =>
  usuarioDeSesion(req)
    .then((u) => {
      if (!u) throw new HttpError(401, "Inicie sesión para hacer cambios");
      if (u.debe_cambiar) throw new HttpError(403, "Debe cambiar su contraseña temporal antes de hacer cambios");
      next();
    })
    .catch(next);

// Solo administradores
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
// Límite simple de intentos fallidos por IP: 5 cada 15 minutos
// La IP real del cliente depende de "trust proxy" (ver server/index.js)
const intentos = new Map(); // ip -> { n, desde }
const VENTANA = 15 * 60 * 1000;

// Limpieza periódica: borra las IPs cuya ventana ya venció para que el Map no crezca sin fin.
// unref() evita que este temporizador mantenga vivo el proceso.
setInterval(() => {
  const ahora = Date.now();
  for (const [ip, r] of intentos) if (ahora - r.desde >= VENTANA) intentos.delete(ip);
}, VENTANA).unref();

export const rutasSesion = Router();

rutasSesion.post("/login", ah(async (req, res) => {
  const ip = req.ip;
  const reg = intentos.get(ip);
  if (reg && Date.now() - reg.desde < VENTANA && reg.n >= 5)
    throw new HttpError(429, "Demasiados intentos. Espere 15 minutos.");

  const correo = normalizarCorreo(req.body?.correo);
  const [[u]] = correo
    ? await pool.query(`SELECT ${COLS_USUARIO}, password_hash FROM usuario WHERE correo = ?`, [correo])
    : [[]];
  const ok = await verificarPassword(req.body?.password, u?.password_hash ?? HASH_FALSO);

  if (!u || !ok || !u.activo) {
    const vigente = reg && Date.now() - reg.desde < VENTANA;
    const n = vigente ? reg.n + 1 : 1;
    intentos.set(ip, { n, desde: vigente ? reg.desde : Date.now() });
    const quedan = 5 - n;
    // Mismo mensaje si el correo no existe o la contraseña es incorrecta (no revela qué correos tienen cuenta)
    throw new HttpError(401, quedan === 0
      ? "Correo o contraseña incorrectos. Por seguridad, el acceso se bloqueó 15 minutos."
      : `Correo o contraseña incorrectos${quedan <= 2 ? `. Le quedan ${quedan} intento${quedan === 1 ? "" : "s"}.` : ""}`);
  }
  intentos.delete(ip);
  abrirSesion(res, u);
  res.json({ usuario: publico({ ...u, debe_cambiar: Boolean(u.debe_cambiar) }) });
}));

// Además de borrar la cookie, sube version_sesion: así una copia de la cookie deja de servir.
// Efecto: también se cierran las sesiones de esa cuenta en otros equipos.
rutasSesion.post("/logout", ah(async (req, res) => {
  const u = await usuarioDeSesion(req);
  if (u) await pool.query("UPDATE usuario SET version_sesion = version_sesion + 1 WHERE id_usuario = ?", [u.id]);
  res.clearCookie(COOKIE);
  res.status(204).end();
}));

rutasSesion.get("/sesion", ah(async (req, res) => res.json({ usuario: publico(await usuarioDeSesion(req)) })));

// Cambiar la propia contraseña (también la temporal del primer ingreso).
// Cierra las demás sesiones abiertas de esa cuenta y renueva la actual.
rutasSesion.post("/cambiar-password", ah(async (req, res) => {
  const u = await usuarioDeSesion(req);
  if (!u) throw new HttpError(401, "Inicie sesión para cambiar su contraseña");
  const { actual, nueva } = req.body ?? {};
  const [[fila]] = await pool.query("SELECT password_hash FROM usuario WHERE id_usuario = ?", [u.id]);
  if (!(await verificarPassword(actual, fila.password_hash))) throw new HttpError(400, "La contraseña actual no es correcta");
  validarPasswordNueva(nueva);
  if (nueva === actual) throw new HttpError(400, "La contraseña nueva debe ser distinta de la actual");
  await pool.query(
    "UPDATE usuario SET password_hash = ?, debe_cambiar = 0, version_sesion = version_sesion + 1 WHERE id_usuario = ?",
    [await hashPassword(nueva), u.id]
  );
  abrirSesion(res, { id: u.id, version_sesion: u.version_sesion + 1 });
  res.json({ usuario: publico({ ...u, debe_cambiar: false }) });
}));
