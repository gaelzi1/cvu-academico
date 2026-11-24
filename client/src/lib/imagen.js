/* ---------- Preparar la foto antes de subirla ----------
   Las fotos de cámara pesan varios MB y traen datos ocultos (EXIF: fecha, modelo del
   teléfono y a veces la ubicación GPS). Aquí se redibuja la imagen en un <canvas> a un
   tamaño máximo y se exporta como JPEG: queda ligera (≈100 KB) y sin esos datos. */

const LADO_MAX = 600; // píxeles del lado más largo (la foto se muestra a 112 px como máximo)
const CALIDAD = 0.85; // calidad JPEG de 0 a 1

// archivo: el File que eligió el usuario. Devuelve una promesa con un Blob JPEG.
export async function prepararFoto(archivo) {
  if (!archivo.type.startsWith("image/")) throw new Error("El archivo elegido no es una imagen");
  let img;
  try {
    // createImageBitmap decodifica la imagen y respeta la orientación del EXIF (fotos giradas)
    img = await createImageBitmap(archivo, { imageOrientation: "from-image" });
  } catch {
    throw new Error("No se pudo leer la imagen. Use una foto JPG, PNG o WebP.");
  }
  const escala = Math.min(1, LADO_MAX / Math.max(img.width, img.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(img.width * escala);
  canvas.height = Math.round(img.height * escala);
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#fff"; // fondo blanco: las zonas transparentes de un PNG no quedan negras
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  img.close?.();
  return new Promise((ok, falla) =>
    canvas.toBlob((b) => (b ? ok(b) : falla(new Error("No se pudo procesar la imagen"))), "image/jpeg", CALIDAD)
  );
}
