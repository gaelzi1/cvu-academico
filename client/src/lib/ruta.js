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

   ¿Por qué? Normalmente, al hacer clic en un enlace el navegador pide una
   página nueva al servidor y recarga todo. Aquí, en cambio, solo se
   cambia la dirección de la barra (History API: window.history) y React
   dibuja la pantalla que corresponde. Es más rápido y no se pierde lo
   que ya estaba cargado.
---------------------------------------------------------------- */
// Nombre de un evento propio: se "dispara" cada vez que navegar() cambia la ruta
const EVENTO = "cvu:ruta";

/* "Guardia" de salida: un formulario con cambios sin guardar registra aquí una función que
   pregunta si se pueden descartar (devuelve true = sí se puede salir). navegar() la consulta
   antes de cambiar de página. Uso dentro de un componente:
       useEffect(() => ponerGuardia(() => window.confirm("¿Descartar?")), []);
   (ponerGuardia devuelve la función que la quita, que useEffect llama al desaparecer el componente) */
let guardia = null;
export function ponerGuardia(fn) {
  guardia = fn;
  return () => { if (guardia === fn) guardia = null; };
}

// Lleva el foco del teclado (y del lector de pantalla) al contenido principal de la página nueva:
// el elemento con id="contenido" (con tabIndex={-1} para poder recibirlo)
export function enfocarContenido() {
  // requestAnimationFrame: espera a que React dibuje la página nueva
  requestAnimationFrame(() => document.getElementById("contenido")?.focus({ preventScroll: true }));
}

// Cambia la ruta. Con { reemplazar: true } no se agrega una entrada al historial
// (el botón Atrás no regresará a la ruta anterior); se usa para corregir URLs inválidas.
// { forzar: true } ignora la guardia (para correcciones automáticas de la URL).
// Devuelve true si se cambió de página.
export function navegar(ruta, { reemplazar = false, forzar = false } = {}) {
  if (ruta === window.location.pathname) return false; // ya estamos ahí
  if (guardia && !forzar && !guardia()) return false; // hay cambios sin guardar y el usuario se quedó
  // window.history[x](...) llama a replaceState o pushState según `reemplazar`
  window.history[reemplazar ? "replaceState" : "pushState"](null, "", ruta);
  window.dispatchEvent(new Event(EVENTO)); // avisa a todos los useRuta()
  if (!reemplazar) {
    window.scrollTo(0, 0); // página nueva: sube al inicio
    enfocarContenido();
  }
  return true;
}

/* "Hook" de React: función cuyo nombre empieza con "use" y que solo se puede llamar
   dentro de un componente. Los hooks de React que aparecen en el proyecto:
   - useState(inicial): guarda un dato del componente ("estado") que sobrevive entre
     re-renders. Devuelve [valor, setValor]; llamar a setValor(nuevo) cambia el dato
     y hace que React vuelva a dibujar el componente.
   - useEffect(fn, [deps]): ejecuta fn DESPUÉS de dibujar, y otra vez cada vez que
     cambie algo de la lista [deps]. Con [] se ejecuta solo al aparecer el componente.
     Si fn devuelve una función, React la ejecuta al quitar el componente ("limpieza").
   useRuta es un hook propio construido con esos dos. */
export function useRuta() {
  const [ruta, setRuta] = useState(() => window.location.pathname);
  useEffect(() => {
    const actualizar = () => setRuta(window.location.pathname);
    // popstate = el usuario usó Atrás/Adelante; EVENTO = se llamó a navegar()
    window.addEventListener("popstate", actualizar);
    window.addEventListener(EVENTO, actualizar);
    return () => { // limpieza: deja de escuchar cuando el componente desaparece
      window.removeEventListener("popstate", actualizar);
      window.removeEventListener(EVENTO, actualizar);
    };
  }, []);
  return ruta;
}

// Segmentos ":nombre" = parámetro; ":nombre?" = parámetro opcional (solo al final)
// Ej.: coincide("/perfil/:id/:seccion?", "/perfil/3/docencia") -> { id: "3", seccion: "docencia" }
//      coincide("/perfil/:id/:seccion?", "/perfil/3")          -> { id: "3", seccion: undefined }
//      coincide("/perfil/:id/:seccion?", "/admin")             -> null
export function coincide(patron, ruta) {
  // "/perfil/:id" -> ["perfil", ":id"]  (filter(Boolean) quita los textos vacíos)
  const p = patron.split("/").filter(Boolean);
  let r;
  try {
    // decodeURIComponent convierte "%20" en espacio, etc.
    r = ruta.split("/").filter(Boolean).map(decodeURIComponent);
  } catch {
    return null; // URL mal codificada
  }
  const minimos = p.filter((s) => !s.endsWith("?")).length; // segmentos obligatorios
  if (r.length < minimos || r.length > p.length) return null;
  const params = {};
  for (let i = 0; i < p.length; i++) {
    // ":seccion?" -> nombre "seccion"; su valor es el segmento de la ruta en esa posición
    if (p[i].startsWith(":")) params[p[i].slice(1).replace(/\?$/, "")] = r[i];
    else if (p[i] !== r[i]) return null; // segmento fijo que no coincide
  }
  return params;
}
