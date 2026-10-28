// Devuelve la URL solo si es http(s); descarta "javascript:" y similares guardados antes de validarse
export function urlSegura(v) {
  try {
    return ["http:", "https:"].includes(new URL(v).protocol) ? v : null;
  } catch {
    return null;
  }
}
