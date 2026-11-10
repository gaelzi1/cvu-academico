// Cliente HTTP de la API (Express + MySQL)

// La administración registra aquí qué hacer si la sesión expira (respuesta 401)
let alExpirarSesion = null;
export const onSesionExpirada = (fn) => { alExpirarSesion = fn; };

// Hace la petición y devuelve el JSON. Si el servidor responde con error, lanza un Error
// con el mensaje { error } que manda la API, para mostrarlo tal cual en la interfaz.
// La cookie de sesión viaja sola (mismo origen gracias al proxy de Vite).
async function request(url, options) {
  const res = await fetch(url, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    // Un 401 en login o cambio de contraseña es "datos incorrectos", no "sesión expirada"
    if (res.status === 401 && url !== "/api/login" && url !== "/api/cambiar-password") alExpirarSesion?.();
    throw new Error(body.error || `Error ${res.status}`);
  }
  return res.status === 204 ? null : res.json(); // 204 = sin contenido
}

// Un método por cada endpoint del servidor (ver server/index.js)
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
  perfil: (id) => request(`/api/perfil/${id}`),
  orcid: (id) => request(`/api/orcid/${id}`),
  catalogoDivulgacion: () => request("/api/catalogos/divulgacion"),
  // CRUD genérico de las secciones del CVU (tabla = clave de server/tables.js)
  listar: (tabla, inv) => request(`/api/${tabla}?investigador=${inv}`),
  crear: (tabla, inv, valores) =>
    request(`/api/${tabla}`, { method: "POST", body: JSON.stringify({ investigador: inv, valores }) }),
  actualizar: (tabla, inv, id, valores) =>
    request(`/api/${tabla}/${id}`, { method: "PUT", body: JSON.stringify({ investigador: inv, valores }) }),
  eliminar: (tabla, inv, id) =>
    request(`/api/${tabla}/${id}?investigador=${inv}`, { method: "DELETE" }),
};