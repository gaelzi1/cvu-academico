// Autenticación de la administración.
// Una contraseña de administrador (ADMIN_PASSWORD) y una cookie firmada con SESSION_SECRET.
// Las consultas (GET) son públicas; crear, editar y eliminar requieren sesión.
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { Router } from "express";
import { HttpError } from "./http.js";

const { ADMIN_PASSWORD, SESSION_SECRET } = process.env;
if (!ADMIN_PASSWORD || !SESSION_SECRET || SESSION_SECRET.length < 32) {
  console.error("Configure ADMIN_PASSWORD y SESSION_SECRET (32+ caracteres) en server/.env (ver server/.env.example)");
  process.exit(1);
}

const COOKIE = "cvu_sesion";
const DURACION = 8 * 60 * 60 * 1000; // 8 horas

const firmar = (exp) => createHmac("sha256", SESSION_SECRET).update(String(exp)).digest("hex");
const sha = (s) => createHash("sha256").update(String(s)).digest();

function sesionValida(req) {
  const valor = (req.headers.cookie ?? "")
    .split(";")
    .map((c) => c.trim())
    .find((c) => c.startsWith(`${COOKIE}=`))
    ?.slice(COOKIE.length + 1);
  const [exp, firma] = (valor ?? "").split(".");
  if (!exp || !firma || Number(exp) < Date.now()) return false;
  const esperada = firmar(exp);
  return firma.length === esperada.length && timingSafeEqual(Buffer.from(firma), Buffer.from(esperada));
}

// Middleware para las rutas que modifican datos
export const requiereAdmin = (req, _res, next) =>
  next(sesionValida(req) ? undefined : new HttpError(401, "Inicie sesión para hacer cambios"));

// Límite simple de intentos fallidos por IP: 5 cada 15 minutos
const intentos = new Map(); // ip -> { n, desde }
const VENTANA = 15 * 60 * 1000;

export const rutasSesion = Router();

rutasSesion.post("/login", (req, res) => {
  const ip = req.ip;
  const reg = intentos.get(ip);
  if (reg && Date.now() - reg.desde < VENTANA && reg.n >= 5)
    throw new HttpError(429, "Demasiados intentos. Espere 15 minutos.");
  if (!timingSafeEqual(sha(req.body?.password), sha(ADMIN_PASSWORD))) {
    const vigente = reg && Date.now() - reg.desde < VENTANA;
    const n = vigente ? reg.n + 1 : 1;
    intentos.set(ip, { n, desde: vigente ? reg.desde : Date.now() });
    const quedan = 5 - n;
    throw new HttpError(401, quedan === 0
      ? "Contraseña incorrecta. Por seguridad, el acceso se bloqueó 15 minutos."
      : `Contraseña incorrecta${quedan <= 2 ? `. Le quedan ${quedan} intento${quedan === 1 ? "" : "s"}.` : ""}`);
  }
  intentos.delete(ip);
  const exp = Date.now() + DURACION;
  res.cookie(COOKIE, `${exp}.${firmar(exp)}`, {
    httpOnly: true,
    sameSite: "strict",
    secure: process.env.NODE_ENV === "production",
    maxAge: DURACION,
  });
  res.status(204).end();
});

rutasSesion.post("/logout", (_req, res) => {
  res.clearCookie(COOKIE);
  res.status(204).end();
});

rutasSesion.get("/sesion", (req, res) => res.json({ admin: sesionValida(req) }));
