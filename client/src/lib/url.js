// Devuelve la URL solo si es http(s); descarta "javascript:" y similares guardados antes de validarse.
// Las direcciones relativas (p. ej. las fotos subidas, "/api/fotos/…") se resuelven contra este sitio.
// Se usa antes de poner una URL de la BD en un enlace (href) o una imagen (src): un enlace
// "javascript:..." ejecutaría código en el navegador de quien le haga clic.
export function urlSegura(v) {
  try {
    return ["http:", "https:"].includes(new URL(v, window.location.origin).protocol) ? v : null;
  } catch {
    return null; // no era una URL
  }
}
