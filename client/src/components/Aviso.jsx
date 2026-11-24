import { useEffect } from "react";
import Icono from "./Icono";

/* ---------- Aviso temporal (confirmación de acciones) ----------
   El recuadro oscuro que aparece abajo a la derecha, p. ej. "Investigador creado". */
// Se muestra mientras `texto` no esté vacío y se cierra solo a los 3.5 s.
// onCerrar debe ser estable (useCallback) para que el temporizador no se reinicie en cada render.
// (useCallback es un hook que hace que una función sea "la misma" entre re-renders.)
export default function Aviso({ texto, onCerrar }) {
  // Cada vez que cambia el texto se programa el cierre (useEffect: ver lib/ruta.js)
  useEffect(() => {
    if (!texto) return;
    const t = setTimeout(onCerrar, 3500); // setTimeout: ejecuta onCerrar dentro de 3500 ms
    return () => clearTimeout(t); // si el texto cambia antes, se cancela el temporizador anterior
  }, [texto, onCerrar]);

  if (!texto) return null; // devolver null = no dibujar nada
  // role="status" y aria-live: los lectores de pantalla (para personas ciegas) leen el aviso en voz alta
  return (
    <div role="status" aria-live="polite"
      className="fixed inset-x-4 bottom-4 z-50 flex sm:inset-x-auto sm:bottom-5 sm:right-5 items-center gap-3 rounded-lg bg-slate-900 px-4 py-3 text-sm text-white shadow-lg">
      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500"><Icono n="ok" className="h-3.5 w-3.5" /></span>
      {texto}
      {/* onClick={fn}: función que se ejecuta al hacer clic */}
      <button onClick={onCerrar} aria-label="Cerrar aviso" className="ml-1 text-slate-400 hover:text-white">
        <Icono n="cerrar" />
      </button>
    </div>
  );
}
