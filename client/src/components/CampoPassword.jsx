import { useState } from "react";
import { inputCls } from "./ui";

/* ---------- Campo de contraseña con botón para mostrarla ----------
   Icono de ojo: tachado = la contraseña se está viendo. Lo usan Login y CambiarPassword. */
export function Ojo({ tachado }) {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
      <circle cx="12" cy="12" r="3" />
      {tachado && <path d="M4 4l16 16" />}
    </svg>
  );
}

// Props: las mismas de un <input> (id, value, onChange, autoComplete…); className se agrega al input.
// type="password" muestra puntos; al pulsar el ojo se cambia a "text" para leerla.
export default function CampoPassword({ className = "", ...props }) {
  const [ver, setVer] = useState(false);
  return (
    <div className="relative">
      <input {...props} type={ver ? "text" : "password"} className={`${inputCls} pr-11 ${className}`} />
      <button type="button" onClick={() => setVer(!ver)}
        aria-label={ver ? "Ocultar contraseña" : "Mostrar contraseña"} aria-pressed={ver}
        className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-lg text-slate-400 hover:text-slate-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand">
        <Ojo tachado={ver} />
      </button>
    </div>
  );
}
