// Crea (o restablece) una cuenta de administrador desde la terminal.
// Sirve para dar de alta al primer admin, o para recuperar el acceso si se olvidó la contraseña.
//   npm run crear-admin -- correo@ejemplo.com "ContraseñaSegura"
// Si se omite la contraseña se genera una temporal. En ambos casos se pide cambiarla al entrar.
import "dotenv/config";
import { pool } from "./db.js";
import { hashPassword, passwordTemporal, normalizarCorreo, MIN_PASSWORD } from "./auth.js";

const args = process.argv.slice(2);
const [correoArg, passArg] = args;
const correo = normalizarCorreo(correoArg);
const USO = 'Uso: npm --prefix server run crear-admin -- correo@ejemplo.com ["contraseña"]';
// Más de dos argumentos casi siempre es un comando pegado dos veces: no se adivina, se rechaza
if (args.length > 2) {
  console.error(`Se recibieron ${args.length} argumentos; ¿pegó el comando dos veces?\n${USO}`);
  process.exit(1);
}
if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) {
  console.error(USO);
  process.exit(1);
}
if (passArg?.startsWith("-")) {
  console.error(`La contraseña no puede empezar con "-" (parece una opción de npm).\n${USO}`);
  process.exit(1);
}
if (passArg !== undefined && passArg.length < MIN_PASSWORD) {
  console.error(`La contraseña debe tener al menos ${MIN_PASSWORD} caracteres`);
  process.exit(1);
}
const password = passArg ?? passwordTemporal();

try {
  // Si el correo ya existe, la cuenta se convierte en admin con la contraseña nueva
  // y se cierran sus sesiones abiertas (version_sesion + 1)
  const [r] = await pool.query(
    `INSERT INTO usuario (correo, rol, password_hash, debe_cambiar) VALUES (?, 'admin', ?, 1)
     ON DUPLICATE KEY UPDATE rol = 'admin', id_investigador = NULL, activo = 1, password_hash = VALUES(password_hash),
                             debe_cambiar = 1, version_sesion = version_sesion + 1`,
    [correo, await hashPassword(password)]
  );
  // MySQL reporta affectedRows = 1 en un INSERT nuevo y 2 cuando se aplicó el UPDATE
  console.log(r.affectedRows === 1 ? `Administrador creado: ${correo}` : `Cuenta restablecida como administrador: ${correo}`);
  if (!passArg) console.log(`Contraseña temporal: ${password}`);
  console.log("Al entrar a /admin se le pedirá cambiar la contraseña.");
} catch (e) {
  console.error(e.code === "ER_NO_SUCH_TABLE"
    ? "No existe la tabla usuario. Ejecute primero database/migraciones/001_usuarios.sql"
    : e.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}
