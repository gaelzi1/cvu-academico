/* =====================================================================
   FOTOS DE LOS INVESTIGADORES (archivos subidos)
   ---------------------------------------------------------------------
   Las fotos se guardan como archivos en server/uploads/fotos/ y la
   columna investigador.foto_url guarda su dirección pública, p. ej.
   "/api/fotos/7-3f9a1c2b.jpg". server/index.js sirve esa carpeta.
   La carpeta uploads/ no se sube a git (ver .gitignore): respáldela
   junto con la base de datos.
   ===================================================================== */
import { mkdir, unlink, writeFile } from "node:fs/promises";
import { randomBytes } from "node:crypto";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { HttpError } from "./http.js";

// Carpeta absoluta server/uploads/fotos (sin importar desde dónde se arranque el servidor)
export const DIR_FOTOS = path.join(path.dirname(fileURLToPath(import.meta.url)), "uploads", "fotos");
// Prefijo con el que el navegador pide las fotos
export const PREFIJO_FOTOS = "/api/fotos/";
// Tamaño máximo aceptado (el cliente ya reduce la imagen antes de subirla)
export const MAX_FOTO = 2 * 1024 * 1024; // 2 MB

// Reconoce el formato por los primeros bytes del archivo ("número mágico"), no por lo que diga
// el navegador: así no se puede subir, por ejemplo, un HTML o un SVG disfrazado de imagen.
function extension(buf) {
  if (buf.length > 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "jpg";
  if (buf.length > 8 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "png";
  if (buf.length > 12 && buf.toString("ascii", 0, 4) === "RIFF" && buf.toString("ascii", 8, 12) === "WEBP") return "webp";
  return null;
}

// Guarda la imagen (un Buffer con los bytes) y devuelve su dirección pública
export async function guardarFoto(idInvestigador, buf) {
  if (!Buffer.isBuffer(buf) || buf.length === 0) throw new HttpError(400, "No se recibió ninguna imagen");
  const ext = extension(buf);
  if (!ext) throw new HttpError(400, "La foto debe ser una imagen JPG, PNG o WebP");
  await mkdir(DIR_FOTOS, { recursive: true });
  // Nombre nuevo en cada subida: evita que el navegador muestre la foto anterior guardada en caché
  const nombre = `${idInvestigador}-${randomBytes(6).toString("hex")}.${ext}`;
  await writeFile(path.join(DIR_FOTOS, nombre), buf);
  return PREFIJO_FOTOS + nombre;
}

// Borra el archivo de una foto subida. Ignora direcciones externas (fotos antiguas guardadas
// como URL) y archivos que ya no existen.
export async function borrarFoto(url) {
  if (!url?.startsWith(PREFIJO_FOTOS)) return;
  const nombre = path.basename(url); // basename evita salir de la carpeta con "../"
  await unlink(path.join(DIR_FOTOS, nombre)).catch(() => {});
}
