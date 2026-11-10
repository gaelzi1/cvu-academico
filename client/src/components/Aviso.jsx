import { useEffect } from "react";
import Icono from "./Icono";

/* ---------- Aviso temporal (confirmación de acciones) ---------- */
// Se muestra mientras `texto` no esté vacío y se cierra solo a los 3.5 s.
// onCerrar debe ser estable (useCallback) para que el temporizador no se reinicie en cada render.
export default function Aviso({ texto, onCerrar }) {
  useEffect(() => {
    if (!texto) return;
    const t = setTimeout(onCerrar, 3500);
    return () => clearTimeout(t);
  }, [texto, onCerrar]);

  if (!texto) return null;
  return (
    <div role="status" aria-live="polite"
      className="fixed bottom-5 right-5 z-50 flex items-center gap-3 rounded-lg bg-slate-900 px-4 py-3 text-sm text-white shadow-lg">
      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500"><Icono n="ok" className="h-3.5 w-3.5" /></span>
      {texto}
      <button onClick={onCerrar} aria-label="Cerrar aviso" className="ml-1 text-slate-400 hover:text-white">
        <Icono n="cerrar" />
      </button>
    </div>
  );
}
