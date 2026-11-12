import { useEffect, useState } from "react";

/* ---------------------------------------------------------------
   Rutas del navegador sin recargar la página (History API).
   - navegar(ruta): cambia la URL y avisa a los componentes que usan useRuta()
   - useRuta(): devuelve la ruta actual (location.pathname) y se actualiza
     al navegar o al usar los botones Atrás/Adelante
   - coincide(patron, ruta): compara con "/perfil/:id/:seccion?" y devuelve
     los parámetros ({ id, seccion }) o null si no coincide
   El servidor web debe responder index.html en cualquier ruta que no sea /api
   (Vite ya lo hace en desarrollo).
---------------------------------------------------------------- */
const EVENTO = "cvu:ruta";

export function navegar(ruta, { reemplazar = false } = {}) {
  if (ruta === window.location.pathname) return;
  window.history[reemplazar ? "replaceState" : "pushState"](null, "", ruta);
  window.dispatchEvent(new Event(EVENTO));
  if (!reemplazar) window.scrollTo(0, 0);
}

export function useRuta() {
  const [ruta, setRuta] = useState(() => window.location.pathname);
  useEffect(() => {
    const actualizar = () => setRuta(window.location.pathname);
    window.addEventListener("popstate", actualizar);
    window.addEventListener(EVENTO, actualizar);
    return () => {
      window.removeEventListener("popstate", actualizar);
      window.removeEventListener(EVENTO, actualizar);
    };
  }, []);
  return ruta;
}

// Segmentos ":nombre" = parámetro; ":nombre?" = parámetro opcional (solo al final)
export function coincide(patron, ruta) {
  const p = patron.split("/").filter(Boolean);
  let r;
  try {
    r = ruta.split("/").filter(Boolean).map(decodeURIComponent);
  } catch {
    return null; // URL mal codificada
  }
  const minimos = p.filter((s) => !s.endsWith("?")).length;
  if (r.length < minimos || r.length > p.length) return null;
  const params = {};
  for (let i = 0; i < p.length; i++) {
    if (p[i].startsWith(":")) params[p[i].slice(1).replace(/\?$/, "")] = r[i];
    else if (p[i] !== r[i]) return null;
  }
  return params;
}
