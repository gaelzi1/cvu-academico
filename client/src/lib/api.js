/* =====================================================================
   CLIENTE HTTP DE LA API (Express + MySQL)
   ---------------------------------------------------------------------
   Todas las comunicaciones del sitio web con el servidor pasan por aquí.
   Así los componentes no tienen que saber direcciones ni detalles:
   solo llaman, por ejemplo, `await api.investigadores()`.

   fetch(url, opciones) es la función del navegador para hacer
   peticiones HTTP. Devuelve una promesa (ver `await` en server/db.js).
   JSON.stringify(objeto) convierte un objeto en texto JSON para enviarlo.
   ===================================================================== */

// La administración registra aquí qué hacer si la sesión expira (respuesta 401)
let alExpirarSesion = null;
export const onSesionExpirada = (fn) => { alExpirarSesion = fn; };

// Hace la petición y devuelve el JSON. Si el servidor responde con error, lanza un Error
// con el mensaje { error } que manda la API, para mostrarlo tal cual en la interfaz.
// La cookie de sesión viaja sola (mismo origen gracias al proxy de Vite).
// options = { method: "POST", body: "..." } (sin method, fetch usa GET)
async function request(url, options) {
  const res = await fetch(url, {
    headers: { "Content-Type": "application/json" }, // avisa al servidor que el cuerpo es JSON
    ...options, // copia aquí lo que venga en options
  });
  if (!res.ok) {
    // Si la respuesta de error no trae JSON válido, se usa un objeto vacío
    const body = await res.json().catch(() => ({}));
    // Un 401 en login o cambio de contraseña es "datos incorrectos", no "sesión expirada"
    if (res.status === 401 && url !== "/api/login" && url !== "/api/cambiar-password") alExpirarSesion?.();
    throw new Error(body.error || `Error ${res.status}`);
  }
  return res.status === 204 ? null : res.json(); // 204 = sin contenido
}

// Un método por cada endpoint del servidor (ver server/index.js).
// (endpoint = cada dirección + método que atiende la API, p. ej. "POST /api/login")
export const api = {
  sesion: () => request("/api/sesion"),
  login: (correo, password) => request("/api/login", { method: "POST", body: JSON.stringify({ correo, password }) }),
  logout: () => request("/api/logout", { method: "POST" }),
  cambiarPassword: (actual, nueva) =>
    request("/api/cambiar-password", { method: "POST", body: JSON.stringify({ actual, nueva }) }),
  usuarios: () => request("/api/usuarios"),
  crearUsuario: (datos) => request("/api/usuarios", { method: "POST", body: JSON.stringify(datos) }),
  actualizarUsuario: (id, datos) => request(`/api/usuarios/${id}`, { method: "PUT", body: JSON.stringify(datos) }),
  restablecerUsuario: (id) => request(`/api/usuarios/${id}/restablecer`, { method: "POST" }),
  eliminarUsuario: (id) => request(`/api/usuarios/${id}`, { method: "DELETE" }),
  investigadores: () => request("/api/investigadores"),
  crearInvestigador: (datos) =>
    request("/api/investigadores", { method: "POST", body: JSON.stringify(datos) }),
  actualizarInvestigador: (id, datos) =>
    request(`/api/investigadores/${id}`, { method: "PUT", body: JSON.stringify(datos) }),
  eliminarInvestigador: (id) => request(`/api/investigadores/${id}`, { method: "DELETE" }),
  // La foto viaja como archivo (no JSON): el cuerpo es la imagen y Content-Type dice su tipo
  subirFoto: (id, imagen) =>
    request(`/api/investigadores/${id}/foto`, { method: "PUT", headers: { "Content-Type": imagen.type }, body: imagen }),
  quitarFoto: (id) => request(`/api/investigadores/${id}/foto`, { method: "DELETE" }),
  perfil: (id) => request(`/api/perfil/${id}`),
  orcid: (id) => request(`/api/orcid/${id}`),
  catalogoDivulgacion: () => request("/api/catalogos/divulgacion"),
  instituciones: () => request("/api/catalogos/instituciones"),
  // CRUD genérico de las secciones del CVU (tabla = clave de server/tables.js)
  listar: (tabla, inv) => request(`/api/${tabla}?investigador=${inv}`),
  crear: (tabla, inv, valores) =>
    request(`/api/${tabla}`, { method: "POST", body: JSON.stringify({ investigador: inv, valores }) }),
  actualizar: (tabla, inv, id, valores) =>
    request(`/api/${tabla}/${id}`, { method: "PUT", body: JSON.stringify({ investigador: inv, valores }) }),
  eliminar: (tabla, inv, id) =>
    request(`/api/${tabla}/${id}?investigador=${inv}`, { method: "DELETE" }),
};
