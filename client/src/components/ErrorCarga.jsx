import { btnOutline } from "./ui";

/* Mensaje cuando una página no pudo cargar sus datos (sin conexión, servidor caído...).
   En lugar de dejar solo el texto del error, explica qué pasó y ofrece una salida:
   "Reintentar" (y lo que se pase como children, p. ej. un enlace para volver).
   Props: mensaje = detalle técnico del error; onReintentar = vuelve a pedir los datos */
export default function ErrorCarga({ mensaje, onReintentar, children }) {
  return (
    <main id="contenido" tabIndex={-1} className="mx-auto max-w-xl px-4 py-12 text-center focus:outline-none">
      <div role="alert">
        <p className="text-lg font-semibold text-slate-900">No se pudo cargar la información</p>
        <p className="mt-1 text-sm text-slate-600">Revise su conexión a internet e intente de nuevo.</p>
        <p className="mt-2 text-xs text-slate-400">Detalle: {mensaje}</p>
      </div>
      <div className="mt-5 flex flex-wrap items-center justify-center gap-4">
        <button onClick={onReintentar} className={btnOutline}>Reintentar</button>
        {children}
      </div>
    </main>
  );
}
