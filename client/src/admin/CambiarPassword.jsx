import { useState } from "react";
import { api } from "../lib/api";
import { btnPrimary, btnOutline } from "../components/ui";
import CampoPassword from "../components/CampoPassword";

const MIN = 8; // igual que MIN_PASSWORD en server/auth.js

/* ---------- Cambio de contraseña ----------
   obligatorio: primer ingreso con contraseña temporal (no se puede cancelar). En ese caso no se
   pide la contraseña actual: la persona acaba de escribir la temporal para entrar.
   onListo(usuario) recibe la sesión actualizada. */
export default function CambiarPassword({ obligatorio = false, correo, onListo, onCancel }) {
  // Los tres campos en un solo objeto de estado
  const [v, setV] = useState({ actual: "", nueva: "", confirmar: "" });
  const [error, setError] = useState("");
  const [enviando, setEnviando] = useState(false);
  // set("nueva") devuelve la función que actualiza ese campo al escribir: onChange={set("nueva")}
  const set = (k) => (e) => { setError(""); setV({ ...v, [k]: e.target.value }); };

  // Primero se valida en el navegador (mensajes inmediatos); el servidor vuelve a validar
  const guardar = async (e) => {
    e.preventDefault();
    if (v.nueva.length < MIN) return setError(`La contraseña nueva debe tener al menos ${MIN} caracteres`);
    if (v.nueva !== v.confirmar) return setError("La confirmación no coincide con la contraseña nueva");
    if (!obligatorio && v.nueva === v.actual) return setError("La contraseña nueva debe ser distinta de la actual");
    setEnviando(true);
    try {
      const { usuario } = await api.cambiarPassword(obligatorio ? undefined : v.actual, v.nueva);
      onListo(usuario);
    } catch (err) {
      setError(err.message);
      setEnviando(false);
    }
  };

  // Cada campo: [clave en v, etiqueta, valor de autoComplete para el gestor de contraseñas]
  const campos = [
    ...(obligatorio ? [] : [["actual", "Contraseña actual", "current-password"]]),
    ["nueva", `Contraseña nueva (mínimo ${MIN} caracteres)`, "new-password"],
    ["confirmar", "Confirmar contraseña nueva", "new-password"],
  ];

  return (
    <form onSubmit={guardar} noValidate
      className="mx-auto w-full max-w-sm overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-lg">
      <div className="h-1.5 bg-brand" />
      <div className="p-6 sm:p-8">
        <h1 className="text-xl font-semibold text-slate-900">
          {obligatorio ? "Cree su contraseña" : "Cambiar contraseña"}
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          {obligatorio
            ? "Entró con una contraseña temporal. Elija una propia para continuar."
            : "Se cerrarán sus sesiones abiertas en otros equipos."}
        </p>
        {correo && <p className="mt-3 text-sm font-medium text-slate-700">{correo}</p>}

        {/* Campo oculto para que el gestor de contraseñas asocie la nueva al correo */}
        {correo && <input type="email" autoComplete="username" value={correo} readOnly hidden />}

        <div className="mt-5 flex flex-col gap-4">
          {campos.map(([k, etiqueta, auto], i) => (
            <div key={k}>
              <label htmlFor={`pw-${k}`} className="mb-1 block text-sm font-medium text-slate-700">{etiqueta}</label>
              {/* Cada campo tiene su propio botón de ojo para ver lo que se escribió */}
              <CampoPassword id={`pw-${k}`} autoComplete={auto} autoFocus={i === 0} value={v[k]} onChange={set(k)} />
            </div>
          ))}
        </div>

        <div aria-live="polite" className="min-h-6 pt-2 text-sm">
          {error && <p className="text-red-700">{error}</p>}
        </div>

        <div className="mt-2 flex gap-2">
          {onCancel && <button type="button" onClick={onCancel} className={`flex-1 ${btnOutline}`}>Cancelar</button>}
          <button type="submit" disabled={enviando || (!obligatorio && !v.actual) || !v.nueva || !v.confirmar}
            className={`flex-1 font-medium ${btnPrimary}`}>
            {enviando ? "Guardando…" : "Guardar contraseña"}
          </button>
        </div>
      </div>
    </form>
  );
}
