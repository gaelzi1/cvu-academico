// Cliente HTTP de la API (Express + MySQL)

// La administración registra aquí qué hacer si la sesión expira (respuesta 401)
let alExpirarSesion = null;
export const onSesionExpirada = (fn) => { alExpirarSesion = fn; };

async function request(url, options) {
  const res = await fetch(url, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    if (res.status === 401 && url !== "/api/login") alExpirarSesion?.();
    throw new Error(body.error || `Error ${res.status}`);
  }
  return res.status === 204 ? null : res.json();
}

export const api = {
  sesion: () => request("/api/sesion"),
  login: (password) => request("/api/login", { method: "POST", body: JSON.stringify({ password }) }),
  logout: () => request("/api/logout", { method: "POST" }),
  investigadores: () => request("/api/investigadores"),
  crearInvestigador: (datos) =>
    request("/api/investigadores", { method: "POST", body: JSON.stringify(datos) }),
  actualizarInvestigador: (id, datos) =>
    request(`/api/investigadores/${id}`, { method: "PUT", body: JSON.stringify(datos) }),
  eliminarInvestigador: (id) => request(`/api/investigadores/${id}`, { method: "DELETE" }),
  perfil: (id) => request(`/api/perfil/${id}`),
  orcid: (id) => request(`/api/orcid/${id}`),
  catalogoDivulgacion: () => request("/api/catalogos/divulgacion"),
  listar: (tabla, inv) => request(`/api/${tabla}?investigador=${inv}`),
  crear: (tabla, inv, valores) =>
    request(`/api/${tabla}`, { method: "POST", body: JSON.stringify({ investigador: inv, valores }) }),
  actualizar: (tabla, inv, id, valores) =>
    request(`/api/${tabla}/${id}`, { method: "PUT", body: JSON.stringify({ investigador: inv, valores }) }),
  eliminar: (tabla, inv, id) =>
    request(`/api/${tabla}/${id}?investigador=${inv}`, { method: "DELETE" }),
};